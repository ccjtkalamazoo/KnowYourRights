// Know Your Rights · CCJT
// engine.js : the game. Every play screen, plus the state machine that drives them.
//
// The whole game is one component (App) holding all the state, rendering one
// screen depending on `phase`:
//
//   start       the title screen
//   safety      the safety brief, always before anything is played
//   topics      pick any topic (map.js)
//   path        one topic's groups, as folders (district.js)
//   ratebefore  the 1 to 10 rating, before every quiz in a micro topic
//   loading     fetching a micro topic's questions
//   playing     a question is live, waiting for a pick
//   locking     answer locked, a short pause before the result
//   feedback    right or wrong, shown on the answers themselves
//   card        the two review cards, one screen each (cardIdx 0 and 1)
//   rateafter   the same rating again, after every quiz, passed or not
//   roundEnd    cleared, so close, or out of hearts (also the tutorial's end)
//   rointro / ropost / roend   the special topic's own screens
//
// ---------------------------------------------------------------------------
// THE ROUND RULES (December 2026)
// ---------------------------------------------------------------------------
// See rules.js. In short: 5 questions, 2 hearts, 4 right to clear, a $100 to
// $1 million ladder that climbs with right answers. No hints, no shop, no
// points, no bonus round.
//
// MICRO TOPICS (December 2026): a topic holds groups (folders; the code still
// calls a group `chapterMeta`), and a group holds micro topics. A quiz is one
// micro topic: 5 questions dealt from its own 8-question file. `roundNum` is
// the micro topic's place in its group, from 1, so `microMeta` below is
// chapterMeta.micro[roundNum - 1]. See docs/MICRO-TOPICS.md.
//
// What makes a round feel good, from looking at how other learning games do it:
//   * A right answer gets a chalk check drawn over it, a short chime, and the
//     money steps up. Streaks of 3 or more are called out.
//   * A wrong answer shows WHY it is wrong, right there, then the right answer.
//     A heart cracks. A soft low tap, never a buzzer.
//   * The end of a round shows a row of 5 squares and stars, and can be shared
//     as plain text with nothing personal in it.
//   * "So close" only appears when the score really was 3 of 5. Never faked.
//
// ---------------------------------------------------------------------------
// QUIET CHAPTERS
// ---------------------------------------------------------------------------
// Some chapters are about things people have lived through (domestic violence,
// abuse). A chapter or topic with "quiet": true in meta.json plays by the same
// rules, but with no money ladder, stars, streak callouts, chimes, shaking,
// music or exclamation points, no share button, and a care card with a way to
// step away at the end of every round.
//
// ---------------------------------------------------------------------------
// THE 1 TO 10 RATING
// ---------------------------------------------------------------------------
// Every quiz asks "how well do you understand this?" before it starts and
// again when it ends, passed or not (decided 8 December 2026: most people play
// a micro topic once, and someone who fails and tries again should be asked
// again). Either can be skipped. The numbers go out as self_rating events, and
// a skip goes out as skipped: true with no rating. The "after" event carries
// the "before" number from the same quiz, so every pair can be matched without
// tracking anyone across visits.
//
// ---------------------------------------------------------------------------
// TWO KINDS OF STATE, AND WHY THEY ARE SEPARATE
// ---------------------------------------------------------------------------
// `session` is progress (rounds cleared, stars, badges, questions seen). It is
// saved on the player's own device (state.js) and resetRound() never touches it. Everything else is one
// round, and resetRound() wipes all of it. The session shape and every function
// that changes it live in state.js.
//
// ---------------------------------------------------------------------------
// DATA
// ---------------------------------------------------------------------------
// Event names and fields are unchanged from before, so existing queries keep
// working. Rounds are recorded with mode "round" so they never mix with data
// from the old 15-question ladder ("chapter" / "ladder").

import { c, u, C, U, LOGO, useState, useEffect, useRef, injectStyles } from "./theme.js";
import { R } from "./copy.js";
import {
  ROUND_SIZE, HEARTS_PER_ROUND, PASS_MARK,
  prizeFor, playingFor, starsFor, fmtMoney,
  buildRoundDeck, buildDeck, buildTutorialDeck, shareText
} from "./rules.js";
import { Board, Chalk, Btn, IconBtn, Icons, SoundMenu, Hearts, IndexCard, Stars, ResultSquares, Modal, ChalkDust, stripBg } from "./ui.js";
import * as EV from "./events.js";
import { SfxEngine, MusicEngine } from "./audio.js";
import { TopicsScreen, PartnerHomeCard, PartnerLogo, Folder, SoonFolder, topicColor, papersFor, titleCase } from "./map.js";
import { TopicPathScreen } from "./district.js";
import { newSession, loadSession, saveSession, clearSaved, recordRound, clearTutorial, markRated, setLastTopic, chapterProgress, microProgress, liveChapters, nextRound, topicProgress, loadSoundPrefs, saveSoundPrefs } from "./state.js";
import { loadChapter, loadTutorial, loadSpecial, loadDistricts, loadGlossary } from "./content.js";
import { Glossed, buildGlossary } from "./glossary.js";
import { TourOverlay, TourBail, TourBailConfirm, injectTourStyles, activeStep } from "./tutorial.js";

// ---------------------------------------------------------------------------
// Special topic (resisting and obstructing)
// ---------------------------------------------------------------------------
// A standalone topic that doubles as a community survey. Everyone gets the
// same 15 questions in a shuffled order: no hearts, no ladder, and a required
// 1 to 10 self-rating before the first question and after the last.
//
// It opens two ways: the card on the topics screen, or the direct link
// knowyourrights.ccjtkalamazoo.org/ro, which redirects to ?play=ro and lands
// straight on the topic's first screen. That screen carries its own safety note
// and legal notice, since a link player never sees the safety brief.
const SPECIAL_TOPIC = "ro";
const linkedSpecial = () => {
  try {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("play") === SPECIAL_TOPIC ? SPECIAL_TOPIC : null;
  } catch { return null; }
};

// How long the game holds on a locked answer before the result, in ms. Short,
// because rounds are meant to feel quick.
const LOCK_PAUSE_MS = 900;

// Music is on (December 2026): full volume on the menus, about half for the
// whole of a round, and every sound effect dips it for a moment so the two do
// not compete (audio.js). Set this to false to ship with sound
// effects only; the sound button then becomes a plain on/off switch.
const MUSIC_ENABLED = true;
const CARD_COUNT = 2;
const LETTERS = ["A", "B", "C", "D"];

