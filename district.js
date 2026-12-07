// Know Your Rights · CCJT
// district.js : one topic's chapters, as folders.
//
// ---------------------------------------------------------------------------
// WHAT THIS IS FOR
// ---------------------------------------------------------------------------
// Every chapter is a folder in the topic's own color. The folder shows how far
// along it is:
//
//   done          a check, three papers sticking out, all three round bars green
//   perfect       done, plus a gold star sticker (all 9 stars)
//   in progress   a yellow outline, one paper per round cleared
//   not started   a clean empty folder
//   locked        in-order topics only: dimmed, with a lock
//   coming soon   a dashed chalk outline (the chapter is not written yet)
//
// Tapping a folder opens a small sheet with its three rounds, so a cleared
// round can be replayed for more stars. The big button at the bottom always
// plays the next round.
//
// Whether chapters go in order is the topic's "order" setting (state.js).

import { c, u, C, U, useState } from "./theme.js";
import { R } from "./copy.js";
import { Chalk, Btn, IconBtn, Icons, PaperStars } from "./ui.js";
import { ROUNDS_PER_CHAPTER, MAX_STARS_PER_ROUND } from "./rules.js";
import { chapterProgress, chapterUnlocked, roundStatus, nextRound, topicProgress, liveChapters, anyOrder } from "./state.js";
import { titleCase, Folder, SoonFolder, RoundBar, PartnerLogo, topicColor } from "./map.js";

const CHAPTER_STARS = ROUNDS_PER_CHAPTER * MAX_STARS_PER_ROUND;

