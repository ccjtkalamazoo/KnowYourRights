// Know Your Rights · CCJT
// district.js : one topic's groups, as folders.
//
// ---------------------------------------------------------------------------
// WHAT THIS IS FOR
// ---------------------------------------------------------------------------
// Every group (the code still says "chapter") is a folder in the topic's own
// color. Inside each group are micro topics: one short quiz each. The folder
// shows how far along the group is:
//
//   done          a check, three papers sticking out, every bar green
//   perfect       done, plus a gold star sticker (every star)
//   in progress   a yellow outline, papers for how much is cleared
//   not started   a clean empty folder
//   locked        case-order topics only: dimmed, with a lock
//   coming soon   a dashed chalk outline (nothing written yet)
//
// Tapping a folder opens a sheet listing its micro topics. Any open one can be
// played, in any order, and a cleared one replayed for more stars. Micro
// topics not written yet are listed as "Coming soon". The big button at the
// bottom plays the next uncleared micro topic.
//
// Whether groups go in order is the topic's "order" setting (state.js).

import { c, u, C, U, useState } from "./theme.js";
import { R } from "./copy.js";
import { Chalk, Btn, IconBtn, Icons, PaperStars } from "./ui.js";
import { chapterProgress, microProgress, chapterUnlocked, waitingOn, roundStatus, nextRound, topicProgress, liveChapters, anyOrder } from "./state.js";
import { titleCase, Folder, SoonFolder, RoundBar, PartnerLogo, topicColor, papersFor } from "./map.js";

export function TopicPathScreen({ district, session, onBack, onPlayRound }) {
  const P = R.path;
  const live = liveChapters(district);
  const nxt = nextRound(session, district);
  const tp = topicProgress(session, district);
  const color = topicColor(district);
  const quiet = !!district.quiet;
  const partner = district.partner;
  const inOrder = !anyOrder(district);
  const [sheet, setSheet] = useState(null);
  const [coversOpen, setCoversOpen] = useState(false);

  const folders = district.chapters.map((g) => {
    const name = titleCase(g.name);
    if (!g.live) return c.jsx(SoonFolder, { title: name }, g.id);
    const prog = chapterProgress(session, g);
    const gQuiet = quiet || !!g.quiet;
    const unlocked = chapterUnlocked(session, district, g.id);
    const started = prog.started && !prog.complete;
    const waiting = unlocked ? null : waitingOn(session, district, g.id);
    // Everything written is cleared, but more micro topics are still coming:
    // no "done" and no gold sticker yet.
    const moreSoon = g.micro.some((m) => !m.live);

    const label = prog.complete ? (moreSoon ? P.moreSoon : P.doneTag())
      : !unlocked ? null
      : started ? P.inProgress
      : inOrder && g.anytime ? P.anytime
      : P.notStarted;
    const labelColor = prog.complete ? u.penGreen : started ? "#8a6a00" : u.inkFaint;

    const footer = !unlocked
      ? c.jsxs("span", { style: { display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 800, color: u.inkFaint }, children: [Icons.lock(u.inkFaint), P.locked] })
      : c.jsxs("span", { style: { display: "flex", flexDirection: "column", gap: 5 }, children: [
          c.jsxs("span", { style: { display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 800, color: u.inkDim }, children: [
            c.jsx("span", { children: P.roundsOf(prog.done, prog.total) }),
            !gQuiet && c.jsx("span", { style: { color: prog.stars ? "#8a6a00" : u.inkFaint }, children: "★ " + prog.stars })
          ] }),
          c.jsx(RoundBar, { done: prog.done, of: prog.total })
        ] });

    return c.jsx(Folder, {
      key: g.id,
      "data-tour": nxt && nxt.chapter.id === g.id ? "next-chapter" : undefined,
      color, label, labelColor, title: name, footer,
      papers: unlocked ? papersFor(prog.done, prog.total) : 0,
      sticker: !gQuiet && !moreSoon && prog.complete && prog.stars >= prog.starsMax,
      highlight: started,
      dim: !unlocked,
      disabled: !unlocked,
      onClick: unlocked ? () => setSheet(g) : undefined,
      ariaLabel: unlocked
        ? `${name}. ${P.roundsOf(prog.done, prog.total)}${gQuiet ? "" : `, ${prog.stars} stars`}${prog.complete && !gQuiet && prog.stars >= prog.starsMax ? `. ${P.perfect}` : ""}`
        : `${name}. ${waiting ? P.lockedHint(titleCase(waiting.name)) : P.locked}`
    });
  });

  const nxtMicro = nxt ? nxt.chapter.micro[nxt.round - 1] : null;

  return c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 18, animation: "kyr-fade-in 0.3s ease-out" }, children: [
    c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 8 }, children: [
      c.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8 }, children: [
        c.jsx(IconBtn, { label: P.backLabel, onClick: onBack, style: { marginLeft: -10 }, children: Icons.back() }),
        c.jsx(Chalk, { as: "h1", size: 38, style: { flex: 1 }, children: titleCase(district.name) })
      ] }),
      c.jsxs("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 14px", fontSize: 14, fontWeight: 800, color: u.chalkDim }, children: [
        c.jsx("span", { children: P.chaptersDone(tp.roundsCleared, tp.roundsTotal) }),
        !quiet && c.jsx("span", { style: { color: u.chalkYellow }, children: P.starsOf(tp.stars, tp.starsMax) })
      ] }),
      live.length > 1 && c.jsx("span", { style: { fontSize: 14, fontWeight: 600, color: u.chalkDim }, children: inOrder ? P.inOrder : P.anyOrder })
    ] }),

    partner && c.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", background: "rgba(244,241,232,0.08)", borderRadius: 10 }, children: [
      partner.logo && c.jsx("span", { style: { background: u.paper, borderRadius: 6, padding: 4 }, children: c.jsx(PartnerLogo, { partner, height: 36 }) }),
      c.jsxs("span", { style: { display: "flex", flexDirection: "column" }, children: [
        c.jsx("span", { style: { fontSize: 11, fontWeight: 900, letterSpacing: 1, color: u.chalkYellow }, children: R.partner.tag }),
        c.jsx("span", { style: { fontSize: 15, fontWeight: 800 }, children: R.partner.madeWith(partner.name) }),
        c.jsx("span", { style: { fontSize: 12, fontWeight: 700, color: u.chalkDim }, children: R.partner.checked })
      ] })
    ] }),

    c.jsx("div", { className: "kyr-folders", style: { paddingTop: 8 }, children: folders }),

    nxt
      ? c.jsx("div", { className: "kyr-cta", style: { position: "sticky", bottom: 12, zIndex: 20, marginTop: 4 }, children:
          c.jsx(Btn, { "data-tour": "play-next", onClick: () => onPlayRound(nxt.chapter, nxt.round), style: { boxShadow: "0 6px 16px rgba(0,0,0,0.35)" }, children: P.playMicro(nxtMicro.name) })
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
      district, session, chapter: sheet, quiet: quiet || !!sheet.quiet,
      nextId: nxtMicro ? nxtMicro.id : null,
      onClose: () => setSheet(null),
      onPlay: (round) => { setSheet(null); onPlayRound(sheet, round); }
    })
  ] });
}

