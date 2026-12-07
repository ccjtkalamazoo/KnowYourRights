// Know Your Rights · CCJT
// state.js : progress, and saving it on the player's own device.
//
// The progress model lives here so it never leaks into components. Every
// function is pure: they take a session and return a new one, so the engine can
// hold it in React state and nothing else has to know how it is shaped.
//
// ---------------------------------------------------------------------------
// SAVING PROGRESS (December 2026)
// ---------------------------------------------------------------------------
// Progress is saved in the player's own browser (localStorage) so they can pick
// up where they left off, the way Wordle does. What is saved is deliberately
// small and harmless:
//
//   * which rounds of each chapter are cleared, and the stars for each
//   * whether the 1 to 10 rating was already given for a chapter, so nobody is
//     asked twice (the number itself is NOT saved)
//   * whether the tutorial was finished, and the last topic played
//   * whether music and sound effects are on (loadSoundPrefs below)
//
// What is NEVER saved: which answers were picked, which questions were missed,
// or anything that could say what a person does not know. On a shared
// classroom laptop, "which rights this person keeps getting wrong" must not be
// left behind for the next student. None of the saved data is ever sent to
// CCJT. The privacy page says so, and the "Start over" button wipes it.
//
// load() runs once on boot, save() after every change. The saved copy carries a
// version number; if it does not match, it is ignored rather than trusted.
//
// ---------------------------------------------------------------------------
// ORDER
// ---------------------------------------------------------------------------
// Any topic can be opened at any time. Inside a chapter, rounds always go in
// order. Whether CHAPTERS go in order is set per topic in its meta.json:
//
//   "order": "in-order"   chapter 2 opens once chapter 1 is done (the default)
//   "order": "any"        every live chapter is open from the start
//
// A cleared round can always be replayed for more stars.

import { ROUNDS_PER_CHAPTER, MAX_STARS_PER_ROUND } from "./rules.js";

const STORE_KEY = "kyr-progress";
const STORE_VERSION = 1;

// A fresh session. Nothing cleared, tutorial pending.
export function newSession() {
  return {
    tutorialCleared: false,
    // chapterId -> { roundsCleared, stars: [n, n, n], attempts, seen: Set<qid>, ratedBefore, ratedAfter }
    chapters: {},
    // chapterIds whose three rounds are all cleared
    badges: new Set(),
    bestStreak: 0,
    // The topic last played, for the Continue bar on the topics screen.
    lastTopic: null
  };
}

// ---------------------------------------------------------------------------
// Saving and loading
// ---------------------------------------------------------------------------
// Every call is wrapped: private browsing, full storage and blocked storage all
// throw, and none of them should ever stop the game from working.
function store() {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch { return null; }
}

export function loadSession() {
  const s = newSession();
  const ls = store();
  if (!ls) return s;
  try {
    const raw = ls.getItem(STORE_KEY);
    if (!raw) return s;
    const data = JSON.parse(raw);
    if (!data || data.v !== STORE_VERSION) return s;
    const chapters = {};
    const badges = new Set();
    Object.entries(data.chapters || {}).forEach(([id, row]) => {
      if (!row || typeof row !== "object") return;
      const roundsCleared = clampInt(row.r, 0, ROUNDS_PER_CHAPTER);
      const stars = Array.from({ length: ROUNDS_PER_CHAPTER }, (_, i) => clampInt((row.s || [])[i], 0, MAX_STARS_PER_ROUND));
      chapters[id] = { roundsCleared, stars, attempts: 0, seen: new Set(), ratedBefore: !!row.b, ratedAfter: !!row.a };
      if (roundsCleared >= ROUNDS_PER_CHAPTER) badges.add(id);
    });
    return {
      ...s,
      tutorialCleared: !!data.t,
      chapters, badges,
      bestStreak: clampInt(data.k, 0, 999),
      lastTopic: typeof data.l === "string" ? data.l : null
    };
  } catch { return s; }
}

