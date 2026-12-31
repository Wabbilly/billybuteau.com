// What a hand looks like on each thing behind the bar. The fingers are bent by the room's own grip solver (js/grip.js), one hold per thing.
// Holds live in the thing's own space: +y up, +z toward you, +x to your right. "rod" holds run along a handle that points somewhere else.
import * as THREE from 'three';
import { S, grip, glassGrip, turn } from '../../grip.js';
import { VESSELS } from '../../items.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), { PI, min, max, abs, hypot } = Math;
const YA = V(0, 1, 0), lerp = (a, b, k) => a + (b - a) * k, cl = (x, a = 0, b = 1) => min(b, max(a, x)), sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const M4 = new THREE.Matrix4(), frame = (y, z) => { const Y = V(...y).normalize(), Z = V(...z), X = Y.clone().cross(Z).normalize(); return Q().setFromRotationMatrix(M4.makeBasis(X, Y, X.clone().cross(Y))); };
const box = (x, y, z, e = .003) => (p) => { const a = abs(p.x) - x + e, b = abs(p.y) - y + e, c = abs(p.z) - z + e; return min(max(a, b, c), 0) + hypot(max(a, 0), max(b, 0), max(c, 0)) - e; };
const rAt = (P, y) => { for (let i = 0; i < P.length - 1; i++) if (y >= P[i][1] && y <= P[i + 1][1]) return lerp(P[i][0], P[i + 1][0], (y - P[i][1]) / max(P[i + 1][1] - P[i][1], 1e-6)); return P.at(-1)[0]; };
const ROD = S.capsule(V(0, -.050, 0), V(0, .050, 0), .0088), THIN = S.capsule(V(0, -.040, 0), V(0, .040, 0), .0064), LID = [[.0440, 0], [.0446, .003], [.0365, .110], [.0340, .121], [.0300, .123]], GUN = [[.0066, -.052], [.0086, -.030], [.0120, -.010], [.0165, .002], [.0170, .040], [.0120, .052], [.004, .054]];
const FLIP = new Map(), flip = (P, h) => { let f = FLIP.get(P); if (!f) FLIP.set(P, f = [...P].reverse().map(([r, y]) => [r, h - y])); return f; };
const wrap = (sd, y, r, o) => ['wrap', { sd, y, r, ...o }], pin = (gap, y, o) => ['pinch', { gap, y, f: [-.62, -.30, -.72], p: [-.74, -.46, .48], ax: [0, 1, 0], ...o }];
const LOOSE = { ax: null, f: [-.62, -.46, -.64], p: [-.52, -.80, .10] };
/** tools and garnishes: [way, numbers, where along the thing, which way its handle runs, spin at rest, spin when tipped] */
const T = {
  lid: { w: wrap(S.lathe(LID), .056, .040), round: 1, spin: [-.25, -.5] },
  strainer: { w: pin(.0030, 0, { at: [0, .002, .088], ax: null, f: [-.46, -.34, -.82], p: [-.66, -.74, .06] }) },
  spoon: { w: pin(.0036, .232, { f: [-.60, -.36, -.71], p: [-.74, -.42, .52] }), round: 1 },
  scoop: { w: wrap(ROD, 0, .0088, { f: [-.42, .80, -.42], ty: .024 }), rod: [[0, .0305, .120], [0, -.10, -1], [0, 1, 0]], spin: [-.10, .75] },
  peel: { w: wrap(THIN, 0, .0064, { f: [-.42, .80, -.42], ty: .018 }), rod: [[0, .0365, .058], [0, -.16, -1], [0, 1, 0]], spin: [-.25, -.25] },
  lighter: { w: wrap(box(.012, .031, .006), -.004, .0085, { ty: .042, f: [-.50, .10, -.86] }) },
  rag: { flat: [0, .030, -.012], f: [-.22, -.06, -.97], p: [-.06, -1, .06], A: { index: [.10, .16, .12], middle: [.08, .16, .12], ring: [.10, .18, .12], pinky: [.12, .22, .14], thumb: [.35, -.05, .10, .10, .25] }, sp: 1.6 },
  gun: { w: wrap(S.lathe(GUN), .010, .0165, { ty: .016, f: [-.50, .08, -.86] }), round: 1, spin: [0, 0] },
  half: { w: pin(.0410, -.003, { f: [-.55, -.40, -.73], p: [-.66, -.62, .42] }), round: 1 },
  olive: { w: pin(.0028, 0, { at: [.041, 0, 0], ax: [1, 0, 0], f: [-.72, -.34, -.60], p: [-.36, -.92, .12] }) },
  straw: { w: pin(.0066, .062), round: 1 }, wafer: { w: pin(.0114, .022), round: 1 }, twist: { w: pin(.0165, .012), round: 1 }, rosemary: { w: pin(.0100, .020), round: 1 },
  chip: { w: pin(.0040, 0, { at: [.019, .001, 0], ax: [1, 0, 0], f: [-.72, -.34, -.60], p: [-.36, -.92, .12] }) }, bean: { w: pin(.0060, 0, { ax: null, f: [-.62, -.46, -.64], p: [-.52, -.80, .10] }) }, ribbon: { w: pin(.0080, 0, { at: [.033, .004, 0], ax: [1, 0, 0], f: [-.72, -.34, -.60], p: [-.36, -.92, .12] }) }, cube: { w: pin(.0235, 0, LOOSE) }, shell: { w: pin(.0320, .002, LOOSE) }, shard: { w: pin(.0170, 0, LOOSE) }, cap: { w: pin(.0330, 0, LOOSE) },
  // not picked up, but touched
  stalk: { w: pin(.0200, 0, { on: [0, 0, -1], ax: null, f: [.10, -.84, -.53] }) }, tap: { w: wrap(S.capsule(V(0, -.075, 0), V(0, .075, 0), .0165), 0, .0165, { f: [-.46, .10, -.88] }), spin: [0, 0] },
  free: { flat: [0, 0, 0], f: [-.30, -.34, -.90], p: [-.42, -.86, .18], A: { index: [.18, .28, .18], middle: [.30, .42, .26], ring: [.40, .52, .32], pinky: [.48, .58, .36], thumb: [.55, .05, .16, .14, .10] }, sp: .8 },
};
T.bigolive = T.stuffed = T.olive;
const VY = { tin: .074, mixing: .070, jar: .070, jug: .100 }, HM = new Map();
/** a hold for (kind, key), for one hand. flipped: it is upside down. low: hold it nearer the foot */
export function hold(rig, s, kind, key, o = {}) {
  const id = rig.P.id + s + kind + key + (o.flip ? 'u' : '') + (o.low ? 'l' : ''); let h = HM.get(id); if (h) return h; const m = s === 'r' ? 1 : -1; h = { id, p: V(), fq: null, round: 1, spin: [-.10, -.86] };
  if (kind === 'bottle') { const v = VESSELS['g_' + key] || VESSELS.g_mix, y = v.out[4][1] * .56; h.g = grip(rig, s, 'bar_' + id, ...wrap(S.lathe(v.out), y, rAt(v.out, y))); h.spin = [-.16, -.92]; }
  else if (kind === 'ves') {
    const v = VESSELS[key], P = o.flip ? flip(v.out, v.h) : v.out; if (o.flip) h.p.set(0, v.h, 0); h.up = o.flip; if (key === 'jigger') h.g = grip(rig, s, 'bar_' + id, ...pin(.0150, o.flip ? v.h - .032 : .032)); else if (o.flip && (key === 'martini' || key === 'coupe')) h.g = grip(rig, s, 'bar_' + id, ...pin(.0085, v.h - .064, { f: [-.62, -.10, -.78], p: [-.80, -.42, .42] }));
    else if (o.flip && key === 'shot') h.g = grip(rig, s, 'bar_' + id, ...pin(.0420, v.h - .030)); else if (o.flip || o.low || VY[key]) { const y = o.flip ? v.h - v.hold[1] * .8 : (VY[key] || v.hold[1]) * (o.low ? .62 : 1); h.g = grip(rig, s, 'bar_' + id, ...wrap(S.lathe(P), y, rAt(P, y))); } else h.g = glassGrip(rig, s, v, VESSELS);
    if (['martini', 'coupe', 'shot', 'jigger'].includes(key)) h.spin = [0, -.75];
  } else {
    const t = T[key] || T.cube; h.round = !!t.round; h.spin = t.spin || [0, 0]; if (t.rod) { h.p.set(...t.rod[0]); h.fq = frame(t.rod[1], t.rod[2]); }
    if (t.flat) { const H = rig.hand[s], f = V(m * t.f[0], t.f[1], t.f[2]).normalize(), p = V(m * t.p[0], t.p[1], t.p[2]); p.addScaledVector(f, -p.dot(f)).normalize(); const q = turn(H.f, H.p, f, p); h.g = { q, f, p, at: V(m * t.flat[0], t.flat[1], t.flat[2]).addScaledVector(f, -H.len), A: t.A, sp: { index: .10 * t.sp * osOf(rig, s), middle: .02 * t.sp * osOf(rig, s), ring: -.06 * t.sp * osOf(rig, s), pinky: -.14 * t.sp * osOf(rig, s) }, s }; }
    else h.g = grip(rig, s, 'bar_' + id, ...t.w);
  }
  h.m = m; HM.set(id, h); return h;
}
/** which way a finger spreads on this hand */
const osOf = (rig, s) => { const h = rig.h, o = h['hand_' + s], H = rig.hand[s], j = h['thumb_02_' + s].clone().sub(o); j.addScaledVector(H.f, -j.dot(H.f)); return Math.sign(H.f.clone().cross(j).dot(H.p)) || 1; };
const q1 = Q(), q2 = Q(), ZA = V(0, 0, 1);
/** where a hold sits on a thing standing at pos, turned by oq, tipped by tip. out: { at, q } in station space */
export function seat(h, pos, oq, tip, face, out) {
  if (h.round) { out.q.setFromAxisAngle(ZA, h.up ? tip - PI : tip); if (h.up) q1.setFromAxisAngle(ZA, tip); else q1.copy(out.q); out.at.copy(h.p).applyQuaternion(q1).add(pos); } else { out.q.copy(oq); if (h.fq) out.q.multiply(h.fq); out.at.copy(h.p).applyQuaternion(oq).add(pos); }
  const k = sm(.25, 1.35, h.up ? 0 : tip), sp = lerp(h.spin[0], h.spin[1], k) * h.m + (h.round ? face * PI : 0); if (sp) out.q.multiply(q2.setFromAxisAngle(YA, sp)); return out;
}
/** a hand on its way from one thing to the next. it never jumps: it carries what is left of the old place with it and lets go of it on the way */
export class Reach {
  constructor(s) { this.s = s; this.on = 0; this.key = ''; this.t = 1; this.T = .1; this.w = V(); this.q = Q(); this.dp = V(); this.dq = Q(); this.c = 0; this.g = null; this.A0 = null; this.m = { A: {}, sp: {} }; this.f = V(); this.W = V(); this.R = Q(); }
  /** from: where it comes from when it was nowhere */
  to(key, g, at, q, close, dt, o = {}) {
    const W = this.W.copy(g.at).applyQuaternion(q).add(at), R = this.R.copy(q); if (!this.on) { this.on = 1; this.w.copy(o.from || W); this.q.copy(q); this.key = ''; this.c = .1; this.A0 = null; }
    if (key !== this.key) { this.key = key; this.dp.copy(this.w).sub(W); this.dq.copy(this.q).multiply(q1.copy(R).invert()); if (this.dq.w < 0) this.dq.set(-this.dq.x, -this.dq.y, -this.dq.z, -this.dq.w); this.t = 0; const d = this.dp.length() + 2 * Math.acos(cl(this.dq.w)) * .05; this.T = o.T ?? cl(.06 + d * .32, .07, .20); if (this.g) { this.A0 = this.A0 || {}; for (const n in this.g.A) this.A0[n] = [...this.g.A[n]]; } }
    this.t = min(this.T, this.t + dt); const x = this.t / this.T, k = x * x * x * (x * (6 * x - 15) + 10); this.w.copy(W).addScaledVector(this.dp, 1 - k); this.q.copy(q1.identity().slerp(this.dq, 1 - k)).multiply(R); this.c += (close - this.c) * (1 - Math.exp(-(o.crate ?? 20) * dt));
    const G = this.m; G.at = g.at; G.f = g.f; G.p = g.p; G.s = g.s; G.q = g.q; for (const n in g.A) { const a = g.A[n], b = this.A0?.[n]; G.A[n] = b && k < 1 ? a.map((z, i) => lerp(b[i] ?? z, z, k)) : a; } G.sp = g.sp; this.g = G; this.f.copy(g.f).applyQuaternion(this.q); return this;
  }
  get done() { return this.t >= this.T; }
  off() { this.on = 0; this.g = null; this.A0 = null; this.key = ''; }
}
