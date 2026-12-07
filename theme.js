// Know Your Rights · CCJT
// theme.js : the foundation every other module imports.
//
// Three jobs:
//   1. Own the React CDN import so no other file has to. Exports I / c / qc and
//      the hooks, so components import from here, not from a URL.
//   2. Hold the design tokens: u (colors), C (fonts), U (shadows).
//   3. Hold the stylesheet and inject it into <head>.
//
// ---------------------------------------------------------------------------
// THE LOOK (December 2026): A CLASSROOM CHALKBOARD
// ---------------------------------------------------------------------------
// A green chalkboard in a wood frame, with a chalk tray along the bottom. The
// frame wraps the whole browser window, so it works at any screen size; the
// game itself sits in a centered column.
// Things you read closely (answers, review cards) are on paper: notebook strips
// for answers, lined index cards for the cards.
//
// The goal is a classroom game a teacher is running: playful, but serious.
// Headings are set in a warm serif rather than handwriting (see C below).

import React from "https://esm.sh/react@18.3.1";
import { createRoot } from "https://esm.sh/react-dom@18.3.1/client";

// ---------------------------------------------------------------------------
// React runtime
// ---------------------------------------------------------------------------
export const I = React;

// The automatic JSX runtime calls jsx(type, props, key). React.createElement
// wants key inside props, so fold it back in and spread children.
function makeEl(type, props, key) {
  const { children, ...rest } = props || {};
  if (key !== undefined) rest.key = key;
  if (Array.isArray(children)) return React.createElement(type, rest, ...children);
  if (children === undefined) return React.createElement(type, rest);
  return React.createElement(type, rest, children);
}

export const c = { jsx: makeEl, jsxs: makeEl, Fragment: React.Fragment };
export const qc = createRoot;
export const { useState, useEffect, useRef, useMemo } = React;

// ---------------------------------------------------------------------------
// Design tokens
// ---------------------------------------------------------------------------
export const u = {
  // The board and its frame
  board: "#2e4a3c",
  boardDeep: "#263f33",
  wood: "#7a4e26",
  woodDark: "#6b4220",
  woodLight: "#8a5a2c",

  // Chalk, for anything written on the board
  chalk: "#f4f1e8",
  chalkDim: "rgba(244,241,232,0.78)",
  chalkFaint: "rgba(244,241,232,0.55)",
  chalkGhost: "rgba(244,241,232,0.28)",
  chalkYellow: "#f7e39a",
  chalkYellowDeep: "#c9b25a",
  chalkPink: "#f4b3b3",
  chalkGreen: "#bfe6c4",
  chalkBlue: "#b5d8f2",

  // Paper, for anything read closely
  paper: "#fbf7ec",
  paperRule: "#cfe0ee",
  paperMargin: "#f2a7a0",
  indexWhite: "#fffdf7",
  indexYellow: "#fff3b5",
  indexYellowRule: "#e6d48c",
  indexRed: "#e0574a",
  paperRight: "#e3f4e5",
  paperWrong: "#fbeceb",
  ink: "#2b2b2b",
  inkDim: "#5a4a35",
  inkFaint: "#7a6a55",
  penRed: "#c0392b",
  penGreen: "#2c8a4b",
  pinRed: "#e0574a",
  pinBlue: "#3b82c4",
  pinGreen: "#2c8a4b",

  // Older names, still read by tutorial.js. They map onto the paper palette so
  // the tour card looks like a note on the board.
  bg: "#2e4a3c", bgWarm: "#2e4a3c", surface: "#fbf7ec", surfaceHigh: "#fffdf7",
  surfaceWarm: "#f3ecdc", outline: "#2b2b2b", borderLight: "#e0d4bd",
  brand: "#2e4a3c", brandBright: "#f7e39a", brandDeep: "#1f3a2c",
  brandSoft: "#fff3b5", brandSofter: "#fbf7ec", terra: "#c0392b", terraSoft: "#fbeceb",
  mustard: "#c9b25a", mustardSoft: "#fff3b5", text: "#2b2b2b", textDim: "#5a4a35",
  textMuted: "#7a6a55", textOnDark: "#fbf7ec", red: "#c0392b", green: "#2c8a4b",
  blue: "#3b82c4", blueBg: "#e3eef8", cardBack: "#2e4a3c"
};

