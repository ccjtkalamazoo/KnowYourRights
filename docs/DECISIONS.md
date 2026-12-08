# Decision Log

What was decided, when, and why. Newest first. Each entry says what it replaced,
so an old doc that disagrees can be spotted. Detail lives in the linked docs.

| Doc | What it covers |
| --- | --- |
| `docs/MICRO-TOPICS.md` | Every topic, group and micro topic the game will cover |
| `docs/micro-topic-map.json` | The same map as data, for code |
| `docs/CONTENT.md` | How to write questions |
| `docs/DESIGN.md` | Older design decisions (tracking, data, infrastructure) |

---

## 8 December 2026: confidence rating every quiz

- The 1 to 10 rating is now asked **before every quiz and after every quiz**,
  passed or not. Replaces: before the first quiz only, and after the first pass
  only. Most people play a micro topic once; someone who fails and tries again
  is asked again.
- After a quiz that did not pass, the screen says "Quiz over" (not "Cleared!").
- The `after` rating event now also carries `before` (this quiz's before
  number) and `passed`, so each pair is complete in one row.

---

## 8 December 2026: dotted words

- **What:** hard words (magistrate, prosecutor, co-sign...) get a dotted
  underline. Tap one to see a short meaning in a yellow note. Word list:
  `content/glossary.json` (28 words to start). Code: `glossary.js`.
- **No give-aways:** before answering, only the question is underlined; a word
  the question asks about is never underlined; a word whose meaning shares a key
  word with the right answer is skipped. The checker uses the same rules and
  lists every skipped word. Full rules in CONTENT.md.
- **After answering:** the question and THE LAW card are underlined freely. The
  answers themselves are not, to keep the answer list uncluttered.
- **Data:** a new `definition` event (word, question id, where). The Cloudflare
  Worker accepts it. Tutorial taps are not saved.
- **Tutorial:** two new steps on question 2's law card show a dotted word and
  explain the rule.
- **Special topics (R&O)** stay as they were: no dotted words.
- The meaning's close button says "Close" because the tour already uses "Got it".

---

## 8 December 2026: full question restart

**Every question is rewritten from scratch.** All existing questions are being
retired and replaced, one micro topic at a time, in the new simple style. The
R&O special topic stays as it is for now.

- **How a micro topic is written:** first list the 8 things a person should
  know, then ask each one as a direct question. Research Michigan law first and
  fact-check every claim against official sources. Avoid gray areas: if a fact
  depends on a contract or is not clear in the law, ask a different question.
- **Review:** each micro topic is sent as a game-style PDF (one page per
  question, a fact-check page, sources) before any file is written.
- **Drafts:** new questions go in `<micro>.draft.json` next to the old file. The
  game does not read drafts. The old questions stay live until the new ones are
  attorney-reviewed; then the draft replaces the old file.
- **IDs:** old question IDs retire. New questions get new IDs (`.01` to `.08`).
- **Reading level:** every part is scored and kept at grade 6 or below. Hard
  words are explained where they are used.
- **Data:** events now carry data version 2, so analysis can split the new rules
  and questions from the old. The Cloudflare Worker also accepts `share` events
  now (they were being dropped).
- **Schema:** answer IDs in the new format (`<micro>.01.a`) now pass the checker.
- **Drafts done:** Bail bondsmen, The Judge (`*.draft.json` next to each old file).
- **Answers vary:** a micro topic's right answers should not all be the same
  thing (for example, "The judge" three times in The Judge). Ask what a person
  does, not just who does it.

---

## 8 December 2026: micro topics

**Micro topics replace chapters.** Players did not want quiz after quiz on the
same chapter. Each chapter (like "The Judge, the Jury, and the Lawyers") becomes
several micro topics ("The Judge", "The Prosecutor", "Getting a free lawyer"),
each about one specific thing. This also lets the game cover niche subjects that
could never fill a 30-question bank.

- **Structure:** Topic > Group > Micro topic. Replaces District > Chapter > Round.
- **Bank:** 8 questions per micro topic; a quiz deals 5. Replaces 30 per chapter,
  dealt as 3 rounds of 5.
- **Passing:** 4 of 5 right, 2 hearts. Unchanged.
- **Money ladder:** $100 to $1,000,000 over the 5 questions. Unchanged.
- **Topics:** the game switches to the 7 topics of the 2027 plan: Stops and
  Searches, Arrest and Court, Sentencing and Custody, Crimes and Victims, Second
  Chances, Community and System, Young People. Replaces the 8 districts
  (Courthouse, Juvenile, The Stop, The Arrest, What You Say, The Bystander,
  Jail, After the Charge).
- **Size:** 75 groups, 264 micro topics, about 2,110 questions. 33 micro topics
  can be built mostly from existing Courthouse and Juvenile questions.
