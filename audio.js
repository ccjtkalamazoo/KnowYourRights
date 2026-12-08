// Know Your Rights · CCJT
// audio.js : the game's music and sound effects, all made in the browser.
//
// Everything is synthesized with the Web Audio API. There are no audio files,
// which is why the whole game is still just a handful of text files.
//
// ---------------------------------------------------------------------------
// THE SOUND (picked by Kaleb, December 2026)
// ---------------------------------------------------------------------------
// Music: a quiet background version of a neo-soul groove. Soft, dark
// electric piano chords and a round bass, with a faint heartbeat kick. It plays
// on the title, topics and chapter screens, results and review cards, and drops
// to 20% of its volume while a question is on screen, so players can read and
// think and the sound effects have the room (setFocus). This is how many
// mobile trivia and puzzle games handle it. It fades out completely during
// quiet chapters and comes back after.
//
// Sound effects: "chord taps". Every click plays a soft electric piano chord
// that moves through the song's chords, so clicking around sounds musical.
// Lock in swells in softly. A right answer is a warm chord that climbs one step
// with each right answer in a row. A wrong answer is a gentle "uh-oh": two
// soft notes stepping down, never a buzzer.
//
// When a sound effect plays, the music dips for a moment and comes back
// (ducking), so the two never fight over the same moment. Bigger moments dip
// deeper and longer.
//
// Music and sound effects can be turned off separately (engine.js, the sound
// menu). Both engines share one AudioContext, made on the first tap, because
// browsers will not play audio before the player touches the page.

// ---------------------------------------------------------------------------
// Shared building blocks
// ---------------------------------------------------------------------------
const N = (m) => 440 * Math.pow(2, (m - 69) / 12); // MIDI note number to Hz

let noiseBuf = null;
function noiseBuffer(ctx) {
  if (noiseBuf) return noiseBuf;
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const ch = noiseBuf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

// A simple tone with an attack and an exponential fade. f2 bends the pitch,
// cut puts a lowpass on it, send feeds the echo.
function tone(ctx, out, echo, f, t, dur, { type = "sine", vol = 0.2, a = 0.005, f2 = null, cut = null, send = 0 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur * 0.6);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = o;
  if (cut) { const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = cut; o.connect(fl); node = fl; }
  node.connect(g); g.connect(out);
  if (send && echo) { const s = ctx.createGain(); s.gain.value = send; g.connect(s); s.connect(echo); }
  o.start(t); o.stop(t + dur + 0.05);
}

function noise(ctx, out, t, dur, { vol = 0.1, type = "bandpass", f = 2000, f2 = null, q = 1 } = {}) {
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuffer(ctx); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.02);
}

// FM synthesis: the sound of an electric piano (a Rhodes). trem adds the
// gentle wobble those pianos have.
function fm(ctx, out, echo, t, f, { ratio = 1, index = 2, dur = 1, vol = 0.1, a = 0.004, decayIndex = 0.3, send = 0, trem = 0 } = {}) {
  const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
  car.frequency.value = f; mod.frequency.value = f * ratio;
  mg.gain.setValueAtTime(f * index, t);
  mg.gain.exponentialRampToValueAtTime(Math.max(1, f * index * 0.05), t + dur * decayIndex);
  mod.connect(mg); mg.connect(car.frequency);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = g;
  if (trem) {
    const tl = ctx.createOscillator(), tg = ctx.createGain(), tw = ctx.createGain();
    tl.frequency.value = trem; tg.gain.value = 0.25; tw.gain.value = 0.75;
    tl.connect(tg); tg.connect(tw.gain); g.connect(tw); node = tw;
    tl.start(t); tl.stop(t + dur + 0.05);
  }
  car.connect(g); node.connect(out);
  if (send && echo) { const sd = ctx.createGain(); sd.gain.value = send; node.connect(sd); sd.connect(echo); }
  car.start(t); mod.start(t); car.stop(t + dur + 0.05); mod.stop(t + dur + 0.05);
}

// A soft echo, so notes have a little room around them.
function makeEcho(ctx, out) {
  const input = ctx.createGain(); input.gain.value = 0.35;
  const d = ctx.createDelay(); d.delayTime.value = 0.28;
  const fb = ctx.createGain(); fb.gain.value = 0.28;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2200;
  input.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(out);
  return input;
}

