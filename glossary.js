// Know Your Rights · CCJT
// glossary.js : dotted words. Tap a hard word, see what it means.
//
// ---------------------------------------------------------------------------
// HOW IT WORKS
// ---------------------------------------------------------------------------
// content/glossary.json holds one short meaning per word. <Glossed> draws a
// piece of text with those words underlined (dotted). Tapping one opens a small
// yellow note right under the text, and tapping again (or "Close") closes it.
//
// ---------------------------------------------------------------------------
// NOT GIVING THE ANSWER AWAY
// ---------------------------------------------------------------------------
// Before the player answers, only the QUESTION is underlined, never the
// answers. Underlining a word in one answer would point at it, and explaining
// it could explain the answer.
//
// Even in the question, a word is skipped when the question asks what that
// word is or does ("What is a bailiff?"), or when its meaning shares a key word
// with the right answer (words already in the question do not count). This is
// the same rule tools/validate_content.py uses, so the checker lists every
// word the game will skip. Keep keyWords() and STOP in step with the checker.
//
// After the player answers, nothing is left to give away, so the question and
// the cards are underlined freely.

import { c, u, C, U, useState, useEffect } from "./theme.js";

const STOP = new Set(`a an the and or but if of to in on at by for with from as is are was were be been
being it its this that these those you your yours they them their there here who whom what
when where which why how not no nor so than then too very can could may might must shall
should will would do does did done has have had having into onto out over under about after
before again also just only own same some such any all each both few more most other once
until while because during above below between through off up down one two get gets got
person people someone something thing things like`.split(/\s+/));

export function keyWords(text) {
  const out = new Set();
  for (const w of (String(text || "").toLowerCase().match(/[a-z]+(?:-[a-z]+)*/g) || [])) {
    if (w.length < 4 || STOP.has(w)) continue;
    out.add(w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w);
  }
  return out;
}

// Questions that ask what something is or does. Keep in step with the checker.
const ASKS_ABOUT = /^\s*(what|who)\s+(is|are|was|were|does|do|did)\b/i;

function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

// Raw glossary.json -> what the components need. Built once.
export function buildGlossary(raw) {
  const words = (raw && raw.words) || {};
  const byForm = new Map();
  const entries = [];
  for (const [word, entry] of Object.entries(words)) {
    const e = { word, def: entry.def, defWords: keyWords(entry.def) };
    entries.push(e);
    for (const f of [word, ...(entry.forms || [])]) byForm.set(f.toLowerCase(), e);
  }
  if (!entries.length) return null;
  const forms = Array.from(byForm.keys()).sort((a, b) => b.length - a.length);
  // A form counts only as a whole word: not inside a longer word, and not as
  // part of a hyphenated one ("bond" does not match inside "bondsman").
  // (No lookbehind: older Safari cannot parse it, so the character before the
  // word is matched as group 1 and skipped over instead.)
  const source = `(^|[^a-z-])(${forms.map(escapeRe).join("|")})(?![a-z-])`;
  return { byForm, byWord: new Map(entries.map((e) => [e.word, e])), source };
}

// The words of `text` that will be underlined. `guard` is { stem, right } for a
// question shown before answering; with it, any word whose meaning shares a key
// word with the right answer is skipped. Each word is underlined once per text,
// at most three per text so a sentence never turns into a row of buttons.
export function splitTerms(text, gloss, guard) {
  if (!text || !gloss) return [text];
  const blocked = new Set();
  const re = new RegExp(gloss.source, "gi");
  if (guard) {
    // A question that asks what a word is or does ("What is a bailiff?",
    // "Who does a bondsman work for?") is testing that word, so the word is
    // never explained before the answer. Only the first six words count.
    // Older questions open with a setup sentence, so check every sentence.
    for (const sentence of guard.stem.split(/[.?!]\s+/)) {
      if (!ASKS_ABOUT.test(sentence)) continue;
      const head = sentence.split(/\s+/).slice(0, 6).join(" ");
      let h;
      while ((h = re.exec(head))) { const e = gloss.byForm.get(h[2].toLowerCase()); if (e) blocked.add(e.word); }
      re.lastIndex = 0;
    }
    const stemWords = keyWords(guard.stem);
    const rightWords = keyWords(guard.right);
    for (const e of gloss.byWord.values()) {
      for (const w of e.defWords) if (rightWords.has(w) && !stemWords.has(w)) { blocked.add(e.word); break; }
    }
  }
  const parts = [];
  const used = new Set();
  let at = 0, m;
  while ((m = re.exec(text)) && used.size < 3) {
    const start = m.index + m[1].length;
    const e = gloss.byForm.get(m[2].toLowerCase());
    if (!e || used.has(e.word) || blocked.has(e.word)) continue;
    used.add(e.word);
    if (start > at) parts.push(text.slice(at, start));
    parts.push({ entry: e, shown: m[2] });
    at = start + m[2].length;
  }
  if (at < text.length) parts.push(text.slice(at));
  return parts;
}

const termStyle = {
  background: "none", border: "none", padding: 0, margin: 0, font: "inherit", color: "inherit",
  cursor: "pointer", textDecorationLine: "underline", textDecorationStyle: "dotted",
  textDecorationThickness: 2, textUnderlineOffset: 5, letterSpacing: "inherit", textAlign: "inherit"
};

// Text with dotted words. `as` is the element to draw ("h1", "p", "span").
// `guard` turns on the before-answering rule (see splitTerms). `onOpen(word)`
// is called each time a meaning is opened, for the data.
export function Glossed({ as = "span", text, gloss, guard, onOpen, labels, ...rest }) {
  const [open, setOpen] = useState(null);
  useEffect(() => { setOpen(null); }, [text]);
  const parts = splitTerms(text, gloss, guard);
  const L = labels || { close: "Close", ask: (w) => `What does ${w} mean?` };
  const body = c.jsx(as, {
    ...rest,
    children: parts.map((p, i) => typeof p === "string" ? p : c.jsx("button", {
      type: "button", "data-tour": "term", "aria-expanded": open === p.entry.word,
      "aria-label": L.ask(p.shown), style: termStyle,
      onClick: (ev) => {
        ev.stopPropagation();
        const next = open === p.entry.word ? null : p.entry.word;
        setOpen(next);
        if (next && onOpen) onOpen(p.entry.word);
      },
      children: p.shown
    }, i))
  });
  if (!open || !gloss) return body;
  const e = gloss.byWord.get(open);
  if (!e) return body;
  return c.jsxs(c.Fragment, { children: [
    body,
    c.jsxs("div", {
      "data-tour": "term-card", role: "note",
      style: {
        background: u.indexYellow, color: u.ink, boxShadow: U.sm, padding: "10px 14px",
        fontFamily: C.body, fontSize: 16, lineHeight: 1.45, fontWeight: 600, textAlign: "left",
        display: "flex", alignItems: "flex-start", gap: 12, animation: "kyr-fade-in 0.2s ease-out"
      },
      children: [
        c.jsxs("span", { style: { flex: 1 }, children: [
          c.jsx("strong", { style: { fontWeight: 900 }, children: e.word + ": " }), e.def
        ] }),
        c.jsx("button", {
          type: "button", onClick: () => setOpen(null),
          style: { background: "none", border: "none", padding: "2px 0", font: "inherit", fontSize: 15, fontWeight: 800, color: u.inkDim, textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer", whiteSpace: "nowrap" },
          children: L.close
        })
      ]
    })
  ] });
}