// ===========================================================================
// App : all game state lives here.
// ===========================================================================
export function App() {
  const [phase, setPhase] = useState(() => (linkedSpecial() ? "rointro" : "start"));
  const [session, setSession] = useState(loadSession);
  const [districts, setDistricts] = useState([]);
  const [safetySeen, setSafetySeen] = useState(false);
  const [afterSafety, setAfterSafety] = useState("topics");
  const [chapterRating, setChapterRating] = useState(null);
  // This quiz's before rating, sent again with the after rating.
  const [ratingBefore, setRatingBefore] = useState(null);
  const [district, setDistrict] = useState(null);
  const [chapterMeta, setChapterMeta] = useState(null);
  const [chapter, setChapter] = useState(null);
  const [roundNum, setRoundNum] = useState(1);
  const [loadError, setLoadError] = useState(null);

  // One round
  const [deck, setDeck] = useState([]);
  const [level, setLevel] = useState(0);
  const [selected, setSelected] = useState(null);
  const [results, setResults] = useState([]);
  const [correctCount, setCorrectCount] = useState(0);
  const [hearts, setHearts] = useState(HEARTS_PER_ROUND);
  const [streak, setStreak] = useState(0);
  const [roundBestStreak, setRoundBestStreak] = useState(0);
  const [lastRight, setLastRight] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const [outcome, setOutcome] = useState(null);
  const [shake, setShake] = useState(false);
  const [removedAnswers, setRemovedAnswers] = useState([]);
  const [retryNotice, setRetryNotice] = useState(false);

  // Modes
  const [isTutorial, setIsTutorial] = useState(false);
  const [tourIdx, setTourIdx] = useState(0);
  const [bailConfirm, setBailConfirm] = useState(false);
  const [isSpecial, setIsSpecial] = useState(false);
  const [specialEntry, setSpecialEntry] = useState(() => (linkedSpecial() ? "link" : null));
  const [ratingPre, setRatingPre] = useState(null);
  const [ratingPost, setRatingPost] = useState(null);
  const [roStep, setRoStep] = useState(0);
  const [roEndStep, setRoEndStep] = useState("score");
  const [picks, setPicks] = useState([]);

  // Chrome
  // Music and sound effects are switched separately, and remembered (state.js).
  const [soundPrefs, setSoundPrefs] = useState(loadSoundPrefs);
  const [homeConfirm, setHomeConfirm] = useState(false);
  const [logoConfirm, setLogoConfirm] = useState(false);

  const sfx = useRef(null);
  const music = useRef(null);
  const audioCtx = useRef(null);
  const lockTimer = useRef(null);
  const cardShownAt = useRef(0);
  if (sfx.current === null) sfx.current = new SfxEngine();
  if (music.current === null) music.current = new MusicEngine();
  if (!sfx.current.ducker) sfx.current.setDucker((depth, hold) => music.current.duck(depth, hold));
  if (!sfx.current.clock) sfx.current.setClock(() => music.current.grid());

  useEffect(() => {
    injectStyles();
    injectTourStyles();
    EV.beginSession({ soundOn: soundPrefs.effects || soundPrefs.music });
    return () => { if (lockTimer.current) clearTimeout(lockTimer.current); };
  }, []); // eslint-disable-line

  useEffect(() => {
    if (typeof window !== "undefined") window.scrollTo(0, 0);
  }, [phase, level, cardIdx, roStep, roEndStep]);

  // Progress is saved on this device after every change (state.js).
  useEffect(() => { saveSession(session); }, [session]);

  // The title screen shows a featured partner topic, so the topic list is
  // fetched up front. A failure here is silent: the topics screen retries.
  useEffect(() => {
    let alive = true;
    loadDistricts().then((list) => { if (alive) setDistricts(list); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  // Dotted words (glossary.js). Loaded once; until it arrives, text is plain.
  const [glossary, setGlossary] = useState(null);
  useEffect(() => {
    let alive = true;
    loadGlossary().then((raw) => { if (alive) setGlossary(buildGlossary(raw)); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    sfx.current.setMuted(!soundPrefs.effects);
    music.current.setMuted(!soundPrefs.music);
    saveSoundPrefs(soundPrefs);
  }, [soundPrefs]);

  // Special topic screen views, recorded as nav events so the data shows how
  // many people arrive, how far into the opening screens they get, and how many
  // read their answers at the end.
  useEffect(() => {
    if (phase === "rointro") EV.track("nav", { where: `ro_intro_${roStep + 1}`, entry: specialEntry || "map" });
    else if (phase === "ropost") EV.track("nav", { where: "ro_rating_after" });
    else if (phase === "roend") EV.track("nav", { where: `ro_${roEndStep}` });
  }, [phase, roStep, roEndStep]); // eslint-disable-line

  const currentQ = deck[level];
  // The micro topic being played (or about to be rated).
  const microMeta = chapterMeta && chapterMeta.micro ? chapterMeta.micro[roundNum - 1] || null : null;
  const isQuiet = !isTutorial && !isSpecial && !!((chapterMeta && chapterMeta.quiet) || (district && district.quiet));
  // The music fades out while a quiet chapter is being played, and comes back after.
  useEffect(() => {
    const playingQuiet = isQuiet && ["loading", "playing", "locking", "feedback", "card", "roundEnd", "rateafter"].includes(phase);
    music.current.setQuiet(playingQuiet);
    // About half volume for the whole round, full volume everywhere else.
    music.current.setRound(["loading", "playing", "locking", "feedback", "card", "roundEnd"].includes(phase));
  }, [isQuiet, phase]);

  // Per-question measurement (events.js). Reset each time a question is shown.
  // Tutorial answers are dictated by the tour, so they never enter the data.
  const qMeter = useRef({ exposure: 1, shownAt: 0, firstSelectAt: null, changes: 0 });
  useEffect(() => {
    if (phase !== "playing" || !currentQ) return;
    if (qMeter.current.q === currentQ) return; // a tutorial retry is the same showing
    const exposure = isTutorial ? 1 : EV.trackQuestionShown(currentQ, level);
    qMeter.current = { q: currentQ, exposure, shownAt: performance.now(), firstSelectAt: null, changes: 0 };
  }, [phase, level]); // eslint-disable-line

  // Each tutorial question carries its own tour script, so the step restarts.
  useEffect(() => { if (isTutorial) setTourIdx(0); }, [level, isTutorial]);

  const initAudio = () => {
    if (audioCtx.current === null) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx.current = new AC();
      } catch {}
    }
    if (audioCtx.current) {
      if (audioCtx.current.state === "suspended") { try { audioCtx.current.resume(); } catch {} }
      sfx.current.init(audioCtx.current);
      music.current.init(audioCtx.current);
      // The song plays the whole time, from the first tap on (when enabled).
      if (MUSIC_ENABLED) music.current.start();
    }
  };

  // Wipes ONE ROUND. Never touches `session`, `district` or the chapter: those
  // are progress and navigation.
  const resetRound = () => {
    if (lockTimer.current) { clearTimeout(lockTimer.current); lockTimer.current = null; }
    setDeck([]); setLevel(0); setSelected(null); setResults([]);
    setCorrectCount(0); setHearts(HEARTS_PER_ROUND); setStreak(0); setRoundBestStreak(0);
    setLastRight(false); setCardIdx(0); setOutcome(null); setShake(false);
    setRemovedAnswers([]); setRetryNotice(false);
    setIsTutorial(false); setTourIdx(0); setBailConfirm(false);
    setIsSpecial(false); setPicks([]); setHomeConfirm(false);
    qMeter.current = { exposure: 1, shownAt: 0, firstSelectAt: null, changes: 0 };
  };

  const roundMode = () => (isSpecial ? "special" : isTutorial ? "tutorial" : "round");
  const inRound = () => ["playing", "locking", "feedback", "card"].includes(phase);

  // Ending whatever is running. Every way out of a round goes through here, so
  // an abandoned round is reported exactly once.
  const endRunIfPlaying = () => {
    if (inRound()) {
      EV.trackRunEnd("abandoned", { level, mode: roundMode(), round: roundNum, correct: correctCount, wrong: results.filter((r) => r === false).length });
      EV.flush();
    }
  };

  const goTopics = () => {
    initAudio(); sfx.current.click();
    endRunIfPlaying();
    EV.trackNav("topics"); resetRound(); setPhase("topics");
  };

  const goPath = () => {
    if (!district) return goTopics();
    initAudio(); sfx.current.click();
    endRunIfPlaying();
    EV.trackNav("path"); resetRound(); setPhase("path");
  };

  const openDistrict = (d) => {
    initAudio(); sfx.current.click();
    setDistrict(d);
    EV.trackNav("path");
    setPhase("path");
  };

  // The partner card on the title screen. The safety brief still comes first.
  const openFromHome = (d) => {
    initAudio(); sfx.current.click();
    setDistrict(d);
    if (safetySeen) { EV.trackNav("path"); setPhase("path"); return; }
    setAfterSafety("path");
    EV.trackNav("safety"); setPhase("safety");
  };

  const leaveSafety = () => {
    setSafetySeen(true);
    if (afterSafety === "path" && district) { initAudio(); sfx.current.click(); EV.trackNav("path"); setPhase("path"); }
    else goTopics();
  };

  // "Start over" on the topics screen. Only this device's saved copy is wiped.
  const startOver = () => {
    sfx.current.click();
    clearSaved();
    setSession(newSession());
    EV.track("nav", { where: "start_over" });
  };

  const goStart = () => {
   
    endRunIfPlaying();
    try {
      if (typeof window !== "undefined" && window.location.search) {
        window.history.replaceState(null, "", window.location.pathname);
      }
    } catch {}
    EV.trackNav("home");
    resetRound(); setChapter(null); setPhase("start");
  };

  // -------------------------------------------------------------------------
  // Starting a round
  // -------------------------------------------------------------------------
  // Deals 5 of the micro topic's questions, ones not seen yet first. Every
  // quiz goes to the rating first (see THE 1 TO 10 RATING at the top).
  const startRound = (d, chMeta, round) => {
    const m = chMeta && chMeta.micro ? chMeta.micro[round - 1] : null;
    if (!m || !m.live) return;
    initAudio(); sfx.current.click();
    endRunIfPlaying();
    resetRound();
    setDistrict(d); setChapterMeta(chMeta); setRoundNum(round);
    setChapterRating(null);
    setRatingBefore(null);
    EV.track("nav", { where: "chapter_rating_before", chapterId: m.id, groupId: chMeta.id });
    setPhase("ratebefore");
  };

  const sendRating = (when, skip) => {
    const rating = skip ? null : chapterRating;
    EV.track("self_rating", {
      topicId: district.id, chapterId: microMeta.id, groupId: chapterMeta.id, when,
      rating, skipped: !!skip,
      // The after rating carries this quiz's before rating and result, so the
      // pair is complete in one row.
      ...(when === "after" ? { before: ratingBefore, passed: !!(outcome && outcome.passed) } : {})
    });
    if (when === "before") setRatingBefore(rating);
    setSession((s) => markRated(s, microMeta.id, when));
  };

  const submitRatingBefore = (skip) => {
    if ((!skip && chapterRating == null) || !district || !microMeta) return;
    sendRating("before", skip);
    beginRound(district, chapterMeta, roundNum);
  };

  const submitRatingAfter = (skip) => {
    if ((!skip && chapterRating == null) || !district || !microMeta) return;
    sfx.current.click();
    sendRating("after", skip);
    EV.flush();
    setPhase("roundEnd");
    const passed = !!(outcome && outcome.passed);
    if (!isQuiet) setTimeout(() => (!passed ? sfx.current.outOfHearts() : outcome.chapterDone ? sfx.current.chapterDone() : sfx.current.win()), 250);
  };

  const beginRound = async (d, chMeta, round) => {
    const m = chMeta.micro[round - 1];
    initAudio(); sfx.current.click();
    endRunIfPlaying();
    resetRound();
    setLoadError(null);
    setDistrict(d); setChapterMeta(chMeta); setRoundNum(round);
    setSession((s) => setLastTopic(s, d.id));
    setPhase("loading");
    try {
      const ch = await loadChapter(d.id, m);
      const prog = microProgress(session, m.id);
      const dealt = buildRoundDeck(ch, prog.seen, ROUND_SIZE);
      setChapter(ch);
      setDeck(dealt);
      EV.trackModeStart("round", dealt, {
        chapterId: ch.id, groupId: chMeta.id, districtId: d.id, round, attempt: prog.attempts + 1,
        deckSize: dealt.length, lives: HEARTS_PER_ROUND
      });
      EV.trackNav("round_start");
      setPhase("playing");
    } catch (err) {
      setLoadError(err.message || String(err));
      setPhase("loaderror");
    }
  };

  // -------------------------------------------------------------------------
  // The tutorial: one guided round on the real screens with the real handlers.
  // -------------------------------------------------------------------------
  const startTutorial = async () => {
    initAudio(); sfx.current.click();
   
    endRunIfPlaying();
    resetRound();
    setLoadError(null);
    setPhase("loading");
    try {
      const pool = await loadTutorial();
      const dealt = buildTutorialDeck(pool);
      setChapter(pool);
      setDeck(dealt);
      setIsTutorial(true);
      setTourIdx(0);
      EV.trackModeStart("tutorial", dealt, { deckSize: dealt.length, lives: HEARTS_PER_ROUND });
      setPhase("playing");
    } catch (err) {
      setLoadError(err.message || String(err));
      setPhase("loaderror");
    }
  };

  const askBailTutorial = () => { sfx.current.modalOpen(); setBailConfirm(true); };
  const cancelBailTutorial = () => { sfx.current.click(); setBailConfirm(false); };
  const bailTutorial = () => {
    setBailConfirm(false);
    EV.trackTutorialStep("skipped", { level, atStep: tourIdx });
    EV.trackRunEnd("abandoned", { level, mode: "tutorial" });
    EV.flush();
    sfx.current.click();
    resetRound();
    EV.trackNav("topics");
    setPhase("topics");
  };

  // -------------------------------------------------------------------------
  // The special topic
  // -------------------------------------------------------------------------
  const openSpecial = () => {
    initAudio(); sfx.current.click();
    setSpecialEntry("map");
    setRatingPre(null); setRatingPost(null);
    setRoStep(0);
    setPhase("rointro");
  };

  // Every question in the topic is dealt, in a fresh random order. The dealt
  // order is recorded in deck_dealt, which is what lets the data show how
  // answers change across related questions.
  const startSpecial = async () => {
    if (ratingPre == null) return;
    initAudio(); sfx.current.click();
    resetRound();
    setChapter(null);
    setLoadError(null);
    setRatingPost(null);
    setPhase("loading");
    try {
      const pool = await loadSpecial(SPECIAL_TOPIC);
      const dealt = buildDeck(pool, pool.questions.length);
      setChapter(pool);
      setDeck(dealt);
      setIsSpecial(true);
      EV.trackModeStart("special", dealt, {
        topicId: pool.topicId, chapterId: pool.id, deckSize: dealt.length,
        lives: 0, entry: specialEntry || "map"
      });
      EV.track("self_rating", { topicId: pool.topicId, when: "before", rating: ratingPre });
      EV.trackNav("round_start");
      setPhase("playing");
    } catch (err) {
      setLoadError(err.message || String(err));
      setPhase("loaderror");
    }
  };

  const finishSpecial = () => {
    if (ratingPost == null) return;
    sfx.current.click();
    EV.track("self_rating", {
      topicId: SPECIAL_TOPIC, when: "after", rating: ratingPost,
      correct: correctCount, deckSize: deck.length
    });
    EV.flush();
    setRoEndStep("score");
    setPhase("roend");
    setTimeout(() => sfx.current.win(), 200);
  };

  // Shared devices: reloading the page is what starts a genuinely new session,
  // so that is all this does, after getting the data out.
  const newPlayer = () => {
    sfx.current.click();
    EV.track("nav", { where: "ro_new_player" });
    EV.flush(true);
    try { window.location.href = window.location.pathname + "?play=" + SPECIAL_TOPIC; } catch {}
  };

  const exitSpecial = () => {
    initAudio(); sfx.current.click();
    goStart();
  };

  const backFromSpecial = () => {
    if (specialEntry === "map") goTopics();
    else exitSpecial();
  };

  // -------------------------------------------------------------------------
  // Answering
  // -------------------------------------------------------------------------
  const onSelect = (idx) => {
    if (phase !== "playing") return;
    if (removedAnswers.includes(idx)) return;
    sfx.current.select();
    setRetryNotice(false);
    const m = qMeter.current;
    if (m.firstSelectAt === null) m.firstSelectAt = performance.now();
    else if (idx !== selected) m.changes += 1;
    setSelected(idx);
  };

  const onLockIn = () => {
    if (phase !== "playing" || selected === null || !currentQ) return;
    const wasRight = selected === currentQ.correct;
    if (!isTutorial) {
      const m = qMeter.current;
      EV.trackAnswer(currentQ, {
        // Display index, NOT authored. optionIds is already permuted into
        // display order by shuffleOptions, so events.js indexes it directly.
        displayIndex: selected,
        correct: wasRight,
        exposure: m.exposure,
        msToFirstSelect: m.firstSelectAt === null ? null : Math.round(m.firstSelectAt - m.shownAt),
        msToLock: Math.round(performance.now() - m.shownAt),
        selectionChanges: m.changes,
        lifelinesUsed: [],
        removedDisplayIndices: []
      });
    }
    sfx.current.lockIn(1);
    if (isSpecial) setPicks((p) => { const copy = p.slice(); copy[level] = selected; return copy; });
    setPhase("locking");
    lockTimer.current = setTimeout(() => {
      lockTimer.current = null;
      if (wasRight) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        setRoundBestStreak((b) => Math.max(b, nextStreak));
        setCorrectCount((v) => v + 1);
        setResults((r) => { const copy = r.slice(); copy[level] = true; return copy; });
        setLastRight(true);
        if (!isQuiet) sfx.current.correct(nextStreak);
        setPhase("feedback");
      } else if (isTutorial && currentQ.retryOnWrong) {
        // Tutorial retry: the pick is crossed off and they go again. No heart,
        // no result screen, no answer given away.
        setRemovedAnswers((prev) => (prev.includes(selected) ? prev : [...prev, selected]));
        setSelected(null);
        setRetryNotice(true);
        setShake(true); setTimeout(() => setShake(false), 460);
        sfx.current.wrong();
        setPhase("playing");
      } else {
        if (!isSpecial) setHearts((h) => h - 1);
        setStreak(0);
        setResults((r) => { const copy = r.slice(); copy[level] = false; return copy; });
        setLastRight(false);
        if (!isQuiet) {
          setShake(true); setTimeout(() => setShake(false), 460);
          // A gentle "uh-oh", never a buzzer.
          sfx.current.wrong();
        }
        setPhase("feedback");
      }
    }, LOCK_PAUSE_MS);
  };

  // -------------------------------------------------------------------------
  // The two review cards
  // -------------------------------------------------------------------------
  const emitCard = (idx) => {
    if (isTutorial || !currentQ) return;
    EV.trackReviewCard(currentQ, idx, {
      dwellMs: Math.round(performance.now() - cardShownAt.current),
      redeemed: false, skipped: false, correct: lastRight
    });
  };

  const seeWhy = () => {
    sfx.current.cardFlip();
    cardShownAt.current = performance.now();
    setCardIdx(0);
    setPhase("card");
  };

  const nextCard = () => {
    emitCard(0);
    sfx.current.cardFlip();
    cardShownAt.current = performance.now();
    setCardIdx(1);
  };

  const prevCard = () => {
    sfx.current.cardRevisit();
    cardShownAt.current = performance.now();
    setCardIdx(0);
  };

  const roundOver = () => !isSpecial && !isTutorial && (hearts <= 0 || level + 1 >= deck.length);
  const lastCardLabel = () =>
    (isSpecial || isTutorial) ? (level + 1 >= deck.length ? R.cards.seeResult : R.cards.nextQuestion)
      : roundOver() ? R.cards.seeResult : R.cards.nextQuestion;

  // After the last card: the next question, or the end of the round.
  const afterCards = () => {
    emitCard(1);
    sfx.current.click();
    const next = level + 1;

    if (isSpecial && next >= deck.length) {
     
      EV.trackRunEnd("finished", { level, mode: "special", correct: correctCount, wrong: deck.length - correctCount });
      EV.flush();
      setPhase("ropost");
      return;
    }

    if (isTutorial && next >= deck.length) {
     
      EV.trackTutorialStep("completed", { level, correct: correctCount });
      EV.trackRunEnd("tutorial_done", { level, mode: "tutorial", correct: correctCount, wrong: results.filter((r) => r === false).length });
      EV.flush();
      setSession((s) => clearTutorial(s));
      setOutcome({ tutorial: true, passed: correctCount >= PASS_MARK, stars: starsFor(correctCount, correctCount >= PASS_MARK) });
      setPhase("roundEnd");
      setTimeout(() => sfx.current.win(), 250);
      return;
    }

    if (roundOver()) return finishRound();

    setLevel(next);
    setSelected(null); setCardIdx(0); setRemovedAnswers([]); setRetryNotice(false);
    setPhase("playing");
  };

  const finishRound = () => {
   
    const wrong = results.filter((r) => r === false).length;
    const passed = correctCount >= PASS_MARK;
    const stars = starsFor(correctCount, passed);
    const before = microProgress(session, microMeta.id);
    const gp = chapterProgress(session, chapterMeta);
    const firstClear = passed && !before.cleared;
    // The whole group is done now: this was its last live micro topic.
    const chapterDoneNow = firstClear && gp.done === gp.total - 1;
    // In a case-order topic, the first clear in a group opens the next one.
    let opened = null;
    if (firstClear && gp.done === 0 && district && district.order !== "any" && !chapterMeta.anytime) {
      const chain = liveChapters(district).filter((g) => !g.anytime);
      const i = chain.findIndex((g) => g.id === chapterMeta.id);
      if (i >= 0 && chain[i + 1]) opened = chain[i + 1];
    }
    setSession((s) => recordRound(s, microMeta.id, {
      passed, stars,
      dealtIds: deck.map((q) => q.id || q.q),
      bestStreak: roundBestStreak
    }));
    EV.trackRunEnd(passed ? "passed" : "failed", {
      level, mode: "round", round: roundNum, chapterId: microMeta.id, groupId: chapterMeta.id,
      correct: correctCount, wrong, stars
    });
    EV.flush();
    setOutcome({
      passed, stars, wrong,
      soClose: !passed && correctCount === PASS_MARK - 1 && results.length >= ROUND_SIZE,
      chapterDone: chapterDoneNow,
      moreSoon: chapterMeta.micro.some((m) => !m.live),
      opened: opened ? titleCase(opened.name) : null
    });
    // Every quiz ends with the rating again, passed or not. The result sound
    // plays after it, on the way to the results screen.
    setChapterRating(null);
    EV.track("nav", { where: "chapter_rating_after", chapterId: microMeta.id, groupId: chapterMeta.id });
    setPhase("rateafter");
  };

  // -------------------------------------------------------------------------
  // The end of a round
  // -------------------------------------------------------------------------
  const playNext = () => {
    const n = nextRound(session, district);
    if (!n) return goPath();
    startRound(district, n.chapter, n.round);
  };
  const tryAgain = () => startRound(district, chapterMeta, roundNum);

  const share = async () => {
    const text = shareText({
      topicName: district ? titleCase(district.name) : "",
      microName: microMeta ? microMeta.name : "", results, right: correctCount, size: ROUND_SIZE
    });
    EV.track("share", { mode: "round", chapterId: microMeta && microMeta.id, round: roundNum, correct: correctCount });
    try {
      if (typeof navigator !== "undefined" && navigator.share && window.matchMedia && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ text });
        return "shared";
      }
      await navigator.clipboard.writeText(text);
      return "copied";
    } catch (e) {
      if (e && e.name === "AbortError") return "cancelled";
      return "failed";
    }
  };

  // -------------------------------------------------------------------------
  // Leaving
  // -------------------------------------------------------------------------
  const askHome = () => { sfx.current.modalOpen(); setHomeConfirm(true); };
  const cancelHome = () => { sfx.current.click(); setHomeConfirm(false); };
  const confirmHome = () => {
    setHomeConfirm(false);
    if (isSpecial) exitSpecial();
    else if (isTutorial) bailTutorial();
    else goPath();
  };

  const askLogo = () => { sfx.current.modalOpen(); setLogoConfirm(true); };
  const cancelLogo = () => { sfx.current.click(); setLogoConfirm(false); };
  const confirmLogo = () => {
    sfx.current.click();
    setLogoConfirm(false);
    try { window.open(LOGO.url, "_blank", "noopener,noreferrer"); } catch {}
  };

  // -------------------------------------------------------------------------
  // The tutorial layer
  // -------------------------------------------------------------------------
  const tourPhase = !isTutorial ? null
    : homeConfirm || bailConfirm ? null
    : phase === "playing" ? "playing"
    : phase === "feedback" ? "feedback"
    : phase === "card" ? (cardIdx === 0 ? "card1" : "card2")
    : phase === "roundEnd" ? "end"
    : null;
  const tourScript = (isTutorial && currentQ && currentQ.tour) || [];
  const tourStep = isTutorial ? activeStep(tourScript, tourIdx, tourPhase) : null;
  const tourAdvance = () => {
    const s = tourScript[tourIdx];
    if (s) EV.trackTutorialStep(s.id, { level, action: s.action, target: s.target });
    setTourIdx((i) => i + 1);
  };
  const tourCanBack = isTutorial && tourIdx > 0
    && !!tourScript[tourIdx] && !!tourScript[tourIdx - 1]
    && tourScript[tourIdx - 1].phase === tourScript[tourIdx].phase;
  const tourBack = () => { if (tourCanBack) setTourIdx((i) => Math.max(0, i - 1)); };

  const tutorialLayer = !isTutorial ? [] : [
    phase !== "roundEnd" && c.jsx(TourBail, { onSkip: askBailTutorial, label: R.tutorial.bailLabel }, "tour-bail"),
    bailConfirm && c.jsx(TourBailConfirm, {
      onConfirm: bailTutorial, onCancel: cancelBailTutorial,
      title: R.tutorial.bailConfirmTitle, body: R.tutorial.bailConfirmBody,
      confirmLabel: R.tutorial.bailConfirmPrimary, cancelLabel: R.tutorial.bailConfirmSecondary
    }, "tour-bail-confirm"),
    c.jsx(TourOverlay, {
      step: tourStep,
      stepNumber: Math.min(tourIdx + 1, tourScript.length),
      stepTotal: tourScript.length,
      onAdvance: tourAdvance, onBack: tourBack, canBack: tourCanBack
    }, "tour-overlay")
  ];

  // -------------------------------------------------------------------------
  // Screens
  // -------------------------------------------------------------------------
  const soundProps = {
    musicOn: MUSIC_ENABLED && soundPrefs.music, effectsOn: soundPrefs.effects, labels: R.sound,
    onMusic: MUSIC_ENABLED ? () => { initAudio(); setSoundPrefs((p) => ({ ...p, music: !p.music })); } : null,
    onEffects: () => { initAudio(); setSoundPrefs((p) => ({ ...p, effects: !p.effects })); }
  };
  const soundBtn = c.jsx(SoundMenu, soundProps);
  const soundBtnSmall = c.jsx(SoundMenu, { ...soundProps, compact: true });

  // Wide screens (title, topics, chapters, questions) use the whole board on a
  // laptop. Everything else stays in a narrow, readable column.
  // The sound button is on every screen: in a slim strip at the top, or in the
  // top bar during a round (opts.noStrip), where it sits next to the hearts.
  const page = (children, opts = {}) => c.jsxs(Board, {
    onLogoClick: askLogo, shake: opts.shake,
    children: [
      !opts.noStrip && c.jsx("div", { className: "kyr-strip", children: soundBtn }, "strip"),
      c.jsx("div", { className: opts.wide ? "kyr-wide" : "kyr-narrow", children }, "screen"),
      logoConfirm && c.jsx(Modal, { title: R.logoConfirm.title, body: R.logoConfirm.body, primaryLabel: R.logoConfirm.goLabel, secondaryLabel: R.logoConfirm.stayLabel, onPrimary: confirmLogo, onSecondary: cancelLogo }),
      homeConfirm && c.jsx(Modal, { title: R.homeConfirm.title, body: R.homeConfirm.body, primaryLabel: R.homeConfirm.leaveLabel, secondaryLabel: R.homeConfirm.stayLabel, danger: true, onPrimary: confirmHome, onSecondary: cancelHome }),
      ...(opts.tour ? tutorialLayer : [])
    ]
  });

  if (phase === "loading")
    return page(c.jsx("div", { style: { flex: 1, display: "flex", alignItems: "center", justifyContent: "center", minHeight: "50vh" }, children: c.jsx(Chalk, { size: 28, color: u.chalkDim, children: R.loading }) }));

  if (phase === "loaderror")
    return page(c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 14, paddingTop: 40 }, children: [
      c.jsx(Chalk, { as: "h1", size: 34, color: u.chalkPink, children: R.loadErrorTitle }),
      c.jsx("p", { style: { margin: 0, fontSize: 16, color: u.chalkDim }, children: R.loadErrorBody }),
      loadError && c.jsx("p", { style: { margin: 0, fontSize: 13, color: u.chalkFaint }, children: loadError }),
      c.jsx(Btn, { onClick: district ? goPath : goTopics, children: R.backLabel })
    ] }));

  if (phase === "start")
    return page(c.jsx(StartScreen, {
      session, districts,
      partner: districts.find((d) => d.live && d.partner),
      onPartner: openFromHome,
      onTopic: openFromHome,
      onPlay: () => {
        initAudio(); sfx.current.click();
        if (safetySeen) return goTopics();
        setAfterSafety("topics"); EV.trackNav("safety"); setPhase("safety");
      }
    }), { wide: true });

  if (phase === "safety")
    return page(c.jsx(SafetyScreen, {
      onTutorial: () => { setSafetySeen(true); startTutorial(); },
      onSkip: leaveSafety,
      skipLabel: afterSafety === "path" && district ? R.safety.skipToTopic(titleCase(district.name)) : R.safety.skipLabel,
      onBack: () => { sfx.current.click(); setPhase("start"); }
    }));

  if (phase === "ratebefore" || phase === "rateafter") {
    const after = phase === "rateafter";
    const quietHere = !!((chapterMeta && chapterMeta.quiet) || (district && district.quiet));
    return page(c.jsx(ChapterRatingScreen, {
      after, quiet: quietHere, passed: !!(outcome && outcome.passed),
      microName: microMeta ? microMeta.name : "",
      groupName: chapterMeta ? titleCase(chapterMeta.name) : "",
      rating: chapterRating,
      onRate: (n) => { sfx.current.select(); setChapterRating(n); },
      onDone: () => (after ? submitRatingAfter(false) : submitRatingBefore(false)),
      onSkip: () => { sfx.current.click(); if (after) submitRatingAfter(true); else submitRatingBefore(true); },
      onBack: after ? null : goPath
    }));
  }

  if (phase === "topics")
    return page(c.jsxs(c.Fragment, { children: [
      c.jsxs("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }, children: [
        c.jsx(IconBtn, { label: R.backLabel, onClick: () => { sfx.current.click(); goStart(); }, style: { marginLeft: -10 }, children: Icons.back() }),
        soundBtn
      ] }),
      c.jsx(TopicsScreen, {
        session, onOpenDistrict: openDistrict, onPlaySpecial: openSpecial, onPlayTutorial: startTutorial,
        onContinue: (d, ch, round) => startRound(d, ch, round), onStartOver: startOver,
        onDistricts: setDistricts
      })
    ] }), { wide: true, noStrip: true });

  if (phase === "path")
    return page(district
      ? c.jsx(TopicPathScreen, { district, session, onBack: goTopics, onPlayRound: (ch, round) => startRound(district, ch, round) })
      : c.jsx(TopicsScreen, { session, onOpenDistrict: openDistrict, onPlaySpecial: openSpecial, onPlayTutorial: startTutorial, onContinue: (d, ch, round) => startRound(d, ch, round), onStartOver: startOver, onDistricts: setDistricts }), { wide: true });

  if (phase === "rointro")
    return page(c.jsx(RoIntroScreen, {
      step: roStep, rating: ratingPre,
      onRate: (n) => { sfx.current.select(); setRatingPre(n); },
      onNext: () => { initAudio(); sfx.current.click(); setRoStep((n) => Math.min(3, n + 1)); },
      onBack: () => { sfx.current.click(); if (roStep > 0) setRoStep(roStep - 1); else backFromSpecial(); },
      onStart: startSpecial
    }));

  if (phase === "ropost")
    return page(c.jsx(RoPostScreen, { rating: ratingPost, onRate: (n) => { sfx.current.select(); setRatingPost(n); }, onDone: finishSpecial }));

  if (phase === "roend")
    return page(roEndStep === "review"
      ? c.jsx(RoReviewScreen, {
          deck, picks,
          onOpen: (q) => EV.track("nav", { where: "ro_review_open", qid: EV.questionId(q) }),
          onDone: () => { sfx.current.click(); setRoEndStep("done"); }
        })
      : roEndStep === "done"
        ? c.jsx(RoDoneScreen, { onExplore: exitSpecial, onNewPlayer: newPlayer })
        : c.jsx(RoScoreScreen, {
            correct: correctCount, total: deck.length, before: ratingPre, after: ratingPost,
            onReview: () => { sfx.current.click(); setRoEndStep("review"); }
          }));

  if (phase === "roundEnd" && outcome) {
    return page(c.jsx(RoundEndScreen, {
      outcome, results, correct: correctCount, isTutorial, quiet: isQuiet,
      partner: !isTutorial && district && district.partner ? district.partner : null,
      onBreak: goTopics,
      where: isTutorial ? null : R.end.where(district ? titleCase(district.name) : "", microMeta ? microMeta.name : ""),
      topicName: district ? titleCase(district.name) : "",
      groupName: chapterMeta ? titleCase(chapterMeta.name) : "",
      topicDone: !isTutorial && district && !nextRound(session, district),
      onNext: playNext, onRetry: tryAgain, onBack: isTutorial ? goTopics : goPath, onShare: share,
      onTutorialDone: () => { sfx.current.click(); resetRound(); EV.trackNav("topics"); setPhase("topics"); }
    }), { tour: true });
  }

  if (!currentQ) return page(c.jsx("div", {}));

  const topBar = (showCrack) => c.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: 44 }, children: [
    c.jsx(IconBtn, { label: R.question.quitLabel, onClick: askHome, style: { marginLeft: -10 }, children: Icons.close() }),
    isSpecial
      ? c.jsx(Chalk, { size: 23, color: u.chalkDim, "data-tour": "progress", children: `${level + 1} of ${deck.length}` })
      : isQuiet ? c.jsx("span", {})
      : c.jsx(MoneyLabel, { phase, correct: correctCount, lastRight }),
    c.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 6 }, children: [
      !isSpecial && c.jsx(Hearts, { count: hearts, max: HEARTS_PER_ROUND, crackIndex: showCrack ? hearts : -1, "data-tour": "hearts" }),
      soundBtnSmall
    ] })
  ] });

  // Dotted words are off in special topics (the R&O study stays as it was).
  // Opening a meaning is recorded, except in the tutorial, where the tour
  // tells the player to tap one.
  const gloss = isSpecial ? null : glossary;
  const onDefine = (where) => (word) => {
    if (isTutorial || !currentQ) return;
    EV.track("definition", { word, where, qid: EV.questionId(currentQ), level });
  };

  if (phase === "card")
    return page(c.jsx(CardScreen, {
      question: currentQ, cardIdx, topBar: topBar(false),
      onNext: nextCard, onPrev: prevCard, onDone: afterCards, doneLabel: lastCardLabel(),
      isSpecial, gloss, onDefine: onDefine("card")
    }), { tour: true, noStrip: true });

  if (phase === "feedback")
    return page(c.jsx(FeedbackScreen, {
      question: currentQ, selected, right: lastRight, streak, hearts, isSpecial, quiet: isQuiet,
      topBar: topBar(!lastRight), onSeeWhy: seeWhy, gloss, onDefine: onDefine("feedback")
    }), { tour: true, shake, wide: true, noStrip: true });

  // playing or locking
  return page(c.jsx(QuestionScreen, {
    question: currentQ, level, size: deck.length, results, selected, phase, isSpecial,
    removedAnswers, retryNotice, topBar: topBar(false),
    onSelect, onLockIn, gloss, onDefine: onDefine("question")
  }), { tour: true, shake, wide: true, noStrip: true });
}