// C = font stacks. Fraunces, a warm serif, is used for headings on the board.
// Source Sans 3 is everything else, because it stays readable when small.
// The handwriting font was dropped in December 2026: these topics are serious,
// and some players carry real trauma from them. The board and the paper keep
// the personality; the type should read like we take the subject seriously.
// (The token is still called "chalk" so older code keeps working.)
export const C = {
  chalk: "'Fraunces', Georgia, 'Times New Roman', serif",
  body: "'Source Sans 3', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  display: "'Source Sans 3', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  mono: "'Source Sans 3', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
};

// U = soft drop shadows, like paper pinned to a board.
export const U = {
  sm: "0 3px 0 rgba(0,0,0,0.25)",
  md: "0 4px 0 rgba(0,0,0,0.28)",
  lg: "0 5px 0 rgba(0,0,0,0.3)",
  xl: "0 8px 0 rgba(0,0,0,0.3)"
};

// ---------------------------------------------------------------------------
// Brand
// ---------------------------------------------------------------------------
// The CCJT mark. Tries the SVG first, falls back to the PNG, and hides itself
// entirely if neither loads, so a missing asset never shows a broken image.
export const LOGO = {
  path: "./ccjt-logo.svg",
  fallbackPath: "./ccjt-logo.png",
  alt: "CCJT",
  url: "https://ccjtkalamazoo.org",
};

// ---------------------------------------------------------------------------
// Stylesheet
// ---------------------------------------------------------------------------
const STYLE_ID = "kyr-styles";
const FONT_ID = "kyr-fonts";
const FONT_HREF = "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Source+Sans+3:wght@500;600;700;800;900&display=swap";

