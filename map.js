// Know Your Rights · CCJT
// map.js : the topics screen, plus the folder and partner pieces the chapter
// screen and title screen share.
//
// ---------------------------------------------------------------------------
// WHAT IS ON THIS SCREEN, TOP TO BOTTOM
// ---------------------------------------------------------------------------
//   1. Continue: one yellow bar back into the round the player was on.
//   2. Featured partner topics: a framed card, the only framed thing on the
//      board, because a partner paid for that spot.
//   3. The topics, as folders in a two-column grid. Each topic has its own tab
//      color. Papers stick out of a folder as its chapters get done. Topics not
//      written yet are dashed chalk outlines marked "Coming soon".
//   4. Special topics (resisting and obstructing): dashed yellow tiles, so they
//      never look like a paid partner spot.
//   5. How to play, and Start over.
//
// ---------------------------------------------------------------------------
// TOPIC SETTINGS IN meta.json (all optional)
// ---------------------------------------------------------------------------
//   "color": "#d9b27c"      the folder tab color. Without it, TOPIC_COLORS below.
//   "order": "any"          chapters can be played in any order (state.js).
//   "quiet": true           every chapter uses quiet mode (engine.js).
//   "partner": {            makes it a partner (sponsored) topic:
//     "name": "Partner name",
//     "logo": "content/<topic>/logo.png",   optional
//     "blurb": "One line on what the topic teaches.",
//     "helpUrl": "https://...",              the partner's help page
//     "helpText": "Free and private. Call or text any time."
//   }
// A partner topic shows as the featured card here and on the title screen,
// gets a "Made with" bar on its chapter screen, and a help card at the end of
// each chapter.
//
// TO PUT A CHAPTER LIVE, nothing in this file changes:
//   1. Write content/<district>/NN-<slug>.json against the schema.
//   2. Get it attorney reviewed and fill in reviewedBy / reviewedAt.
//   3. Set that chapter's "live": true in the district's meta.json, and the
//      district's own "live": true once you want it reachable.

import { c, u, C, U, useState, useEffect } from "./theme.js";
import { R } from "./copy.js";
import { Chalk, Btn, Modal } from "./ui.js";
import { loadDistricts } from "./content.js";
import { topicProgress, nextRound, hasProgress } from "./state.js";

// Tab colors from the 2027 topic plan. A topic's meta.json "color" wins.
const TOPIC_COLORS = {
  stop: "#a9cf9b",
  court: "#d9b27c",
  arrest: "#d9b27c",
  jail: "#b9dc8f",
  juvenile: "#c6dc9a",
  bystander: "#e8b48e",
  after: "#9ccfc4",
  saying: "#c9b88a"
};
const FALLBACK_COLORS = ["#a9cf9b", "#d9b27c", "#b9dc8f", "#c6dc9a", "#e8b48e", "#9ccfc4", "#c9b88a"];
export function topicColor(d, i = 0) {
  return (d && d.color) || TOPIC_COLORS[d && d.id] || FALLBACK_COLORS[i % FALLBACK_COLORS.length];
}

// How many papers stick out of a folder: one per third of the way done.
export function papersFor(done, total) {
  if (!total || done <= 0) return 0;
  if (done >= total) return 3;
  return done / total >= 0.5 ? 2 : 1;
}

