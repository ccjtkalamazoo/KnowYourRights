// Know Your Rights · CCJT
// ui.js : the shared component kit.
//
// Everything here is presentational and reusable: no game logic, no knowledge of
// questions or rounds. The engine, the topics screen and the topic path all
// build on these.
//
// The look is a classroom chalkboard (see theme.js). Two surfaces:
//   * the BOARD, where headings are written in chalk, and
//   * PAPER (notebook strips, index cards, pinned notes) for anything read
//     closely, because dark ink on paper is the most readable thing on screen.

import { c, u, C, U, LOGO, useState, useEffect, useRef } from "./theme.js";

// ---------------------------------------------------------------------------
// Board : the page frame every screen sits inside.
// ---------------------------------------------------------------------------
// The wood frame wraps the whole window and the chalk tray sits along the
// bottom, so the frame works at any screen size. The footer (CCJT logo on the
// left, Privacy on the right) is on every screen, because data is recorded
// during play, not just on the title screen.
export function Board({ children, onLogoClick, hideFooter, shake }) {
  return c.jsxs("div", {
    className: "kyr-board",
    children: [
      c.jsxs("div", {
        className: "kyr-col",
        style: { animation: shake ? "kyr-shake 0.45s" : "none" },
        children: [
          children,
          !hideFooter && c.jsxs("div", { className: "kyr-footer", children: [
            c.jsx("button", {
              type: "button", className: "kyr-logo", onClick: onLogoClick,
              "aria-label": "About CCJT (opens ccjtkalamazoo.org)",
              children: c.jsx("img", {
                src: LOGO.path, alt: LOGO.alt,
                onError: (e) => {
                  const el = e.currentTarget;
                  if (LOGO.fallbackPath && !el.dataset.triedFallback) { el.dataset.triedFallback = "1"; el.src = LOGO.fallbackPath; }
                  else el.style.display = "none";
                }
              })
            }),
            c.jsx("a", { href: "privacy.html", className: "kyr-privacy kyr-link", children: "Privacy" })
          ] })
        ]
      }),
      c.jsxs("div", { className: "kyr-tray", "aria-hidden": true, children: [
        c.jsx("span", { style: { width: 40, background: u.chalk } }),
        c.jsx("span", { style: { width: 26, background: u.chalkYellow } }),
        c.jsx("span", { style: { marginLeft: "auto", width: 54, height: 14, borderRadius: 3, background: "#3a3a3a" } })
      ] })
    ]
  });
}

// ---------------------------------------------------------------------------
// Text on the board
// ---------------------------------------------------------------------------
export function Chalk({ as = "span", size = 24, color = u.chalk, style, children, ...rest }) {
  return c.jsx(as, {
    ...rest,
    // Sizes across the game were set for the old handwriting font, which runs
    // small. The serif runs larger, so every heading is scaled to match.
    style: { fontFamily: C.chalk, fontWeight: 600, fontSize: Math.round(size * 0.8), lineHeight: 1.12, color, margin: 0, ...style },
    children
  });
}

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------
// primary: chalk yellow, the one thing to do on a screen.
// outline: chalk-outlined, for a second choice.
// text:    a plain chalk link, for the quietest choice.
export function Btn({ variant = "primary", onClick, disabled, children, style, full = true, ...rest }) {
  const base = {
    fontFamily: C.body, cursor: disabled ? "default" : "pointer", boxSizing: "border-box",
    display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
    width: full ? "100%" : "auto", textAlign: "center", textDecoration: "none"
  };
  const looks = {
    primary: {
      background: disabled ? "rgba(247,227,154,0.35)" : u.chalkYellow, color: u.brandDeep,
      border: "none", borderBottom: `6px solid ${disabled ? "rgba(201,178,90,0.35)" : u.chalkYellowDeep}`,
      borderRadius: 12, minHeight: 56, padding: "10px 18px", fontSize: 19, fontWeight: 900, letterSpacing: 1
    },
    outline: {
      background: "transparent", color: u.chalk, border: `2.5px solid ${u.chalkDim}`,
      borderRadius: 12, minHeight: 52, padding: "10px 18px", fontSize: 17, fontWeight: 800
    },
    text: {
      background: "transparent", color: u.chalkDim, border: "none",
      minHeight: 48, padding: "8px 12px", fontSize: 16, fontWeight: 800
    }
  };
  return c.jsx("button", {
    type: "button", className: "kyr-btn", onClick: disabled ? undefined : onClick, disabled,
    style: { ...base, ...looks[variant], ...style },
    ...rest,
    children
  });
}

// A round icon button on the board (back, quit, sound).
export function IconBtn({ label, onClick, children, style, ...rest }) {
  return c.jsx("button", {
    type: "button", className: "kyr-btn", onClick, "aria-label": label, title: label,
    style: { width: 44, height: 44, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "transparent", border: "none", borderRadius: 22, cursor: "pointer", padding: 0, ...style },
    ...rest,
    children
  });
}