// ===========================================================================
// Small pieces
// ===========================================================================

// The money in the top bar. While a question is live it shows what this
// question is worth; after a right answer it shows the new total, ticking up.
function MoneyLabel({ phase, correct, lastRight }) {
  const after = phase === "feedback" || phase === "card";
  const amount = after ? prizeFor(correct) : playingFor(correct);
  const up = after && lastRight && phase === "feedback";
  return c.jsxs("span", {
    "data-tour": "money",
    "aria-label": after ? `You have ${fmtMoney(amount)}` : `Playing for ${fmtMoney(amount)}`,
    style: { display: "inline-flex", alignItems: "baseline", gap: 6, fontFamily: C.chalk, fontWeight: 600, color: u.chalkYellow },
    children: [
      !after && c.jsx("span", { style: { fontSize: 15, color: u.chalkDim }, children: R.question.playingFor }),
      c.jsx("span", { key: amount, style: { fontSize: 22, display: "inline-block", animation: up ? "kyr-tick 0.5s ease-out" : "none" }, children: fmtMoney(amount) }),
      up && c.jsx("span", { style: { fontSize: 20, color: u.chalkGreen }, children: "↑" })
    ]
  });
}

// The chalk tally under the top bar: "Question 3 of 5" and a mark per answer.
function Progress({ level, size, results }) {
  return c.jsxs("div", { "data-tour": "progress", style: { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }, children: [
    c.jsx(Chalk, { size: 22, color: u.chalkDim, children: R.question.of(level + 1, size) }),
    c.jsx("span", {
      "aria-hidden": true,
      style: { fontFamily: C.chalk, fontSize: 22, letterSpacing: 2 },
      children: Array.from({ length: size }, (_, i) => c.jsx("span", {
        key: i,
        style: { color: results[i] === true ? u.chalkGreen : results[i] === false ? u.chalkPink : u.chalkGhost },
        children: results[i] === true ? "✓" : results[i] === false ? "✗" : "_"
      }))
    })
  ] });
}

