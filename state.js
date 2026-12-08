// Know Your Rights · CCJT
// state.js : progress, and saving it on the player's own device.
//
// The progress model lives here so it never leaks into components. Every
// function is pure: they take a session and return a new one, so the engine can
// hold it in React state and nothing else has to know how it is shaped.
//
// ---------------------------------------------------------------------------
// MICRO TOPICS (December 2026)
// ---------------------------------------------------------------------------
// A topic holds groups (shown as folders; the code still calls them
// "chapters"), and a group holds micro topics: one 5-question quiz each, dealt
// from that micro topic's own 8-question bank. Progress is kept per micro
// topic. Wherever the screens say "round", read "micro topic number N inside
// its group", counted from 1 in the order meta.json lists them.
//
// ---------------------------------------------------------------------------
// SAVING PROGRESS
// ---------------------------------------------------------------------------
// Progress is saved in the player's own browser (localStorage) so they can pick
// up where they left off, the way Wordle does. What is saved is deliberately
// small and harmless:
//
//   * which micro topics are cleared, and the stars for each
//   * whether the 1 to 10 rating was already given or skipped for a micro
//     topic, so nobody is asked twice (the number itself is NOT saved)
//   * whether the tutorial was finished, and the last topic played
//   * whether music and sound effects are on (loadSoundPrefs below)
//
// What is NEVER saved: which answers were picked, which questions were missed,
// or anything that could say what a person does not know. On a shared
// classroom laptop, "which rights this person keeps getting wrong" must not be
// left behind for the next student. None of the saved data is ever sent to
// CCJT. The privacy page says so, and the "Start over" button wipes it.
//
// The saved copy carries a version number. Version 1 (chapters and rounds) is
// ignored rather than converted: the groups changed underneath it.
//
// ---------------------------------------------------------------------------
// ORDER
// ---------------------------------------------------------------------------
// Any topic can be opened at any time. Inside a group, micro topics can be
// played in any order. Whether GROUPS go in order is set per topic:
//
//   "order": "in-order"   the next group opens once one micro topic in the
//                         group before it is cleared (groups marked
//                         "anytime" are always open, and skipped in the chain)
//   "order": "any"        every group is open from the start
//
// A cleared micro topic can always be replayed for more stars.

import { MAX_STARS_PER_ROUND } from "./rules.js";

const STORE_KEY = "kyr-progress";
const STORE_VERSION = 2;

// A fresh session. Nothing cleared, tutorial pending.
export function newSession() {
  return {
    tutorialCleared: false,
    // microId -> { cleared, stars, attempts, seen: Set<qid>, ratedBefore, ratedAfter }
    micro: {},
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
    const micro = {};
    Object.entries(data.m || {}).forEach(([id, row]) => {
      if (!row || typeof row !== "object") return;
      micro[id] = { cleared: !!row.c, stars: clampInt(row.s, 0, MAX_STARS_PER_ROUND), attempts: 0, seen: new Set(), ratedBefore: !!row.b, ratedAfter: !!row.a };
    });
    return {
      ...s,
      tutorialCleared: !!data.t,
      micro,
      bestStreak: clampInt(data.k, 0, 999),
      lastTopic: typeof data.l === "string" ? data.l : null
    };
  } catch { return s; }
}