export const Icons = {
  back: (color = u.chalk) => c.jsx("svg", { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: 2.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, children: c.jsx("path", { d: "M15 5l-7 7 7 7" }) }),
  close: (color = u.chalkDim) => c.jsx("svg", { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: 2.8, strokeLinecap: "round", "aria-hidden": true, children: c.jsx("path", { d: "M6 6l12 12M18 6L6 18" }) }),
  lock: (color = u.chalkFaint) => c.jsxs("svg", { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: 2.2, strokeLinecap: "round", "aria-hidden": true, children: [c.jsx("rect", { x: 5, y: 11, width: 14, height: 10, rx: 2 }), c.jsx("path", { d: "M8 11V8a4 4 0 0 1 8 0v3" })] }),
  share: (color = u.chalk) => c.jsx("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, children: c.jsx("path", { d: "M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" }) }),
  sound: (on, color = u.chalkDim) => c.jsxs("svg", { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, children: [
    c.jsx("path", { d: "M4 9v6h4l5 4V5L8 9H4z" }),
    on ? c.jsx("path", { d: "M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" }) : c.jsx("path", { d: "M17 9l5 6M22 9l-5 6" })
  ] })
};

// ---------------------------------------------------------------------------
// SoundMenu : the sound switch, with music and sound effects set separately.
// ---------------------------------------------------------------------------
// A chalk-outlined tag that says "Sound on" or "Sound off" (the words matter:
// a lone speaker icon is easy to miss and does not say which state it is in).
// Tapping it opens a small card with two switches: Music, and Sound effects.
// While anything is on, the sound waves pulse gently (not with reduced motion).
// `compact` drops the words, for the narrow top bar during a round.
export function SoundMenu({ musicOn, effectsOn, onMusic, onEffects, labels, compact }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const any = musicOn || effectsOn;
  // With no music switch (music is on hold), the button simply turns sound
  // effects on and off, with no menu.
  const simple = !onMusic;
  const L = labels || { on: "Sound on", off: "Sound off", music: "Music", effects: "Sound effects", menu: "Sound settings" };

  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  const row = (label, on, onChange) => c.jsxs("button", {
    type: "button", role: "switch", "aria-checked": on, className: "kyr-sound-row", onClick: onChange,
    children: [
      c.jsx("span", { children: label }),
      c.jsx("span", { className: "kyr-switch" + (on ? " is-on" : ""), "aria-hidden": true, children: c.jsx("span", {}) })
    ]
  });

  return c.jsxs("div", { ref, className: "kyr-sound-wrap", children: [
    c.jsxs("button", {
      type: "button", className: "kyr-btn kyr-sound" + (any ? " is-on" : ""),
      onClick: simple ? onEffects : () => setOpen((o) => !o),
      "aria-expanded": simple ? undefined : open, "aria-haspopup": simple ? undefined : "true", "aria-pressed": simple ? any : undefined,
      "aria-label": simple ? (any ? L.on : L.off) : `${L.menu}: ${any ? L.on : L.off}`, title: simple ? (any ? L.on : L.off) : L.menu,
      children: [
        c.jsxs("svg", { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, children: [
          c.jsx("path", { d: "M4 9v6h4l5 4V5L8 9H4z", fill: any ? "currentColor" : "none" }),
          any
            ? c.jsxs("g", { className: "kyr-sound-waves", children: [c.jsx("path", { d: "M16.5 8.5a5 5 0 0 1 0 7" }), c.jsx("path", { d: "M19 6a8.5 8.5 0 0 1 0 12" })] })
            : c.jsx("path", { d: "M16.5 9.5l5 5M21.5 9.5l-5 5" })
        ] }),
        !compact && c.jsx("span", { className: "kyr-sound-label", children: any ? L.on : L.off }),
        !simple && c.jsx("svg", { width: 12, height: 12, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, style: { marginLeft: -2, transform: open ? "rotate(180deg)" : "none", transition: "transform 0.15s" }, children: c.jsx("path", { d: "M6 9l6 6 6-6" }) })
      ]
    }),
    open && !simple && c.jsxs("div", { className: "kyr-sound-card", role: "group", "aria-label": L.menu, children: [
      row(L.music, musicOn, onMusic),
      row(L.effects, effectsOn, onEffects)
    ] })
  ] });
}

// ---------------------------------------------------------------------------
// Hearts
// ---------------------------------------------------------------------------
const HEART = "M12 21s-7.5-4.6-9.5-9.4C1 7.9 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 6 3.4 4.5 7.1C19.5 16.4 12 21 12 21z";
export function Hearts({ count, max, crackIndex = -1, size = 26, ...rest }) {
  return c.jsx("div", {
    role: "img", "aria-label": `${count} of ${max} hearts left`,
    style: { display: "flex", gap: 4 }, ...rest,
    children: Array.from({ length: max }, (_, i) => {
      const full = i < count;
      const cracking = i === crackIndex;
      return c.jsxs("svg", {
        key: i, width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": true,
        style: { animation: cracking ? "kyr-crack 0.7s ease-out" : "none" },
        children: [
          c.jsx("path", { d: HEART, fill: full ? u.chalkPink : "none", stroke: full ? u.chalk : u.chalkFaint, strokeWidth: 1.4, strokeDasharray: full ? "none" : "2.5 2" }),
          !full && cracking && c.jsx("path", { d: "M12 7.5l-1.5 4 2.5 1.5-1.5 4", fill: "none", stroke: u.chalkFaint, strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round" })
        ]
      });
    })
  });
}

// ---------------------------------------------------------------------------
// Paper
// ---------------------------------------------------------------------------
// A notebook strip: cream paper with a red margin line. Used for answers.
export const stripBg = (base = u.paper, margin = u.paperMargin) =>
  `${base} linear-gradient(90deg, transparent 22px, ${margin} 22px 24px, transparent 24px)`;

// A lined index card. `tone` is "white" (THE LAW) or "yellow" (REMEMBER THIS).
// Text inside should use a line height equal to `rule` (28px on white cards,
// 32px on yellow) so the words sit on the printed lines.
export const CARD_RULE = { white: 28, yellow: 32 };
export function IndexCard({ tone = "white", label, count, children, style, ...rest }) {
  const yellow = tone === "yellow";
  const base = yellow ? u.indexYellow : u.indexWhite;
  const rule = yellow ? u.indexYellowRule : u.paperRule;
  const step = yellow ? CARD_RULE.yellow : CARD_RULE.white;
  // Text starts 48px down (8 padding + 30 label + 10 gap). Each printed line
  // sits 4px under the bottom of a line of text.
  const offset = (48 - 4 - (step - 1)) % step;
  return c.jsxs("div", {
    ...rest,
    style: {
      background: base,
      backgroundImage: `linear-gradient(${base} 0 36px, ${u.indexRed} 36px 38px, transparent 38px), repeating-linear-gradient(${base} 0 ${step - 1}px, ${rule} ${step - 1}px ${step}px)`,
      backgroundSize: `100% 100%, 100% ${step}px`, backgroundPosition: `0 0, 0 ${(offset + step) % step}px`,
      color: u.ink, padding: "8px 18px 20px", boxShadow: U.lg, borderRadius: 2,
      animation: "kyr-fade-in 0.3s ease-out", ...style
    },
    children: [
      c.jsxs("div", { style: { height: 30, display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 13, fontWeight: 900, letterSpacing: 1.5, color: "#b8392f" }, children: [
        c.jsx("span", { children: label }),
        count && c.jsx("span", { style: { color: u.inkFaint }, children: count })
      ] }),
      c.jsx("div", { style: { marginTop: 10 }, children })
    ]
  });
}

// A note pinned to the board with a push pin.
export function PinnedNote({ pin = u.pinRed, tilt = 0, lined = true, highlight, children, style, as = "div", ...rest }) {
  return c.jsxs(as, {
    ...rest,
    style: {
      position: "relative", boxSizing: "border-box",
      background: highlight ? u.chalkYellow : u.paper,
      backgroundImage: highlight || !lined ? "none" : `repeating-linear-gradient(${u.paper} 0 19px, ${u.paperRule} 19px 20px)`,
      color: u.ink, boxShadow: highlight ? `0 0 0 3px ${u.chalk}, 0 6px 0 3px rgba(0,0,0,0.25)` : U.md,
      transform: tilt ? `rotate(${tilt}deg)` : "none", ...style
    },
    children: [
      c.jsx("span", { "aria-hidden": true, style: { position: "absolute", top: -8, left: "50%", marginLeft: -9, width: 18, height: 18, borderRadius: "50%", background: pin, boxShadow: "0 2px 0 rgba(0,0,0,0.3)" } }),
      children
    ]
  });
}

// ---------------------------------------------------------------------------
// Stars and result squares
// ---------------------------------------------------------------------------
export function Stars({ count, max = 3, size = 16, animate, gap = 2 }) {
  return c.jsx("span", {
    role: "img", "aria-label": `${count} of ${max} stars`,
    style: { display: "inline-flex", gap, fontSize: size, lineHeight: 1 },
    children: Array.from({ length: max }, (_, i) => c.jsx("span", {
      key: i, "aria-hidden": true,
      style: { color: i < count ? u.chalkYellow : u.chalkGhost, display: "inline-block", animation: animate && i < count ? `kyr-stamp 0.45s ease-out ${0.9 + i * 0.25}s both` : "none" },
      children: "★"
    }))
  });
}

// Stars on paper use a darker gold so they read on cream.
export function PaperStars({ count, max = 3, size = 15 }) {
  return c.jsx("span", {
    role: "img", "aria-label": `${count} of ${max} stars`,
    style: { fontSize: size, letterSpacing: 1, lineHeight: 1 },
    children: Array.from({ length: max }, (_, i) => c.jsx("span", { key: i, "aria-hidden": true, style: { color: i < count ? "#a87f00" : "#d6cdb8" }, children: "★" }))
  });
}

// One square per question: a check if right, a cross if wrong, empty if never
// reached. The squares fill in one at a time when `animate` is on.
export function ResultSquares({ results, size = 5, animate }) {
  const label = Array.from({ length: size }, (_, i) => results[i] === true ? "right" : results[i] === false ? "wrong" : "not reached").join(", ");
  return c.jsx("div", {
    role: "img", "aria-label": `Results: ${label}`,
    style: { display: "flex", gap: 8, justifyContent: "center" },
    children: Array.from({ length: size }, (_, i) => {
      const r = results[i];
      const color = r === true ? u.chalkGreen : r === false ? u.chalkPink : u.chalkGhost;
      return c.jsx("span", {
        key: i, "aria-hidden": true,
        style: {
          width: 48, height: 48, border: `3px ${r == null ? "dashed" : "solid"} ${color}`, borderRadius: 6, boxSizing: "border-box",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: C.chalk, fontWeight: 600, fontSize: 24, color,
          animation: animate ? `kyr-square-in 0.35s ease-out ${0.15 + i * 0.15}s both` : "none"
        },
        children: r === true ? "✓" : r === false ? "✗" : ""
      });
    })
  });
}

// ---------------------------------------------------------------------------
// Modal : a paper card over a dimmed board.
// ---------------------------------------------------------------------------
export function Modal({ title, body, primaryLabel, secondaryLabel, onPrimary, onSecondary, danger }) {
  return c.jsx("div", {
    role: "dialog", "aria-modal": true, "aria-label": title,
    style: { position: "fixed", inset: 0, zIndex: 300, background: "rgba(20,30,24,0.7)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 },
    onClick: onSecondary,
    children: c.jsxs("div", {
      onClick: (e) => e.stopPropagation(),
      style: { width: "100%", maxWidth: 380, background: u.paper, color: u.ink, borderRadius: 4, boxShadow: U.xl, padding: "22px 20px 18px", display: "flex", flexDirection: "column", gap: 12, animation: "kyr-fade-in 0.2s ease-out" },
      children: [
        c.jsx("h2", { style: { margin: 0, fontSize: 22, fontWeight: 900 }, children: title }),
        body && c.jsx("p", { style: { margin: 0, fontSize: 16, lineHeight: 1.45, color: u.inkDim }, children: body }),
        c.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 8, marginTop: 6 }, children: [
          c.jsx("button", { type: "button", className: "kyr-btn", onClick: onPrimary, "data-tour": "modal-primary", style: { minHeight: 50, border: "none", borderRadius: 10, background: danger ? u.penRed : u.board, color: u.paper, fontFamily: C.body, fontSize: 17, fontWeight: 900, cursor: "pointer" }, children: primaryLabel }),
          c.jsx("button", { type: "button", className: "kyr-btn", onClick: onSecondary, style: { minHeight: 46, border: "none", background: "transparent", color: u.inkDim, fontFamily: C.body, fontSize: 16, fontWeight: 800, cursor: "pointer" }, children: secondaryLabel })
        ] })
      ]
    })
  });
}

// ---------------------------------------------------------------------------
// Chalk dust : a few puffs that rise and fade on a cleared round.
// ---------------------------------------------------------------------------
export function ChalkDust({ count = 14 }) {
  const [puffs] = useState(() => Array.from({ length: count }, () => ({
    left: 10 + Math.random() * 80, top: 20 + Math.random() * 40,
    size: 6 + Math.random() * 14, delay: Math.random() * 0.8,
    color: [u.chalk, u.chalkYellow, u.chalkGreen, u.chalkBlue][Math.floor(Math.random() * 4)]
  })));
  return c.jsx("div", {
    "aria-hidden": true,
    style: { position: "fixed", inset: 0, pointerEvents: "none", zIndex: 40, overflow: "hidden" },
    children: puffs.map((p, i) => c.jsx("span", {
      key: i,
      style: { position: "absolute", left: p.left + "%", top: p.top + "%", width: p.size, height: p.size, borderRadius: "50%", background: p.color, opacity: 0, animation: `kyr-dust 1.6s ease-out ${p.delay}s forwards` }
    }))
  });
}