// A chalk check that draws itself.
function DrawnCheck({ size = 46, color = u.penGreen }) {
  return c.jsx("svg", {
    width: size, height: size, viewBox: "0 0 24 24", fill: "none", "aria-hidden": true,
    children: c.jsx("path", { d: "M4 12.5l5 5L20 6", stroke: color, strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round", style: { strokeDasharray: 40, animation: "kyr-draw 0.45s ease-out both" } })
  });
}

const answerBase = {
  boxSizing: "border-box", width: "100%", minHeight: 56, padding: "12px 14px 12px 34px",
  display: "flex", alignItems: "center", gap: 12, textAlign: "left",
  border: "none", borderRadius: 0, fontFamily: C.body, fontSize: 17, lineHeight: 1.35, color: u.ink
};

// ===========================================================================
// Title and safety
// ===========================================================================
// The title, one line, a big PLAY, and a row of topics so people can see
// what is inside. A featured partner topic, if there is one, sits under PLAY:
// that spot is part of what a partner pays for. On phones the topics row
// swipes sideways; on a laptop it sits along the bottom of the board.
function StartScreen({ onPlay, partner, onPartner, districts = [], session, onTopic }) {
  const S = R.start;
  const regular = districts.filter((d) => !d.partner);
  const shelf = [...regular.filter((d) => d.live), ...regular.filter((d) => !d.live)].slice(0, 5);
  return c.jsxs("div", { className: "kyr-home", style: { animation: "kyr-fade-in 0.35s ease-out" }, children: [
    c.jsxs("div", { className: "kyr-home-top", children: [
      c.jsxs("div", { className: "kyr-home-title", children: [
        c.jsx(Chalk, { as: "h1", size: 68, style: { lineHeight: 0.98 }, children: "Know Your Rights" }),
        c.jsx("div", { "aria-hidden": true, style: { height: 4, width: "80%", borderRadius: 2, background: u.chalkYellow, transform: "rotate(-1deg)" } }),
        c.jsx("p", { style: { margin: 0, fontSize: 20, lineHeight: 1.4, fontWeight: 700, color: u.chalkDim }, children: S.tagline })
      ] }),
      c.jsxs("div", { className: "kyr-home-play", children: [
        c.jsx(Btn, { className: "kyr-btn kyr-big", onClick: onPlay, style: { minHeight: 64, fontSize: 22 }, children: S.playLabel }),
        partner && c.jsx(PartnerHomeCard, { district: partner, onOpen: () => onPartner(partner) })
      ] })
    ] }),
    shelf.length > 0 && c.jsxs("section", { "aria-label": S.topicsLabel, className: "kyr-home-shelf", style: { display: "flex", flexDirection: "column", gap: 4 }, children: [
      c.jsxs("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }, children: [
        c.jsx(Chalk, { as: "h2", size: 30, color: u.chalkDim, children: S.topicsLabel }),
        c.jsx("button", { type: "button", className: "kyr-btn kyr-link", onClick: onPlay, style: { background: "transparent", border: "none", color: u.chalkDim, fontFamily: C.body, fontSize: 15, fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer", minHeight: 44, padding: "0 4px" }, children: S.allTopics })
      ] }),
      c.jsx("div", { className: "kyr-shelf", children: shelf.map((d, i) => {
        const name = titleCase(d.name);
        if (!d.live) return c.jsx(SoonFolder, { title: name }, d.id);
        const p = topicProgress(session, d);
        return c.jsx(Folder, {
          key: d.id, color: topicColor(d, i), title: name,
          papers: papersFor(p.roundsCleared, p.roundsTotal),
          onClick: () => onTopic(d),
          ariaLabel: `${name}. ${R.topics.chaptersDone(p.roundsCleared, p.roundsTotal)}`,
          footer: c.jsx("span", { style: { fontSize: 12, fontWeight: 800, color: u.inkDim }, children: R.topics.chaptersDone(p.roundsCleared, p.roundsTotal) })
        });
      }) })
    ] })
  ] });
}

function SafetyScreen({ onTutorial, onSkip, onBack, skipLabel }) {
  const S = R.safety;
  return c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 18, animation: "kyr-fade-in 0.35s ease-out" }, children: [
    c.jsx(IconBtn, { label: R.backLabel, onClick: onBack, style: { marginLeft: -10 }, children: Icons.back() }),
    c.jsx(IndexCard, { tone: "white", label: R.cards.safetyHeading.toUpperCase(), children:
      c.jsxs("div", { children: [
        c.jsx("h1", { style: { margin: 0, fontSize: 24, lineHeight: "28px", fontWeight: 900 }, children: S.title }),
        c.jsx("p", { style: { margin: 0, fontSize: 17, lineHeight: "28px", fontWeight: 600 }, children: S.body })
      ] })
    }),
    c.jsx(Btn, { onClick: onTutorial, children: S.tutorialLabel }),
    c.jsx(Btn, { variant: "text", onClick: onSkip, children: skipLabel || S.skipLabel })
  ] });
}