// ---------------------------------------------------------------------------
// Folder : a paper folder with a colored tab. Used for topics and chapters.
// ---------------------------------------------------------------------------
// papers: 0 to 3 sheets sticking out of the top.
// sticker: a gold star sticker on the corner (a perfect chapter).
// highlight: the yellow outline for "in progress".
const PAPER_TILT = [-3, 2, -1];
export function Folder({ color, label, labelColor = u.inkFaint, title, footer, papers = 0, sticker, highlight, onClick, disabled, ariaLabel, dim, ...rest }) {
  const Tag = onClick && !disabled ? "button" : "div";
  return c.jsxs(Tag, {
    ...rest,
    type: Tag === "button" ? "button" : undefined,
    className: Tag === "button" ? "kyr-answer" : undefined,
    onClick: onClick && !disabled ? onClick : undefined,
    "aria-label": ariaLabel,
    style: { position: "relative", display: "flex", flexDirection: "column", background: "transparent", border: "none", padding: 0, textAlign: "left", fontFamily: C.body, color: u.ink, cursor: Tag === "button" ? "pointer" : "default", opacity: dim ? 0.5 : 1 },
    children: [
      // The back of the folder (the tab), then the papers inside it, then the
      // front of the folder, stacked in that order.
      c.jsx("span", { "aria-hidden": true, style: { position: "relative", zIndex: 1, alignSelf: "flex-start", width: "50%", height: 11, background: color, borderRadius: "6px 6px 0 0" } }),
      c.jsx("span", { "aria-hidden": true, style: { position: "relative", zIndex: 2, display: "block", height: 0 }, children:
        Array.from({ length: papers }, (_, j) => c.jsx("span", { key: j, style: {
          position: "absolute", top: -16 - j * 5, left: 22 + j * 14, width: "60%", height: 34,
          background: "#ffffff", border: "1px solid #e6dcc6", transform: `rotate(${PAPER_TILT[j]}deg)`, boxShadow: "0 1px 0 rgba(0,0,0,0.1)"
        } }))
      }),
      c.jsxs("span", { style: {
        position: "relative", zIndex: 3, flex: 1, background: u.paper, borderTop: `4px solid ${color}`,
        boxShadow: highlight ? `0 0 0 3px ${u.chalkYellow}, 0 5px 0 3px rgba(0,0,0,0.25)` : U.sm,
        minHeight: 112, padding: "10px 12px 12px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 6, boxSizing: "border-box"
      }, children: [
        sticker && c.jsx("span", { "aria-hidden": true, style: { position: "absolute", top: -12, right: -8, width: 34, height: 34, borderRadius: "50%", background: "radial-gradient(circle at 35% 30%, #fff6c8, #f2c94c 55%, #d4a72c)", boxShadow: "0 2px 0 rgba(0,0,0,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, color: "#fff", textShadow: "0 1px 0 rgba(0,0,0,0.25)", transform: "rotate(10deg)", animation: "kyr-stamp 0.5s ease-out both" }, children: "★" }),
        label && c.jsx("span", { style: { fontSize: 12, fontWeight: 800, letterSpacing: 0.5, color: labelColor }, children: label }),
        c.jsx("span", { style: { fontFamily: C.chalk, fontWeight: 600, fontSize: 17, lineHeight: 1.18, paddingRight: sticker ? 18 : 0 }, children: title }),
        footer
      ] })
    ]
  });
}

// A folder that does not exist yet: a dashed chalk outline.
export function SoonFolder({ label, title }) {
  const line = "2px dashed rgba(244,241,232,0.4)";
  return c.jsxs("div", { "aria-label": `${title}. ${R.topics.soon}`, style: { display: "flex", flexDirection: "column", color: u.chalkFaint }, children: [
    c.jsx("span", { "aria-hidden": true, style: { alignSelf: "flex-start", width: "50%", height: 11, border: line, borderBottom: 0, borderRadius: "6px 6px 0 0", boxSizing: "border-box" } }),
    c.jsxs("span", { style: { flex: 1, border: line, minHeight: 112, padding: "10px 12px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 6, boxSizing: "border-box" }, children: [
      label && c.jsx("span", { style: { fontSize: 12, fontWeight: 800 }, children: label }),
      c.jsx("span", { style: { fontFamily: C.chalk, fontWeight: 600, fontSize: 17, lineHeight: 1.18 }, children: title }),
      c.jsxs("span", { style: { display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 800 }, children: [
        c.jsxs("svg", { width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, children: [
          c.jsx("path", { d: "M4 20l4-1 11-11-3-3L5 16z" }), c.jsx("path", { d: "M14 6l3 3" })
        ] }),
        R.topics.soon
      ] })
    ] })
  ] });
}

// A three-part bar, one part per round, or a plain bar for a ratio.
export function RoundBar({ done, of = 3 }) {
  return c.jsx("span", { "aria-hidden": true, style: { display: "flex", gap: 4 }, children:
    Array.from({ length: of }, (_, i) => c.jsx("span", { key: i, style: { flex: 1, height: 7, borderRadius: 4, background: i < done ? u.penGreen : "#e6dcc6" } }))
  });
}
function RatioBar({ value }) {
  return c.jsx("span", { "aria-hidden": true, style: { display: "block", height: 6, borderRadius: 3, background: "#e6dcc6" }, children:
    c.jsx("span", { style: { display: "block", height: "100%", width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`, borderRadius: 3, background: u.penGreen } })
  });
}

// ---------------------------------------------------------------------------
// The partner's logo, or their name if there is no logo file.
// ---------------------------------------------------------------------------
export function PartnerLogo({ partner, height = 40, onDark }) {
  const [broken, setBroken] = useState(false);
  if (partner.logo && !broken) {
    return c.jsx("img", { src: partner.logo, alt: partner.name, onError: () => setBroken(true), style: { height, width: "auto", maxWidth: 140, objectFit: "contain", display: "block", flexShrink: 0 } });
  }
  return c.jsx("span", { style: { fontWeight: 800, fontSize: 14, color: onDark ? u.chalk : u.inkDim }, children: partner.name });
}

// The featured partner card: framed in wood, the one framed thing on the board.
export function PartnerCard({ district, onOpen }) {
  const p = district.partner;
  const P = R.partner;
  return c.jsxs("button", {
    type: "button", className: "kyr-answer", onClick: onOpen,
    "aria-label": `${P.tag}: ${titleCase(district.name)}, ${P.with(p.name)}`,
    style: { position: "relative", display: "block", width: "100%", textAlign: "left", background: u.wood, padding: 8, border: "none", cursor: "pointer", boxShadow: `0 6px 0 rgba(0,0,0,0.3), inset 0 0 0 2px ${u.woodLight}`, fontFamily: C.body },
    children: [
      c.jsx("span", { style: { position: "absolute", top: -8, right: 14, background: u.chalkYellow, color: u.brandDeep, fontSize: 11, fontWeight: 900, letterSpacing: 1.5, padding: "4px 10px", borderRadius: 3, boxShadow: "0 2px 0 rgba(0,0,0,0.25)" }, children: P.featured }),
      c.jsxs("span", { style: { display: "flex", flexDirection: "column", gap: 12, background: u.paper, color: u.ink, padding: 16 }, children: [
        c.jsxs("span", { style: { display: "flex", alignItems: "center", gap: 12 }, children: [
          p.logo && c.jsx(PartnerLogo, { partner: p, height: 44 }),
          c.jsxs("span", { style: { display: "flex", flexDirection: "column" }, children: [
            c.jsx("span", { style: { fontSize: 12, fontWeight: 900, letterSpacing: 1, color: u.inkDim }, children: P.tag }),
            c.jsx("span", { style: { fontSize: 14, fontWeight: 700, color: u.inkDim }, children: P.with(p.name) })
          ] })
        ] }),
        c.jsx("span", { style: { fontFamily: C.chalk, fontWeight: 600, fontSize: 28, lineHeight: 1.05 }, children: titleCase(district.name) }),
        p.blurb && c.jsx("span", { style: { fontSize: 15, fontWeight: 600, lineHeight: 1.4 }, children: p.blurb }),
        c.jsx("span", { style: { alignSelf: "flex-start", background: u.board, color: u.chalk, borderRadius: 10, padding: "10px 18px", fontSize: 15, fontWeight: 900, letterSpacing: 1 }, children: P.play })
      ] })
    ]
  });
}

// The small partner card under PLAY on the title screen.
export function PartnerHomeCard({ district, onOpen }) {
  const p = district.partner;
  return c.jsxs("button", {
    type: "button", className: "kyr-answer", onClick: onOpen,
    style: { width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", background: "transparent", color: u.chalk, border: "2px dashed rgba(247,227,154,0.7)", borderRadius: 10, cursor: "pointer", textAlign: "left", fontFamily: C.body },
    children: [
      p.logo && c.jsx(PartnerLogo, { partner: p, height: 34, onDark: true }),
      c.jsxs("span", { style: { flex: 1, display: "flex", flexDirection: "column" }, children: [
        c.jsx("span", { style: { fontSize: 11, fontWeight: 900, letterSpacing: 1, color: u.chalkYellow }, children: R.partner.homeTag }),
        c.jsx("span", { style: { fontSize: 16, fontWeight: 800 }, children: `${titleCase(district.name)}, ${R.partner.with(p.name)}` })
      ] }),
      c.jsx("span", { "aria-hidden": true, style: { fontSize: 24, color: u.chalkDim }, children: "›" })
    ]
  });
}

// ---------------------------------------------------------------------------
// The topics screen
// ---------------------------------------------------------------------------
export function TopicsScreen({ session, onOpenDistrict, onPlaySpecial, onPlayTutorial, onContinue, onStartOver, onDistricts }) {
  const T = R.topics;
  const [districts, setDistricts] = useState(null);
  const [error, setError] = useState(null);
  const [tries, setTries] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    let alive = true;
    setError(null);
    loadDistricts()
      .then((list) => {
        if (!alive) return;
        setDistricts(list);
        if (onDistricts) onDistricts(list);
      })
      .catch((e) => { if (alive) setError(e.message || String(e)); });
    return () => { alive = false; };
  }, [tries]); // eslint-disable-line

  const header = c.jsx(Chalk, { as: "h1", size: 44, style: { marginBottom: 18 }, children: T.title });

  if (error) {
    return c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 14 }, children: [
      header,
      c.jsx(Chalk, { size: 26, color: u.chalkPink, children: T.loadErrorTitle }),
      c.jsx("p", { style: { margin: 0, color: u.chalkDim }, children: T.loadErrorBody }),
      c.jsx(Btn, { onClick: () => setTries((n) => n + 1), children: T.retryLabel })
    ] });
  }

  if (!districts) {
    return c.jsxs("div", { children: [header, c.jsx(Chalk, { size: 24, color: u.chalkDim, children: T.loading })] });
  }

  const partners = districts.filter((d) => d.live && d.partner);
  const regular = districts.filter((d) => !d.partner);
  const ordered = [...regular.filter((d) => d.live), ...regular.filter((d) => !d.live)];

  // Continue: the last topic played, if it still has a round to play.
  const last = session.lastTopic && districts.find((d) => d.id === session.lastTopic && d.live);
  const cont = last ? nextRound(session, last) : null;
  const showCont = cont && topicProgress(session, last).started;

  return c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 20, animation: "kyr-fade-in 0.3s ease-out" }, children: [
    header,

    (showCont || partners.length > 0) && c.jsxs("div", { className: "kyr-pair", children: [
    showCont && c.jsxs("button", {
      type: "button", className: "kyr-btn", "data-tour": "continue",
      onClick: () => onContinue(last, cont.chapter, cont.round),
      style: { display: "flex", alignItems: "center", gap: 10, textAlign: "left", background: u.chalkYellow, color: u.brandDeep, border: "none", borderBottom: `6px solid ${u.chalkYellowDeep}`, borderRadius: 10, minHeight: 64, padding: "10px 14px", cursor: "pointer", fontFamily: C.body },
      children: [
        c.jsxs("span", { style: { flex: 1, display: "flex", flexDirection: "column" }, children: [
          c.jsx("span", { style: { fontSize: 12, fontWeight: 900, letterSpacing: 1 }, children: T.continueEyebrow }),
          c.jsx("span", { style: { fontSize: 17, fontWeight: 800, lineHeight: 1.25 }, children: T.continueLine(titleCase(last.name), titleCase(cont.chapter.name), cont.chapter.micro[cont.round - 1].name) })
        ] }),
        c.jsx("span", { "aria-hidden": true, style: { fontSize: 28, lineHeight: 1 }, children: "›" })
      ]
    }),

    partners[0] && c.jsx(PartnerCard, { district: partners[0], onOpen: () => onOpenDistrict(partners[0]) }, "partner-" + partners[0].id)
    ] }),
    ...partners.slice(1).map((d) => c.jsx(PartnerCard, { district: d, onOpen: () => onOpenDistrict(d) }, "partner-" + d.id)),

    c.jsx("div", { className: "kyr-folders", style: { paddingTop: 8 }, children:
      ordered.map((d, i) => {
        const name = titleCase(d.name);
        if (!d.live) return c.jsx(SoonFolder, { title: name }, d.id);
        const p = topicProgress(session, d);
        const quiet = !!d.quiet;
        return c.jsx(Folder, {
          key: d.id, "data-tour": i === 0 ? "topic" : undefined,
          color: topicColor(d, i), title: name,
          papers: papersFor(p.roundsCleared, p.roundsTotal),
          highlight: false,
          label: p.done ? "✓" : null, labelColor: u.penGreen,
          onClick: () => onOpenDistrict(d),
          ariaLabel: `${name}. ${T.chaptersDone(p.roundsCleared, p.roundsTotal)}${quiet ? "" : `, ${p.stars} stars`}`,
          footer: c.jsxs("span", { style: { display: "flex", flexDirection: "column", gap: 5 }, children: [
            c.jsxs("span", { style: { display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 800, color: u.inkDim }, children: [
              c.jsx("span", { children: T.chaptersDone(p.roundsCleared, p.roundsTotal) }),
              !quiet && p.stars > 0 && c.jsx("span", { style: { color: "#8a6a00" }, children: "★ " + p.stars })
            ] }),
            c.jsx(RatioBar, { value: p.roundsTotal ? p.roundsCleared / p.roundsTotal : 0 })
          ] })
        });
      })
    }),

    c.jsx(Chalk, { as: "h2", size: 28, color: u.chalkDim, style: { marginTop: 8, marginBottom: -6 }, children: T.specialTitle }),
    c.jsx("div", { className: "kyr-folders", children: [
      c.jsxs("button", {
        key: "ro", type: "button", className: "kyr-answer", onClick: onPlaySpecial,
        style: { minHeight: 112, padding: "10px 12px 12px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 6, background: "transparent", border: `2.5px dashed ${u.chalkYellow}`, color: u.chalk, textAlign: "left", cursor: "pointer", fontFamily: C.body, boxSizing: "border-box" },
        children: [
          c.jsx("span", { style: { alignSelf: "flex-start", fontSize: 11, fontWeight: 900, letterSpacing: 1, padding: "2px 6px", borderRadius: 4, background: u.chalkYellow, color: u.brandDeep }, children: T.specialTag }),
          c.jsxs("span", { style: { display: "flex", flexDirection: "column", gap: 3 }, children: [
            c.jsx("span", { style: { fontSize: 16, fontWeight: 800, lineHeight: 1.2 }, children: titleCase(R.ro.bannerTitle) }),
            c.jsx("span", { style: { fontSize: 12, fontWeight: 700, color: u.chalkDim }, children: T.specialSub })
          ] })
        ]
      })
    ] }),

    c.jsxs("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", gap: 2, marginTop: 6 }, children: [
      c.jsx(Btn, { variant: "text", full: false, onClick: onPlayTutorial, style: { textDecoration: "underline", textUnderlineOffset: 3 }, children: T.howLabel }),
      c.jsx("p", { style: { margin: 0, fontSize: 13, lineHeight: 1.45, color: u.chalkFaint, textAlign: "center" }, children: T.savedNote }),
      hasProgress(session) && c.jsx(Btn, { variant: "text", full: false, onClick: () => setConfirmReset(true), style: { fontSize: 14, color: u.chalkFaint, textDecoration: "underline", textUnderlineOffset: 3 }, children: T.startOverLabel })
    ] }),

    confirmReset && c.jsx(Modal, {
      title: T.startOverTitle, body: T.startOverBody,
      primaryLabel: T.startOverYes, secondaryLabel: T.startOverNo, danger: true,
      onPrimary: () => { setConfirmReset(false); onStartOver(); },
      onSecondary: () => setConfirmReset(false)
    })
  ] });
}

// "THE COURTHOUSE" reads better as "The Courthouse" in a sentence-case card.
export function titleCase(s) {
  return String(s || "").toLowerCase().replace(/(^|[\s(-])([a-z])/g, (m, a, b) => a + b.toUpperCase())
    .replace(/\b(And|The|Of|In|On|At|To|For|A|An)\b/g, (w, _x, off) => (off === 0 ? w : w.toLowerCase()));
}