// The micro topics of one group, on a card over the board.
function RoundSheet({ district, session, chapter, quiet, nextId, onClose, onPlay }) {
  const P = R.path;
  const prog = chapterProgress(session, chapter);
  return c.jsx("div", {
    role: "dialog", "aria-modal": true, "aria-label": titleCase(chapter.name),
    onClick: onClose,
    style: { position: "fixed", inset: 0, zIndex: 300, background: "rgba(20,30,24,0.7)", display: "flex", alignItems: "flex-end", justifyContent: "center", padding: 12 },
    children: c.jsxs("div", {
      onClick: (e) => e.stopPropagation(),
      style: { width: "100%", maxWidth: 520, maxHeight: "calc(100vh - 48px)", overflowY: "auto", background: u.paper, color: u.ink, padding: "18px 16px 16px", boxShadow: U.xl, display: "flex", flexDirection: "column", gap: 12, animation: "kyr-fade-in 0.25s ease-out", marginBottom: 12, boxSizing: "border-box" },
      children: [
        c.jsxs("div", { style: { display: "flex", alignItems: "flex-start", gap: 8 }, children: [
          c.jsxs("div", { style: { flex: 1 }, children: [
            c.jsx("div", { style: { fontSize: 12, fontWeight: 800, color: u.inkFaint }, children: P.roundsOf(prog.done, prog.total).toUpperCase() }),
            c.jsx("h2", { style: { margin: "2px 0 0", fontFamily: C.chalk, fontWeight: 600, fontSize: 24, lineHeight: 1.15 }, children: titleCase(chapter.name) })
          ] }),
          c.jsx(IconBtn, { label: P.close, onClick: onClose, style: { color: u.ink }, children: Icons.close(u.ink) })
        ] }),
        chapter.summary && c.jsx("p", { style: { margin: 0, fontSize: 15, lineHeight: 1.45, color: u.inkDim }, children: chapter.summary }),
        c.jsx("div", { style: { display: "flex", flexDirection: "column", gap: 10, marginTop: 4 }, children:
          chapter.micro.map((m, i) => {
            const round = i + 1;
            const status = roundStatus(session, district, chapter.id, round);
            const stars = microProgress(session, m.id).stars;
            const off = status === "soon" || status === "locked";
            const isNext = m.id === nextId;
            return c.jsxs("button", {
              key: m.id, type: "button", className: "kyr-answer", disabled: off,
              "data-tour": isNext ? "next-round" : undefined,
              onClick: off ? undefined : () => onPlay(round),
              style: {
                display: "flex", alignItems: "center", gap: 12, minHeight: 54, padding: "8px 14px",
                background: isNext ? u.chalkYellow : off ? "transparent" : "#fffdf7",
                border: off ? "2px dashed #cfc3a8" : "none", boxShadow: off ? "none" : U.sm,
                color: off ? u.inkFaint : u.ink, fontFamily: C.body, fontSize: 16, fontWeight: 800, cursor: off ? "default" : "pointer", textAlign: "left"
              },
              children: [
                c.jsx("span", { style: { flex: 1 }, children: m.name }),
                status === "soon" ? c.jsx("span", { style: { fontSize: 13, fontWeight: 800 }, children: P.soon })
                  : status === "locked" ? Icons.lock(u.inkFaint)
                  : status === "cleared" ? c.jsxs("span", { style: { display: "flex", alignItems: "center", gap: 10 }, children: [
                      !quiet && c.jsx(PaperStars, { count: stars, size: 15 }),
                      c.jsx("span", { style: { fontSize: 13, color: u.inkFaint }, children: P.replay })
                    ] })
                  : c.jsx("span", { style: { fontSize: 14, fontWeight: 900 }, children: isNext ? P.upNext : P.play })
              ]
            });
          })
        })
      ]
    })
  });
}
