// How a hand closes on a thing. Fingers are bent joint by joint until they touch what they hold, once for each kind of thing, then kept.
// Things are held in their own space: +y up, +z toward whoever holds it, +x to their right.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), { hypot, min, max, abs, sign, PI } = Math;
const FN = ['index', 'middle', 'ring', 'pinky'], perp = (v, d) => v.clone().addScaledVector(d, -v.dot(d)).normalize(), aa = (a, t) => Q().setFromAxisAngle(a, t);
export const turn = (f0, p0, f1, p1) => { const m = (f, p) => { const n = f.clone().cross(p).normalize(); return new THREE.Matrix4().makeBasis(f, n.clone().cross(f), n); }; return Q().setFromRotationMatrix(m(f1, p1).multiply(m(f0, p0).transpose())); };
// ---- shapes: how far a point is from the surface, less than nothing inside ---------------------------------------------
export const S = {
  /** a turned shape: [[r, y]...] up the outside */
  lathe(prof) { const P = [...prof.map(([r, y]) => [r, y])], top = P.at(-1)[1]; P.push([0, top]); P.unshift([0, P[0][1]]); return (p) => { const r = hypot(p.x, p.z), y = p.y; let d = 1e9, s = 1; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, ay] = P[i], [bx, by] = P[j], ex = bx - ax, ey = by - ay, wx = r - ax, wy = y - ay, t = min(1, max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-9))); if (!(ax === 0 && bx === 0)) { const qx = wx - ex * t, qy = wy - ey * t; d = min(d, qx * qx + qy * qy); } const c1 = y >= ay, c2 = y < by, c3 = ex * wy > ey * wx; if (c1 && c2 && c3 || !c1 && !c2 && !c3) s = -s; } return s * Math.sqrt(d); }; },
  /** a bun: a round thing with soft edges. h0..h1 */
  puck(r, h0, h1, e = .014) { const c = (h0 + h1) / 2, h = (h1 - h0) / 2; return (p) => { const a = hypot(p.x, p.z) - r + e, b = abs(p.y - c) - h + e; return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - e; }; },
  capsule(a, b, r) { const d = b.clone().sub(a), l = d.lengthSq(); return (p) => { const w = p.clone().sub(a), t = min(1, max(0, w.dot(d) / l)); return w.addScaledVector(d, -t).length() - r; }; },
};
// ---- one hand ------------------------------------------------------------------------------------------------------------
class Hand {
  constructor(rig, s) {
    const h = rig.h, o = h['hand_' + s], H = rig.hand[s]; this.f = H.f; this.p = H.p; this.ax = H.ax; this.len = H.len; this.k = H.len / .113; this.J = {};
    for (const n of [...FN, 'thumb']) { const j = [1, 2, 3].map((i) => h[`${n}_0${i}_${s}`].clone().sub(o)); j.push(j[2].clone().sub(j[1]).setLength(j[2].distanceTo(j[1]) * (n === 'thumb' ? .78 : .92)).add(j[2])); this.J[n] = j; }
    const m = perp(this.J.thumb[1], this.f); this.os = sign(this.f.clone().cross(m).dot(this.p)) || 1; this.tx = H.tx; this.in = m; // m: the thumb's side of the hand
this.up = {}; for (const n in this.J) { const J = this.J[n]; this.up[n] = [0, 1, 2].map((i) => perp(n === 'thumb' ? this.p.clone().addScaledVector(m, -.75) : this.p, J[i + 1].clone().sub(J[i]).normalize())); }
    // the bones run along the back of each finger, so the flesh is mostly on the palm side. R: how thick, O: how far toward the palm
    this.R = { index: [.0108, .0100, .0088, .0076], middle: [.0112, .0100, .0088, .0076], ring: [.0106, .0092, .0082, .0070], pinky: [.0096, .0078, .0068, .0058], thumb: [.0125, .0125, .0112, .0088] }; this.O = { index: [.0060, .0054, .0042, .0030], middle: [.0066, .0054, .0042, .0030], ring: [.0062, .0050, .0044, .0032], pinky: [.0052, .0036, .0030, .0024], thumb: [.0030, .0030, .0030, .0022] }; for (const q of [this.R, this.O]) for (const n in q) q[n] = q[n].map((z) => z * this.k);
  }
  /** where a finger goes. a: three bends, sp: sideways. thumb: [across, bend, bend, bend, out] */
  fk(n, a, sp = 0) {
    const J = this.J[n], th = n === 'thumb', ax = th ? this.tx : this.ax, q = th ? aa(this.f, a[0] * this.os).multiply(aa(this.p, (a[4] || 0) * this.os)).multiply(aa(ax, a[1])) : aa(this.p, sp).multiply(aa(ax, a[0])), b = th ? [a[2], a[3]] : [a[1], a[2]], P = [J[0].clone()], W = [q.clone()];
    for (let i = 0; i < 3; i++) { P.push(J[i + 1].clone().sub(J[i]).applyQuaternion(q).add(P[i])); if (i < 2) { q.multiply(aa(ax, b[i])); W.push(q.clone()); } } return { P, W };
  }
  /** the soft side of a fingertip */
  pad(n, a, sp) { const { P, W } = this.fk(n, a, sp), d = P[3].clone().sub(P[2]).normalize() , up = this.up[n][2].clone().applyQuaternion(W[2]); return { at: P[2].clone().lerp(P[3], .72).addScaledVector(up, this.R[n][2] * .93 + this.O[n][2] * .9), up, d }; }
}
/** how deep a finger is in something */
function deep(H, n, a, sp, sd, X) { const { P, W } = H.fk(n, a, sp), R = H.R[n], O = H.O[n]; let m = -1; for (let i = 0; i < 3; i++) { const u = H.up[n][i].clone().applyQuaternion(W[i]); for (const t of [.35, .7, 1]) { const p = P[i].clone().lerp(P[i + 1], t).addScaledVector(u, O[i] + (O[i + 1] - O[i]) * t); X(p); m = max(m, R[i] + (R[i + 1] - R[i]) * t - sd(p)); } } return m; }
const LIM = [[-.25, 1.45], [0, 1.65], [0, 1.05]], SP = { index: .10, middle: .02, ring: -.06, pinky: -.14 };
/** close one finger until it touches */
function close(H, n, sd, X, o = {}) {
  const a = [...(o.from || [-.2, .05, .03])], sp = (o.sp ?? 1) * SP[n] * H.os, mx = o.max || [1.25, 1.35, .85], tol = .0008; const hit = () => deep(H, n, a, sp, sd, X) > tol; for (let i = 0; i < 40 && hit() && a[0] > -.5; i++) a[0] -= .04;
  for (let i = 0; i < 3; i++) { let st = .06; while (a[i] < mx[i]) { a[i] += st; if (hit()) { a[i] -= st; if (st < .012) break; st *= .4; } } } return { a, sp };
}
/** a small search: nudge the numbers while it keeps getting better */
function search(cost, x, st, lim, n = 90) { let b = cost(x), s = [...st]; for (let k = 0; k < n; k++) { let any = 0; for (let i = 0; i < x.length; i++) for (const d of [1, -1]) { const y = [...x]; y[i] = min(lim[i][1], max(lim[i][0], y[i] + d * s[i])); const c = cost(y); if (c < b - 1e-9) { b = c; x = y; any = 1; break; } } if (!any) { s = s.map((q) => q * .55); if (s[0] < .004) break; } } return x; }
const TL = [[-.1, 1.5], [-.5, .9], [-.15, 1.0], [-.1, 1.1], [-.6, .55]];
/** thumb: lay its pad on the surface near a point, facing it */
function thumb(H, sd, X, X_, want, o = {}) {
  const e = .002, nrm = (p) => V(sd(V(p.x + e, p.y, p.z)) - sd(V(p.x - e, p.y, p.z)), sd(V(p.x, p.y + e, p.z)) - sd(V(p.x, p.y - e, p.z)), sd(V(p.x, p.y, p.z + e)) - sd(V(p.x, p.y, p.z - e))).normalize();
  const cost = (a) => { const q = H.pad('thumb', a), w = X(q.at.clone()), d = sd(w), up = X_(q.up.clone()), pen = max(0, deep(H, 'thumb', a, 0, sd, X)); return abs(d) * 60 + pen * 420 + w.distanceTo(want) * (o.pull ?? 14) + (1 + up.dot(nrm(w))) * .35 + abs(a[1]) * .05 + a[2] * .03 + abs(a[3] - a[2] * .6) * .08 + abs(a[4]) * .10; };
  let b = null, bc = 1e9; for (const s of [[.3, 0, .2, .2, 0], [.9, .1, .3, .3, 0], [1.2, .3, .4, .4, .1], [.5, -.3, .5, .3, .3]]) { const x = search(cost, s, [.2, .2, .2, .2, .15], TL), c = cost(x); if (c < bc) { bc = c; b = x; } } return b;
}
/** thumb and first fingers meeting with a gap between them, in the hand's own space */
function pinch(H, gap, n = 2) {
  const mid = H.f.clone().multiplyScalar(H.len + .050 * H.k).addScaledVector(H.p, .040 * H.k).addScaledVector(H.in, .012 * H.k);
  const go = (F, x0) => { const cost = (x) => { const t = H.pad('thumb', x.slice(0, 5)), i = H.pad(F, x.slice(5, 8), SP[F] * H.os), d = i.at.clone().sub(t.at), l = d.length(); d.multiplyScalar(1 / max(l, 1e-5)); return abs(l - gap) * 70 + (1 - t.up.dot(d)) * .5 + (1 + i.up.dot(d)) * .6 + t.at.clone().add(i.at).multiplyScalar(.5).distanceTo(mid) * 6 + abs(x[1]) * .06 + abs(x[3] - .2) * .08 + abs(x[4]) * .12 + abs(x[7] - x[6] * .6) * .14 + abs(x[6] - .75) * .05; }; let b = null, bc = 1e9; for (const s of x0) { const x = search(cost, s, [.2, .2, .2, .2, .15, .2, .2, .2], [...TL, ...LIM], 160), c = cost(x); if (c < bc) { bc = c; b = x; } } return b; };
  const x = go('index', [[.9, .1, .2, .2, 0, .7, .7, .4], [1.2, .2, .3, .3, 0, .9, .5, .3], [.6, 0, .4, .3, .2, .5, .9, .5]]), T = x.slice(0, 5), I = x.slice(5, 8), a = H.pad('thumb', T), b = H.pad('index', I, SP.index * H.os), A = { thumb: T, index: I }, sp = { index: SP.index * H.os };
  // the middle finger lies alongside, on the far side too, the others fold away loosely
  const mt = b.at.clone().addScaledVector(H.in, -.0165 * H.k), cm = (y) => H.pad('middle', y, SP.middle * H.os * .5).at.distanceTo(mt) * 60 + abs(y[2] - y[1] * .6) * .1; A.middle = n > 1 ? search(cm, [...I], [.2, .2, .2], LIM, 90) : [I[0] + .12, I[1] + .25, I[2] + .1]; sp.middle = SP.middle * H.os * .5; A.ring = [A.middle[0] + .16, A.middle[1] + .16, A.middle[2] + .08]; A.pinky = [A.middle[0] + .22, A.middle[1] + .22, A.middle[2] + .12]; sp.ring = SP.ring * H.os * .4; sp.pinky = SP.pinky * H.os * .4;
  return { A, sp, at: a.at.clone().lerp(b.at, .5), d: b.at.clone().sub(a.at).normalize() };
}
// ---- the ways of holding ---------------------------------------------------------------------------------------------------
const CACHE = new Map(), HS = new WeakMap(); const handOf = (rig, s) => { let m = HS.get(rig); if (!m) HS.set(rig, m = {}); return m[s] ||= new Hand(rig, s); };
/** what comes back: at (wrist, in the thing's space), q (turns the resting hand into place), f and p (where it points, where the palm faces), A (every bend), sp */
const pack = (H, q, at, A, sp) => ({ q, at, f: H.f.clone().applyQuaternion(q), p: H.p.clone().applyQuaternion(q), A, sp });
export const WAYS = {
  /** palm round the side of a glass */
  wrap(H, m, { sd, y, r, f = [-.52, .04, -.85], tz = .55, ty = .012 }) {
    f = V(m * f[0], f[1], f[2]).normalize(); const p = perp(V(-m, -.06, .40), f), q = turn(H.f, H.p, f, p), at = V(), X = (v) => v.applyQuaternion(q).add(at), X_ = (v) => v.applyQuaternion(q);
    // slide the palm in until it touches
    const mid = H.J.middle[0].clone().lerp(H.J.ring[0], .5), pa = [H.J.index[0], H.J.middle[0], H.J.ring[0], H.J.pinky[0], H.J.index[0].clone().multiplyScalar(.62), H.J.pinky[0].clone().multiplyScalar(.62)]; const base = V(0, y, 0).sub(mid.clone().multiplyScalar(.93).applyQuaternion(q)); let d = r + .06; for (; d > 0; d -= .001) { at.copy(base).addScaledVector(p, -d); let c = 1; for (const j of pa) c = min(c, sd(X(j.clone())) - .0145 * H.k); if (c < .0008) break; }
    const A = {}, sp = {}; for (const n of FN) { const c = close(H, n, sd, X); A[n] = c.a; sp[n] = c.sp; } A.thumb = thumb(H, sd, X, X_, V(m * r * (1 - tz) * .4, y + ty, r * 1.0)); return pack(H, q, at, A, sp);
  },
  /** between the thumb and two fingers. ax: a line through the thing that has to stay between them */
  pinch(H, m, { gap, y = 0, at: o = [0, 0, 0], f, p, ax = null, n = 2, on = null }) {
    const g = pinch(H, gap, n); if (on) { const q = turn(g.d, H.f, V(m * on[0], on[1], on[2]).normalize(), V(m * f[0], f[1], f[2]).normalize()); return pack(H, q, V(m * o[0], o[1] + y, o[2]).sub(g.at.clone().applyQuaternion(q)), g.A, g.sp); } f = V(m * f[0], f[1], f[2]).normalize(); p = perp(V(m * p[0], p[1], p[2]), f); const q = turn(H.f, H.p, f, p); if (ax) { const a = V(m * ax[0], ax[1], ax[2]).normalize(), d = g.d.clone().applyQuaternion(q); q.premultiply(Q().setFromUnitVectors(d, perp(d, a))); } return pack(H, q, V(m * o[0], o[1] + y, o[2]).sub(g.at.clone().applyQuaternion(q)), g.A, g.sp);
  },
  /** one side of a burger: fingers over the top, thumb underneath at the near edge */
  bun(H, m, { sd, r, h, y = 0, f = [-.50, .34, -.80], p = [-.84, -.48, .24] }) {
    f = V(m * f[0], f[1], f[2]).normalize(); p = perp(V(m * p[0], p[1], p[2]), f); const q = turn(H.f, H.p, f, p), at = V(), X = (v) => v.applyQuaternion(q).add(at), X_ = (v) => v.applyQuaternion(q), kn = H.J.middle[0].clone(); const base = V(m * r * .74, y + h * .10, -r * .12).sub(kn.clone().applyQuaternion(q)); let d = .08; for (; d > -.03; d -= .001) { at.copy(base).addScaledVector(p, -d); let c = 1; for (const j of [H.J.index[0], H.J.middle[0], H.J.ring[0], H.J.pinky[0]]) c = min(c, sd(X(j.clone())) - .0172 * H.k); if (c < .001) break; }
    const A = {}, sp = {}; for (const n of FN) { const c = close(H, n, sd, X, { sp: 1.5 }); A[n] = c.a; sp[n] = c.sp; } A.thumb = thumb(H, sd, X, X_, V(m * r * .80, y - h * .28, r * .60), { pull: 22 }); return pack(H, q, at, A, sp);
  },
};
export function grip(rig, s, key, way, o) { const id = rig.P.id + s + key; let g = CACHE.get(id); if (!g) { g = WAYS[way](handOf(rig, s), s === 'r' ? 1 : -1, o); g.s = s; CACHE.set(id, g); } return g; }
/** the right way to hold each glass */
const SD = new Map(), sdOf = (v) => { if (!SD.has(v)) SD.set(v, S.lathe(v.out)); return SD.get(v); }; let NAME = null;
export function glassGrip(rig, s, v, VESSELS) {
  NAME ||= new Map(Object.entries(VESSELS).map(([k, q]) => [q, k])); const k = NAME.get(v) || 'v' + v.h + v.hold[1], stem = k === 'martini' || k === 'coupe'; const y = { bottle: .078, rocks: .034, pint: .064, soda: .106, tumbler: .064, shot: .036 }[k] ?? v.hold[1];
  if (stem) return grip(rig, s, k, 'pinch', { gap: .0085, y: .064, f: [-.62, -.02, -.78], p: [-.80, -.42, .42], ax: [0, 1, 0] });
  if (k === 'shot') return grip(rig, s, k, 'pinch', { gap: .0405, y: .026, f: [-.66, -.12, -.74], p: [-.70, -.50, .50], ax: [0, 1, 0] });
  let r = .03; for (let i = 0; i < v.out.length - 1; i++) if (y >= v.out[i][1] && y <= v.out[i + 1][1]) r = v.out[i][0] + (v.out[i + 1][0] - v.out[i][0]) * (y - v.out[i][1]) / max(v.out[i + 1][1] - v.out[i][1], 1e-6); return grip(rig, s, k, 'wrap', { sd: sdOf(v), y, r, ty: k === 'rocks' ? 0 : .012 });
}
/** put the bends of a hold on the bones, over whatever the fingers were doing. k: how closed, 0 to 1 */
const QT = Q();
export function bend(rig, s, g, k = 1) {
  if (k < .01) return; const b = rig.P.b, H = handOf(rig, s), put = (n, q) => { const j = b[n + '_' + s].quaternion; if (k > .995) j.copy(q); else j.slerp(q, k); };
  for (const n of FN) { const a = g.A[n]; put(n + '_01', aa(H.p, g.sp[n] || 0).multiply(aa(H.ax, a[0]))); put(n + '_02', QT.setFromAxisAngle(H.ax, a[1])); put(n + '_03', QT.setFromAxisAngle(H.ax, a[2])); }
  const t = g.A.thumb; put('thumb_01', aa(H.f, t[0] * H.os).multiply(aa(H.p, (t[4] || 0) * H.os)).multiply(aa(H.tx, t[1]))); put('thumb_02', QT.setFromAxisAngle(H.tx, t[2])); put('thumb_03', QT.setFromAxisAngle(H.tx, t[3]));
}