// ===========================================================================
// The question
// ===========================================================================
function QuestionScreen({ question, level, size, results, selected, phase, isSpecial, removedAnswers, retryNotice, topBar, onSelect, onLockIn, gloss, onDefine }) {
  const locking = phase === "locking";
  return c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 18, flex: 1 }, children: [
    topBar,
    c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 8 }, children: [
      !isSpecial && c.jsx(Progress, { level, size, results }),
      // Before answering: only the question has dotted words, and never one
      // whose meaning would point at the right answer (see glossary.js).
      c.jsx(Glossed, {
        as: "h1", "data-tour": "question", className: "kyr-question", style: { margin: 0, fontSize: 23, lineHeight: 1.35, fontWeight: 800 },
        text: question.q, gloss, guard: { stem: question.q, right: question.options[question.correct] }, onOpen: onDefine, labels: R.glossary
      })
    ] }),
    c.jsx("div", {
      "data-tour": "answers", role: "radiogroup", "aria-label": "Answers",
      className: "kyr-answers",
      children: question.options.map((opt, i) => {
        const removed = removedAnswers.includes(i);
        const picked = selected === i;
        return c.jsxs("button", {
          key: i, type: "button", role: "radio", "aria-checked": picked,
          className: "kyr-answer", "data-tour": `answer-${i}`,
          disabled: removed || locking,
          onClick: () => onSelect(i),
          style: {
            ...answerBase,
            background: stripBg(picked ? u.chalkYellow : u.paper, picked ? u.indexRed : u.paperMargin),
            boxShadow: picked ? `0 0 0 3px ${u.chalk}, 0 5px 0 3px rgba(0,0,0,0.25)` : U.sm,
            fontWeight: picked ? 800 : 700,
            opacity: removed ? 0.4 : 1,
            textDecoration: removed ? "line-through" : "none",
            cursor: removed || locking ? "default" : "pointer",
            animation: locking && picked ? "kyr-pulse 0.9s ease-in-out infinite" : "none"
          },
          children: [
            c.jsx("span", { "aria-hidden": true, style: { fontFamily: C.chalk, fontWeight: 600, fontSize: 17, color: picked ? u.ink : u.inkFaint, width: 16, flexShrink: 0 }, children: LETTERS[i] }),
            c.jsx("span", { children: opt })
          ]
        });
      })
    }),
    retryNotice && c.jsxs("div", { role: "status", style: { background: u.paperWrong, color: u.ink, padding: "10px 14px", boxShadow: U.sm, animation: "kyr-fade-in 0.25s ease-out" }, children: [
      c.jsx("strong", { children: R.tutorial.retryTitle + " " }),
      R.tutorial.retryBody
    ] }),
    c.jsx("div", { className: "kyr-cta", style: { marginTop: "auto" }, children:
      c.jsx(Btn, {
        "data-tour": "lock", onClick: onLockIn, disabled: selected === null || locking,
        "aria-label": selected === null ? R.question.pickFirst : R.question.lockLabel,
        children: R.question.lockLabel
      })
    })
  ] });
}