export function saveSession(session) {
  const ls = store();
  if (!ls) return;
  try {
    const chapters = {};
    Object.entries(session.chapters || {}).forEach(([id, row]) => {
      // Only rows with something worth keeping. "Seen" questions and attempt
      // counts stay in memory and are never written down.
      if (!row.roundsCleared && !(row.stars || []).some(Boolean) && !row.ratedBefore) return;
      chapters[id] = { r: row.roundsCleared || 0, s: row.stars || [], b: row.ratedBefore ? 1 : 0, a: row.ratedAfter ? 1 : 0 };
    });
    ls.setItem(STORE_KEY, JSON.stringify({
      v: STORE_VERSION,
      t: session.tutorialCleared ? 1 : 0,
      k: session.bestStreak || 0,
      l: session.lastTopic || null,
      chapters
    }));
  } catch {}
}

// Sound settings (music on or off, sound effects on or off) are saved too, so
// a player who turned the music off is not surprised by it next visit. They
// are kept under their own key, and "Start over" leaves them alone.
const SOUND_KEY = "kyr-sound";
export function loadSoundPrefs() {
  const ls = store();
  try {
    const d = ls && JSON.parse(ls.getItem(SOUND_KEY) || "null");
    if (d && typeof d === "object") return { music: d.m !== 0, effects: d.s !== 0 };
  } catch {}
  return { music: true, effects: true };
}
export function saveSoundPrefs({ music, effects }) {
  const ls = store();
  if (!ls) return;
  try { ls.setItem(SOUND_KEY, JSON.stringify({ m: music ? 1 : 0, s: effects ? 1 : 0 })); } catch {}
}

// "Start over": wipes the saved copy. The caller swaps in newSession().
export function clearSaved() {
  const ls = store();
  if (!ls) return;
  try { ls.removeItem(STORE_KEY); } catch {}
}

function clampInt(n, lo, hi) {
  const v = Math.floor(Number(n));
  return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo;
}

// True once anything has been played, so "Start over" only shows when it would
// do something.
export function hasProgress(session) {
  return Object.values(session.chapters || {}).some((row) => row.roundsCleared > 0 || (row.stars || []).some(Boolean) || row.ratedBefore);
}

// ---------------------------------------------------------------------------
// Reading progress
// ---------------------------------------------------------------------------
// Always returns a row, so callers never branch on undefined.
export function chapterProgress(session, chapterId) {
  const row = session.chapters?.[chapterId];
  return {
    roundsCleared: row?.roundsCleared ?? 0,
    stars: row?.stars ?? Array.from({ length: ROUNDS_PER_CHAPTER }, () => 0),
    attempts: row?.attempts ?? 0,
    seen: row?.seen ?? new Set(),
    ratedBefore: !!row?.ratedBefore,
    ratedAfter: !!row?.ratedAfter
  };
}

export const chapterCleared = (session, chapterId) =>
  chapterProgress(session, chapterId).roundsCleared >= ROUNDS_PER_CHAPTER;

export const chapterStars = (session, chapterId) =>
  chapterProgress(session, chapterId).stars.reduce((a, b) => a + b, 0);

// Live chapters only. Coming-soon chapters are not playable yet.
export const liveChapters = (district) => district.chapters.filter((ch) => ch.live);

export const anyOrder = (district) => district && district.order === "any";

// A chapter is open if the topic allows any order, or once every live chapter
// before it is cleared.
export function chapterUnlocked(session, district, chapterId) {
  const live = liveChapters(district);
  const idx = live.findIndex((ch) => ch.id === chapterId);
  if (idx < 0) return false;
  if (anyOrder(district) || idx === 0) return true;
  return live.slice(0, idx).every((ch) => chapterCleared(session, ch.id));
}

// Round status inside a chapter: "cleared", "next" (playable, not yet cleared)
// or "locked".
export function roundStatus(session, district, chapterId, round) {
  if (!chapterUnlocked(session, district, chapterId)) return "locked";
  const done = chapterProgress(session, chapterId).roundsCleared;
  if (round <= done) return "cleared";
  if (round === done + 1) return "next";
  return "locked";
}

