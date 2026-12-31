// Everything you can pick up: single pieces, stacks of them, plates, fries by the handful, and the two baskets.
import * as P from './parts.js';
const { random, min, max, PI, sin, cos, exp, sqrt, abs, hypot, atan2, round, floor } = Math, R = (a, b) => a + random() * (b - a), cl = P.cl, damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
let T, bar; export const setup = (b) => { bar = b; T = b.THREE; };
// ---- side pieces, the ones that never cook -----------------------------------------------------------------------------------
const cup = (d, x, z, r = .036) => [[d, 'base', 'china', { near: [x, z, r], at: [x, .0062, z] }], [d, 'base', 'wet', { near: [x, z, r], at: [x, .0062, z] }]];
const SIDE = {
  ketchup: { L: cup('fries', .067, -.044), r: .034, at: { smash: [-.012, -.072], fries: [.066, -.044] }, d: [.066, -.044] }, sauce: { L: cup('rings', .070, -.040), r: .034, at: { rings: [.070, -.040] }, d: [.070, -.040] }, tartar: { L: cup('filet', -.066, -.040), r: .034, d: [-.066, -.040] }, dip: { L: cup('onion_dip', .052, -.020, .042), r: .038, d: [.052, -.020] },
  lemon: { L: [['chicken', 'base', 'wet', { at: 'mid' }]], r: .028, d: [-.066, .043], at: { filet: [-.070, .032] } }, pinks: { L: [['pickles', 'base', 'wet', { at: 'mid', n: 16 }]], r: .03, d: [.063, .032] }, pside: { L: [['veggie', 'base', 'pickle', { at: 'mid', lift: .34 }]], r: .03, d: [-.079, -.001] },
  spear: { L: [['pickles', 0, 'wet', { at: 'mid' }]], r: .046, set: 4, pos: (i) => [-.022 + i * .004, .034 - i * .0225, 8 + (i * 37 % 13) - 6] }, pchips: { L: [['pickles', 'heap', 'pickle', { at: [.017, .0062, -.047], lift: .34 }]], r: .05, d: [.017, -.047] },
  egg: { L: [['eggs', 0, 'smooth', {}], ['eggs', 0, 'wet', { pick: (i, L) => L.length > 1000 || i < 6 }]], r: .025, set: 6, ring: 1 }, eleaf: { L: [['eggs', 'base', 'leaf', { at: [0, .0062, 0] }]], r: .04, d: [0, 0], two: 1 },
  wedge: { L: [['wedge', 'bite', 'smooth', { at: [0, .0062, 0], min: .55 }], ['wedge', 'bite', 'leaf', { at: [0, .0062, 0], two: 1 }]], r: .066, d: [0, 0] }, crouton: { L: [['wedge', 'base', 'heel', { at: [0, .0062, 0] }]], r: .09, d: [0, 0] }, dress: { L: [['wedge', 'bite', 'wet', { at: [0, .0062, 0] }], ['wedge', 'bite', 'rough', { at: [0, .0062, 0] }]], r: .06, d: [0, 0] },
};
export const SIDES = SIDE, SC = {};
export function side(k) { const S = SIDE[k], g = new T.Group(); SC[k] ||= S.L.map(([d, f, m, o]) => { const q = { ...o }; if (k === 'egg') { q.at = [.0554, .0072, -.0171]; } const c = P.cut(d, f, m, q); const two = o.two || S.two; return { c, two, m: P.skin(c.base, '', { two }) }; }); for (const { c, m, two } of SC[k]) { const me = new T.Mesh(c.geo, m); me.userData.base = c.base; me.userData.two = two; g.add(me); } if (k === 'egg') g.children.forEach((m) => { m.rotation.y = 0; }); return g; }
const DISHES = {}; const disc = (kind, lo) => (DISHES[kind + (lo || '')] ||= (() => { const c = kind === 'platter' ? P.cut('smash', 'base', 'china', { near: [0, 0, .02], plain: 1, net: lo ? [121, 29, 5, 3] : [121, 29, 2, 2] }) : P.cut('fries', 'base', 'plate', { plain: 1, net: lo ? [73, 26, 4, 3] : [73, 26, 1, 1] }); if (kind !== 'platter') c.geo.scale(1 / .94, 1 / .94, 1 / .94); return { c, m: P.skin(c.base, '', { open: 1 }) }; })()); export const china = disc;
// ---- one ingredient with its own state ------------------------------------------------------------------------------------------
export class Piece {
  constructor(k) { this.k = k; const p = P.part(k), s = this.s = p.s; this.m = P.make(k); this.u = this.m.material.uniforms; this.rise = s.rise; this.top = this.bot = 0; this.toast = 0; this.melt = 0; this.f = 0; this.off = [0, 0, 0]; this.salt = 0; this.oil = 0; this.beef = /smashp|puck/.test(k); this.meat = this.beef || k === 'veg'; if (k === 'chick' || k === 'fish') this.done = 0; this.smash = k.startsWith('smashp') ? 0 : 1; this.loose = 0; this.age = 0; this.crisp = 0; this.thin = 0; this.bun = /^(heel|crown)_/.test(k); this.show(); }
  /** which side is against the steel */
  get down() { return this.f ? this.top : this.bot; } set down(v) { if (this.f) this.top = v; else this.bot = v; } get up() { return this.f ? this.bot : this.top; } set up(v) { if (this.f) this.bot = v; else this.top = v; }
  get h() { return this.smash < 1 && this.beef ? .052 * (1 - min(1, this.smash)) + this.rise * min(1, this.smash) : this.rise; }
  show() { const u = this.u, c = u.uCk.value; if (this.beef) { c.set(this.top, this.bot, this.crisp, this.wet || 0); if (this.k !== 'puck') { u.uMk.value = 1 - min(1, this.smash); u.uLoose.value = this.loose; } u.uTear.value = this.broken ? 1 : 0; } else if (this.k === 'veg') c.set((this.top + this.bot) / 2, 0, 0, this.wet || 0); else if (this.done !== undefined) c.set(this.done, 0, this.salt, this.oil); else if (this.bun) c.x = this.toast; else if (this.k === 'amer' || this.k === 'white') { u.uMk.value = 1 - this.melt * this.melt * (3 - 2 * this.melt); c.x = this.melt; c.z = this.burn || 0; if (this.k === 'white') u.uOpen.value = 1 - .75 * this.melt; } }
}
let ID = 0; const NIL = { k: '', h: 0, off: [0, 0, 0], u: {} };
/** one thing, or several on top of each other, moving as one */
export class Stack {
  constructor(L = []) { this.id = ++ID; this.g = new T.Group(); this.in = new T.Group(); this.g.add(this.in); this.P = []; this.p = this.g.position; this.v = new T.Vector3(); this.yaw = R(0, 6.28); this.rx = this.rz = 0; this.wx = this.wz = 0; this.st = 'air'; this.on = null; this.spin = 0; this.spv = 0; for (const k of L) this.push(typeof k === 'string' ? new Piece(k) : k); bar.root.add(this.g); bar.light(this.g); this.lp = new T.Vector3(1e3, 0, 0); this.lit(); }
  push(q, off) { if (off) q.off = off; this.P.push(q); this.in.add(q.m); this.lay(); if (this.lp) this.hook(q.m); }
  hook(m) { const amb = this.g.userData.amb, f = (r, s, c, g, mt) => { if (mt.uniforms?.uAmb) { mt.uniforms.uAmb.value = amb; mt.uniformsNeedUpdate = true; } }; m.traverse((o) => { if (o.isMesh) o.onBeforeRender = f; }); }
  pull(q) { this.P.splice(this.P.indexOf(q), 1); this.in.remove(q.m); this.lay(); return q; }
  /** set every piece on the one below */
  lay() { let y = 0, i = 0; for (const q of this.P) { q.y = y; q.m.position.set(q.off[0], y + (q.f ? q.h : 0), q.off[1]); q.m.rotation.set(q.f ? PI : 0, q.off[2], 0); if (q.tip) q.m.rotation.z = q.tip; y += q.h; i++; q.m.userData.i = i; } this.h = y; }
  get top() { return this.P.at(-1) || NIL; } get bottom() { return this.P[0] || NIL; } get solo() { return this.P.length === 1; }
  get wide() { const b = this.P[0]; return this.side ? P.cl(SIDE[this.side].r, .02, .07) : b && b.beef && b.smash < .6 ? .028 : b && b.k === 'pickle' ? .04 : .056; }
  lean() { const a = this.P[0]; let m = 0; for (const q of this.P) if (q.bun || q.meat) m = max(m, hypot(q.off[0] - a.off[0], q.off[1] - a.off[1])); return m; }
  lit() { const w = this.g.getWorldPosition(new T.Vector3()); if (w.distanceToSquared(this.lp) > .006) { this.lp.copy(w); this.g.userData.relight(); } }
  pose() { this.g.rotation.set(this.rx, this.yaw, this.rz, 'YXZ'); if (this.spin) this.in.rotation.set(this.spin, 0, 0); else this.in.rotation.set(0, 0, 0); if (this.spin) { const h = this.h / 2; this.in.position.set(0, h - h * cos(this.spin), -h * sin(this.spin)); } else this.in.position.set(0, 0, 0); }
  /** a pick through the lid, once there is a burger under it */
  skewer(on) { const c = this.top, w = on && c && c.k.startsWith('crown') && this.P.length > 3; if (w && !this.pk) { this.pk = P.make('pick'); this.in.add(this.pk); this.hook(this.pk); } if (this.pk) { this.pk.visible = !!w; if (w) { this.pk.position.copy(c.m.position); this.pk.rotation.y = c.off[2]; } } return w; }
  kill() { this.g.parent?.remove(this.g); for (const q of this.P) q.m.material?.dispose?.(); this.dead = 1; }
}
export function sideStack(k) { const s = new Stack(), g = side(k); s.side = k; s.in.add(g); s.hook(g); s.h = k === 'wedge' ? .06 : .03; return s; }
// ---- a plate and all that is on it -----------------------------------------------------------------------------------------------
const KINDS_ = (k) => KIND[k], HEAPS = { fries: ['fries', 'smash'], chips: ['onion_dip', 'tavern'], rings: ['rings', 'rings'] };
export class Plate {
  constructor(kind) { this.kind = kind; this.g = new T.Group(); this.p = this.g.position; this.v = new T.Vector3(); this.stacks = []; this.heaps = {}; this.sides = {}; this.rx = this.rz = this.wx = this.wz = 0; this.st = 'rest'; const { c, m } = disc(kind); this.d = new T.Mesh(c.geo, m); this.g.add(this.d); bar.root.add(this.g); bar.light(this.g); this.r = kind === 'platter' ? [.170, .120] : [.136, .136]; this.lp = new T.Vector3(1e3, 0, 0); this.dress = 0; this.lit(); }
  lit() { if (this.p.distanceToSquared(this.lp) > .006) { this.lp.copy(this.p); this.g.userData.relight(); for (const s of this.stacks) s.g.userData.relight(); } }
  hook(m) { Stack.prototype.hook.call(this, m); }
  /** how far over the rim a point is: under 1 is on the plate */
  over(x, z, k = 1) { return hypot((x - this.p.x) / (this.r[0] * k), (z - this.p.z) / (this.r[1] * k)); }
  heap(kind, dish) { if (this.heaps[kind]) return this.heaps[kind]; const big = this.kind === 'platter' || dish === 'tavern', m = P.heap(HEAPS[kind][big ? 1 : 0], { raw: KIND[kind].raw, raw2: KIND[kind].raw2, ...(kind === 'rings' ? { cap: 9 } : {}) }); if (kind === 'chips' && !big && dish !== 'onion_dip') m.position.x = 0; if (kind !== 'rings' && !big && kind === 'fries') m.scale.setScalar(1); this.g.add(m); this.hook(m); return this.heaps[kind] = { m, n: 0, max: m.userData.n, done: 0, salt: 0, oil: 0, k: 0 }; }
  /** one more fry lands on the pile */
  feed(kind, dish, q) { const h = this.heap(kind, dish); if (h.n >= h.max) return false; const w = kind === 'rings' ? 1 : h.max / (KINDS_(kind).per * .92); h.done = (h.done * h.k + q.done) / (h.k + 1); h.oil = (h.oil * h.k + q.oil) / (h.k + 1); h.salt = (h.salt * h.k + q.salt) / (h.k + 1); h.k++; h.n = min(h.max, h.n + w); h.m.userData.set(h.n); this.tint(h); return true; }
  tint(h) { const u = h.m.material.uniforms, c = u.uCk.value; u.uOpen.value = 1 - .72 * h.n / h.max; c.set(h.done, 0, min(1.2, h.salt), h.oil * .8 + .1); }
  setSide(k, S, dish) { const n = this.sides[k] = (this.sides[k] || 0) + 1, D = SIDE[k], g = S.g; S.st = 'plate'; S.on = this; this.stacks.push(S); this.g.add(g); g.userData.amb = this.g.userData.amb; let to; if (D.ring) { const a = (n - 1) * PI / 3 + .3; to = [.058 * cos(a), -.058 * sin(a), (n - 1) * PI / 3]; } else if (D.pos) { const q = D.pos(n - 1); to = [q[0], q[1], 0]; } else { const q = (D.at && D.at[dish]) || (this.kind === 'platter' && k === 'ketchup' ? D.at.smash : D.d); to = [q[0], q[1], 0]; } S.p.sub(this.p); S.to = to; S.toT = 0; S.fr = [S.p.x, S.p.y, S.p.z, S.yaw]; }
  kill() { this.g.parent?.remove(this.g); for (const s of this.stacks) s.dead = 1; for (const k in this.heaps) this.heaps[k].m.material.dispose(); this.dead = 1; }
}
// ---- fries, chips, rings ------------------------------------------------------------------------------------------------------------
const KIND = {
  fries: { cap: 150, r: .028, h: .0055, T: 13, raw: [.60, .47, .24], raw2: [.90, .80, .54], per: 36, mk: () => { const n = 13; return P.net('fry', 5, n, (u, v) => { const a = u * PI * 2 + PI / 4, e = (v === 0 || v === 1) ? .72 : 1, w = (Math.round(v * n) % 2 ? 1 : -1), x = (v - .5) * .058; return [x, sin(a) * .0052 * e + w * .0011, cos(a) * .0056 * e + w * .0004]; }, { wrap: true, uv: (u, v) => [u * .28, v * .78], col: (u, v) => { const w = (Math.round(v * n) % 2 ? .80 : .72); return [w * 1.04, w, w * .86]; }, flip: true }); } },
  chips: { cap: 120, r: .020, h: .004, T: 9, raw: [.66, .56, .30], raw2: [.93, .86, .62], per: 30, mk: () => P.cut('onion_dip', 'heap', 'chip', { pick: (i) => i === 34, at: 'mid', net: [21, 7, 3, 2, 2], lift: .5 }) },
  rings: { cap: 24, r: .034, h: .016, T: 12, raw: [.62, .50, .30], raw2: [.94, .86, .66], per: 4, mk: () => P.cut('rings', 'heap', 'crust', { pick: (i) => i === 3, at: 'mid', net: [41, 13, 3, 2], lift: .5 }) },
}; export const KINDS = KIND;
export class Loose {
  constructor(puff) { this.L = {}; this.puff = puff; this.m4 = new T.Matrix4(); this.s1 = new T.Vector3(1, 1, 1); for (const k in KIND) { const D = KIND[k], c = D.mk(), m = P.many(c, D.cap, 'FRY', { raw: D.raw, raw2: D.raw2, size: [.03, .01] }); m.renderOrder = 0; bar.root.add(m); bar.light(m); m.position.set(0, 0, 0); this.L[k] = { k, D, c, m, q: Array.from({ length: D.cap }, () => ({ on: 0, k, p: new T.Vector3(), v: new T.Vector3(), r: new T.Quaternion(), w: new T.Vector3(), o: new T.Vector3() })), i: 0 }; } this.floor = 0; this.dq = new T.Quaternion(); this.e = new T.Euler(); this.at = new T.Vector3(); }
  get(k) { const G = this.L[k]; let b = null; for (let i = 0; i < G.q.length; i++) { const q = G.q[G.i = (G.i + 1) % G.q.length]; if (!q.on) { b = q; break; } if (q.st === 'rest' && !b) b = q; } if (!b) return null; b.on = 1; b.st = 'air'; b.t = 0; b.done = 0; b.salt = 0; b.oil = 0; b.f = R(.88, 1.12); b.b = null; b.r.setFromEuler(this.e.set(k === 'fries' ? R(0, 6.28) : R(-.5, .5), R(0, 6.28), R(-.35, .35))); b.w.set(R(-9, 9), R(-6, 6), R(-9, 9)); return b; }
  all(f) { for (const k in this.L) for (const q of this.L[k].q) if (q.on) f(q, this.L[k].D); }
  clear() { this.all((q) => { q.on = 0; }); this.floor = 0; this.show(); }
  /** land(q, D) says what is under a falling piece: {y, take} */
  update(dt, land) { this.all((q, D) => { if (q.st === 'rest' && q.at !== 'floor' && (q.t += dt) > 26) q.on = 0; if (q.st === 'air') { q.v.y -= 9.4 * dt; q.p.addScaledVector(q.v, dt); q.t += dt; const a = q.w, l = a.length(); if (l > .01) q.r.premultiply(this.dq.setFromAxisAngle(this.at.copy(a).divideScalar(l), l * dt)); const s = land(q, D); if (s) { if (s.take) return; if (q.p.y <= s.y + D.h && q.v.y < 0) { q.p.y = s.y + D.h * .6; if (abs(q.v.y) > .7) { q.v.y *= -.22; q.v.x *= .5; q.v.z *= .5; q.w.multiplyScalar(.4); } else { q.st = 'rest'; q.t = 0; q.at = s.n; q.v.set(0, 0, 0); this.e.setFromQuaternion(q.r, 'YXZ'); q.r.setFromEuler(this.e.set(q.k === 'fries' ? round(this.e.x / (PI / 2)) * PI / 2 : 0, this.e.y, R(-.06, .06), 'YXZ')); if (s.n === 'floor') this.floor++; } } } if (q.t > 4) q.on = 0; } }); }
  show() { for (const k in this.L) { const G = this.L[k], m = G.m, c = m.userData.ick.array; let n = 0; for (const q of G.q) { if (!q.on) continue; this.m4.compose(q.p, q.r, this.s1); m.setMatrixAt(n, this.m4); c[n * 3] = q.done; c[n * 3 + 1] = q.salt; c[n * 3 + 2] = q.oil; n++; } m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.userData.ick.needsUpdate = true; } } }
}
// ---- the two baskets, the room's own ----------------------------------------------------------------------------------------------------
export class Basket {
  constructor(i, node, home) { this.i = i; this.n = node; this.home = node.position.clone(); this.lc = home; this.p = home.clone(); this.y = .03; this.down = false; this.dy = .03; this.tilt = 0; this.yaw = 0; this.L = []; this.S = []; this.held = 0; this.k = 0; this.v = new T.Vector3(); this.q = new T.Quaternion(); this.e = new T.Euler(); this.o = new T.Vector3(); }
  get full() { return this.L.length + this.S.length; } get wet() { return this.L.reduce((a, q) => a + q.oil, 0) / (this.L.length || 1); }
  get done() { const L = this.L.length ? this.L : this.S.map((s) => s.P[0]); return L.reduce((a, q) => a + q.done, 0) / (L.length || 1); } get what() { return this.L[0]?.k || this.S[0]?.P[0]?.k || null; }
  /** the middle of the basket floor, in station space */
  mid(v) { return v.set(0, -.115, .155).applyQuaternion(this.q).add(this.p); }
  place() { this.q.setFromEuler(this.e.set(this.tilt, this.yaw, 0, 'YXZ')); const w = bar.toScene(this.p); this.n.position.copy(w); this.n.quaternion.copy(this.q); this.n.updateMatrix(); this.n.updateMatrixWorld(true); }
  reset() { this.n.position.copy(this.home); this.n.quaternion.identity(); this.n.updateMatrix(); this.n.updateMatrixWorld(true); this.L = []; for (const s of this.S) s.kill(); this.S = []; this.down = false; this.y = this.dy = .03; this.tilt = this.yaw = 0; this.held = 0; this.p.copy(this.lc); }
  take(q) { const n = this.L.length, D = KIND[q.k]; q.st = 'basket'; q.b = this; const per = q.k === 'rings' ? 3 : 11, lay = floor(n / per); q.o.set(R(-.040, .040), .006 + lay * (q.k === 'rings' ? .017 : .0075) + R(0, .006), R(-.105, .105)); if (q.k === 'fries') { this.e.set(R(0, 6.28), R(-.9, .9) + PI / 2, R(-.2, .2)); q.r0 = new T.Quaternion().setFromEuler(this.e); } else q.r0 = q.r.clone(); q.ph = R(0, 6.28); this.L.push(q); }
}
export { R, damp };