// ===========================================================================
// Right or wrong, shown on the answers themselves
// ===========================================================================
function FeedbackScreen({ question, selected, right, streak, hearts, isSpecial, quiet, topBar, onSeeWhy, gloss, onDefine }) {
  const F = R.feedback;
  const why = !right && question.optionExplanations ? question.optionExplanations[selected] : null;
  return c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 18, flex: 1 }, children: [
    topBar,
    c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 8 }, children: [
      c.jsxs("div", { style: { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }, children: [
        c.jsx(Chalk, { as: "h1", size: 40, color: right ? u.chalkGreen : u.chalkPink, "data-tour": "feedback-title", role: "status", style: { animation: quiet ? "kyr-fade-in 0.3s ease-out" : "kyr-pop 0.4s ease-out" }, children: right ? (quiet ? R.quiet.right : F.right) : F.wrong }),
        right && !quiet && streak >= 3 && c.jsx(Chalk, { size: 23, color: u.chalkYellow, style: { transform: "rotate(-3deg)", animation: "kyr-pop 0.45s ease-out 0.15s both" }, children: F.streak(streak) })
      ] }),
      !right && !isSpecial && c.jsx("span", { style: { fontSize: 16, color: u.chalkDim, fontWeight: 700 }, children: F.heartLost(hearts) }),
      c.jsx(Glossed, { as: "p", className: "kyr-question", style: { margin: 0, fontSize: 19, lineHeight: 1.35, fontWeight: 800, color: u.chalkDim }, text: question.q, gloss, onOpen: onDefine, labels: R.glossary })
    ] }),
    c.jsx("div", { "data-tour": "answers-feedback", className: "kyr-answers", children: question.options.map((opt, i) => {
      const isRight = i === question.correct;
      const isPick = i === selected;
      if (isRight) {
        return c.jsxs("div", { key: i, "aria-label": `${F.rightAnswer}: ${opt}`, style: { ...answerBase, position: "relative", paddingRight: 60, background: stripBg(right ? u.paperRight : u.paper), boxShadow: `0 0 0 3px ${u.chalkGreen}${right ? ", 0 5px 0 3px rgba(0,0,0,0.25)" : ""}`, fontWeight: 900, color: u.brandDeep }, children: [
          c.jsx("span", { "aria-hidden": true, style: { fontFamily: C.chalk, fontWeight: 600, fontSize: 17, width: 16, flexShrink: 0 }, children: LETTERS[i] }),
          c.jsx("span", { children: opt }),
          c.jsx("span", { style: { position: "absolute", right: 8, top: "50%", marginTop: right ? -23 : -17 }, children: c.jsx(DrawnCheck, { size: right ? 46 : 34 }) })
        ] });
      }
      if (isPick) {
        return c.jsxs("div", { key: i, "aria-label": `${F.youPicked}: ${opt}`, style: { ...answerBase, flexDirection: "column", alignItems: "stretch", gap: 6, background: stripBg(u.paperWrong), boxShadow: `0 0 0 3px ${u.chalkPink}, 0 5px 0 3px rgba(0,0,0,0.25)` }, children: [
          c.jsxs("span", { style: { display: "flex", alignItems: "center", gap: 12, fontWeight: 800 }, children: [
            c.jsx("span", { "aria-hidden": true, style: { fontFamily: C.chalk, fontWeight: 600, fontSize: 17, width: 16, flexShrink: 0, color: u.inkFaint }, children: LETTERS[i] }),
            c.jsx("span", { style: { flex: 1, backgroundImage: `linear-gradient(${u.penRed}, ${u.penRed})`, backgroundRepeat: "no-repeat", backgroundPosition: "0 55%", backgroundSize: "100% 3px", animation: "kyr-strike 0.35s ease-out both" }, children: opt }),
            c.jsx("span", { "aria-hidden": true, style: { fontFamily: C.chalk, fontSize: 32, lineHeight: 1, color: u.penRed }, children: "✗" })
          ] }),
          why && c.jsxs("span", { style: { fontSize: 15, lineHeight: 1.45, color: "#5a3a30", paddingLeft: 28 }, children: [c.jsx("strong", { children: F.whyNot + " " }), why] })
        ] });
      }
      return c.jsxs("div", { key: i, style: { ...answerBase, background: stripBg(), opacity: 0.45, fontWeight: 700 }, children: [
        c.jsx("span", { "aria-hidden": true, style: { fontFamily: C.chalk, fontWeight: 600, fontSize: 17, width: 16, flexShrink: 0, color: u.inkFaint }, children: LETTERS[i] }),
        c.jsx("span", { children: opt })
      ] });
    }) }),
    c.jsx("div", { className: "kyr-cta", style: { marginTop: "auto" }, children: c.jsx(Btn, { "data-tour": "see-why", onClick: onSeeWhy, children: F.seeWhy }) })
  ] });
}

// ===========================================================================
// The two review cards, one screen each
// ===========================================================================
function CardScreen({ question, cardIdx, topBar, onNext, onPrev, onDone, doneLabel, isSpecial, gloss, onDefine }) {
  const K = R.cards;
  const kp = question.keyPhrase || { quote: "", gloss: "" };
  const long = !!question.longPhrase;
  const card = cardIdx === 0
    ? c.jsxs(IndexCard, { key: "law", tone: "white", label: K.law, count: K.count(1, CARD_COUNT), "data-tour": "card", children: [
        c.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8, fontSize: 15, fontWeight: 900, color: u.penGreen, lineHeight: "28px" }, children: [
          c.jsx("span", { "aria-hidden": true, style: { fontFamily: C.chalk, fontSize: 22 }, children: "✓" }),
          c.jsx("span", { children: question.options[question.correct] })
        ] }),
        c.jsx(Glossed, { as: "p", style: { margin: 0, fontSize: 17, lineHeight: "28px", fontWeight: 600 }, text: question.principle || "", gloss, onOpen: onDefine, labels: R.glossary }),
        question.safetyNote && c.jsxs("p", { style: { margin: 0, fontSize: 15, lineHeight: "28px", color: "#8a2a20", fontWeight: 700 }, children: [K.safetyHeading + ": ", question.safetyNote] })
      ] })
    : c.jsxs(IndexCard, { key: "remember", tone: "yellow", label: K.remember, count: K.count(2, CARD_COUNT), "data-tour": "card", children: [
        c.jsx("p", { style: { margin: 0, fontSize: long ? 21 : 26, lineHeight: "32px", fontWeight: 900 }, children: kp.quote }),
        kp.gloss && c.jsx("p", { style: { margin: 0, fontSize: 18, lineHeight: "32px", color: u.inkDim }, children: kp.gloss })
      ] });
  return c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 18, flex: 1 }, children: [
    topBar,
    c.jsx("div", { style: { flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-start", paddingTop: 22 }, children: card }),
    c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 6 }, children: [
      cardIdx === 0
        ? c.jsx(Btn, { "data-tour": "next-card", onClick: onNext, children: K.nextCard })
        : c.jsx(Btn, { "data-tour": "next-question", onClick: onDone, children: doneLabel }),
      cardIdx === 1 && c.jsx(Btn, { variant: "text", onClick: onPrev, children: "‹ " + K.law })
    ] })
  ] });
}

