# Writing Questions

Read this before writing a question. It is the difference between 2,100
consistent questions and 2,100 individual judgment calls.

The audience is anyone, from middle school students to adults. Assume no legal
background, assume a real chance the reader is nervous about the topic, and
assume the thing they take away is one sentence, not a paragraph.

**Updated 8 December 2026:** the game now uses micro topics (8 questions each, 5
dealt per quiz) and a new, simpler way of writing questions. Both are below. The
full list of micro topics is in `docs/MICRO-TOPICS.md`; the decision log is
`docs/DECISIONS.md`.

---

## The hard rules

These are enforced by `content/schema/chapter.schema.json` and checked in CI
(`tools/validate_content.py`). A file
that breaks one of them does not merge.

1. **Exactly four options.**
2. **The correct answer is authored at index 0. Always.** The game shuffles
   option positions at runtime, so authors never think about placement. Do not
   try to vary it manually; you will only break the shuffle's assumptions.
3. **Every wrong option needs an explanation.** The correct option's explanation
   is `null`. A wrong answer with no explanation is a wasted teaching moment,
   which is where most of the learning in this game actually happens.
4. **No em dashes.** Anywhere. Use a comma, a period, or a colon.
5. **Reading level: 6th grade or below.** Short sentences. Common words. If a
   legal term is unavoidable, define it in the same sentence.
6. **Every question has a stable `id` that is never reused.** See below.
7. **Every option has a stable `id`.** See below.
8. **Every wrong option carries a `misconceptionCode`.** See below.
9. **Attorney review is a hard launch gate.** No question reaches a student
   without `reviewedBy` and `reviewedAt` filled in.

---

## How to write the question (decided 2026-12-08)

Every question is one plain question about one fact, answered in a few words.
Earlier banks set up a story ("Your cousin has a hearing next week...") and asked
in a careful, legally precise way. That made questions long and hard to read. The
legal detail now goes on THE LAW card after the answer, not in the question.

**Start every question with one of these:**

| Type | Starts like | Example |
| --- | --- | --- |
| What do you do | "What should you do when..." | What should you do if an officer asks to search your car? |
| Who does this | "Who decides..." / "Who can..." | Who decides your sentence in Michigan? |
| What does this person do | "What does a ... do?" | What does a bailiff do? |
| What is your right | "What is your right when..." | What is your right when police ask you questions? |
| What is against the law | "Which of these is against the law?" | Which of these is against the law for a 19-year-old? |
| What do you say | "What do you say to..." | What do you say to stop police questioning? |
| What happens next | "What happens if..." | What happens if you miss a court date? |
| True or not | "Which of these is true?" | Which of these is true about free lawyers? |

**The rules:**

1. One question, one sentence, 15 words or fewer.
2. No story setups. No uncle, cousin, or class trip. Write "you", or name the
   role ("a juror", "a passenger").
3. One short "if" or "when" is fine: "What happens if you miss jury duty?"
4. Answers are 8 words or fewer, and all four read the same way (all people, all
   actions, or all places).
5. Only ask what is true in the normal case. If the right answer needs "usually"
   or an exception, put the exception on THE LAW card. If the exception is the
   whole point, pick a different question.
6. Michigan facts (ages, days, dollar amounts) belong in the answer only when
   they are the point of the question.
7. Each micro topic has 8 questions, each about a different fact. No two share a
   key phrase.

**Before and after:**

| Before | After |
| --- | --- |
| A jury in Michigan just found your uncle guilty. Who decides how long his sentence will be? | Who decides your sentence in Michigan? |
| You are on a jury and the room cannot agree on what the law means. What do you do? | Who tells the jury what the law means? |
| The court gave your brother a lawyer because the family cannot pay. Who does that lawyer work for? | Who does a court-appointed lawyer work for? |
| You and your appointed lawyer keep disagreeing and you want a different one. What can you do? | What can you do if you want a different court-appointed lawyer? |

---

## What a question is made of

Beyond the four options, each question carries three teaching fields. They are
not decoration; they are the reason the game works. After every answer the player
sees two review cards: THE LAW, then REMEMBER THIS.

**`hint`** is retired. The game removed hints and lifelines in December 2026.
The field is optional now; older questions keep theirs. What it used to be:
what the COUNSEL lifeline shows. It should point at the reasoning,
not the answer. "A right the officer can't tell you're using doesn't protect you
yet. How do you make it clear?" is a good hint: it reframes the question without
giving it away.

**`principle`**: card 1, THE LAW. The law, in plain language, in two to four
sentences. Name the case if there is one, but never lead with it. Lead with the
rule, then say where it comes from.