// ---------------------------------------------------------------------------
// Sound effects
// ---------------------------------------------------------------------------
// Chord progression the taps walk through (played an octave or two up),
// and the notes a streak of right answers climbs.
const TAP_CHORDS = [[50, 53, 57, 60], [48, 52, 55, 59], [46, 50, 53, 57], [45, 48, 52, 55]];
const CLIMB = [55, 57, 60, 62, 64, 67, 69];
const maj7 = (m) => [m, m + 4, m + 7, m + 11];

export class SfxEngine {
  constructor() { this.ctx = null; this.muted = false; this.out = null; this.echo = null; this.chord = 0; this.ducker = null; }
  // engine.js hands in the music's duck(), so each sound can make room for itself.
  setDucker(fn) { this.ducker = fn; }
  duck(depth, hold) { if (this.ducker) this.ducker(depth, hold); }
  init(ctx) {
    if (this.ctx) return;
    this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 3;
    this.out = ctx.createGain(); this.out.gain.value = this.muted ? 0 : 0.63;
    this.out.connect(comp); comp.connect(ctx.destination);
    this.echo = makeEcho(ctx, this.out);
  }
  setMuted(m) { this.muted = m; if (this.out) this.out.gain.value = m ? 0 : 0.63; }
  ok() { return !!this.ctx && !this.muted; }
  now() { return this.ctx.currentTime + 0.01; }

  // pieces
  keys(t, notes, dur = 0.9, vol = 0.05) {
    notes.forEach((m, i) => fm(this.ctx, this.out, this.echo, t + i * 0.012, N(m), { ratio: 1, index: 1.4, dur, vol, decayIndex: 0.25, send: 0.15, trem: 4.5 }));
  }
  swell(t, notes, dur = 0.9, vol = 0.03) {
    notes.forEach((m, i) => fm(this.ctx, this.out, this.echo, t + i * 0.01, N(m), { ratio: 1, index: 1.1, dur, vol, a: 0.06, decayIndex: 0.3, send: 0.3, trem: 4.5 }));
  }
  body(t, vol, f) { tone(this.ctx, this.out, null, f, t, 0.16, { vol, f2: f * 0.6, a: 0.003 }); }
  kick(t, vol) { tone(this.ctx, this.out, null, 140, t, 0.25, { vol, f2: 45, a: 0.002 }); }
  bass(t, m, dur = 0.4, vol = 0.24, slideTo = null) {
    const ctx = this.ctx, a = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    a.type = "sawtooth"; a.frequency.setValueAtTime(N(m), t);
    if (slideTo != null) a.frequency.exponentialRampToValueAtTime(N(slideTo), t + dur * 0.8);
    f.type = "lowpass"; f.Q.value = 2; f.frequency.setValueAtTime(1300, t); f.frequency.exponentialRampToValueAtTime(250, t + 0.15);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    a.connect(f); f.connect(g); g.connect(this.out); a.start(t); a.stop(t + dur + 0.05);
  }
  nextChord() { const c = TAP_CHORDS[this.chord % TAP_CHORDS.length]; this.chord++; return c; }