// ===========================================================================
// The end of a round
// ===========================================================================
function RoundEndScreen({ outcome, results, correct, isTutorial, quiet, partner, where, groupName, topicDone, topicName, onNext, onRetry, onBack, onShare, onBreak, onTutorialDone }) {
  const E = R.end;
  const Q = R.quiet;
  const [shareMsg, setShareMsg] = useState(null);
  const { passed, stars, soClose, chapterDone } = outcome;
  const amount = prizeFor(correct);
  const title = isTutorial ? R.tutorial.endTitle
    : quiet ? (passed ? Q.finished : soClose ? E.soClose : E.outOfHearts)
    : passed ? (correct >= ROUND_SIZE ? E.perfect : E.cleared)
    : soClose ? E.soClose : E.outOfHearts;

  const doShare = async () => {
    const r = await onShare();
    setShareMsg(r === "copied" ? E.shared : r === "failed" ? E.shareFailed : null);
  };

  // The partner's help card: at the end of every round in a quiet chapter, and
  // when a partner topic's chapter is finished.
  const helpLink = partner && partner.helpUrl;
  const careCard = !isTutorial && quiet && c.jsxs("div", { style: { width: "100%", boxSizing: "border-box", textAlign: "left", background: "rgba(244,241,232,0.08)", borderRadius: 12, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 8 }, children: [
    c.jsx("span", { style: { fontSize: 17, fontWeight: 800 }, children: Q.careTitle }),
    c.jsx("span", { style: { fontSize: 15, lineHeight: 1.45, color: u.chalkDim }, children: helpLink ? Q.careBody : Q.careBodyNoLink }),
    helpLink && c.jsx("a", { href: partner.helpUrl, target: "_blank", rel: "noopener noreferrer", className: "kyr-link", style: { fontSize: 15, fontWeight: 800, color: u.chalkYellow }, children: R.partner.helpButton(partner.name) })
  ] });
  const partnerCard = !isTutorial && !quiet && chapterDone && helpLink && c.jsxs("div", { style: { width: "100%", boxSizing: "border-box", textAlign: "left", background: u.paper, color: u.ink, boxShadow: U.sm, padding: 16, display: "flex", flexDirection: "column", gap: 12 }, children: [
    c.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 12 }, children: [
      partner.logo && c.jsx(PartnerLogo, { partner, height: 38 }),
      c.jsxs("span", { style: { display: "flex", flexDirection: "column" }, children: [
        c.jsx("span", { style: { fontSize: 12, fontWeight: 900, letterSpacing: 1, color: u.inkDim }, children: R.partner.helpTitle.toUpperCase() }),
        c.jsx("span", { style: { fontSize: 17, fontWeight: 800 }, children: R.partner.helpCan(partner.name) })
      ] })
    ] }),
    partner.helpText && c.jsx("p", { style: { margin: 0, fontSize: 15, lineHeight: 1.45, fontWeight: 600 }, children: partner.helpText }),
    c.jsx("a", { href: partner.helpUrl, target: "_blank", rel: "noopener noreferrer", className: "kyr-link", style: { border: `2.5px solid ${u.ink}`, borderRadius: 10, minHeight: 48, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 800, color: u.ink, textDecoration: "none" }, children: R.partner.helpButton(partner.name) })
  ] });

  return c.jsxs("div", { style: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 20, textAlign: "center", paddingTop: 12 }, children: [
    passed && !quiet && c.jsx(ChalkDust, {}),
    where && c.jsx(Chalk, { size: 21, color: u.chalkDim, children: where }),
    c.jsx(Chalk, { as: "h1", size: 48, "data-tour": "end-title", style: { animation: quiet ? "kyr-fade-in 0.4s ease-out" : "kyr-pop 0.45s ease-out" }, children: title }),
    c.jsxs("div", { "data-tour": "end-results", style: { display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }, children: [
      passed && !quiet && c.jsx(Stars, { count: stars, size: 52, gap: 10, animate: true }),
      c.jsx(ResultSquares, { results, size: ROUND_SIZE, animate: !quiet })
    ] }),
    isTutorial
      ? c.jsx("p", { style: { margin: 0, fontSize: 18, lineHeight: 1.45, fontWeight: 700 }, children: R.tutorial.endBody })
      : c.jsxs(c.Fragment, { children: [
          !quiet && amount > 0 && c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 2 }, children: [
            c.jsx("span", { style: { fontSize: 14, fontWeight: 800, color: u.chalkDim }, children: E.climbedTo }),
            c.jsx(Chalk, { size: 40, color: u.chalkYellow, children: fmtMoney(amount) })
          ] }),
          passed
            ? c.jsx("p", { style: { margin: 0, fontSize: 17, lineHeight: 1.45, color: u.chalkDim }, children: quiet ? Q.passedBody(correct, ROUND_SIZE) : `${E.rightOf(correct, ROUND_SIZE)} ${correct >= ROUND_SIZE ? E.allStars : E.nextStar}` })
            : c.jsx("p", { style: { margin: 0, fontSize: 19, lineHeight: 1.45, fontWeight: 800, whiteSpace: "pre-line" }, children: soClose ? E.soCloseBody : E.failBody(correct) }),
          chapterDone && c.jsx("p", { style: { margin: 0, fontSize: 17, fontWeight: 800, color: quiet ? u.chalk : u.chalkGreen }, children: quiet ? Q.chapterThanks : outcome.moreSoon ? E.chapterDoneSoFar(groupName) : E.chapterDone(groupName) }),
          outcome.opened && c.jsx("p", { style: { margin: 0, fontSize: 17, fontWeight: 800, color: u.chalkYellow }, children: E.nextChapterOpen(outcome.opened) }),
          passed && topicDone && !chapterDone && c.jsx("p", { style: { margin: 0, fontSize: 17, fontWeight: 800, color: u.chalkGreen }, children: E.topicDone }),
          partnerCard,
          careCard
        ] }),
    c.jsxs("div", { style: { width: "100%", marginTop: "auto", display: "flex", flexDirection: "column", gap: 12 }, children: [
      isTutorial
        ? c.jsx(Btn, { onClick: onTutorialDone, children: R.tutorial.endLabel })
        : passed
          ? c.jsxs(c.Fragment, { children: [
              topicDone
                ? c.jsx(Btn, { onClick: onBack, children: E.backTo(topicName) })
                : c.jsx(Btn, { onClick: onNext, children: E.nextRound }),
              // No share button in quiet chapters: a shared result could say
              // something about the person who shared it.
              !quiet && c.jsxs(Btn, { variant: "outline", onClick: doShare, children: [Icons.share(), E.share] }),
              shareMsg && c.jsx("span", { role: "status", style: { fontSize: 15, color: u.chalkDim }, children: shareMsg }),
              !topicDone && c.jsx(Btn, { variant: "text", onClick: onBack, children: E.backTo(topicName) })
            ] })
          : c.jsxs(c.Fragment, { children: [
              c.jsx("span", { style: { fontSize: 15, color: u.chalkDim }, children: E.retryNote }),
              c.jsx(Btn, { onClick: onRetry, children: E.tryAgain }),
              c.jsx(Btn, { variant: "text", onClick: onBack, children: E.backTo(topicName) })
            ] }),
      quiet && !isTutorial && c.jsx(Btn, { variant: "text", onClick: onBreak, children: Q.takeBreak })
    ] })
  ] });
}

// ===========================================================================
// The chapter rating: before round 1, and again once round 3 is cleared
// ===========================================================================
function ChapterRatingScreen({ after, quiet, passed, microName, groupName, rating, onRate, onDone, onSkip, onBack }) {
  const T = R.rating;
  return c.jsxs("div", { style: { flex: 1, display: "flex", flexDirection: "column", gap: 20, animation: "kyr-fade-in 0.3s ease-out" }, children: [
    c.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, minHeight: 44 }, children: [
      onBack ? c.jsx(IconBtn, { label: R.path.backLabel, onClick: onBack, style: { marginLeft: -10 }, children: Icons.back() }) : c.jsx("span", {}),
      c.jsx(Chalk, { size: 22, color: u.chalkDim, style: { textAlign: "right" }, children: groupName })
    ] }),
    c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 10 }, children: [
      c.jsx(Chalk, { as: "h1", size: 46, children: after ? (quiet ? T.afterTitleQuiet : passed ? T.afterTitle : T.afterTitleNotPassed) : T.beforeTitle }),
      c.jsx("p", { style: { margin: 0, fontSize: 17, lineHeight: 1.45, color: u.chalkDim }, children: after ? T.afterSub : T.beforeSub })
    ] }),
    c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 4 }, children: [
      c.jsx(Chalk, { size: 30, color: u.chalkYellow, children: microName }),
      c.jsx("p", { style: { margin: 0, fontSize: 20, lineHeight: 1.4, fontWeight: 700 }, children: T.question })
    ] }),
    c.jsx(RatingScale, { value: rating, onPick: onRate, label: `${microName}. ${T.question}` }),
    c.jsxs("div", { style: { marginTop: "auto", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }, children: [
      c.jsx(Btn, { onClick: onDone, disabled: rating == null, children: after ? T.afterLabel : T.startLabel }),
      c.jsx(Btn, { variant: "text", onClick: onSkip, children: T.skip })
    ] })
  ] });
}

// ===========================================================================
// The special topic's own screens
// ===========================================================================
// The 1 to 10 self-rating. Ten buttons in two rows of five, so it fits a phone
// without scrolling sideways. Labels at both ends say what 1 and 10 mean.
function RatingScale({ value, onPick, label }) {
  const T = R.ro;
  return c.jsxs("div", { style: { width: "100%" }, children: [
    c.jsx("div", {
      role: "radiogroup", "aria-label": label || T.ratingQuestion,
      style: { display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 10 },
      children: Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
        const on = value === n;
        return c.jsx("button", {
          key: n, type: "button", role: "radio", "aria-checked": on, className: "kyr-answer",
          onClick: () => onPick(n),
          style: {
            fontFamily: C.chalk, fontWeight: 600, fontSize: 24, lineHeight: 1, minHeight: 54,
            background: on ? u.chalkYellow : "transparent", color: on ? u.brandDeep : u.chalk,
            border: `2.5px solid ${on ? u.chalkYellow : u.chalkDim}`, borderRadius: 10, cursor: "pointer"
          },
          children: String(n)
        });
      })
    }),
    c.jsxs("div", { style: { display: "flex", justifyContent: "space-between", gap: 12, marginTop: 10, fontSize: 14, fontWeight: 800, color: u.chalkDim }, children: [
      c.jsx("span", { children: T.ratingLow }), c.jsx("span", { children: T.ratingHigh })
    ] })
  ] });
}

// The opening: four short screens, one idea each, so each gets read rather
// than skimmed. 1 what this is, 2 the safety note and legal notice, 3 how to
// answer, 4 the "before" rating, which is required.
const RO_STEPS = 4;
function RoIntroScreen({ step, rating, onRate, onNext, onBack, onStart }) {
  const T = R.ro;
  let body;
  if (step === 0) {
    body = c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 14 }, children: [
      c.jsx("span", { style: { fontSize: 14, fontWeight: 900, letterSpacing: 2, color: u.chalkYellow }, children: T.eyebrow }),
      c.jsx(Chalk, { as: "h1", size: 44, children: T.bannerTitle }),
      c.jsx("p", { style: { margin: 0, fontSize: 20, lineHeight: 1.45, fontWeight: 800 }, children: T.intro }),
      c.jsx("p", { style: { margin: 0, fontSize: 16, lineHeight: 1.5, color: u.chalkDim }, children: T.introNote })
    ] });
  } else if (step === 1) {
    body = c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 16 }, children: [
      c.jsx(IndexCard, { tone: "white", label: T.safetyTitle, children: c.jsx("p", { style: { margin: 0, fontSize: 18, lineHeight: "28px", fontWeight: 700 }, children: T.safetyBody }) }),
      c.jsx("p", { style: { margin: 0, fontSize: 16, lineHeight: 1.5, color: u.chalkDim }, children: T.noticeBody })
    ] });
  } else if (step === 2) {
    body = c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 14 }, children: [
      c.jsx(Chalk, { as: "h1", size: 38, children: titleCase(T.howTitle) }),
      c.jsx("ol", { style: { listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 12 }, children: T.howLines.map((line, i) => c.jsxs("li", {
        key: i, style: { display: "flex", alignItems: "center", gap: 14, background: stripBg(), color: u.ink, padding: "12px 14px 12px 34px", boxShadow: U.sm },
        children: [
          c.jsx("span", { "aria-hidden": true, style: { fontFamily: C.chalk, fontSize: 24, color: u.penGreen }, children: String(i + 1) }),
          c.jsx("span", { style: { fontSize: 17, lineHeight: 1.4, fontWeight: 700 }, children: line })
        ]
      })) })
    ] });
  } else {
    body = c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 16 }, children: [
      c.jsx(Chalk, { as: "h1", size: 38, children: titleCase(T.ratingTitle) }),
      c.jsx("p", { style: { margin: 0, fontSize: 19, lineHeight: 1.45, fontWeight: 800 }, children: T.ratingQuestion }),
      c.jsx(RatingScale, { value: rating, onPick: onRate })
    ] });
  }
  const last = step === RO_STEPS - 1;
  return c.jsxs("div", { style: { flex: 1, display: "flex", flexDirection: "column", gap: 22 }, children: [
    c.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" }, children: [
      c.jsx(IconBtn, { label: T.backLabel, onClick: onBack, style: { marginLeft: -10 }, children: Icons.back() }),
      c.jsx(Chalk, { size: 21, color: u.chalkDim, children: T.stepLabel(step + 1, RO_STEPS) })
    ] }),
    c.jsx("div", { style: { animation: "kyr-fade-in 0.3s ease-out" }, children: body }, "step-" + step),
    c.jsx("div", { style: { marginTop: "auto", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }, children: last
      ? c.jsxs(c.Fragment, { children: [
          c.jsx(Btn, { onClick: onStart, disabled: rating == null, children: T.startLabel }),
          rating == null && c.jsx("span", { style: { fontSize: 14, fontWeight: 800, color: u.chalkDim }, children: T.ratingPick })
        ] })
      : c.jsx(Btn, { onClick: onNext, children: T.nextLabel })
    })
  ] });
}