**`keyPhrase`**: card 2, REMEMBER THIS. The actual words to say out loud, plus a
one-line gloss. This is the most practically useful field in the whole bank. A
student who remembers nothing else should remember a sentence they can say. Keep
it short enough to recall under stress.

**`scenario` is retired.** It was card 3, IN REAL LIFE, which was removed from
the game on 2026-09-17 because it was too hard to write well. Do not write new
ones. Older questions that still have one pass validation, and the game ignores
it.

---

## Dotted words (added 8 December 2026)

Hard words get a dotted underline in the game. Tapping one shows a short
meaning. The words and meanings live in `content/glossary.json`, one meaning per
word, used everywhere.

**Writing a meaning:** 20 words or fewer, 6th grade or below, no em dashes. Say
what the word IS, not what happens in any one question. "A court officer who
does some court work but is not a judge" is good. "The officer who sets your
bond" is not: it answers a question.

**What the game does so a meaning never gives an answer away:**

1. Before the player answers, only words in the question are underlined, never
   the answers.
2. A word is not underlined when the question asks what it is or does ("What is
   a bailiff?", "Who does a bondsman work for?").
3. A word is not underlined when its meaning shares a key word with the right
   answer (words already in the question do not count).
4. After the player answers, the question and THE LAW card are underlined freely.

`tools/validate_content.py` lists every word the game skips and why, using the
same rules as the game (`glossary.js`). The review PDF shows each question's
dotted words and meanings so a person can check for give-aways the rules miss,
such as a meaning that uses a different word for the answer.

Special topics (R&O) do not use dotted words. Each time a player opens a meaning,
a `definition` event is saved (word, question, and where: question, feedback or
card), so we can see which words confuse people. Tutorial taps are not saved.

---

## IDs

**Question ID format (micro topics):** `<topic>.<group>.<micro>.<number>`

Examples: `court.bond.who-sets.01`, `young.school.lockers.08`

- Topic, group and micro topic slugs are short, lowercase, and use hyphens. They
  come from the topic's `meta.json`. The question number is two digits, 01 to 08
  (or higher if a bank grows).
- **Older format:** `<district>.<chapter>.<number>`, such as `court.01.007` or
  `juvenile.01.014`. Questions with these IDs keep them forever, even after they
  move into a micro topic.
- **IDs are permanent.** They survive rewording, reordering, and rewriting.
- **IDs are never reused.** If a question is retired, its ID retires with it.

**Why this matters more than it looks.** Analytics identify questions by ID. If a
question is inserted and everything after it shifts, every historical record
silently points at the wrong question. Positional identity corrupts data quietly,
which is the worst way for data to be wrong.

**Option ID format:** the question ID plus a letter: `stop.03.007.a` through `.d`.

**Letters are assigned at authoring time and do not move.** The game shuffles
display order, so "they picked the third one" is meaningless across sessions.
"They picked `stop.03.007.c`" is meaningful forever. Option `a` is the correct
answer, since the correct answer is authored at index 0.

**`version`** starts at 1 and increments on any edit to the question text or
options. It lets analysis separate "before the rewrite" from "after," which is how
you find out whether a confusing question got clearer.

---

## Misconception codes

Every wrong option gets one. This is the single most valuable field in the bank
and the one most likely to be skipped, so here is why it exists.

A misconception code names **the false belief the distractor is testing**. Not the
wrong answer, the wrong belief underneath it.

With codes, you can say "34% of young people believe police must read Miranda at
arrest" across the entire bank. Without them, you can only say "62% got question
`arrest.02.011` wrong," which is a fact about a question, not about people.

The adaptive practice mode also reasons at this level: it models "this player
holds `silence_is_automatic`" and can serve any question that addresses it. Per-
question tracking is too brittle for that.

### Format

`snake_case`, describing the belief, not the topic. The list is maintained in
`content/schema/misconceptions.json` and codes are added by editing that file, not
by inventing one inline. A code used in a question but missing from the list fails
validation.

### Starting vocabulary

Extracted from the existing 72 questions, where several of these already recur
across multiple questions. This is a starting point, not a closed set.

**Silence and counsel**
- `silence_is_automatic`: going quiet counts as invoking the right (it does not;
  *Berghuis v. Thompkins*)
- `partial_answers_are_safe`: answering the small questions but not the big ones
  is a safe middle ground
- `my_side_helps`: explaining your side clears things up
- `talking_earns_leniency`: cooperating gets you a break
- `unclear_request_counts`: "maybe I should get a lawyer" is enough
  (*Davis v. United States*)
- `no_money_no_lawyer`: you only get a lawyer if you can pay
- `miranda_at_arrest`: the warning is required the moment you are arrested
- `booking_needs_miranda`: routine booking questions are interrogation

**Consent and searches**
- `nothing_to_hide`: refusing a search implies guilt (recurs constantly; probably
  the most common misconception in the bank)
- `refusal_implies_guilt`: saying no can be used against you
- `police_can_always_search`: a request is really a command
- `partial_consent_is_safe`: agreeing to "just a look" limits the search
- `opening_it_yourself_is_different`: showing them is not consenting
- `everything_needs_a_warrant`: plain view does not exist
- `holding_phone_means_reading_it`: seizing a phone permits searching it
  (*Riley v. California*)
- `roommate_can_consent_to_anything`: anyone in the home can consent to your
  private space

**Stops and detention**
- `nerves_are_suspicion`: being nervous justifies a stop
- `police_can_hold_anyone`: detention needs no reason
- `must_always_give_name`: you must identify on demand (Michigan differs)
- `id_law_is_national`: ID rules are the same everywhere
- `passenger_has_driver_duties`: passengers must produce ID like drivers
- `frisk_opens_everything`: a pat-down permits a full search
- `can_refuse_to_exit`: you can decline an order to step out
  (*Mimms* / *Wilson*)

**Resisting and escalation**
- `illegal_stop_means_resist`: an unlawful stop can be physically refused
- `violation_means_self_help`: a rights violation can be stopped on the spot
- `being_right_helps_now`: arguing the law on the street works

**Home and door**
- `must_open_the_door`: a knock obligates you to open
- `talking_at_open_door_is_safe`: opening up is not consent to enter
- `stepping_outside_is_neutral`: leaving the home costs nothing

**School**
- `school_matches_street`: schools need what police need (they need less;
  *New Jersey v. T.L.O.*)
- `sro_is_off_the_record`: a school setting makes it casual

**Recording**
- `filming_needs_permission`: you must be allowed to record
- `must_be_on_own_property`: public sidewalks do not count
- `any_dispersal_order_is_lawful`: disliking a camera is a lawful reason
- `private_recording_is_always_ok`: keeping it private makes it legal

**Juvenile**
- `adult_age_is_17`: the old Michigan rule, changed October 1, 2021 (this one is
  actively wrong in most people's heads and worth several questions)

### Writing good distractors

The best wrong answer is one a smart, reasonable person would pick. If a
distractor is obviously wrong, it teaches nothing and wastes a quarter of the
question.

A distractor should be a belief someone actually holds, which is why every one
needs a code. If you cannot name the false belief, the distractor is probably
filler and the question needs rework.

---

## Micro topic structure (replaces chapters, 2026-12-08)

- **Topic > Group > Micro topic.** Example: Arrest and Court > Bond and Bail >
  Who sets bond. The full list is `docs/MICRO-TOPICS.md`.
- **8 questions per micro topic.** The game deals 5 at random. A player passes
  with 4 of 5 right and has 2 hearts.
- **One micro topic, one subject.** If you cannot find 8 different facts, the
  micro topic is too narrow: merge it with a neighbour. If you have 15, split it.
- **No difficulty tiers.** There is no easy/medium/hard and no difficulty field.
  Who is to say what a given person finds easy.
- **Micro topics stand alone.** A player can start any micro topic in a group,
  so a question may not rely on another micro topic having been played. Some
  topics open their groups in case order (see MICRO-TOPICS.md), but each micro
  topic is still written as though the reader knows nothing.
- **Reusing old questions.** A question moved from an old 30-question chapter
  into a micro topic keeps its old ID (IDs are permanent). Rewrite it to the new
  rules and bump its `version`.

### Avoiding sameness

The failure mode is eight rephrasings of one idea. A useful test: if two
questions share a misconception code and a key phrase, they are probably the
same question twice.

### Handle with care

Some groups need extra care with wording and attorney review: Disparities,
Immigration, Wrongful Convictions, Domestic Violence, Protection Orders,
Stalking and Harassment, and When CPS Gets Involved. The last four use quiet
mode. MICRO-TOPICS.md keeps the current list.

---

## Review workflow

1. Author writes the chapter. `reviewedBy` and `reviewedAt` stay empty.
2. Schema validation runs in CI on every commit.
3. Attorney reviews the chapter file. JSON is readable without touching code,
   which is the entire reason the content lives in JSON.
4. `reviewedBy` and `reviewedAt` are filled in.
5. Only then can the micro topic's `live` flag flip in `meta.json`.

**A chapter with unreviewed questions cannot ship.** The review fields exist so
that is checkable at a glance rather than remembered.

---

## Michigan specificity

Some rules are state-specific and differ from what students absorb from national
television. Michigan is not a stop-and-identify state. The juvenile age changed in
2021. Where a Michigan rule differs from the common assumption, that gap is worth
a question, because the misconception is doing real work in people's heads.

Where a rule is federal, say so, so the content travels if the game is ever used
outside Michigan.