export function TopicPathScreen({ district, session, onBack, onPlayRound }) {
  const P = R.path;
  const live = liveChapters(district);
  const nxt = nextRound(session, district);
  const tp = topicProgress(session, district);
  const color = topicColor(district);
  const quiet = !!district.quiet;
  const partner = district.partner;
  const [sheet, setSheet] = useState(null);
  const [coversOpen, setCoversOpen] = useState(false);

  // Chapter numbers count every chapter, written or not, so "Chapter 5" stays
  // chapter 5 when chapter 4 goes live.
  const folders = district.chapters.map((ch, idx) => {
    const name = titleCase(ch.name);
    if (!ch.live) return c.jsx(SoonFolder, { label: P.chapterN(idx + 1), title: name }, ch.id);
    const prog = chapterProgress(session, ch.id);
    const done = prog.roundsCleared >= ROUNDS_PER_CHAPTER;
    const stars = prog.stars.reduce((a, b) => a + b, 0);
    const unlocked = chapterUnlocked(session, district, ch.id);
    const started = prog.roundsCleared > 0 && !done;
    const isNext = nxt && nxt.chapter.id === ch.id;
    const liveIdx = live.findIndex((x) => x.id === ch.id);

    const label = done ? P.doneTag(idx + 1)
      : !unlocked ? P.chapterN(idx + 1)
      : started || isNext && prog.roundsCleared > 0 ? P.inProgress
      : P.notStarted;
    const labelColor = done ? u.penGreen : started ? "#8a6a00" : u.inkFaint;

    const footer = !unlocked
      ? c.jsxs("span", { style: { display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 800, color: u.inkFaint }, children: [Icons.lock(u.inkFaint), P.locked] })
      : c.jsxs("span", { style: { display: "flex", flexDirection: "column", gap: 5 }, children: [
          c.jsxs("span", { style: { display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 800, color: u.inkDim }, children: [
            c.jsx("span", { children: P.roundsOf(prog.roundsCleared, ROUNDS_PER_CHAPTER) }),
            !quiet && c.jsx("span", { style: { color: stars ? "#8a6a00" : u.inkFaint }, children: "★ " + stars })
          ] }),
          c.jsx(RoundBar, { done: prog.roundsCleared, of: ROUNDS_PER_CHAPTER })
        ] });

    return c.jsx(Folder, {
      key: ch.id,
      "data-tour": isNext ? "next-chapter" : undefined,
      color, label, labelColor, title: name, footer,
      papers: unlocked ? prog.roundsCleared : 0,
      sticker: !quiet && done && stars >= CHAPTER_STARS,
      highlight: started || (isNext && unlocked && !done && prog.roundsCleared > 0),
      dim: !unlocked,
      disabled: !unlocked,
      onClick: unlocked ? () => setSheet(ch) : undefined,
      ariaLabel: unlocked
        ? `${name}. ${P.roundsOf(prog.roundsCleared, ROUNDS_PER_CHAPTER)}${quiet ? "" : `, ${stars} stars`}${done && !quiet && stars >= CHAPTER_STARS ? `. ${P.perfect}` : ""}`
        : `${name}. ${P.lockedHint(liveIdx)}`
    });
  });

  return c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 18, animation: "kyr-fade-in 0.3s ease-out" }, children: [
    c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 8 }, children: [
      c.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8 }, children: [
        c.jsx(IconBtn, { label: P.backLabel, onClick: onBack, style: { marginLeft: -10 }, children: Icons.back() }),
        c.jsx(Chalk, { as: "h1", size: 38, style: { flex: 1 }, children: titleCase(district.name) })
      ] }),
      c.jsxs("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 14px", fontSize: 14, fontWeight: 800, color: u.chalkDim }, children: [
        c.jsx("span", { children: P.chaptersDone(tp.chaptersDone, tp.chapters) }),
        !quiet && c.jsx("span", { style: { color: u.chalkYellow }, children: P.starsOf(tp.stars, tp.starsMax) })
      ] }),
      live.length > 1 && c.jsx("span", { style: { fontSize: 14, fontWeight: 600, color: u.chalkDim }, children: anyOrder(district) ? P.anyOrder : P.inOrder })
    ] }),

    partner && c.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", background: "rgba(244,241,232,0.08)", borderRadius: 10 }, children: [
      partner.logo && c.jsx("span", { style: { background: u.paper, borderRadius: 6, padding: 4 }, children: c.jsx(PartnerLogo, { partner, height: 36 }) }),
      c.jsxs("span", { style: { display: "flex", flexDirection: "column" }, children: [
        c.jsx("span", { style: { fontSize: 11, fontWeight: 900, letterSpacing: 1, color: u.chalkYellow }, children: R.partner.tag }),
        c.jsx("span", { style: { fontSize: 15, fontWeight: 800 }, children: R.partner.madeWith(partner.name) }),
        c.jsx("span", { style: { fontSize: 12, fontWeight: 700, color: u.chalkDim }, children: R.partner.checked })
      ] })
    ] }),

    c.jsx("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "22px 14px", paddingTop: 8 }, children: folders }),

    nxt
      ? c.jsx("div", { style: { position: "sticky", bottom: 12, zIndex: 20, marginTop: 4 }, children:
          c.jsx(Btn, { "data-tour": "play-next", onClick: () => onPlayRound(nxt.chapter, nxt.round), style: { boxShadow: "0 6px 16px rgba(0,0,0,0.35)" }, children: P.playChapterRound(district.chapters.findIndex((x) => x.id === nxt.chapter.id) + 1, nxt.round) })
        })
      : live.length > 0 && c.jsx(Chalk, { size: 23, color: u.chalkGreen, style: { textAlign: "center" }, children: P.topicDone }),

    c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 8 }, children: [
      district.covers && district.covers.length > 0 && c.jsxs("div", { children: [
        c.jsxs("button", {
          type: "button", className: "kyr-btn", "aria-expanded": coversOpen, onClick: () => setCoversOpen((o) => !o),
          style: { background: "transparent", border: "none", color: u.chalkDim, fontFamily: C.body, fontSize: 15, fontWeight: 800, padding: "8px 0", cursor: "pointer", textDecoration: "underline", textUnderlineOffset: 3, minHeight: 44 },
          children: [P.coversLabel, coversOpen ? " ▴" : " ▾"]
        }),
        coversOpen && c.jsx("ul", { style: { margin: "4px 0 0", paddingLeft: 20, color: u.chalkDim, fontSize: 15, lineHeight: 1.55 }, children: district.covers.map((line, i) => c.jsx("li", { children: line }, i)) })
      ] }),
      c.jsx("p", { style: { margin: 0, fontSize: 13, lineHeight: 1.5, color: u.chalkFaint }, children: P.notice })
    ] }),

    sheet && c.jsx(RoundSheet, {
      district, session, chapter: sheet, quiet,
      number: district.chapters.findIndex((x) => x.id === sheet.id) + 1,
      onClose: () => setSheet(null),
      onPlay: (round) => { setSheet(null); onPlayRound(sheet, round); }
    })
  ] });
}