// After the last question: the same rating, asked again, before the score.
function RoPostScreen({ rating, onRate, onDone }) {
  const T = R.ro;
  return c.jsxs("div", { style: { flex: 1, display: "flex", flexDirection: "column", gap: 16, paddingTop: 12 }, children: [
    c.jsx("span", { style: { fontSize: 14, fontWeight: 900, letterSpacing: 2, color: u.chalkYellow }, children: T.postEyebrow }),
    c.jsx(Chalk, { as: "h1", size: 40, children: titleCase(T.postTitle) }),
    c.jsx("p", { style: { margin: 0, fontSize: 17, color: u.chalkDim }, children: T.postSub }),
    c.jsx("p", { style: { margin: 0, fontSize: 19, lineHeight: 1.45, fontWeight: 800 }, children: T.ratingQuestion }),
    c.jsx(RatingScale, { value: rating, onPick: onRate }),
    c.jsxs("div", { style: { marginTop: "auto", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }, children: [
      c.jsx(Btn, { onClick: onDone, disabled: rating == null, children: T.postLabel }),
      rating == null && c.jsx("span", { style: { fontSize: 14, fontWeight: 800, color: u.chalkDim }, children: T.ratingPick })
    ] })
  ] });
}

function RoScoreScreen({ correct, total, before, after, onReview }) {
  const T = R.ro;
  const rateBox = (label, n) => c.jsxs("div", { style: { flex: 1, textAlign: "center" }, children: [
    c.jsx(Chalk, { size: 46, color: u.chalkYellow, children: n == null ? "-" : String(n) }),
    c.jsx("div", { style: { fontSize: 14, fontWeight: 800, color: u.chalkDim, marginTop: 4 }, children: label })
  ] });
  return c.jsxs("div", { style: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, textAlign: "center", paddingTop: 12 }, children: [
    correct === total && c.jsx(ChalkDust, {}),
    c.jsx("span", { style: { fontSize: 14, fontWeight: 900, letterSpacing: 2, color: u.chalkYellow }, children: T.endEyebrow }),
    c.jsx(Chalk, { as: "h1", size: 56, children: T.scoreLine(correct, total) }),
    c.jsxs("div", { style: { width: "100%", border: `2.5px solid ${u.chalkGhost}`, borderRadius: 12, padding: "14px 16px" }, children: [
      c.jsx("div", { style: { fontSize: 15, color: u.chalkDim, fontWeight: 700, marginBottom: 8 }, children: T.ratingCompareTitle }),
      c.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 12 }, children: [
        rateBox(T.ratingBeforeLabel, before),
        c.jsx(Chalk, { size: 30, color: u.chalkDim, "aria-hidden": true, children: "→" }),
        rateBox(T.ratingAfterLabel, after)
      ] })
    ] }),
    c.jsx(IndexCard, { tone: "yellow", label: T.takeawayTitle, style: { width: "100%", boxSizing: "border-box", textAlign: "left" }, children:
      c.jsx("p", { style: { margin: 0, fontSize: 17, lineHeight: "32px", fontWeight: 700 }, children: T.takeaway })
    }),
    c.jsx("div", { style: { width: "100%", marginTop: "auto" }, children: c.jsx(Btn, { onClick: onReview, children: T.seeAnswersLabel }) })
  ] });
}

// Every question in the order it was played, marked right or wrong, each one
// tap-to-open. Collapsed by default so the page reads as a list, not a wall.
function RoReviewScreen({ deck = [], picks = [], onOpen, onDone }) {
  const T = R.ro;
  const [open, setOpen] = useState(() => deck.map(() => false));
  const toggle = (i) => {
    setOpen((o) => { const copy = o.slice(); copy[i] = !copy[i]; return copy; });
    if (!open[i] && onOpen) onOpen(deck[i]);
  };
  const answerBox = (label, text, color, why) => c.jsxs("div", { style: { borderLeft: `5px solid ${color}`, padding: "6px 0 6px 12px" }, children: [
    c.jsx("div", { style: { fontSize: 12, letterSpacing: 1.2, color, fontWeight: 900, textTransform: "uppercase", marginBottom: 2 }, children: label }),
    c.jsx("div", { style: { fontSize: 16, lineHeight: 1.45, fontWeight: 800 }, children: text }),
    why && c.jsxs("div", { style: { fontSize: 15, lineHeight: 1.5, color: u.inkDim, marginTop: 4 }, children: [c.jsx("strong", { style: { color: u.penRed }, children: T.whyNotLabel + " " }), why] })
  ] });
  return c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 14, paddingTop: 8 }, children: [
    c.jsx(Chalk, { as: "h1", size: 42, children: titleCase(T.reviewTitle) }),
    c.jsx("p", { style: { margin: 0, fontSize: 16, color: u.chalkDim }, children: T.reviewSub }),
    ...deck.map((q, i) => {
      const pick = picks[i];
      const right = pick === q.correct;
      const isOpen = !!open[i];
      const panelId = "ro-review-" + i;
      return c.jsxs("div", { key: q.id || i, style: { background: u.paper, color: u.ink, boxShadow: U.sm }, children: [
        c.jsxs("button", {
          type: "button", className: "kyr-answer", onClick: () => toggle(i), "aria-expanded": isOpen, "aria-controls": panelId,
          style: { width: "100%", minHeight: 56, display: "flex", alignItems: "flex-start", gap: 12, padding: "12px 14px", background: "transparent", border: "none", cursor: "pointer", textAlign: "left", fontFamily: C.body, color: u.ink },
          children: [
            c.jsx("span", { "aria-label": right ? T.rightTag : T.wrongTag, style: { flexShrink: 0, fontFamily: C.chalk, fontSize: 26, lineHeight: 1, color: right ? u.penGreen : u.penRed }, children: right ? "✓" : "✗" }),
            c.jsxs("span", { style: { flex: 1, minWidth: 0, fontSize: 16, lineHeight: 1.45, fontWeight: 700 }, children: [String(i + 1), ". ", q.q] }),
            c.jsx("span", { style: { flexShrink: 0, fontSize: 14, fontWeight: 900, color: u.brandDeep, textDecoration: "underline", textUnderlineOffset: 3, marginTop: 2 }, children: isOpen ? T.closeLabel : T.openLabel })
          ]
        }),
        isOpen && c.jsxs("div", { id: panelId, style: { padding: "0 14px 16px 52px", display: "flex", flexDirection: "column", gap: 10, animation: "kyr-fade-in 0.25s ease-out" }, children: [
          right
            ? answerBox(T.yourAnswerLabel, q.options[q.correct], u.penGreen)
            : c.jsxs(c.Fragment, { children: [
                pick != null && answerBox(T.youPickedLabel, q.options[pick], u.penRed, q.optionExplanations ? q.optionExplanations[pick] : null),
                answerBox(T.rightAnswerLabel, q.options[q.correct], u.penGreen)
              ] }),
          c.jsxs("div", { children: [
            c.jsx("div", { style: { fontSize: 12, letterSpacing: 1.4, color: "#b8392f", fontWeight: 900, marginBottom: 2 }, children: T.lawLabel }),
            c.jsx("p", { style: { margin: 0, fontSize: 16, lineHeight: 1.55 }, children: q.principle })
          ] }),
          c.jsxs("div", { children: [
            c.jsx("div", { style: { fontSize: 12, letterSpacing: 1.4, color: "#b8392f", fontWeight: 900, marginBottom: 2 }, children: T.rememberLabel }),
            c.jsx("p", { style: { margin: 0, fontSize: 17, lineHeight: 1.45, fontWeight: 800 }, children: (q.keyPhrase && q.keyPhrase.quote) || "" })
          ] })
        ] })
      ] });
    }),
    c.jsx("div", { style: { marginTop: 10 }, children: c.jsx(Btn, { onClick: onDone, children: T.reviewDoneLabel }) })
  ] });
}

// The last screen. Two clear ways out: the rest of the game, or a clean start
// for the next person on a shared device.
function RoDoneScreen({ onExplore, onNewPlayer }) {
  const T = R.ro;
  return c.jsxs("div", { style: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 20, textAlign: "center", paddingTop: 24 }, children: [
    c.jsx(Chalk, { as: "h1", size: 48, children: titleCase(T.doneTitle) }),
    c.jsx("p", { style: { margin: 0, fontSize: 18, lineHeight: 1.5, fontWeight: 700 }, children: T.thanks }),
    c.jsx(Btn, { onClick: onExplore, children: T.exploreLabel }),
    c.jsxs("div", { style: { width: "100%", border: `2.5px solid ${u.chalkGhost}`, borderRadius: 12, padding: "16px 16px 18px", marginTop: 10, display: "flex", flexDirection: "column", gap: 10 }, children: [
      c.jsx(Chalk, { size: 26, children: T.sharedTitle }),
      c.jsx("p", { style: { margin: 0, fontSize: 16, lineHeight: 1.5, color: u.chalkDim }, children: T.sharedBody }),
      c.jsx(Btn, { variant: "outline", onClick: onNewPlayer, children: T.sharedLabel })
    ] })
  ] });
}