// The round a Continue or Play button should start. A chapter already in
// progress comes first, then the first chapter not yet done. Null once the
// whole topic is done.
export function nextRound(session, district) {
  const live = liveChapters(district).filter((ch) => chapterUnlocked(session, district, ch.id));
  const started = live.find((ch) => {
    const d = chapterProgress(session, ch.id).roundsCleared;
    return d > 0 && d < ROUNDS_PER_CHAPTER;
  });
  if (started) return { chapter: started, round: chapterProgress(session, started.id).roundsCleared + 1 };
  for (const ch of live) {
    const done = chapterProgress(session, ch.id).roundsCleared;
    if (done < ROUNDS_PER_CHAPTER) return { chapter: ch, round: done + 1 };
  }
  return null;
}

// Topic-level numbers for headers and topic folders.
export function topicProgress(session, district) {
  const live = liveChapters(district);
  let roundsCleared = 0, stars = 0, chaptersDone = 0;
  live.forEach((ch) => {
    const p = chapterProgress(session, ch.id);
    roundsCleared += Math.min(p.roundsCleared, ROUNDS_PER_CHAPTER);
    stars += p.stars.reduce((a, b) => a + b, 0);
    if (p.roundsCleared >= ROUNDS_PER_CHAPTER) chaptersDone += 1;
  });
  const roundsTotal = live.length * ROUNDS_PER_CHAPTER;
  return {
    chapters: live.length,
    chaptersAll: district.chapters.length,
    chaptersDone,
    roundsCleared,
    roundsTotal,
    stars,
    starsMax: roundsTotal * MAX_STARS_PER_ROUND,
    started: roundsCleared > 0,
    done: roundsTotal > 0 && roundsCleared >= roundsTotal
  };
}

// Stars across every topic.
export function totalStars(session) {
  return Object.values(session.chapters || {}).reduce(
    (n, row) => n + (row.stars || []).reduce((a, b) => a + b, 0), 0);
}

// ---------------------------------------------------------------------------
// Changing progress (each returns a NEW session)
// ---------------------------------------------------------------------------
function withChapter(session, chapterId, patch) {
  const prev = session.chapters?.[chapterId] || {};
  const base = chapterProgress(session, chapterId);
  return {
    ...session,
    chapters: { ...session.chapters, [chapterId]: { ...base, ...prev, ...patch } }
  };
}

// Record a finished round, cleared or not.
//
// `dealtIds` are the questions the round dealt. They are marked seen whether or
// not they were answered, so the next round deals fresh ones. Seen ids stay in
// memory only.
export function recordRound(session, chapterId, { round, passed, stars, dealtIds = [], bestStreak = 0 }) {
  const prev = chapterProgress(session, chapterId);
  const seen = new Set(prev.seen);
  dealtIds.forEach((id) => seen.add(id));
  const starsNext = prev.stars.slice();
  if (round >= 1 && round <= ROUNDS_PER_CHAPTER) {
    starsNext[round - 1] = Math.max(starsNext[round - 1] || 0, stars || 0);
  }
  const roundsCleared = passed && round === prev.roundsCleared + 1
    ? prev.roundsCleared + 1
    : prev.roundsCleared;
  const badges = new Set(session.badges);
  if (roundsCleared >= ROUNDS_PER_CHAPTER) badges.add(chapterId);
  const next = withChapter(session, chapterId, { roundsCleared, stars: starsNext, attempts: prev.attempts + 1, seen });
  return { ...next, badges, bestStreak: Math.max(session.bestStreak || 0, bestStreak) };
}

// The 1 to 10 rating was given. Only the fact is kept, never the number.
export function markRated(session, chapterId, when) {
  return withChapter(session, chapterId, when === "after" ? { ratedAfter: true } : { ratedBefore: true });
}

export function setLastTopic(session, districtId) {
  return session.lastTopic === districtId ? session : { ...session, lastTopic: districtId };
}

export function clearTutorial(session) {
  return { ...session, tutorialCleared: true };
}
