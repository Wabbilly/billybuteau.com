// The plate you built is the plate that goes out: burnt, raw, leaning or missing the onion. It takes the place of the bar's own perfect one,
// and keeps the same way of being eaten: bites out of a burger, fries one at a time, eggs whole.
import * as P from './parts.js';
import { FOOD_BITE } from './menu.js';
import { heights, BITE0, Food } from '../../food.js';
const { min, max, ceil, round } = Math;
const lin = (c) => c.map((q) => (q / 255) ** 2.2), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * min(1, max(0, k)));
/** what a bite opens up, by ingredient and by how it was cooked */
const INN = { heel: [250, 232, 192], crown: [250, 232, 192], amer: [250, 196, 88], white: [240, 226, 182], lettuce: [206, 224, 150], tomato: [226, 110, 80], onion: [236, 190, 210], rawring: [240, 236, 226], pickle: [190, 200, 110], pick: [200, 170, 120], s: [236, 206, 160], wedge: [224, 234, 176] };
const inner = (q) => { if (q.beef) { const d = min(q.top, q.bot); return lin(d < .75 ? mix([176, 44, 44], [134, 74, 62], (d - .15) / .55) : mix([134, 74, 62], [38, 26, 22], (d - 1.35) / .6)); } if (q.k === 'veg') return lin(mix([150, 104, 52], [44, 30, 20], (min(q.top, q.bot) - 1.3) / .7)); if (q.done !== undefined) return lin(q.done < .7 ? mix([232, 170, 156], [246, 230, 206], (q.done - .2) / .5) : mix([246, 230, 206], [120, 84, 52], (q.done - 1.4) / .7)); return lin(INN[q.k.split('_')[0]] || INN[q.k.replace(/\d/, '')] || INN.s); };
// the same eight bites the bar takes: [towards you, to the side, size], in burger widths
const AT = [[1.02, .1, .56], [.98, .80, .60], [.95, -.66, .60], [.56, .05, .64], [.46, .78, .62], [.42, -.76, .64], [-.06, .2, .68], [-.14, -.5, .72]];
let T = null;
/** let spheres be cut out of a mesh. sh: the spheres, shared by everything on the stack. mx: from the mesh to the plate */
/** what kind of inside it has: 1 bread, 2 ground, 3 fluffy */
const grain = (q) => (!q ? 0 : q.beef || q.k === 'veg' ? 2 : /^(heel|crown)/.test(q.k) ? 1 : q.done !== undefined ? 3 : 0), THIN = /^(amer|white|lettuce|onion|rawring|pick$)/;
function solid(me, mx) { const g = me.geometry, m = me.material, p = m.defines.KF_MORPH !== undefined && m.uniforms.uMk?.value > .5 && g.attributes.pos2 || g.attributes.position; return g.index && !me.isInstancedMesh ? heights({ attributes: { position: p }, index: g.index }, mx) : {}; }
function open(me, sh, rgb, mx, q) { const b = me.userData.base; if (b) me.material = P.skin(b, '', { two: me.userData.two }); const m = me.material; Object.assign(m.uniforms, BITE0(), q === 0 ? {} : solid(me, mx), { uGn: { value: grain(q) }, uTh: { value: q && THIN.test(q.k) ? .0045 : 0 }, uBz: { value: q && THIN.test(q.k) ? 5e-5 : 0 } }, sh, { uIn: { value: new T.Vector3(...rgb) }, uBm: { value: mx } }); m.defines.BITE = ''; m.side = T.DoubleSide; m.needsUpdate = true; }
function carve(p, stacks, name, c, r, h) {
  const L = new T.Group(); p.g.add(L); for (const s of stacks) L.add(s.g); L.userData.c = new T.Vector3(c[0], h * .52 + .006, c[1]); const sh = { uBt: { value: Array.from({ length: 8 }, () => new T.Vector4()) }, uBn: { value: 0 }, uBy: { value: 1 } }; let on = 0;
  const ready = () => { on = 1; p.g.updateMatrixWorld(true); const inv = p.g.matrixWorld.clone().invert(); for (const s of stacks) { const Q = new Map(s.P.map((q) => [q.m, q])); s.in.traverse((o) => { if (!o.isMesh) return; let e = o; while (e && !Q.has(e) && e !== s.in) e = e.parent; const q = Q.get(e); open(o, sh, q ? inner(q) : lin(s.side ? INN.wedge : INN.pick), inv.clone().multiply(o.matrixWorld), q); }); } };
  return { name, n: 8, w: 1, lift: L, way: name === 'salad' ? 'fork' : 'bun', c: new T.Vector3(c[0], h * .5 + .006, c[1]), at: (k) => { const q = AT[Math.min(k, 7)]; return new T.Vector3(q[1] * r * .9, 0, q[0] * r); }, deep: (k) => AT[Math.min(k, 7)][2] * r, eat: (k) => { if (!on) ready(); if (k >= 7) { L.visible = false; return; } const q = AT[k], w = q[2] * r; sh.uBy.value = min(1, w / (h * .85)); sh.uBt.value[k].set(c[0] + q[1] * r * .9, h * .52 + .006, c[1] + q[0] * r, w); sh.uBn.value = k + 1; } };
}
/** a pile you take from the top of, one at a time. M: where each piece ends in the index */
function pile(name, me, M, N) {
  let left = N; const v = new T.Vector3(), o = {
    name, n: name === 'rings' ? N : max(min(N, 4), min(12, ceil(N / 4))), w: .9, morsel: name, src: me, way: 'pile', marks: M, left: () => left, after: (k) => round(N * (1 - (k + 1) / o.n)), c: (() => { me.geometry.computeBoundingBox(); return me.geometry.boundingBox.getCenter(new T.Vector3()).add(me.position); })(), range: () => [left > 1 ? M[left - 2] : 0, M[max(0, left - 1)]],
    at: () => { const [a, b] = o.range(), x = me.geometry.index.array, q = me.geometry.attributes.position; v.set(0, 0, 0); for (let j = 0; j < 12; j++) { const w = x[a + Math.floor(j / 12 * (b - a))]; v.x += q.getX(w) / 12; v.y += q.getY(w) / 12; v.z += q.getZ(w) / 12; } return v.clone(); },
    eat: (k) => { left = round(N * (1 - (k + 1) / o.n)); if (me.userData.set) me.userData.set(left); else { me.geometry.setDrawRange(0, left > 0 ? M[left - 1] : 0); me.visible = left > 0; } } }; return o;
}
/** it: the bar's Food that is on its way out. p: the plate you built */
export function swap(it, p, key, bar) {
  T = bar.THREE; const g = p.g, F = it.F; for (const s of p.stacks) { if (s.to) { s.p.set(s.to[0], s.side === 'egg' ? .0072 : .0062, s.to[1]); s.yaw = s.to[2]; s.to = null; } s.rx = s.rz = 0; s.st = 'gone'; s.dead = 1; s.pose(); }
  g.parent?.remove(g); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); it.obj.clear(); it.obj.add(g); it.obj.updateMatrixWorld(true); p.dead = 1; const L = [], food = p.stacks.filter((s) => !s.side), by = (k) => p.stacks.filter((s) => s.side === k);
  if (food.length) { const m = [...food].sort((a, b) => b.P.length - a.P.length)[0]; L.push(carve(p, food, FOOD_BITE[key] || 'burger', [m.p.x, m.p.z], F.bite.length ? F.r : .055, max(.03, ...food.map((s) => s.h)))); }
  for (const k in p.heaps) { const h = p.heaps[k], n = h.m.userData.i; if (n > 0) L.push(pile(k, h.m, h.m.userData.marks, n)); }
  for (const s of by('wedge')) L.push(carve(p, [s], 'salad', [s.p.x, s.p.z], .066, .06));
  for (const s of by('pchips')) { const o = []; s.in.traverse((q) => { if (q.isMesh) o.push(q); }); for (const q of o) { q.updateMatrixWorld(true); const ge = q.geometry.clone().applyMatrix4(g.matrixWorld.clone().invert().multiply(q.matrixWorld)), me = new T.Mesh(ge, q.material), n = 20, c = ge.index.count / n; q.parent.remove(q); g.add(me); p.hook(me); L.push(pile('pickles', me, Array.from({ length: n }, (_, i) => round((i + 1) * c / 3) * 3), n)); } }
  for (const [k, name] of [['egg', 'eggs'], ['spear', 'pickles']]) { const S = by(k); if (!S.length) continue; const G = S.map((s) => { const w = wrap(s, g), sh = w.userData.cut = { uBt: { value: Array.from({ length: 8 }, () => new T.Vector4()) }, uBn: { value: 0 }, uBy: { value: 1 } }; w.updateMatrixWorld(true); const inv = w.matrixWorld.clone().invert(); s.g.traverse((o) => { if (o.isMesh) open(o, sh, lin(k === 'egg' ? (o.material.name.includes('EGG') ? [250, 210, 90] : [250, 246, 236]) : [206, 214, 128]), inv.clone().multiply(o.matrixWorld), null); }); return w; }); L.push({ name, n: S.length, w: 1, way: 'set', G, get lift() { return G.find((q) => q.visible) || null; }, eat: (i) => { G[i].visible = false; } }); }
  // the order things get eaten in: a bit of everything, as the bar does it
  it.parts = L; it.base = new T.Group(); const n = L.map((q) => q.n), all = n.reduce((a, b) => a + b, 0), used = n.map(() => 0); it.order = []; for (let i = 0; i < all; i++) { let b = 0, bs = 9; n.forEach((k, j) => { if (used[j] < k) { const q = (used[j] + .5) / k; if (q < bs) { bs = q; b = j; } } }); used[b]++; it.order.push(b); } it.i = 0; it.total = all; it.left = undefined;
  it.cur = {}; it.up = new Set(); it.src_ = null; it.pot = null; it.res = null; it.solid = { r: F.bite.length ? F.r * .92 : .055, h: max(.03, ...food.map((s) => s.h)) }; it.unpick = () => { it.nopick = 1; for (const s of p.stacks) if (s.pk) s.pk.visible = false; }; if (it.s.bite === 'salad') it.setFork();
  it.relight = () => { Food.prototype.relight.call(it); g.userData.relight(); for (const s of p.stacks) s.g.userData.relight(); }; it.relight(); return it;
}
/** a lift of its own for one egg or spear, so it turns about its middle on the way up */
const wrap = (s, g) => { if (!s.wrap) { const w = s.wrap = new T.Group(); g.add(w); w.add(s.g); w.userData.c = new T.Vector3(s.p.x, .02, s.p.z); } return s.wrap; };
/** build every kind of bitten material once, before anybody bites: a new shader in the middle of a night is a hiccup */
export function warm(bar) {
  T = bar.THREE; const R = bar.G.post?.r, g = new T.Group(), I = new T.Matrix4(), sh = { uBt: { value: Array.from({ length: 8 }, () => new T.Vector4()) }, uBn: { value: 0 } }; for (const k of ['smashp', 'puck', 'veg', 'amer', 'heel_smash', 'crown_smash', 'lettuce', 'tomato', 'pickle', 'chick', 'fish', 'pick']) { const m = P.make(k); open(m, sh, [1, 1, 1], I, 0); g.add(m); } if (R?.compileAsync) R.compileAsync(g, bar.G.cam, bar.G.scene).catch(() => {}); return g;
}
