// Dough: a ball, a sheet, a pizza, a strip through the rollers, noodles.
import * as THREE from 'three';
import { Kit, B, cl, sm, lerp } from './items.js';
import { FOODS, mix, blot, V, Q, X, Y, Z } from './food.js';
import { Piece, slow } from './pieces.js';
import { Mess, Nest } from './mess.js';
const { sin, cos, PI, min, max, abs, hypot, random, exp, floor, sqrt, atan2, round } = Math, TAU = PI * 2;
const RAW = [250, 236, 204], EGG = [252, 228, 158];
/** a lump of it, however flat. egg: made with eggs, so yellower */
export class Dough {
  constructor(G, egg) { this.G = G; this.kind = 'tool'; this.tool = 'dough'; this.dough = 1; this.level = 0; this.name = 'dough'; this.egg = egg; this.w = 0; this.d = 0; this.form = 'ball'; this.obj = new THREE.Group(); this.obj.userData.item = this; this.hold = [.05, -.235, -.40]; this.grip = [0, -.020, .01]; this.how = 'up'; this.seed = random() * 90; this.obj.userData.relight = () => { this.g.userData.relight(); this.m?.relight(); }; this.build(); }
  get flat() { return this.form === 'sheet' && this.w > .86; } get r() { return this.form === 'sheet' ? lerp(.040, .112, this.w) : .036; } get topped() { return !!this.m && this.m.food; } get baked() { return this.d > .45; }
  update(dt) { if (this.m) this.m.update(dt || .016); } sip() { return 0; }
  build() {
    const K = new Kit(5), s = this.seed, c0 = this.egg ? EGG : RAW, dk = this.d, raw = mix(mix(c0, [232, 174, 96], cl(dk)), [96, 56, 30], cl((dk - 1.5) * .6)); if (this.form === 'ball') K.at(0, .030, 0, () => K.blob('dough', .038, .031, .038, { n: 18, bump: (d) => 1 + .035 * sin(d[0] * 4 + s) * cos(d[2] * 5) + .02 * sin(d[1] * 9 + d[0] * 6 + s) - .05 * max(0, d[1] - .7) * sin(d[0] * 30), col: () => c0 }));
    else if (this.form === 'strip') K.grid('dough', 8, 40, (u, v) => { const a = v * 3 * PI, x = (u - .5) * .112, L = .070, z = -L * cos(a) * .9, y = .004 + .010 * floor(v * 3) + .010 * abs(sin(a)) ** 6 + .002 * sin(u * 9 + v * 40); return [x, y, z]; }, { col: () => EGG, flip: true }).grid('dough', 8, 40, (u, v) => { const a = v * 3 * PI, x = (u - .5) * .112, z = -.070 * cos(a) * .9, y = .0022 + .010 * floor(v * 3) + .010 * abs(sin(a)) ** 6 + .002 * sin(u * 9 + v * 40); return [x, y, z]; }, { col: () => EGG });
    else { const w = this.w, R = this.r, h = lerp(.034, .0042, sm(0, .8, w)), rim = sm(.8, 1, w) * (.0036 + .0060 * cl(dk * 1.6)), ed = (a) => R * (1 + .035 * sin(a * 2 + s) * (1 - w * .5) + .018 * sin(a * 5 + s * 2)); this.h = h; const top = (v, a) => h * (1 - .22 * (1 - w) * v * v) + rim * exp(-(((v - .90) / .075) ** 2)) + .0006 * sin(a * 7 + v * 22 + s) * w; K.grid('dough', 52, 18, (u, v) => { const a = u * TAU, r = ed(a) * v; return [cos(a) * r, top(v, a) * (1 - max(0, v - .94) / .06 * .75), sin(a) * r]; }, { wrap: true, flip: true, col: (u, v) => { const a = u * TAU, n = blot(cos(a) * v * .1, sin(a) * v * .1, s), crust = sm(.80, .90, v); return mix(mix(raw, c0, (1 - crust) * .35), [112, 62, 28], cl(dk - .55) * (crust * .85 + .1) * n); } }); K.grid('dough', 52, 4, (u, v) => { const a = u * TAU, r = ed(a) * v; return [cos(a) * r, .0002, sin(a) * r]; }, { wrap: true, col: () => mix(raw, [170, 104, 50], .3 * cl(dk)) }); K.grid('dough', 52, 1, (u, v) => { const a = u * TAU, r = ed(a); return [cos(a) * r, lerp(top(1, a) * .25, 0, v), sin(a) * r]; }, { wrap: true, flip: true, col: () => raw }); }
    if (this.g) this.obj.remove(this.g); this.g = K.done(); this.obj.add(this.g); this.g.userData.relight();
  }
  roll(dt) { this.form = 'sheet'; const w = this.w; this.w = min(1, this.w + dt); if (floor(w * 24) !== floor(this.w * 24)) this.build(); return this.w >= 1; }
  top() { if (!this.m) { const R = .094; this.m = new Mess(this.G, this.obj, { R: R - .004, y0: .0046, H: .02, rad: () => R, floor: () => .0050, full: 46, cap: 90, max: 170 }); } return this.m; }
  /** in the oven. h: how hot */
  bake(dt, h) { const was = floor(this.d * 14); this.d += dt * h / 13 * slow(this.d); if (floor(this.d * 14) !== was) this.build(); const M = this.m; if (!M) return; let ch = 0; for (const b of M.heap.bits) { const F = FOODS[b.k]; if (F.melts) b.melt = min(1, (b.melt || 0) + dt * h * .11 * F.melts); b.d += dt * h * (F.melts ? .055 : F.rate * .8) * slow(b.d); if (F.shrink) b.sh = lerp(1, F.shrink, cl(b.d / 1.2)); ch = 1; } if (ch && (this.rt = (this.rt || 0) - dt) < 0) { this.rt = .3; M.heap.dirty = 1; M.heap.wake(.05); } M.update(dt); }
  /** six slices of whatever this became */
  slices() { const M = this.m, sauce = M ? (M.liq.tomato || 0) + (M.liq.crushed || 0) > 6 : 0, kinds = new Set(sauce ? ['tomato'] : []), L = []; for (const b of M?.heap.bits || []) if (b.k !== 'speck') kinds.add(b.k); const bits = (M?.heap.bits || []).filter((b) => b.k !== 'speck'); for (let i = 0; i < 6; i++) { const t0 = i / 6 * TAU, cheese = [], top = []; for (const b of bits) { let a = atan2(b.p.x, b.p.z) - t0; a = atan2(sin(a), cos(a)); const r = hypot(b.p.x, b.p.z); if (abs(a) > PI / 6) continue; const lim = PI / 6 - .10 - .006 / max(.02, r), q = { a: cl(a, -max(0, lim), max(0, lim)), r: max(.020, min(.088, r)), t: random() * TAU }; if (b.k === 'cheddar' || b.k === 'parm') cheese.push({ ...q, s: b.f === 'cube' ? .017 : .0095 + .003 * random(), y: random(), b: random() }); else top.push({ ...q, f: b.f, k: b.k, s: b.s.map((v) => v * (b.sh || 1)) }); } L.push(new Piece('slice', { x: { data: { i, d: this.d, sauce, cheese, top, kinds: [...kinds] } } })); } for (const p of L) p.a = p.b = this.d; return L; }
}
// ---- the machine on the counter --------------------------------------------------------------------------------------------------------------
const TH = [.0075, .0050, .0034, .0024, .0017, .0013], LEN = [.10, .15, .21, .27, .33, .38];
export class Machine {
  constructor(G) { const S = this.S = G.W.D.spots; this.G = G; this.N = G.W.nodes; this.load = null; this.v = 0; this.a = 0; this.out = null; this.p = S.pfeed && B(...S.pfeed); this.obj = new THREE.Group(); G.add(this.obj); this.host = new THREE.Group(); G.add(this.host); this.host.position.copy(B(S.pcout[0] - .0, S.pcout[1] + .075, .9165)); this.cp = N3(this.N.crank); }
  feed(d) { this.load = { n: d.form === 'strip' ? d.n || 1 : 0, t: 0, cut: 0, d }; this.draw(); }
  /** a hand on the crank */
  crank(dt) { this.v = min(8.5, this.v + dt * 40); this.w = .12; }
  update(dt) {
    this.w = (this.w || 0) - dt; if (this.w < 0) this.v = max(0, this.v - dt * 22); if (this.v <= 0) { if (this.snd) { this.snd.stop(); this.snd = null; } return; } const G = this.G, N = this.N; this.a += this.v * dt; if (N.crank) N.crank.rotation.x = this.a; if (floor(this.a / PI * 1.5) !== this.ck) { this.ck = floor(this.a / PI * 1.5); G.snd.play('ratchet', this.p, .5); } const L = this.load; if (!L) return;
    L.t = min(1, L.t + this.v * dt / 14); if (L.t >= 1) { if (L.cut) { this.load = null; this.out = { kind: 'cut', amt: 1, done: 0, mixd: 0 }; this.draw(); this.nest ||= new Nest(this.host, this.am ||= this.G.W.amb0()); this.nest.set(26, .066, 0, .030, EGG, 'cut', 0); this.relight(); G.ui.note('Fresh pasta. Two minutes in hot water, less if you like it chewy.'); return; } L.n = min(5, L.n + 1); L.t = 0; L.again = 1; G.snd.play('soft', this.p, .5); if (N.pdial) this.dial = L.n; }
    if ((this.dt = (this.dt || 0) - dt) < 0) { this.dt = .03; this.draw(); }
  }
  relight() { if (this.am) this.G.W.probe(this.host.position.clone().add(V(0, .06, 0)), this.am); this.g?.userData.relight(); }
  /** the sheet going in at the top and coming out below */
  draw() {
    if (this.g) { this.obj.remove(this.g); this.g.traverse((m) => m.geometry?.dispose()); this.g = null; } const L = this.load; if (!L) return; const S = this.S, A = B(...S.pfeed), O = L.cut ? B(...S.pcout) : B(...S.pout), K = new Kit(4), h = TH[L.n], h2 = L.cut ? h : TH[min(5, L.n + 1)], l0 = LEN[L.n], l1 = LEN[min(5, L.n + 1)], up = l0 * (1 - L.t), dn = l1 * L.t, W = .055 - .004 * (L.n === 0 ? 1 : 0), cy = .9172;
    // above: straight up out of the rollers, then over toward the wall
    const top = (s) => { const r = .030, a = .05; if (s < a) return [0, s - .012]; const t = (s - a) / r; if (t < PI * .8) return [-(r - r * cos(t)), a - .012 + r * sin(t)]; const e = (t - PI * .8) * r, dx = -sin(PI * .8), dy = cos(PI * .8); return [-(r - r * cos(PI * .8)) + dx * e, a - .012 + r * sin(PI * .8) + dy * e]; }, strip = (P, len, th, m, wd, x0) => { if (len < .004) return; const n = max(3, floor(len / .010)); for (const s of [1, -1]) K.grid('dough', m, n, (u, v) => { const [q, y] = P(v * len), [q2, y2] = P(v * len + .002), dl = hypot(q2 - q, y2 - y) || 1, nx = -(y2 - y) / dl, ny = (q2 - q) / dl, edge = 1 + .02 * sin(v * 23 + u * 3); return [x0 + (u - .5) * 2 * wd * edge, y + ny * s * th / 2, -q - nx * s * th / 2]; }, { flip: s < 0, col: () => EGG }); };
    K.at(A.x, A.y, A.z, () => strip((s) => { const [q, y] = top(s); return [q, y]; }, up, h, 6, W, 0)); const fall = O.y - cy, lie = (s) => { const c = .045; if (s < c) { const u = s / c; return [u * .030, -fall * u * u]; } const e = s - c, m = .150; const k = floor(e / m), f = e - k * m; return [.030 + (k % 2 ? m - f : f), -fall + .0012 + k * .0055 + .0045 * sin(f / m * PI) ** 8 * 0]; };
    K.at(O.x, O.y, O.z, () => { if (L.cut) for (let i = 0; i < 15; i++) strip((s) => { const [q, y] = lie(s); return [q, y + .0010 * sin(i * 2 + s * 60)]; }, dn, h2, 1, .0030, (i - 7) * .0072); else strip(lie, dn, h2, 6, W, 0); }); this.g = K.done(); this.obj.add(this.g); this.g.userData.relight();
  }
  take() { if (this.out) { const o = this.out; this.out = null; this.nest.off(); this.nest.k = ''; return { nood: o }; } const L = this.load; if (!L) return null; this.load = null; this.draw(); const d = L.d; d.n = L.n; if (L.n > 0) { d.form = 'strip'; d.build(); } return { dough: d }; }
}
const N3 = (n) => (n ? n.position.clone() : V());