  // The moments. Every public method is safe to call before init or while muted.
  select() { if (!this.ok()) return; this.duck(0.55, 0.3); const t = this.now(); this.body(t, 0.06, 180); this.keys(t, this.nextChord().map((m) => m + 12), 0.9, 0.025); }
  click() { if (!this.ok()) return; this.duck(0.6, 0.25); const t = this.now(); this.body(t, 0.05, 200); this.keys(t, this.nextChord().slice(1).map((m) => m + 12), 0.8, 0.022); }
  modalOpen() { this.click(); }
  lockIn() { if (!this.ok()) return; this.duck(0.45, 0.45); const t = this.now(); const c = this.nextChord(); this.swell(t, c.map((m) => m + 12), 1, 0.03); this.keys(t + 0.1, [c[3] + 24], 0.6, 0.025); }
  // streak: how many right in a row, counting this one. Each one climbs a step;
  // the third in a row gets its own little run.
  correct(streak = 1) {
    if (!this.ok()) return;
    this.duck(0.3, streak === 3 ? 1 : 0.8);
    const t = this.now();
    if (streak === 3) {
      this.kick(t, 0.26);
      [0, 4, 7, 11, 14].forEach((o, i) => this.keys(t + i * 0.07, [55 + o], 0.8, 0.04));
      return;
    }
    const m = CLIMB[Math.min(Math.max(streak, 1) - 1, CLIMB.length - 1)];
    this.kick(t, 0.22);
    this.keys(t, maj7(m - 12), 1.1, 0.045);
    this.keys(t + 0.08, [m + 12], 0.6, 0.04);
  }
  wrong() { if (!this.ok()) return; this.duck(0.35, 0.7); const t = this.now(); this.keys(t, [67, 71], 0.45, 0.035); this.keys(t + 0.16, [64, 67], 0.8, 0.035); }
  outOfHearts() {
    if (!this.ok()) return;
    this.duck(0.25, 1.6);
    const t = this.now();
    this.keys(t, [67], 0.5, 0.035); this.keys(t + 0.18, [64], 0.5, 0.035); this.keys(t + 0.36, [60], 0.6, 0.035);
    this.swell(t + 0.5, [48, 52, 55, 59], 1.4, 0.022);
  }
  cardFlip() { if (!this.ok()) return; this.duck(0.55, 0.4); const t = this.now(); noise(this.ctx, this.out, t, 0.25, { vol: 0.06, f: 400, f2: 2600, q: 0.6 }); this.keys(t + 0.08, this.nextChord().map((m) => m + 12), 0.9, 0.018); }
  cardRevisit() { if (!this.ok()) return; const t = this.now(); noise(this.ctx, this.out, t, 0.2, { vol: 0.045, f: 2600, f2: 500, q: 0.6 }); }
  win() {
    if (!this.ok()) return;
    this.duck(0.2, 1.8);
    const t = this.now();
    this.kick(t, 0.3);
    this.keys(t, maj7(48), 1.8, 0.045);
    [60, 64, 67, 71, 74].forEach((m, i) => this.keys(t + 0.25 + i * 0.08, [m], 0.8, 0.035));
    this.bass(t, 36, 0.8);
  }
  chapterDone() { if (!this.ok()) return; this.duck(0.2, 1.6); const t = this.now(); this.kick(t, 0.4); this.keys(t + 0.1, maj7(53), 1.6, 0.045); this.bass(t + 0.1, 41, 0.6); }
}

// ---------------------------------------------------------------------------
// Music
// ---------------------------------------------------------------------------
// The chords loop over four bars, 82 beats a minute.
const BPM = 82;
const CHORDS = [[55, 58, 62, 65, 69], [53, 57, 60, 64, 67], [51, 55, 58, 62, 65], [50, 54, 57, 60, 64]];
const ROOTS = [31, 29, 27, 26];
const LEVEL = 0.38; // how loud the music sits under everything else
const FOCUS = 0.2; // 20% of that is left while a question is on screen
// Which background version plays: "pulse" (keys, bass and a faint heartbeat
// kick), "keys" (keys and bass only) or "slow" (one long chord a bar). All three
// were on the sound samples page.
const STYLE = "pulse";

