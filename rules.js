// Know Your Rights · CCJT
// rules.js : the game's rules, with no UI attached.
//
// Everything here is a pure function or a constant. Nothing renders, nothing
// holds state, so the rules can be read (and tested) without touching React.
//
// ---------------------------------------------------------------------------
// THE ROUND RULES (December 2026)
// ---------------------------------------------------------------------------
// Players said the 15-question ladder was too long, especially with the review
// cards after every answer. So every quiz is short, and is one micro topic
// (one specific thing, like "Who sets bond"):
//
//   * A quiz is 5 questions, dealt from the micro topic's 8-question bank.
//   * You get 2 hearts. A miss costs one. Losing both ends the round.
//   * 4 of 5 right clears the round. 5 of 5 earns all 3 stars.
//   * The money ladder climbs with right answers: $100 up to $1 million.
//   * Some topics open their groups in case order (state.js).
//
// Hints, the shop, points and the bonus round are gone. Nobody used them.

// ---------------------------------------------------------------------------
// Round shape
// ---------------------------------------------------------------------------
export const ROUND_SIZE = 5;
export const HEARTS_PER_ROUND = 2;
export const PASS_MARK = 4;

// ---------------------------------------------------------------------------
// The ladder
// ---------------------------------------------------------------------------
// Five rungs, one per question. The money is symbolic (nobody is paid). The
// rung follows RIGHT answers, not questions seen, so the number on screen is
// always what the player has earned.
export const LADDER = [
  { level: 1, prize: 100 },
  { level: 2, prize: 1000 },
  { level: 3, prize: 10000 },
  { level: 4, prize: 100000 },
  { level: 5, prize: 1000000 }
];

export const prizeFor = (rightAnswers) =>
  rightAnswers <= 0 ? 0 : LADDER[Math.min(rightAnswers, LADDER.length) - 1].prize;

// The prize the NEXT right answer would earn, which is what "playing for" shows.
export const playingFor = (rightAnswers) =>
  LADDER[Math.min(rightAnswers, LADDER.length - 1)].prize;

// Stars for a finished round. A round that was not cleared earns none.
export const starsFor = (right, passed) => (!passed ? 0 : right >= ROUND_SIZE ? 3 : 2);
export const MAX_STARS_PER_ROUND = 3;

// Music stage by question: 1 for questions 1 and 2, 2 for 3 and 4, 3 for the last.
export const musicStageFor = (level) => (level < 2 ? 1 : level < 4 ? 2 : 3);

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------
export const fmtMoney = (n) => "$" + n.toLocaleString("en-US");
export const fmtMoneyShort = (n) =>
  n >= 1e6 ? "$" + n / 1e6 + "M" : n >= 1e3 ? "$" + n / 1e3 + "K" : "$" + n;

// ---------------------------------------------------------------------------
// Shuffling and dealing
// ---------------------------------------------------------------------------
// Fisher-Yates. Returns a new array; never mutates the input.
export const shuffle = (arr) => {
  const t = [...arr];
  for (let n = t.length - 1; n > 0; n--) {
    const r = Math.floor(Math.random() * (n + 1));
    [t[n], t[r]] = [t[r], t[n]];
  }
  return t;
};

const qKey = (q) => q.id || q.q;

// Deals one quiz from a micro topic's bank.
//
// Questions this player has not seen yet in this micro topic come first,
// picked at random, so a retry or replay mixes in the ones not dealt last
// time. When the unseen ones run out, seen questions fill the rest. Selection stays random either way, which keeps the data clean.
export const buildRoundDeck = (chapter, seenIds = new Set(), size = ROUND_SIZE) => {
  const all = chapter.questions || [];
  const fresh = shuffle(all.filter((q) => !seenIds.has(qKey(q))));
  const used = shuffle(all.filter((q) => seenIds.has(qKey(q))));
  return [...fresh, ...used].slice(0, size).map(shuffleOptions);
};

// Deals every question in a pool, shuffled. Used by the special topic, where
// everyone answers the same set.
export const buildDeck = (pool, size) =>
  shuffle(pool.questions).slice(0, size ?? pool.questions.length).map(shuffleOptions);

// Randomizes which slot (A/B/C/D) the correct answer lands in.
// Source data always puts the correct answer at index 0 so authors don't have to
// think about placement; this is what makes that safe.
export const shuffleOptions = (e) => {
  // A pinned option (e.g. "All of the above") is held in the last slot and
  // only the other three are shuffled. Questions without one are unaffected.
  const pin = Number.isInteger(e.pinned) && e.pinned >= 0 ? e.pinned : -1;
  const t = pin < 0
    ? shuffle([0, 1, 2, 3])
    : [...shuffle([0, 1, 2, 3].filter((i) => i !== pin)), pin];
  const pick = (arr) => (arr ? t.map((i) => arr[i]) : null);
  // Every per-option array is permuted by the SAME order, so text, explanation,
  // permanent id, and misconception code stay attached to each other. Because
  // optionIds comes out of here ALREADY in display order, events.js indexes it
  // with the display index directly.
  return {
    ...e,
    options: pick(e.options),
    correct: t.indexOf(e.correct),
    optionExplanations: pick(e.optionExplanations),
    optionIds: pick(e.optionIds),
    misconceptions: pick(e.misconceptions),
    order: t
  };
};

// ---------------------------------------------------------------------------
// The tutorial deck
// ---------------------------------------------------------------------------
// Deliberately NOT shuffled, in either sense: the five questions come in the
// order they are authored, and each question's four options stay where they
// were written. The tour scripts in content/tutorial/questions.json address
// answers by position ("tap answer-2"), so a shuffle would point at the wrong
// button.
export const buildTutorialDeck = (pool) =>
  (pool.questions || []).map((q) => ({ ...q, order: [0, 1, 2, 3] }));

// ---------------------------------------------------------------------------
// Sharing a result
// ---------------------------------------------------------------------------
// Plain text, like a Wordle grid. It says how the round went and nothing about
// who played it: no name, no id, no answers.
export const shareText = ({ topicName, microName, results, right, size }) => {
  const grid = results.map((r) => (r ? "🟩" : "🟥")).join("");
  return [
    `Know Your Rights · ${topicName}: ${microName}`,
    `${grid} ${right}/${size}`,
    "knowyourrights.ccjtkalamazoo.org"
  ].join("\n");
};