// The three rounds of one chapter, on a card over the board.
function RoundSheet({ district, session, chapter, number, quiet, onClose, onPlay }) {
  const P = R.path;
  const prog = chapterProgress(session, chapter.id);
  return c.jsx("div", {
    role: "dialog", "aria-modal": true, "aria-label": titleCase(chapter.name),
    onClick: onClose,
    style: { position: "fixed", inset: 0, zIndex: 300, background: "rgba(20,30,24,0.7)", display: "flex", alignItems: "flex-end", justifyContent: "center", padding: 12 },
    children: c.jsxs("div", {
      onClick: (e) => e.stopPropagation(),
      style: { width: "100%", maxWidth: 520, background: u.paper, color: u.ink, padding: "18px 16px 16px", boxShadow: U.xl, display: "flex", flexDirection: "column", gap: 12, animation: "kyr-fade-in 0.25s ease-out", marginBottom: 12 },
      children: [
        c.jsxs("div", { style: { display: "flex", alignItems: "flex-start", gap: 8 }, children: [
          c.jsxs("div", { style: { flex: 1 }, children: [
            c.jsx("div", { style: { fontSize: 12, fontWeight: 800, color: u.inkFaint }, children: P.chapterN(number) }),
            c.jsx("h2", { style: { margin: "2px 0 0", fontFamily: C.chalk, fontWeight: 600, fontSize: 24, lineHeight: 1.15 }, children: titleCase(chapter.name) })
          ] }),
          c.jsx(IconBtn, { label: P.close, onClick: onClose, style: { color: u.ink }, children: Icons.close(u.ink) })
        ] }),
        chapter.summary && c.jsx("p", { style: { margin: 0, fontSize: 15, lineHeight: 1.45, color: u.inkDim }, children: chapter.summary }),
        c.jsx("div", { style: { display: "flex", flexDirection: "column", gap: 10, marginTop: 4 }, children:
          Array.from({ length: ROUNDS_PER_CHAPTER }, (_, i) => {
            const round = i + 1;
            const status = roundStatus(session, district, chapter.id, round);
            const stars = prog.stars[i] || 0;
            const locked = status === "locked";
            const isNext = status === "next";
            return c.jsxs("button", {
              key: round, type: "button", className: "kyr-answer", disabled: locked,
              "data-tour": isNext ? "next-round" : undefined,
              onClick: locked ? undefined : () => onPlay(round),
              style: {
                display: "flex", alignItems: "center", gap: 12, minHeight: 54, padding: "8px 14px",
                background: isNext ? u.chalkYellow : locked ? "transparent" : "#fffdf7",
                border: locked ? `2px dashed #cfc3a8` : "none", boxShadow: locked ? "none" : U.sm,
                color: locked ? u.inkFaint : u.ink, fontFamily: C.body, fontSize: 16, fontWeight: 800, cursor: locked ? "default" : "pointer", textAlign: "left"
              },
              children: [
                c.jsx("span", { style: { flex: 1 }, children: P.round(round) }),
                locked ? Icons.lock(u.inkFaint)
                  : isNext ? c.jsx("span", { style: { fontSize: 14, fontWeight: 900 }, children: P.upNext })
                  : c.jsxs("span", { style: { display: "flex", alignItems: "center", gap: 10 }, children: [
                      !quiet && c.jsx(PaperStars, { count: stars, size: 15 }),
                      c.jsx("span", { style: { fontSize: 13, color: u.inkFaint }, children: P.replay })
                    ] })
              ]
            });
          })
        })
      ]
    })
  });
}
