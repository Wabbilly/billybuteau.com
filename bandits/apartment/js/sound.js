// Everything you hear. Music loops are files; the rest is made on the spot.
import * as THREE from 'three';
const { random, min, max, PI, sin, exp, floor } = Math, R = (a, b) => a + random() * (b - a);
export const RECORDS = [
  { id: 'disco', name: 'Side Street', by: 'The Side Door Band', lp: 'lp0', c: [214, 88, 48] }, { id: 'rain', name: 'Low Tide', by: 'one piano, window open', lp: 'lp1', c: [30, 82, 98] }, { id: 'boogie', name: 'Quarter Past', by: 'Fast Eddie Trio', lp: 'lp2', c: [222, 186, 96] },
  { id: 'soul', name: 'Warm Set', by: 'Nadine & the Late Shift', lp: 'lp3', c: [56, 40, 78] }, { id: 'slow', name: 'Room 3B', by: 'The Bedfords', lp: 'lp4', c: [40, 72, 62] }, { id: 'holly', name: 'Long Weekend', by: 'carols, for the tired', lp: 'lp5', c: [176, 44, 48] }];
// Kitchen recordings, all CC0 (LICENSES.txt), joined into one file: name: [[start, length], ...]. l_ ones loop: a little of the start is repeated after the end
const CUT = { l_sizzle: [[0, 9.3]], l_boil: [[9.77, 7.5]], sizzin: [[17.74, 2.2]], scrape: [[20.06, .8], [20.98, .9], [22, .95]], clank: [[23.07, .42], [23.61, .42], [24.15, .42]], drop: [[24.69, .62]], swirl: [[25.43, .8], [26.35, .85]], l_water: [[27.32, 1.35]], ding: [[30.64, 1.7]], whisk: [[32.46, .168], [32.748, .168], [33.036, .168], [33.324, .168]] }, LV = { l_sizzle: .55, l_boil: .42, l_water: .40, sizzin: .55, scrape: .30, clank: .40, drop: .5, swirl: .34, ding: .30, whisk: .55 }, REAL = { faucet: 'l_water', sizzle: 'l_sizzle', boil: 'l_boil' };
export class Sound {
  constructor() { this.c = null; this.vol = { all: .85, music: .55, fx: .9 }; this.loops = {}; this.track = 0; this.ins = 0; this.ear = new THREE.Vector3(); this.buf = {}; this.buzz = 0; }
  get ok() { return this.c && this.c.state === 'running'; }
  async start() {
    if (this.c) { this.c.resume?.(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; let c; try { c = this.c = new C(); } catch { return; } c.resume?.();
    const g = (v, to) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; }; this.lim = c.createDynamicsCompressor(); this.lim.threshold.value = -10; this.lim.ratio.value = 5; this.lim.connect(c.destination); this.out = g(this.vol.all, this.lim); this.fx = g(this.vol.fx, this.out);
    // small room echo
    const len = c.sampleRate * .9 | 0, ir = c.createBuffer(2, len, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < len; i++) d[i] = (random() * 2 - 1) * exp(-i / c.sampleRate * 7.5); } this.rev = c.createConvolver(); this.rev.buffer = ir; this.rg = g(.16, this.out); this.rev.connect(this.rg); this.fx.connect(this.rev);
    this.mlp = c.createBiquadFilter(); this.mlp.type = 'lowpass'; this.mlp.frequency.value = 400; this.mlp.Q.value = .5; this.mg = g(0, this.out); this.mlp.connect(this.mg); this.mus = g(1, this.mlp); this.crowd = g(0, this.mlp);
    const n = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1; this.brown = c.createBuffer(1, c.sampleRate * 4, c.sampleRate); { const b = this.brown.getChannelData(0); let l = 0; for (let i = 0; i < b.length; i++) { l = (l + .02 * (random() * 2 - 1)) / 1.02; b[i] = l * 3.5; } }
    // the street: a low wash
    this.st = g(0, this.out); { const s = this.src(this.brown, true), f = this.filt('lowpass', 420); s.connect(f); f.connect(this.st); s.start(); }
    // the fridge, always there, mostly unnoticed
    this.fr = g(0, this.out); { const s = this.src(this.brown, true), f = this.filt('bandpass', 118, 3); s.connect(f); f.connect(this.fr); s.start(); const o = c.createOscillator(), og = g(.05, this.fr); o.frequency.value = 59.5; o.connect(og); o.start(); }
    this.levels(); this.real();
  }
  async real() { try { const b = await (await fetch('audio/kitchen.mp3')).arrayBuffer(); this.k = await this.c.decodeAudioData(b); } catch { this.k = null; } }
  src(b, loop) { const s = this.c.createBufferSource(); s.buffer = b; s.loop = !!loop; return s; }
  filt(t, f, q = .7) { const n = this.c.createBiquadFilter(); n.type = t; n.frequency.value = f; n.Q.value = q; return n; }
  levels() { if (!this.c) return; const t = this.c.currentTime; this.out.gain.setTargetAtTime(this.vol.all, t, .05); this.fx.gain.setTargetAtTime(this.vol.fx, t, .05); }
  /** k: how clear the record sounds from here, 0..1. win: how much street comes in. fr: how close the fridge is */
  room(k, win, fr) { if (!this.c) return; const t = this.c.currentTime, v = this.vol.music; this.mlp.frequency.setTargetAtTime((260 + 14500 * k ** 1.6) * (1 - this.buzz * .55), t, .15); this.mg.gain.setTargetAtTime(v * (.16 + .84 * k), t, .15); this.st.gain.setTargetAtTime(win * .34, t, .3); this.fr.gain.setTargetAtTime(fr * .55, t, .3); this.rg.gain.setTargetAtTime(.10, t, .2); }
  stopTrack() { if (!this.cur || !this.c) { this.cur = null; return; } const o = this.cur, t = this.c.currentTime; o.g.gain.setTargetAtTime(0, t, .06); o.s.stop(t + .5); this.cur = null; }
  async playTrack(i, now) {
    this.track = (i + RECORDS.length) % RECORDS.length; if (!this.c) return; const r = RECORDS[this.track]; let b = this.buf[r.id]; if (!b) { try { b = this.buf[r.id] = await this.c.decodeAudioData(await (await fetch(`audio/${r.id}.mp3`)).arrayBuffer()); } catch { return; } } const t = this.c.currentTime; if (this.cur) { const o = this.cur; o.g.gain.setTargetAtTime(0, t, .12); o.s.stop(t + .8); } if (this.track !== RECORDS.indexOf(r) || this.want === false) return;
    const g = this.c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, t + (now ? 0 : 1.1), .15); g.connect(this.mus); const s = this.src(b, true); s.connect(g); s.start(t + (now ? 0 : 1.0)); this.cur = { s, g }; this.on_ = t + b.duration; if (!now) this.crackle();
  }
  crackle() { this.n(1.1, { f: 3000, q: .3, v: .05, type: 'highpass' }); for (let i = 0; i < 14; i++) this.n(.012, { f: R(900, 4000), q: 2, v: R(.05, .2), t: R(0, 1.2) }); }
  tick(dt, buzz, time) { this.buzz = buzz; if (this.cur && this.c) this.cur.s.playbackRate.value = 1 - buzz * .035 + buzz * .025 * sin(time * .7); }
  // ---- building blocks --------------------------------------------------------------------------------------
  dest(at, v) { const c = this.c, g = c.createGain(); g.gain.value = v; if (at) { const d = at.distanceTo(this.ear), p = c.createStereoPanner ? c.createStereoPanner() : null; g.gain.value = v / (1 + d * d * .16); if (p) { const r = this.right || { x: 1, z: 0 }, dx = at.x - this.ear.x, dz = at.z - this.ear.z, l = Math.hypot(dx, dz) || 1; p.pan.value = max(-.85, min(.85, (dx * r.x + dz * r.z) / l * min(1, l * .8))); g.connect(p); p.connect(this.fx); return g; } } g.connect(this.fx); return g; }
  n(dur, { f = 1000, q = 1, v = .3, type = 'bandpass', t = 0, a = .003, f2, at, brown, hold = 0 } = {}) { if (!this.c) return; const c = this.c, T = c.currentTime + t, s = this.src(brown ? this.brown : this.noise, true), b = this.filt(type, f, q), g = c.createGain(); if (f2) b.frequency.exponentialRampToValueAtTime(f2, T + dur); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(1, T + a); if (hold) g.gain.setValueAtTime(1, T + hold); g.gain.exponentialRampToValueAtTime(.001, T + dur); s.connect(b); b.connect(g); g.connect(this.dest(at, v)); s.start(T, R(0, 1.5)); s.stop(T + dur + .05); }
  t(f, dur, { v = .2, type = 'sine', t = 0, f2, a = .002, at } = {}) { if (!this.c) return; const c = this.c, T = c.currentTime + t, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, T); if (f2) o.frequency.exponentialRampToValueAtTime(f2, T + dur); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(1, T + a); g.gain.exponentialRampToValueAtTime(.001, T + dur); o.connect(g); g.connect(this.dest(at, v)); o.start(T); o.stop(T + dur + .05); }
  /** a running sound you can stop: pour, tap, shake, faucet, sizzle, tone */
  run(kind, at) {
    if (!this.c) return { stop() { }, set() { } }; const q = REAL[kind]; if (q && this.k) { const c = this.c, [st, L] = CUT[q][0], s = this.src(this.k, true), g = c.createGain(), f = this.filt('lowpass', 9000, .5), D = this.dest(at, LV[q]); s.loopStart = st + .12; s.loopEnd = st + .12 + L; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(D); s.start(0, st + .12 + random() * L * .8); g.gain.setTargetAtTime(.7, c.currentTime, .12); return { set: (k) => { g.gain.setTargetAtTime(.25 + .85 * k, c.currentTime, .12); f.frequency.setTargetAtTime(4200 + 9000 * k, c.currentTime, .12); }, stop: () => { g.gain.setTargetAtTime(0, c.currentTime, .10); s.stop(c.currentTime + .7); } }; }
    const c = this.c, g = c.createGain(); g.gain.value = 0; const D = this.dest(at, 1); g.connect(D); const P = { pour: ['bandpass', 1500, 1.6, .20], tap: ['bandpass', 900, .9, .22], faucet: ['bandpass', 1900, .5, .26], fizz: ['highpass', 6500, .5, .05], sizzle: ['highpass', 3400, .4, .09], flush: ['lowpass', 900, .8, .5], hiss: ['highpass', 5200, .6, .10], gas: ['bandpass', 420, .7, .10], drip: ['bandpass', 1250, 2.4, .10], micro: ['bandpass', 240, 4, .5], wash: ['lowpass', 520, .8, .30], afan: ['bandpass', 310, .8, .16], boil: ['lowpass', 700, .8, .3] }[kind] || ['bandpass', 1000, 1, .2]; const s = this.src(this.noise, true), f = this.filt(P[0], P[1], P[2]); s.connect(f); f.connect(g); s.start(); g.gain.setTargetAtTime(P[3], c.currentTime, .04); const lf = c.createOscillator(), lg = c.createGain(); lf.frequency.value = R(7, 11); lg.gain.value = P[1] * .16; lf.connect(lg); lg.connect(f.frequency); lf.start();
    return { set: (k) => { f.frequency.setTargetAtTime(P[1] * (.7 + k * 1.1), c.currentTime, .05); }, stop: () => { g.gain.setTargetAtTime(0, c.currentTime, .05); s.stop(c.currentTime + .4); lf.stop(c.currentTime + .4); } };
  }
  ping(f, dur, v, at, t = 0) { for (const [m, k] of [[1, 1], [2.32, .55], [4.25, .32], [6.6, .16]]) if (f * m < 17000) this.t(f * m * R(.995, 1.005), dur / (1 + m * .25), { v: v * k, at, t }); }
  // ---- the list -------------------------------------------------------------------------------------------------
  /** a recording of your own: add('name', url), then play('name') like any other */
  async add(k, url) { this.own ||= {}; const b = await (await fetch(url)).arrayBuffer(); this.own[k] = { b }; if (this.c) this.own[k].d = await this.c.decodeAudioData(b.slice(0)); }
  play(k, at, v = 1) {
    if (!this.c) return; const q = { at }; if (this.k && CUT[k]) { const L = CUT[k], [st, d] = L[floor(random() * L.length)], z = this.src(this.k); z.playbackRate.value = R(.94, 1.06); z.connect(this.dest(at, LV[k] * v)); z.start(0, st + .02, d); return; } const w = this.own?.[k]; if (w) { if (!w.d) { if (!w.w) { w.w = 1; this.c.decodeAudioData(w.b.slice(0)).then((d) => { w.d = d; this.play(k, at, v); }); } return; } const s = this.c.createBufferSource(); s.buffer = w.d; s.connect(this.dest(at, v)); s.start(); return; }
    switch (k) {
      case 'step': this.n(.07, { f: R(150, 240), q: .8, v: .34 * v, type: 'lowpass', ...q }); this.n(.03, { f: R(1500, 2600), q: .8, v: .045 * v, ...q }); break;
      case 'stepout': this.n(.06, { f: R(380, 640), q: .7, v: .22 * v, ...q }); this.n(.04, { f: R(2600, 4200), q: .6, v: .07 * v, ...q }); break;
      case 'clink': this.ping(R(1900, 2500), .34, .085 * v, at); break;
      case 'set': this.ping(R(1250, 1700), .12, .055 * v, at); this.n(.05, { f: 320, q: .9, v: .30 * v, ...q }); break;
      case 'plate': this.ping(R(820, 1050), .30, .08 * v, at); this.n(.06, { f: 260, v: .35 * v, ...q }); break;
      case 'ice': for (let i = 0; i < 5; i++) this.ping(R(2600, 4200), .09, .05 * v, at, i * R(.02, .06)); break;
      case 'icein': for (let i = 0; i < 9; i++) { this.ping(R(2200, 3900), .10, .055 * v, at, i * .045 + R(0, .02)); this.n(.03, { f: R(900, 1900), v: .16 * v, t: i * .045, ...q }); } break;
      case 'pop': this.t(420, .06, { f2: 900, v: .35 * v, ...q }); this.n(.05, { f: 1700, q: .8, v: .5 * v, ...q }); this.n(.7, { f: 6500, type: 'highpass', v: .14 * v, t: .03, ...q }); this.ping(3100, .16, .05 * v, at, .32); this.ping(2900, .10, .035 * v, at, .46); break;
      case 'sip': this.n(.34, { f: 1500, f2: 2600, q: 2.2, v: .10 * v, a: .09 }); break;
      case 'gulp': this.t(210, .10, { f2: 120, v: .30 * v }); this.n(.07, { f: 420, q: 2, v: .16 * v, t: .02 }); break;
      case 'ahh': this.n(.5, { f: 900, f2: 600, q: 1.2, v: .05 * v, a: .1 }); break;
      case 'crunch': for (let i = 0; i < 9; i++) this.n(R(.015, .04), { f: R(1200, 5200), q: .8, v: R(.12, .4) * v, t: i * .028 + R(0, .02) }); break;
      case 'crisp': for (let i = 0; i < 5; i++) this.n(R(.015, .03), { f: R(1600, 4200), q: .9, v: R(.10, .24) * v, t: i * .034 }); this.n(.12, { f: 500, v: .16 * v, t: .08 }); break;
      case 'snap': this.n(.025, { f: 2600, q: 1.2, v: .6 * v }); for (let i = 0; i < 5; i++) this.n(.03, { f: R(1200, 2600), v: .18 * v, t: .06 + i * .05 }); break;
      case 'chew': case 'soft': for (let i = 0; i < 3; i++) this.n(.10, { f: R(260, 620), q: 1.4, v: .20 * v, t: i * .19 + .02, a: .03 }); break;
      case 'door': this.n(.55, { f: 210, f2: 120, q: 7, v: .22 * v, a: .1, ...q }); this.t(88, .5, { f2: 72, type: 'sawtooth', v: .025 * v, a: .1, ...q }); this.n(.05, { f: 900, v: .35 * v, ...q }); break;
      case 'shut': this.n(.16, { f: 130, q: .8, v: 1.0 * v, type: 'lowpass', ...q }); this.n(.04, { f: 1500, v: .3 * v, ...q }); break;
      case 'bell': this.ping(2093, 1.2, .10 * v, at); break;
      case 'switch': this.n(.012, { f: 2600, q: 1.5, v: .55 * v, ...q }); this.n(.02, { f: 900, v: .3 * v, t: .03, ...q }); break;
      case 'chain': for (let i = 0; i < 5; i++) this.n(.012, { f: R(3500, 6000), q: 3, v: .16 * v, t: i * .02, ...q }); this.n(.012, { f: 2000, v: .5 * v, t: .11, ...q }); break;
      case 'dart': this.n(.05, { f: 300, q: .7, v: .8 * v, type: 'lowpass', ...q }); this.n(.02, { f: 1800, v: .3 * v, ...q }); break;
      case 'dartwire': this.ping(1700, .1, .1 * v, at); this.n(.03, { f: 900, v: .3 * v, ...q }); break;
      case 'whoosh': this.n(.16, { f: 700, f2: 2400, q: 1.2, v: .10 * v, a: .05 }); break;
      case 'coin': this.ping(R(3000, 3500), .3, .06 * v, at); this.ping(R(3300, 3900), .25, .05 * v, at, .08); break;
      case 'till': this.n(.04, { f: 1500, v: .3 * v, ...q }); this.ping(2600, .8, .06 * v, at, .05); this.n(.12, { f: 300, v: .4 * v, t: .12, ...q }); break;
      case 'paper': for (let i = 0; i < 4; i++) this.n(R(.04, .09), { f: R(2500, 5000), q: .6, v: .08 * v, t: i * .05 }); break;
      case 'write': for (let i = 0; i < 6; i++) this.n(.045, { f: R(3000, 4200), q: 1.2, v: .05 * v, t: i * .07, a: .015, ...q }); break;
      case 'stool': this.t(R(300, 380), .16, { f2: 260, type: 'triangle', v: .035 * v, a: .04 }); this.n(.10, { f: 260, v: .25 * v }); break;
      case 'smash': this.n(.06, { f: 3200, q: .4, v: .9 * v, ...q }); for (let i = 0; i < 16; i++) this.ping(R(2200, 5600), R(.08, .3), .05 * v, at, i * .022 + R(0, .06)); break;
      case 'spill': this.n(.35, { f: 1100, f2: 500, q: .8, v: .3 * v, a: .02, ...q }); break;
      case 'shakehit': this.n(.05, { f: R(1500, 2300), q: .8, v: .34 * v, ...q }); this.ping(R(2400, 3300), .06, .05 * v, at); break;
      case 'stir': this.ping(R(2300, 2700), .08, .035 * v, at); break;
      case 'lift': this.n(.03, { f: 1400, v: .4 * v }); this.t(1100, .05, { v: .06 * v, t: .02 }); break;
      case 'dial': for (let i = 0; i < 6; i++) this.n(.012, { f: 1500, q: 2, v: .3 * v, t: i * .055 }); break;
      case 'dialback': for (let i = 0; i < 9; i++) this.n(.01, { f: 2100, q: 3, v: .2 * v, t: i * .075 }); break;
      case 'ringing': for (const T of [0, 3]) for (const f of [440, 480]) this.t(f, 1.6, { v: .04 * v, t: T, a: .02 }); break;
      case 'flush': this.n(2.6, { f: 1300, f2: 260, q: .7, v: .55 * v, a: .12, hold: .9, ...q }); this.t(130, 1.6, { f2: 70, v: .12 * v, t: 1.2, a: .3, ...q }); break;
      case 'lighter': this.n(.05, { f: 3500, v: .35 * v }); this.n(.4, { f: 900, v: .1 * v, t: .06 }); break;
      case 'blow': this.n(.45, { f: 700, f2: 400, q: .6, v: .25 * v, a: .08 }); break;
      case 'splash': this.n(.18, { f: 900, f2: 2200, q: 1.2, v: .25 * v, ...q }); break;
      case 'squeak': for (let i = 0; i < 3; i++) setTimeout(() => this.ping(R(3200, 4100), .07, .035 * v, at), i * R(70, 130)); break;
      case 'car': this.n(6, { f: 240, q: .5, v: .8 * v, brown: true, type: 'lowpass', a: 2.6, hold: 2.8, ...q }); this.n(5.6, { f: 900, f2: 600, q: .5, v: .10 * v, a: 2.5, hold: 2.7, ...q }); break;
      case 'horn': this.t(392, .35, { type: 'square', v: .012 * v, a: .02, ...q }); this.t(494, .35, { type: 'square', v: .010 * v, a: .02, ...q }); break;
      case 'ticket': for (let i = 0; i < 16; i++) this.n(.022, { f: R(2300, 3000), q: 2.4, v: .16 * v, t: i * .036, ...q }); this.n(.06, { f: 1500, v: .30 * v, t: .66, ...q }); break;
      case 'chop': this.n(.03, { f: R(420, 620), q: 1.2, v: .8 * v, ...q }); this.n(.012, { f: 2600, v: .2 * v, ...q }); break;
      case 'tick': this.n(.010, { f: 2100, q: 1.6, v: .22 * v }); break;
      case 'locked': for (let i = 0; i < 2; i++) this.n(.03, { f: 1300, q: 1.4, v: .5 * v, t: i * .11, ...q }); break;
      case 'cloth': for (let i = 0; i < 3; i++) this.n(.16, { f: R(500, 900), q: .6, v: .13 * v, t: i * .09, a: .05, ...q }); break;
      case 'cup': this.n(.035, { f: 900, q: 1.1, v: .34 * v, ...q }); this.n(.05, { f: 240, v: .20 * v, ...q }); break;
      case 'cupshut': this.n(.05, { f: 260, q: .8, v: .75 * v, type: 'lowpass', ...q }); this.n(.02, { f: 1700, v: .20 * v, ...q }); break;
      case 'seal': this.n(.10, { f: 300, f2: 900, q: 1.4, v: .34 * v, ...q }); this.n(.18, { f: 150, v: .4 * v, t: .03, type: 'lowpass', ...q }); break;
      case 'sealshut': this.n(.12, { f: 140, q: .8, v: .95 * v, type: 'lowpass', ...q }); this.ping(R(1500, 1900), .10, .02 * v, at, .03); break;
      case 'ovendoor': this.n(.3, { f: 340, f2: 220, q: 5, v: .16 * v, a: .06, ...q }); this.n(.07, { f: 420, v: .5 * v, t: .24, ...q }); break;
      case 'gas': for (let i = 0; i < 4; i++) this.n(.010, { f: 3600, q: 2, v: .40 * v, t: i * .09, ...q }); this.n(.34, { f: 260, f2: 520, q: .7, v: .55 * v, t: .36, a: .05, ...q }); break;
      case 'crack': this.n(.02, { f: 2900, q: 1, v: .5 * v, ...q }); this.n(.05, { f: 1300, v: .3 * v, t: .03, ...q }); this.n(.08, { f: 520, q: 1.6, v: .25 * v, t: .14, ...q }); break;
      case 'lever': this.n(.03, { f: 800, v: .4 * v, ...q }); this.n(.04, { f: 1900, q: 2, v: .4 * v, t: .10, ...q }); break;
      case 'popup': this.ping(1480, .12, .07 * v, at); this.n(.06, { f: 700, v: .8 * v, ...q }); break;
      case 'beep': this.t(1976, .16, { type: 'square', v: .018 * v, ...q }); break;
      case 'alarm': this.t(3100, .22, { type: 'square', v: .030 * v, ...q }); break;
      case 'buzzer': this.t(118, .7, { type: 'sawtooth', v: .10 * v, a: .01, ...q }); this.t(236, .7, { type: 'square', v: .03 * v, ...q }); break;
      case 'needle': this.n(.05, { f: 420, v: .5 * v, ...q }); this.crackle(); break;
      case 'sleeve': this.n(.22, { f: 2400, f2: 3600, q: .7, v: .10 * v, a: .06 }); this.n(.05, { f: 500, v: .2 * v, t: .16 }); break;
      case 'blind': for (let i = 0; i < 9; i++) this.n(.018, { f: R(1800, 3000), q: 2, v: .13 * v, t: i * .045, ...q }); break;
      case 'sizzin': this.n(1.1, { f: 4200, type: 'highpass', v: .30 * v, a: .01, ...q }); break;
      case 'clank': case 'drop': this.ping(R(620, 760), .22, .07 * v, at); this.n(.05, { f: 420, v: .4 * v, ...q }); break;
      case 'swirl': this.n(.4, { f: 700, f2: 1500, q: 1.1, v: .14 * v, a: .1, ...q }); break;
      case 'whisk': this.n(.06, { f: R(2600, 3600), q: 1.6, v: .16 * v, ...q }); this.ping(R(2600, 3300), .05, .02 * v, at); break;
      case 'ratchet': this.n(.014, { f: 1900, q: 2, v: .30 * v, ...q }); this.n(.05, { f: 380, q: 1.4, v: .16 * v, t: .012, ...q }); break;
      case 'roll': this.n(.34, { f: 190, q: .9, v: .5 * v, a: .1, type: 'lowpass', ...q }); this.n(.10, { f: 620, q: 3, v: .05 * v, t: .1, a: .03, ...q }); break;
      case 'scrub': this.n(.13, { f: R(2600, 3400), q: .9, v: .14 * v, a: .03, ...q }); break;
      case 'shake_': for (let i = 0; i < 4; i++) this.n(.022, { f: R(4200, 6800), q: 1.1, v: .14 * v, t: i * .024, ...q }); break;
      case 'scoop': this.n(.16, { f: 1500, f2: 900, q: .8, v: .22 * v, a: .02, ...q }); this.n(.10, { f: 2400, q: .8, v: .12 * v, t: .2, ...q }); break;
      case 'ding': this.ping(2093, 1.2, .10 * v, at); break;
      case 'scrape': this.n(.14, { f: 2400, f2: 3400, q: 1.8, v: .16 * v, a: .02, ...q }); break;
      case 'cheer': for (let i = 0; i < 5; i++) this.voice({ p: R(130, 260) }, .5, at, .7, i * .07); break;
    }
  }
  /** wordless chatter for speech */
  voice(who, dur, at, v = 1, t0 = 0) {
    if (!this.c) return; const c = this.c, p = who.p || 150; let t = c.currentTime + .02 + t0; const end = t + dur, D = this.dest(at, .30 * v), VO = [[700, 1150], [400, 2000], [320, 2300], [480, 900], [350, 700], [600, 1700]];
    while (t < end) { const d = R(.07, .16), o = c.createOscillator(), g = c.createGain(), [a, b] = VO[random() * VO.length | 0], k = who.k || 1; o.type = 'sawtooth'; const f = p * R(.88, 1.18) * (1 + .12 * (1 - (end - t) / dur)); o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * R(.9, 1.06), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .02); g.gain.linearRampToValueAtTime(.35, t + d * .6); g.gain.linearRampToValueAtTime(0, t + d); for (const [fr, q, m] of [[a * k, 6, 1], [b * k, 8, .5]]) { const b_ = this.filt('bandpass', fr, q), m_ = c.createGain(); m_.gain.value = m; o.connect(b_); b_.connect(m_); m_.connect(g); } const lp = this.filt('lowpass', 1900); g.connect(lp); lp.connect(D); o.start(t); o.stop(t + d + .02); t += d + (random() < .22 ? R(.05, .16) : .012); }
  }
}