- **Order:** Arrest and Court and Sentencing and Custody follow the steps of a
  case: the next group opens after one micro topic in the group before it is
  passed. Jury Duty, Witnesses, Victims, and Forensics are open any time. The
  other 5 topics, and micro topics inside every group, are any order.
- **Confidence rating:** 1 to 10, before and after every micro topic, now with a
  Skip button. A skip is recorded as a skip. Replaces a required rating before
  round 1 and after round 3 of each chapter.
- **Handle with care:** Disparities, Immigration, Wrongful Convictions, Domestic
  Violence, Protection Orders, Stalking and Harassment, When CPS Gets Involved.
  The last four use quiet mode.
- **Question writing:** questions are now simple and direct: one sentence, 15
  words or fewer, no story setups, starting with a set question type ("What
  should you do...", "Who decides...", "What is your right..."). Legal detail
  moves to THE LAW card. See CONTENT.md.
- **Schema:** a bank needs at least 8 questions (was 30). `hint` is optional.
- **Built** on the `new-rules` branch, 8 December 2026. Groups show as folders;
  tapping one lists its micro topics. Existing Courthouse and Juvenile questions
  were split into 34 micro topic files (old question IDs kept). 10 Arrest and
  Court micro topics are playable now (5 or more questions, from chapters that
  were already live). The rest show "Coming soon" until their 8 are written.
  Juvenile content moved to Stops and Searches and Young People and stays off
  until reviewed, as before.
- **Playable rule:** a micro topic plays once it has at least 5 questions and is
  marked live. Fewer than 8 is flagged by `tools/validate_content.py`.
- **Saved progress:** the saved format changed (version 2), so progress saved
  under the old chapters and rounds starts fresh.
- **Old files:** the retired chapter files (`content/court/0*.json`,
  `content/juvenile/`) and the old district folders (`stop`, `arrest`, `saying`,
  `bystander`, `jail`, `after`) are no longer used. They stay in the repo as a
  record until someone deletes them.
- **Checker:** `tools/validate_content.py` now follows `content/index.json` and
  each topic's `meta.json`, so it only checks files the game uses. It still
  reports older content problems: Juvenile questions use misconception codes
  missing from `misconceptions.json`, and one has a scenario that is too long.

## 8 December 2026: music and sound

- **Music:** "Organ groove", a warm organ with a walking bass, soft kick, soft
  thump in place of a snare, and quiet hi-hats. Plays the whole time.
- **Volume:** full on menus, 25% during a round. A click anywhere dips the music
  to 25% for a moment.
- **On the beat:** every sound effect waits for the next 16th note of the music
  (never more than about a tenth of a second), so clicks land in time.
- **Sound effects:** "chord taps" (each click plays a soft electric piano chord
  that moves through the song's chords), a soft lock-in swell, right answers that
  climb with the streak, a "3 in a row" run, and a gentle "uh-oh" for a wrong
  answer and for running out of hearts.
- **Sound button** on every screen. Its menu has separate Music and Sound
  effects switches, saved on the device.
- **Quiet chapters:** the music fades out.
- Tried and dropped: layered music that built up during a round, a dreamy synth
  style, a Rhodes bed (sounded like the clicks), a minor "gothic" bed, a sharp
  snare.

## 7 December 2026: screens and layout

- **Home:** big title, a tagline, a large PLAY button, and a "Pick a topic"
  shelf. No sponsor call to action.
- **Topics screen:** a Continue bar, then the featured partner card, then folder
  tiles in each topic's color. Unwritten topics show as "Coming soon". Special
  topics (like R&O) look different from partner topics.
- **Chapter screen:** folders in the topic's color; papers stick out as rounds
  are cleared, plus round bars, stars, and a gold sticker when complete.
- **Fonts:** Fraunces for headings and Source Sans 3 for text. The topics are
  serious and some players carry trauma about them, so the type must not read
  as playful.
- **Desktop:** wider board so the extra space is used. Bigger CCJT logo.
- **Quiet mode** for sensitive chapters: no money, stars, streaks, chimes or
  share; a care card and a Take a break button.
- **Partner (sponsored) topics:** a wood-framed featured card, a home screen
  card, a "Made with" bar, and a help link at the end. Must look premium and
  separate from special topics.
- **Progress saved on the device** (like Wordle), with a Start over button. The
  privacy page was updated to say so.

## December 2026: core rules

- Quizzes cut from 15 questions to 5; 4 right to pass; 2 hearts.
- Hints, the shop, points and lifelines removed.
- Money ladder $100, $1,000, $10,000, $100,000, $1,000,000.
- Review cards (THE LAW, REMEMBER THIS) stay after every question.
- Look: a classroom chalkboard with a wood frame, notebook paper answers, and
  index card reviews. Serious, like a game a teacher runs in class.
- A guided tutorial replaces the single how-to screen. The event demo mode is
  removed.
- All of this is built on the `new-rules` branch and merges to `main` once
  approved.
