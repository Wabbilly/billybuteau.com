// Real recordings, all CC0 (who made what is in SOUNDS.txt). One file, cut into pieces: name: [[start, length], ...] in seconds.
const CUT = {
  shake: [[0.5, 0.182], [0.752, 0.182], [1.004, 0.182], [1.256, 0.182], [1.508, 0.182], [1.76, 0.182], [2.012, 0.182], [2.264, 0.182], [2.516, 0.182], [2.768, 0.182], [3.02, 0.182], [3.272, 0.182], [3.524, 0.182], [3.776, 0.182], [4.028, 0.182], [4.28, 0.182]],
  stir: [[4.532, 0.168], [4.77, 0.168], [5.0079, 0.168], [5.2459, 0.168], [5.4839, 0.168], [5.722, 0.168], [5.96, 0.168], [6.1979, 0.168]],
  icein: [[6.4359, 0.14], [6.6459, 0.14], [6.8559, 0.14], [7.0659, 0.14], [7.2759, 0.14], [7.4859, 0.14], [7.6959, 0.146], [7.912, 0.152]],
  scoop: [[8.134, 0.75], [8.954, 0.8]],
  clink: [[9.824, 0.38], [10.274, 0.395], [10.739, 0.365], [11.174, 0.3], [11.544, 0.295]],
  bottle: [[11.909, 0.33], [12.309, 0.33], [12.709, 0.33], [13.109, 0.33], [13.509, 0.3]],
  smash: [[13.879, 1.91], [15.859, 1.025], [16.954, 1.315], [18.339, 0.995]],
  capopen: [[19.404, 0.515]],
  capgas: [[19.989, 0.55], [20.609, 0.5]],
  capdrop: [[21.179, 0.62]],
  spark: [[21.869, 0.11], [22.049, 0.11], [22.229, 0.11], [22.409, 0.11]],
  whoomp: [[22.589, 0.7]],
  sizzle: [[23.359, 1.63]],
  gasp: [[25.059, 0.82], [25.949, 0.65], [26.669, 0.65], [27.389, 1.43]],
  aww: [[28.889, 1.9]],
  laugh: [[30.859, 3.35], [34.279, 2.33], [36.679, 2.08]],
  roar: [[38.829, 4.35]],
  clap: [[43.249, 4.18]],
  slowclap: [[47.499, 4.28]],
  woo: [[51.849, 2.6]],
  lastbell: [[54.519, 3.1]],
  ding: [[57.689, 1.75]],
  till: [[59.509, 1.85]],
  fridge: [[61.429, 0.74]],
  water: [[62.239, 2.2]],
  pour: [[64.509, 5.05]],
  pourice: [[69.629, 3.28]],
  beer: [[72.979, 4.25]],
};
const { random, min, max, abs } = Math, R = (a, b) => a + random() * (b - a);
export class Sfx {
  constructor(G) { this.G = G; this.last = {}; this.live = new Set(); }
  async load(url) { try { this.raw = await (await fetch(url)).arrayBuffer(); } catch { this.raw = null; } }
  /** the browser only lets sound start after a click, so it is unpacked the first time it is needed */
  get ok() {
    if (this.b) return true; const c = this.G.snd.c; if (!c || !this.raw || this.wt) return false; this.wt = 1; c.decodeAudioData(this.raw).then((b) => { // a short tone at .1 s shows how much silence this browser put in front
      const d = b.getChannelData(0), n = b.sampleRate * .35 | 0; let k = 0; while (k < n && abs(d[k]) < .3) k++; this.off = k < n ? k / b.sampleRate - .1 : 0; this.b = b; }, () => { this.dead = 1; }); this.raw = null; return false;
  }
  /** at is a point in the scene. o: rate, i = which take, from and len in seconds, t = start later. false if there is nothing to play yet */
  play(k, at, v = 1, o = {}) {
    const L = CUT[k]; if (!L || !this.ok) return false; const S = this.G.snd, c = S.c; let i = o.i ?? random() * L.length | 0; if (o.i === undefined && L.length > 1 && i === this.last[k]) i = (i + 1) % L.length; this.last[k] = i; const [a, n] = L[i % L.length], s = c.createBufferSource(), g = c.createGain(), T = c.currentTime + (o.t || 0), q = o.rate ?? R(.95, 1.06), len = min(o.len || 9, n - (o.from || 0)); s.buffer = this.b; s.playbackRate.value = q;
    g.gain.setValueAtTime(1, T); if (o.len) { g.gain.setValueAtTime(1, T + max(.01, len / q - .06)); g.gain.linearRampToValueAtTime(0, T + len / q); } s.connect(g); g.connect(S.dest(at || null, v)); s.start(T, a + this.off + (o.from || 0), len); return true;
  }
  /** a running sound that follows how full the glass is: short overlapping bits of a real pour, taken from the place in the recording where that glass was as full as yours. set(0..1, loudness), stop() */
  run(k, at, v = 1) { if (!CUT[k] || !this.ok) return null; const S = this.G.snd, c = S.c, g = c.createGain(); g.gain.value = 0; g.connect(S.dest(at || null, v)); const r = { k, g, f: 0, n: c.currentTime + .01, on: 1, set: (f, u = 1) => { r.f = f; g.gain.setTargetAtTime(u, c.currentTime, .035); }, stop: () => { r.on = 0; g.gain.setTargetAtTime(0, c.currentTime, .045); this.live.delete(r); setTimeout(() => g.disconnect(), 500); } }; r.set(0, 1); this.live.add(r); return r; }
  step() {
    if (!this.live.size) return; const c = this.G.snd.c, t = c.currentTime; for (const r of this.live) { const [a, n] = CUT[r.k][0]; if (r.n < t - .2) r.n = t; while (r.n < t + .09) { const D = .19, loop = r.k === 'water', p = loop ? R(.45, n - .25) : min(n - .24, max(0, r.f * (n - .3) + R(-.10, .10))), s = c.createBufferSource(), g = c.createGain(); s.buffer = this.b; s.playbackRate.value = R(.985, 1.015); g.gain.setValueAtTime(0, r.n); g.gain.linearRampToValueAtTime(1, r.n + .07); g.gain.setValueAtTime(1, r.n + D - .07); g.gain.linearRampToValueAtTime(0, r.n + D); s.connect(g); g.connect(r.g); s.start(r.n, a + this.off + p, D + .02); r.n += D - .07; } }
  }
}