export const CSS_TEXT = `
  html, body { background: ${u.board}; }
  body { margin: 0; }

  /* The board fills the window. The frame is its border, so it fits any size. */
  .kyr-board {
    width: 100%;
    min-height: 100vh; min-height: 100dvh;
    box-sizing: border-box;
    border: 10px solid ${u.wood};
    background:
      radial-gradient(circle at 30% 12%, rgba(255,255,255,0.05), transparent 45%),
      radial-gradient(circle at 80% 85%, rgba(255,255,255,0.04), transparent 40%),
      ${u.board};
    color: ${u.chalk};
    font-family: ${C.body};
    display: flex; flex-direction: column;
    overflow-x: hidden;
  }
  .kyr-col {
    flex: 1 0 auto; width: 100%; max-width: 580px; box-sizing: border-box;
    margin: 0 auto;
    padding: max(env(safe-area-inset-top), 14px) 18px 18px;
    display: flex; flex-direction: column;
  }
  .kyr-tray {
    flex-shrink: 0; height: 20px; background: ${u.woodDark};
    border-top: 3px solid ${u.woodLight};
    display: flex; align-items: center; gap: 10px; padding: 0 30px;
    padding-bottom: env(safe-area-inset-bottom);
  }
  .kyr-tray span { display: block; height: 8px; border-radius: 4px; }
  .kyr-footer {
    display: flex; align-items: flex-end; justify-content: space-between;
    gap: 12px; padding-top: 18px; margin-top: auto;
  }
  .kyr-logo { background: transparent; border: none; padding: 4px; cursor: pointer; line-height: 0; opacity: 0.85; -webkit-tap-highlight-color: transparent; }
  .kyr-logo:hover, .kyr-logo:focus-visible { opacity: 1; }
  .kyr-logo img { height: 72px; width: auto; display: block; }
  .kyr-privacy { color: ${u.chalkDim}; font-size: 14px; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; padding: 10px 4px; }
  .kyr-privacy:hover, .kyr-privacy:focus-visible { color: ${u.chalk}; }

  .kyr-btn { -webkit-tap-highlight-color: transparent; transition: transform 0.08s, filter 0.12s; }
  .kyr-btn:not(:disabled):active { transform: translateY(3px); }
  .kyr-btn:not(:disabled):hover { filter: brightness(1.04); }
  .kyr-btn:focus-visible, .kyr-answer:focus-visible, .kyr-link:focus-visible { outline: 3px solid ${u.chalkYellow}; outline-offset: 3px; }
  .kyr-answer { -webkit-tap-highlight-color: transparent; transition: transform 0.08s, box-shadow 0.12s; }
  .kyr-answer:not(:disabled):active { transform: translateY(2px); }

  .kyr-tour-card { font-weight: 800; }

  /* The sound switch: a chalk-outlined tag with an icon and a word. */
  .kyr-sound {
    display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 14px 0 11px;
    border: 2px solid ${u.chalkGhost}; border-radius: 22px; background: rgba(244,241,232,0.04);
    color: ${u.chalkFaint}; font-family: ${C.body}; font-size: 14px; font-weight: 800; letter-spacing: 0.3px;
    cursor: pointer; transition: border-color 0.15s, color 0.15s, background 0.15s;
  }
  .kyr-sound.is-on { border-color: rgba(247,227,154,0.55); color: ${u.chalkYellow}; background: rgba(247,227,154,0.08); }
  .kyr-sound:hover { border-color: ${u.chalkDim}; color: ${u.chalk}; }
  .kyr-sound.is-on:hover { border-color: ${u.chalkYellow}; color: ${u.chalkYellow}; }
  .kyr-sound-waves { animation: kyr-waves 1.8s ease-in-out infinite; transform-origin: 13px 12px; }
  @keyframes kyr-waves { 0%,100% { opacity: 1; } 50% { opacity: 0.45; } }
  .kyr-sound-label { white-space: nowrap; }
  .kyr-sound-wrap { position: relative; display: inline-flex; }
  .kyr-strip { display: flex; justify-content: flex-end; min-height: 44px; margin-bottom: 6px; }
  .kyr-sound-card {
    position: absolute; top: calc(100% + 8px); right: 0; z-index: 250; min-width: 220px;
    background: ${u.paper}; color: ${u.ink}; box-shadow: 0 6px 0 rgba(0,0,0,0.3); padding: 6px;
    display: flex; flex-direction: column; animation: kyr-fade-in 0.15s ease-out;
  }
  .kyr-sound-card::before { content: ""; position: absolute; top: -7px; right: 22px; width: 14px; height: 14px; background: ${u.paper}; transform: rotate(45deg); }
  .kyr-sound-row {
    position: relative; display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 48px; padding: 0 10px;
    background: transparent; border: none; border-radius: 8px; color: ${u.ink}; font-family: ${C.body}; font-size: 16px; font-weight: 700; cursor: pointer; text-align: left;
  }
  .kyr-sound-row:hover { background: #f1ead9; }
  .kyr-sound-row:focus-visible { outline: 3px solid ${u.chalkYellowDeep}; outline-offset: 1px; }
  .kyr-switch { width: 44px; height: 26px; border-radius: 13px; background: #cfc3a8; position: relative; flex: none; transition: background 0.15s; }
  .kyr-switch span { position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,0.3); transition: transform 0.15s; }
  .kyr-switch.is-on { background: ${u.penGreen}; }
  .kyr-switch.is-on span { transform: translateX(18px); }

  /* Layout helpers. Phones get one column; laptops and desktops (900px and
     up) get a wider board so the screen is not mostly empty:
       .kyr-narrow     screens that read best narrow (cards, ratings, results)
       .kyr-folders    folder grids: 2 across on phones, 4 on wide screens
       .kyr-answers    answers: stacked on phones, 2 columns on wide screens
       .kyr-pair       two things side by side on wide screens (Continue + partner)
       .kyr-cta        the main button: full width on phones, centered on wide
       .kyr-shelf      the home screen's row of topics: swipe sideways on phones */
  .kyr-narrow { width: 100%; max-width: 600px; margin: 0 auto; flex: 1 0 auto; display: flex; flex-direction: column; }
  .kyr-wide { width: 100%; flex: 1 0 auto; display: flex; flex-direction: column; }
  .kyr-folders { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px 14px; }
  .kyr-answers { display: flex; flex-direction: column; gap: 12px; }
  .kyr-pair { display: flex; flex-direction: column; gap: 18px; }
  .kyr-pair > * { flex: 1 1 0; }
  .kyr-cta { width: 100%; }
  .kyr-home { display: flex; flex-direction: column; gap: 18px; flex: 1; }
  .kyr-home-top { display: flex; flex-direction: column; gap: 18px; flex: 1 0 auto; }
  .kyr-home-title { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 16px; min-height: 40vh; }
  .kyr-home-play { display: flex; flex-direction: column; gap: 14px; }
  .kyr-shelf { display: grid; grid-auto-flow: column; grid-auto-columns: 46%; gap: 14px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 16px 2px 8px; margin: 0 -2px; }
  .kyr-shelf > * { scroll-snap-align: start; }

  @media (min-width: 900px) {
    .kyr-col { max-width: 1120px; padding-left: 40px; padding-right: 40px; }
    .kyr-folders { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px 18px; }
    .kyr-answers { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    .kyr-answers > * { min-height: 84px; }
    .kyr-pair { flex-direction: row; align-items: stretch; }
    .kyr-pair > :first-child { flex: 2 1 0; }
    .kyr-pair > :last-child { flex: 3 1 0; }
    .kyr-cta { max-width: 380px; margin-left: auto; margin-right: auto; }
    .kyr-home-top { display: grid; grid-template-columns: 1.3fr 1fr; gap: 56px; align-items: end; margin-top: 40px; flex: none; }
    .kyr-home-title { min-height: 0; }
    .kyr-home-title h1 { font-size: 80px !important; }
    .kyr-home-shelf { margin-top: auto; }
    .kyr-home-play .kyr-btn.kyr-big { min-height: 96px !important; font-size: 30px !important; letter-spacing: 2px !important; border-bottom-width: 8px !important; border-radius: 16px !important; }
    .kyr-shelf { grid-auto-flow: row; grid-template-columns: repeat(5, minmax(0, 1fr)); overflow: visible; margin-top: auto; }
    .kyr-home { gap: 28px; }
    .kyr-question { font-size: 30px !important; max-width: 900px; }
  }

  @keyframes kyr-fade-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
  @keyframes kyr-pop { 0% { transform: scale(0.4); opacity: 0; } 60% { transform: scale(1.15); opacity: 1; } 100% { transform: scale(1); } }
  @keyframes kyr-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-8px); } 40% { transform: translateX(8px); } 60% { transform: translateX(-5px); } 80% { transform: translateX(5px); } }
  @keyframes kyr-draw { from { stroke-dashoffset: 40; } to { stroke-dashoffset: 0; } }
  @keyframes kyr-strike { from { background-size: 0% 3px; } to { background-size: 100% 3px; } }
  @keyframes kyr-crack { 0% { transform: scale(1); opacity: 1; } 40% { transform: scale(1.25) rotate(-8deg); } 100% { transform: scale(1); opacity: 0.55; } }
  @keyframes kyr-tick { 0% { transform: translateY(0); } 40% { transform: translateY(-6px) scale(1.12); } 100% { transform: none; } }
  @keyframes kyr-square-in { 0% { transform: scale(0.3); opacity: 0; } 70% { transform: scale(1.1); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
  @keyframes kyr-stamp { 0% { transform: scale(2.2) rotate(-12deg); opacity: 0; } 70% { transform: scale(0.92); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
  @keyframes kyr-pulse { 0%,100% { box-shadow: 0 0 0 0 rgba(247,227,154,0.45); } 50% { box-shadow: 0 0 0 8px rgba(247,227,154,0); } }
  @keyframes kyr-dust { 0% { opacity: 0.9; transform: translateY(0) scale(1); } 100% { opacity: 0; transform: translateY(-40px) scale(1.6); } }

  @media (min-width: 900px) {
    .kyr-col { padding-top: 26px; }
    .kyr-logo img { height: 96px; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
  }
`;

// Injects the font link and style block. Safe to call repeatedly.
export function injectStyles() {
  if (typeof document === "undefined") return;
  if (!document.getElementById(FONT_ID)) {
    const link = document.createElement("link");
    link.id = FONT_ID;
    link.rel = "stylesheet";
    link.href = FONT_HREF;
    document.head.appendChild(link);
  }
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = CSS_TEXT;
    document.head.appendChild(style);
  }
}