export function saveSession(session) {
  const ls = store();
  if (!ls) return;
  try {
    const m = {};
    Object.entries(session.micro || {}).forEach(([id, row]) => {
      // Only rows with something worth keeping. "Seen" questions and attempt
      // counts stay in memory and are never written down.
      if (!row.cleared && !row.stars && !row.ratedBefore) return;
      m[id] = { c: row.cleared ? 1 : 0, s: row.stars || 0, b: row.ratedBefore ? 1 : 0, a: row.ratedAfter ? 1 : 0 };
    });
    ls.setItem(STORE_KEY, JSON.stringify({
      v: STORE_VERSION,
      t: session.tutorialCleared ? 1 : 0,
      k: session.bestStreak || 0,
      l: session.lastTopic || null,
      m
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
  return Object.values(session.micro || {}).some((row) => row.cleared || row.stars || row.ratedBefore);
}

// ---------------------------------------------------------------------------
// Reading progress
// ---------------------------------------------------------------------------
// One micro topic. Always returns a row, so callers never branch on undefined.
export function microProgress(session, microId) {
  const row = session.micro?.[microId];
  return {
    cleared: !!row?.cleared,
    stars: row?.stars ?? 0,
    attempts: row?.attempts ?? 0,
    seen: row?.seen ?? new Set(),
    ratedBefore: !!row?.ratedBefore,
    ratedAfter: !!row?.ratedAfter
  };
}

// Live micro topics of a group, and live groups of a topic.
export const liveMicro = (group) => (group.micro || []).filter((m) => m.live);
export const liveChapters = (district) => district.chapters.filter((g) => g.live);

export const anyOrder = (district) => district && district.order === "any";

// One group: how many of its live micro topics are cleared, and its stars.
export function chapterProgress(session, group) {
  const live = liveMicro(group);
  let done = 0, stars = 0;
  live.forEach((m) => {
    const p = microProgress(session, m.id);
    if (p.cleared) done += 1;
    stars += p.stars;
  });
  return {
    done, total: live.length, stars,
    starsMax: live.length * MAX_STARS_PER_ROUND,
    started: done > 0 || live.some((m) => microProgress(session, m.id).stars > 0),
    complete: live.length > 0 && done >= live.length
  };
}

// A group is open if the topic allows any order, if it is marked "anytime",
// or once every earlier group in the chain has at least one micro topic
// cleared. Groups with nothing live yet are skipped over, not waited on.
export function chapterUnlocked(session, district, groupId) {
  const g = district.chapters.find((x) => x.id === groupId);
  if (!g || !g.live) return false;
  if (anyOrder(district) || g.anytime) return true;
  const chain = district.chapters.filter((x) => x.live && !x.anytime);
  const idx = chain.findIndex((x) => x.id === groupId);
  return chain.slice(0, idx).every((x) => chapterProgress(session, x).done > 0);
}

// The group a locked group is waiting on, for the "Clear one in ..." hint.
export function waitingOn(session, district, groupId) {
  const chain = district.chapters.filter((x) => x.live && !x.anytime);
  const idx = chain.findIndex((x) => x.id === groupId);
  return chain.slice(0, idx).find((x) => chapterProgress(session, x).done === 0) || null;
}

// Micro topic N (from 1) of a group: "cleared", "open", "locked" (its group is
// not open yet) or "soon" (not written yet).
export function roundStatus(session, district, groupId, round) {
  const g = district.chapters.find((x) => x.id === groupId);
  const m = g && g.micro[round - 1];
  if (!m || !m.live) return "soon";
  if (!chapterUnlocked(session, district, groupId)) return "locked";
  return microProgress(session, m.id).cleared ? "cleared" : "open";
}

// The micro topic a Continue or Play button should start: the first one not
// yet cleared in a group already under way, then in the first open group that
// still has one. Null once every live micro topic in the topic is cleared.
export function nextRound(session, district) {
  const open = liveChapters(district).filter((g) => chapterUnlocked(session, district, g.id));
  const firstUncleared = (g) => g.micro.findIndex((m) => m.live && !microProgress(session, m.id).cleared);
  const started = open.find((g) => { const p = chapterProgress(session, g); return p.done > 0 && !p.complete; });
  if (started) return { chapter: started, round: firstUncleared(started) + 1 };
  for (const g of open) {
    const i = firstUncleared(g);
    if (i >= 0) return { chapter: g, round: i + 1 };
  }
  return null;
}

// Topic-level numbers for headers and topic folders. "rounds" are micro
// topics; "chapters" are groups.
export function topicProgress(session, district) {
  const live = liveChapters(district);
  let roundsCleared = 0, roundsTotal = 0, stars = 0, chaptersDone = 0;
  live.forEach((g) => {
    const p = chapterProgress(session, g);
    roundsCleared += p.done; roundsTotal += p.total; stars += p.stars;
    if (p.complete) chaptersDone += 1;
  });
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

// ---------------------------------------------------------------------------
// Changing progress (each returns a NEW session)
// ---------------------------------------------------------------------------
function withMicro(session, microId, patch) {
  const base = microProgress(session, microId);
  return { ...session, micro: { ...session.micro, [microId]: { ...base, ...patch } } };
}

// Record a finished micro topic quiz, cleared or not.
//
// `dealtIds` are the questions the quiz dealt. They are marked seen so a replay
// deals the other ones first. Seen ids stay in memory only.
export function recordRound(session, microId, { passed, stars, dealtIds = [], bestStreak = 0 }) {
  const prev = microProgress(session, microId);
  const seen = new Set(prev.seen);
  dealtIds.forEach((id) => seen.add(id));
  const next = withMicro(session, microId, {
    cleared: prev.cleared || !!passed,
    stars: Math.max(prev.stars, stars || 0),
    attempts: prev.attempts + 1,
    seen
  });
  return { ...next, bestStreak: Math.max(session.bestStreak || 0, bestStreak) };
}

// The 1 to 10 rating was given or skipped. Only the fact is kept, never the number.
export function markRated(session, microId, when) {
  return withMicro(session, microId, when === "after" ? { ratedAfter: true } : { ratedBefore: true });
}

export function setLastTopic(session, districtId) {
  return session.lastTopic === districtId ? session : { ...session, lastTopic: districtId };
}

export function clearTutorial(session) {
  return { ...session, tutorialCleared: true };
}
