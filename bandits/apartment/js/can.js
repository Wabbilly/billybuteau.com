// The steel can by the stove. The lid comes up with the pedal, things really land in the bag, and when it's full you change the bag.
import * as THREE from 'three';
import { probe, amb0 } from './world.js';
import { Kit, B, sm } from './items.js';
import { V, Q } from './food.js';
import { Mess, Nest } from './mess.js';
import { E3 } from './tools.js';
const { sin, cos, PI, min, max, abs, random, exp, hypot } = Math, R = (a, b) => a + random() * (b - a), AT = [4.80, 3.80], TURN = -22 * PI / 180, LOW = .055, TOP = .555;
export class Can {
  constructor(G) {
    this.G = G; const K = G.pick, box = [4.57, 5.02, 3.57, 4.03], g = this.g = new THREE.Group(); g.position.copy(B(AT[0], AT[1], 0)); g.rotation.y = TURN; G.add(g); g.updateMatrixWorld(true); this.a = this.t = 0; this.L = []; this.full = 0; this.lv = LOW; this.amb = amb0(); this.amb.room = 1; this.stay = 0;
    // the lid was built shut, in one piece with the kitchen. take it off and give it a hinge
    const lid = K.cut('V1', [...box, .5685, .63], ['plasb'], true), cap = K.cut('V1', [...box, .5690, .58], ['ss'], true); this.body = [K.cut('V1', [4.60, 5.0, 3.58, 4.015, .01, .575], ['ss']), K.cut('V1', [4.66, 4.80, 3.57, 3.70, .008, .05], ['plasb'])].filter(Boolean); if (cap) cap.geometry.dispose();
    const h = this.h = new THREE.Group(); h.position.set(0, .598, -.158); g.add(h); h.updateMatrixWorld(true); if (lid) { lid.matrixAutoUpdate = true; G.add(lid); h.attach(lid); this.lid = lid; const U = new Kit(3); U.col(30, 30, 31, () => U.at(0, -.0285, .158, () => U.box('matte', .255, .003, .315, .001))); const u = U.done(); h.add(u); this.un = u; }
    // the bag: a soft white liner folded over the rim
    const b = new Kit(5), a = .1135, c = .1435, sup = (t, p, q) => { const x = cos(t), z = sin(t), k = (abs(x) ** 6 + abs(z) ** 6) ** (-1 / 6); return [x * k * p, z * k * q]; }; b.grid('smooth', 72, 14, (u, v) => { const t = u * 2 * PI, y = TOP + .014 - v * (TOP - .03), f = (.0022 * sin(t * 23 + v * 5) + .0030 * sin(t * 9 + v * 11)) * min(1, v * 3), s = 1 - .10 * v * v, [x, z] = sup(t, a * s + f, c * s + f); return [x, y, z]; }, { wrap: true, col: (u, v) => { const k = .95 * (1 - .74 * sm(0, .62, v)) * (1 + .05 * sin(u * 145)); return [226 * k, 224 * k, 218 * k]; } }); b.grid('smooth', 72, 2, (u, v) => { const t = u * 2 * PI, [x, z] = sup(t, a + v * .0085, c + v * .0085); return [x, TOP + .014 + .0025 * sin(v * PI) - .001 * v + .0012 * sin(t * 31), z]; }, { wrap: true, flip: true, col: () => [226, 224, 218] }); const bag = this.bag = b.done(); g.add(bag);
    // the pail the bag sits in: what you see while the bag is out
    const w = new Kit(5), pa = .1205, pc = .1505; w.grid('smooth', 48, 6, (u, v) => { const [x, z] = sup(u * 2 * PI, pa * (1 - .05 * v), pc * (1 - .05 * v)); return [x, TOP + .010 - v * (TOP - .026), z]; }, { wrap: true, col: (u, v) => { const k = 1 - .62 * sm(0, .8, v); return [58 * k, 58 * k, 60 * k]; } }); w.grid('smooth', 48, 2, (u, v) => { const [x, z] = sup(u * 2 * PI, pa * .95 * (1 - v), pc * .95 * (1 - v)); return [x, .036, z]; }, { wrap: true, col: () => [22, 22, 23] }); const pail = this.pail = w.done(); g.add(pail);
    // the full one, tied, on its way out
    const q = new Kit(4), PR = [[0, .02], [.03, .72], [.10, .95], [.24, 1], [.36, .90], [.44, .55], [.475, .17], [.488, .10], [.505, .16], [.532, .30], [.541, .22], [.546, .01]]; q.grid('smooth', 60, 40, (u, v) => { const t = u * 2 * PI, y = v * .546; let i = 0; while (i < PR.length - 2 && PR[i + 1][0] < y) i++; const e = min(1, max(0, (y - PR[i][0]) / (PR[i + 1][0] - PR[i][0]))), k = PR[i][1] + (PR[i + 1][1] - PR[i][1]) * e, f = (.004 * sin(t * 5 + y * 22) + .003 * sin(t * 13 - y * 15)) * sm(0, .1, y) + .010 * sm(.38, .47, y) * sin(t * 11) * k, [x, z] = sup(t, .104 * k + f, .132 * k + f), c = 1 - sm(.36, .47, y) * .9; return [x * c + cos(t) * k * .110 * (1 - c), y, z * c + sin(t) * k * .110 * (1 - c)]; }, { wrap: true, col: (u, v) => { const k = .93 * (.90 + .10 * sin(u * 82 + v * 9)) * (v > .84 && v < .90 ? .72 : 1); return [224 * k, 222 * k, 216 * k]; } }); const sack = this.sack = q.done(); sack.visible = false; g.add(sack);
    this.pile = new THREE.Group(); g.add(this.pile); this.m = new Mess(G, this.pile, { R: .095, rect: [.090, .120], y0: 0, floor: () => this.lv, H: .4, max: 150, full: 1e4 }); this.m.amb.room = 1; this.relight();
  }
  relight() { this.bag.userData.relight(); this.pail.userData.relight(); this.un?.userData.relight(); this.m.relight(); for (const q of this.L) q.o.userData.relight?.(); }
  near() { const P = this.G.P; return !P.seat && hypot(P.x - AT[0], P.y - AT[1]) < 1.7; }
  mouth() { return B(AT[0], AT[1], .60); }
  open(t = 1.4) { if (this.t < .5) this.G.snd.play('lever', this.mouth(), .6); this.t = 1; this.stay = max(this.stay, t); }
  shut() { this.stay = 0; if (this.t > 0) { this.t = 0; this.bang = 1; } }
  /** what the can would do with the thing in your hand */
  what(h) {
    if (!h) return null; const nm = h.dish ? h.name : h.ves ? h.name : h.dough ? 'dough' : h.isMug || h.mug ? 'mug' : h.glass ? 'glass' : h.name;
    if (h.dish) return h.empty ? { a: `Throw the ${nm} away`, all: 1 } : { l: 'Scrape it into the trash' }; if (h.ves) return h.food || h.m.ml > 3 || h.extra ? { l: 'Tip it into the trash' } : { no: 'That one stays.' };
    if (h.ing || h.dough) return { l: `Throw the ${nm} away`, all: 1 }; if (h.v && !h.tool) return h.level > 0 ? { l: `Throw the ${nm} away`, all: 1 } : { a: `Throw the ${nm} away`, all: 1 }; return null;
  }
  /** into the trash with it. instant: no need to walk over */
  toss(h, instant) {
    const C = this.G.cook, w = this.what(h); if (!w || w.no) { if (w?.no) this.G.ui.note(w.no); return false; } const put = () => { if (!w.all) this.take(h); else { const o = C.lose(); if (o) this.drop(o.obj, o); } this.G.snd.play(w.all && (h.dish || h.v && !h.tool) ? 'plate' : 'soft', this.mouth(), .8); };
    if (instant) { put(); return true; } this.open(1.5); C.go_(this.mouth(), { tilt: h.ing || h.dough ? .7 : h.id === 'board' ? .80 : 1.05, off: h.id === 'board' ? .19 : h.dish || h.ves ? .13 : .02, h: h.id === 'board' ? .16 : h.ves ? .20 : .17, T: .95, mid: put }); return true;
  }
  /** what is on it or in it, not the thing itself */
  take(h) {
    if (h.dish) { const P = h.left.filter((p) => !p.pile && p.obj.visible), m = h.m.out(); for (const p of P) { h.obj.remove(p.obj); this.drop(p.obj); } this.mess(m); h.scrape(); return; }
    const x = h.extra, b = h.take(); if (x) { h.obj.remove(x.obj); h.extra = null; this.drop(x.obj); } for (const p of b.P) this.drop(p.obj); if (b.whole) b.m.bits.push(...this.G.cook.first(b.whole).map((q) => ({ ...q, held: 0 }))); this.mess(b.m); if (h.id === 'bowl') { h.batter = 0; h.mx = 0; if (h.mo) this.G.cook.heapUp(h, 1); }
  }
  mess(m) {
    const n = m.bits.length, wet = Object.values(m.liq).reduce((a, b) => a + b, 0); for (const b of m.bits) { b.v?.set(R(-.05, .05), 0, R(-.05, .05)); b.held = 0; } if (n) this.m.add(m.bits.slice(0, 60), V(0, .48, 0), .07); this.m.heap.wake(2); const H = this.m.heap; if (H.bits.length > 130) { H.bits = H.bits.slice(-130); H.dirty = 1; }
    if (m.nood) { const o = new THREE.Group(), am = amb0(); am.room = 1; const N = new Nest(o, am); N.set(22, .060, 0, .030, [250, 230, 168], m.nood.kind, 0); o.userData.relight = () => { const p = V(); o.getWorldPosition(p); p.y += .06; probe(p, am); }; this.drop(o); } this.rise(min(.12, n * .0012) + min(.05, wet * .0002));
  }
  /** a whole thing falls in and lies where it lands */
  drop(o, it) {
    const r = it?.dish ? it.r : .05, flat = !!it?.dish, s = o.scale.clone(); this.pile.add(o); o.visible = true; o.scale.copy(s); const g = { o, it, y: .52, v: 0, x: flat ? R(-.015, .015) : R(-.05, .05), z: flat ? R(-.02, .02) : R(-.07, .07), q0: E3(R(-.3, .3), R(0, 6), R(-.3, .3)), q1: flat ? E3(PI / 2 - R(.10, .30), R(-.35, .35), 0) : E3(R(-.5, .5), R(0, 6), R(-.5, .5)), r: flat ? r : it?.v ? .02 : .012, vol: flat ? .14 : it?.v ? .12 : .08 };
    this.L.push(g); if (this.L.length > 12) this.pile.remove(this.L.shift().o); o.position.set(g.x, g.y, g.z); o.quaternion.copy(g.q0); this.rise(g.vol); this.moving = 1; o.userData.relight?.(); it?.relight?.();
  }
  rise(k) { this.full = min(1, this.full + k); if (this.full >= 1 && !this.told) { this.told = 1; setTimeout(() => this.G.ui.note('The trash is full. Change the bag.'), 900); } this.moving = 1; }
  /** out with the old one */
  empty() { const G = this.G; if (this.out) return; this.open(2.8); this.out = 1; G.snd.play('sleeve', this.mouth(), 1); }
  update(dt) {
    const G = this.G, w = this.t ? 1.32 : 0; if (this.stay > 0 && (this.stay -= dt) <= 0) this.shut(); this.a += (w - this.a) * (1 - exp(-(this.t ? 11 : 9) * dt)); this.h.rotation.x = -this.a; if (this.bang && this.a < .06) { this.bang = 0; G.snd.play('cupshut', this.mouth(), .8); }
    if (this.out) {
      const was = this.out - 1; this.out += dt / 1.55; const u = min(1, this.out - 1), S = this.sack, B_ = this.bag; if (was <= 0) { S.visible = true; B_.visible = false; for (const q of this.L) this.pile.remove(q.o); this.L = []; this.m.out(); this.m.heap.wake(.3); this.full = 0; this.told = 0; this.lv = LOW; const e = this.G.cam.position, c = this.g.worldToLocal(V(e.x, 0, e.z)); this.to_ = V(c.x * 1.4, 0, c.z * 1.4); }
      const up = sm(0, .42, u), go = sm(.34, .72, u); S.position.set(this.to_.x * go, .045 + .56 * up - .12 * go, this.to_.z * go); S.rotation.set(.10 * sin(u * 16) * (1 - go), .5 * go, .14 * sin(u * 13) * up); if (u > .72) S.visible = false; else if (S.visible) S.userData.relight();
      const f = sm(.70, .96, u); if (u > .70) { if (!B_.visible) { B_.visible = true; G.snd.play('sleeve', this.mouth(), .9); } B_.scale.set(.86 + .14 * f, .12 + .88 * f, .86 + .14 * f); B_.position.y = (TOP + .014) * (1 - (.12 + .88 * f)) + .05 * (1 - f); } if (u >= 1) { this.out = 0; B_.scale.setScalar(1); B_.position.y = 0; G.ui.note('Fresh bag.'); }
    }
    const to = LOW + .25 * this.full; if (this.moving || abs(to - this.lv) > .001) { this.lv += (to - this.lv) * (1 - exp(-3 * dt)); let on = 0; for (const q of this.L) { const y = min(this.lv + q.r * (q.it?.dish ? .92 : 1), TOP - .045 - (q.it?.dish ? q.r : .03)); if (q.y > y) { q.v += 5.5 * dt; q.y = max(y, q.y - q.v * dt); on = 1; } else q.y += (y - q.y) * (1 - exp(-4 * dt)); q.o.position.set(q.x, q.y, q.z); q.o.quaternion.slerpQuaternions(q.q0, q.q1, sm(0, 1, 1 - (q.y - y) / max(.01, .52 - y))); } this.moving = on; if (!on) this.m.heap.wake(.4); }
    if (this.a > .02 || this.moving) { this.m.update(dt); if ((this.rl = (this.rl || 0) - dt) < 0) { this.rl = .4; this.relight(); } } this.pile.visible = this.a > .02;
  }
  /** for the list of things you can point at */
  thing() {
    const G = this.G, p = this.mouth().add(V(0, -.10, 0)), held = () => G.P.held; return { can: 1, at: () => p, r: .15, d: 1.7, pri: .1, hi: () => [...this.body, this.lid], on: () => !this.out && !G.P.eat.o && (!held() || !!this.what(held())),
      label: () => { const h = held(); return h ? this.what(h).l || null : this.full >= 1 ? 'Change the bag' : this.t ? 'Shut the trash' : 'Open the trash'; }, use: () => { const h = held(); if (h) return this.toss(h); if (this.full >= 1) return this.empty(); if (this.t) this.shut(); else this.open(9); },
      altLabel: () => { const h = held(); return h ? this.what(h).a || null : this.full > .08 && this.full < 1 ? 'Change the bag' : null; }, alt: () => (held() ? this.toss(held()) : this.empty()) };
  }
}