export class MusicEngine {
  constructor() {
    this.ctx = null; this.muted = false; this.quiet = false; this.focus = false;
    this.out = null; this.bus = null; this.echo = null;
    this.timer = null; this.beat = 0; this.nextAt = 0;
  }
  init(ctx) {
    if (this.ctx) return;
    this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.ratio.value = 3;
    this.out = ctx.createGain(); this.out.gain.value = 0;
    this.out.connect(comp); comp.connect(ctx.destination);
    // Gentle tape warmth: soft saturation and a roll-off of the top end.
    const ws = ctx.createWaveShaper(), lp = ctx.createBiquadFilter(), n = 1024, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; curve[i] = Math.tanh(1.6 * x) / Math.tanh(1.6); }
    ws.curve = curve; lp.type = "lowpass"; lp.frequency.value = 7000;
    ws.connect(lp); lp.connect(this.out);
    // Everything goes through a dark filter first: this is what keeps it in
    // the background.
    const dark = ctx.createBiquadFilter(), dg = ctx.createGain();
    dark.type = "lowpass"; dark.frequency.value = 1800; dg.gain.value = 0.6;
    dark.connect(dg); dg.connect(ws);
    this.bus = dark;
    this.echo = makeEcho(ctx, this.out);
  }
  playing() { return !!this.timer; }
  level() { return this.muted || this.quiet ? 0 : this.focus ? LEVEL * FOCUS : LEVEL; }
  fadeTo(v, secs) {
    if (!this.out) return;
    const t = this.ctx.currentTime;
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setValueAtTime(this.out.gain.value, t);
    this.out.gain.linearRampToValueAtTime(v, t + secs);
  }
  // Safe to call any number of times: it only starts once.
  start() {
    if (!this.ctx || this.timer) return;
    this.beat = 0;
    this.nextAt = this.ctx.currentTime + 0.1;
    this.fadeTo(this.level(), 2);
    const spb = 60 / BPM;
    this.timer = setInterval(() => {
      if (!this.ctx) return;
      // A tab in the background throttles timers; skip ahead rather than
      // playing a pile of late notes at once.
      if (this.nextAt < this.ctx.currentTime - 0.5) this.nextAt = this.ctx.currentTime + 0.05;
      while (this.nextAt < this.ctx.currentTime + 0.3) { this.step(this.beat, this.nextAt, spb); this.nextAt += spb; this.beat++; }
    }, 50);
  }
  stop() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    this.fadeTo(0, 0.4);
  }
  setMuted(m) { this.muted = m; this.fadeTo(this.level(), m ? 0.3 : 1.2); }
  // Ducking: dip to `depth` of the normal level quickly, hold, then ease back.
  duck(depth = 0.5, hold = 0.4) {
    if (!this.out || !this.timer || this.level() === 0) return;
    const t = this.ctx.currentTime, g = this.out.gain, full = this.level();
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(full * depth, t + 0.05);
    g.setValueAtTime(full * depth, t + hold);
    g.linearRampToValueAtTime(full, t + hold + 0.6);
  }
  // Quiet chapters: fade the music out, then back in when they end.
  setQuiet(q) { if (this.quiet === q) return; this.quiet = q; this.fadeTo(this.level(), q ? 1.5 : 2); }
  // While a question is on screen the music drops to 20% of its volume, and
  // rises again for the results and the review cards.
  setFocus(f) { if (this.focus === f) return; this.focus = f; this.fadeTo(this.level(), f ? 0.8 : 1.5); }

  rhodes(t, m, dur, vol) {
    fm(this.ctx, this.bus, this.echo, t, N(m), { ratio: 1, index: 1.0, dur, vol, a: 0.02, decayIndex: 0.3, send: 0.2, trem: 4 });
  }
  sub(t, m, dur, vol = 0.16) { tone(this.ctx, this.bus, null, N(m), t, dur, { vol, a: 0.03 }); }

  step(b, t, spb) {
    const bar = Math.floor(b / 4) % 4, beat = b % 4, ch = CHORDS[bar], r = ROOTS[bar], sw = spb * 0.1;
    if (STYLE === "slow") {
      if (beat === 0) { ch.forEach((m, i) => this.rhodes(t + i * 0.02, m, spb * 3.8, 0.02)); this.sub(t, r, spb * 3.8, 0.15); }
      if (beat === 3) this.rhodes(t + sw, ch[4] + 12, spb * 1.2, 0.01);
      return;
    }
    if (beat === 0) {
      ch.slice(0, 4).forEach((m, i) => this.rhodes(t + i * 0.015, m, spb * 1.9, 0.024));
      this.sub(t, r, STYLE === "keys" ? spb * 3.5 : spb * 1.8);
    }
    if (beat === 2) {
      ch.slice(1).forEach((m, i) => this.rhodes(t + sw + i * 0.015, m, spb * (STYLE === "keys" ? 1.8 : 1.6), STYLE === "keys" ? 0.017 : 0.016));
      if (STYLE === "pulse") this.sub(t + sw, r + 7, spb * 1.2, 0.12);
    }
    if (STYLE === "pulse") {
      if (beat === 0) tone(this.ctx, this.bus, null, 95, t, 0.4, { vol: 0.16, f2: 45, a: 0.02 });
      noise(this.ctx, this.bus, t + spb / 2 + sw, 0.06, { vol: 0.008, f: 5000, q: 1 });
    }
  }
}
