// Know Your Rights · CCJT
// audio.js : the game's music and sound effects, all made in the browser.
//
// Everything is synthesized with the Web Audio API. There are no audio files,
// which is why the whole game is still just a handful of text files.
//
// ---------------------------------------------------------------------------
// THE SOUND (picked by Kaleb, December 2026)
// ---------------------------------------------------------------------------
// Music: "Organ groove". A warm organ holding each chord so it flows into the
// next with no gaps, a walking electric bass, a soft kick, a soft thump where a
// snare would be, and quiet hi-hats. It is a different instrument from the
// click sounds on purpose, so the music never sounds like a tap.
//
// Volume: full on the title, topics and chapter screens; a quarter for the
// whole of a round (setRound), so it never competes with reading. It moves
// only when the screen changes between those two, or for a moment when a sound
// effect plays (ducking, below). It fades out completely during quiet
// chapters and comes back after.
//
// Every volume change glides (setTargetAtTime) rather than jumping, because a
// sudden jump in volume is heard as a click.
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
// Every sound effect is timed to land on the music's beat (the nearest 16th
// note), so clicking along feels like playing with the band.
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
  constructor() { this.ctx = null; this.muted = false; this.out = null; this.echo = null; this.chord = 0; this.ducker = null; this.clock = null; }
  // engine.js hands in the music's duck(), so each sound can make room for itself.
  setDucker(fn) { this.ducker = fn; }
  // engine.js also hands in the music's beat grid, so sounds land in time.
  setClock(fn) { this.clock = fn; }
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
  // Sounds land on the music's beat. If the last 16th note was a moment ago
  // (under 60 ms), play right away: it still sounds in time. Otherwise wait
  // for the next 16th note, which is never more than about 120 ms off.
  now() {
    const t = this.ctx.currentTime + 0.01;
    const g = this.clock ? this.clock() : null;
    if (!g) return t;
    const k = Math.ceil((t - g.anchor) / g.sub), next = g.anchor + k * g.sub;
    return next - t > g.sub - 0.06 ? t : next;
  }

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
// Four bars that loop, 84 beats a minute.
const BPM = 84;
const CHORDS = [[55, 58, 62, 65], [53, 57, 60, 64], [51, 55, 58, 62], [50, 54, 57, 60]];
const ROOTS = [43, 41, 39, 38];
const LEVEL = 0.38; // full volume, on the menus
const ROUND = 0.25; // share of that kept during a round, and the dip on menus

export class MusicEngine {
  constructor() {
    this.ctx = null; this.muted = false; this.quiet = false; this.round = false;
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
    this.bus = ws;
    this.echo = makeEcho(ctx, this.out);
  }
  playing() { return !!this.timer; }
  // The beat grid (16th notes) for sound effects to snap to, or null when
  // the music is off and there is nothing to be in time with.
  grid() {
    if (!this.timer || this.level() === 0) return null;
    return { anchor: this.nextAt, sub: 60 / BPM / 4 };
  }
  level() { return this.muted || this.quiet ? 0 : this.round ? LEVEL * ROUND : LEVEL; }
  // Glide smoothly to a new volume from wherever it is right now.
  fadeTo(v, secs, at) {
    if (!this.out) return;
    const t = at ?? this.ctx.currentTime, g = this.out.gain;
    if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else g.cancelScheduledValues(t);
    g.setTargetAtTime(v, t, Math.max(0.01, secs / 3));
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
      if (this.nextAt < this.ctx.currentTime - 0.5) this.nextAt = this.ctx.currentTime + 0.1;
      // Notes are booked a whole second ahead, so a busy moment on the page
      // (a screen change) cannot make the music stumble or click.
      while (this.nextAt < this.ctx.currentTime + 1.0) { this.step(this.beat, this.nextAt, spb); this.nextAt += spb; this.beat++; }
    }, 50);
  }
  stop() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    this.fadeTo(0, 0.4);
  }
  setMuted(m) { this.muted = m; this.fadeTo(this.level(), m ? 0.3 : 1.2); }
  // Ducking: when a sound effect plays, glide down, hold, then glide back.
  // On menus every click dips to the round volume (25%); in a round, where
  // it already sits at 25%, it dips by `depth` of that. Big moments go lower.
  duck(depth = 0.5, hold = 0.4) {
    if (!this.out || !this.timer || this.level() === 0) return;
    const t = this.ctx.currentTime;
    this.fadeTo(Math.min(LEVEL * ROUND, this.level() * depth), 0.12, t);
    this.out.gain.setTargetAtTime(this.level(), t + hold, 0.25);
  }
  // Quiet chapters: fade the music out, then back in when they end.
  setQuiet(q) { if (this.quiet === q) return; this.quiet = q; this.fadeTo(this.level(), q ? 1.5 : 2); }
  // During a round the music sits at a quarter volume, steady the whole time.
  setRound(r) { if (this.round === r) return; this.round = r; this.fadeTo(this.level(), 1.5); }

  // Organ: three sine harmonics (like drawbars) with a gentle wobble.
  organ(t, notes, dur, vol = 0.016) {
    const ctx = this.ctx;
    notes.forEach((m) => [[1, 1], [2, 0.45], [3, 0.2]].forEach(([h, lv]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), tr = ctx.createOscillator(), tg = ctx.createGain(), tw = ctx.createGain();
      o.type = "sine"; o.frequency.value = N(m) * h;
      const v = vol * lv;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.15); g.gain.setValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.4);
      tr.frequency.value = 5.5; tg.gain.value = 0.15; tw.gain.value = 0.85; tr.connect(tg); tg.connect(tw.gain);
      o.connect(g); g.connect(tw); tw.connect(this.bus);
      o.start(t); tr.start(t); o.stop(t + dur + 0.5); tr.stop(t + dur + 0.5);
    }));
  }
  // Electric bass: a plucked tone with a closing filter.
  bass(t, m, dur, vol = 0.16) {
    const ctx = this.ctx, a = ctx.createOscillator(), b2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), am = ctx.createGain();
    a.type = "sawtooth"; b2.type = "triangle"; a.frequency.value = N(m); b2.frequency.value = N(m);
    f.type = "lowpass"; f.Q.value = 2; f.frequency.setValueAtTime(1100, t); f.frequency.exponentialRampToValueAtTime(260, t + 0.18);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(vol * 0.45, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    am.gain.value = 0.5; a.connect(am); am.connect(f); b2.connect(f); f.connect(g); g.connect(this.bus);
    a.start(t); b2.start(t); a.stop(t + dur + 0.05); b2.stop(t + dur + 0.05);
  }
  kick(t, vol) { tone(this.ctx, this.bus, null, 110, t, 0.34, { vol, f2: 42, a: 0.012 }); }
  thump(t, vol) {
    tone(this.ctx, this.bus, null, 200, t, 0.15, { vol, f2: 145, a: 0.008, cut: 900 });
    noise(this.ctx, this.bus, t, 0.14, { vol: 0.012, f: 1500, q: 0.5 });
  }
  hat(t, vol) { noise(this.ctx, this.bus, t, 0.04, { vol, f: 5000, q: 0.9 }); }

  step(b, t, spb) {
    const bar = Math.floor(b / 4) % 4, beat = b % 4, ch = CHORDS[bar], r = ROOTS[bar];
    if (beat === 0) this.organ(t, ch, spb * 4);
    this.bass(t, [r - 12, r - 5, r, r - 5][beat], spb * 0.9);
    if (beat === 0 || beat === 2) this.kick(t, 0.22);
    if (beat === 1 || beat === 3) this.thump(t, 0.08);
    this.hat(t + spb / 2, 0.012);
  }
}
