// Everything you can hold, drink or eat. All modelled in code: glassware with real liquid levels, food you can bite.
import * as THREE from 'three';
import { makeMat, amb0, probe, D, tex } from './world.js';
import { gm, redThrough } from './glass.js';
const { cos, sin, PI, hypot, min, max, abs, sqrt, random, floor } = Math, TAU = PI * 2;
export const B = (x, y, z) => new THREE.Vector3(x, z, -y);            // builder space -> scene space
const v3 = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => min(b, max(a, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mul32 = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export { mul32, cl, sm, lerp };
const df = (tex, rough, f0, o = {}) => ({ tex, n: tex ? tex + '_n' : null, col: [255, 255, 255], ns: 1, rough, f0, emit: 0, alpha: 1, two: false, glass: false, metal: false, ...o });
const DEF = {
  bun: df('f_bun', .42, .035), crumb: df('f_bun', .9, .02), rough: df('f_rough', .62, .035), wet: df('f_rough', .30, .045), leaf: df('f_leaf', .42, .04, { two: true }), smooth: df(null, .28, .045), matte: df(null, .85, .02), china: df(null, .10, .05), stone: df(null, .34, .040), salt: df('f_rough', .55, .06),
  cork: df('f_rough', .9, .02), petal: df('f_leaf', .55, .03, { two: true, ns: .6 }), glassy: df(null, .03, .07, { alpha: .13, glass: true }), glassb: df(null, .03, .07, { alpha: .20, glass: true }), frost: df(null, .55, .05, { alpha: .16, glass: true }), icy: df(null, .06, .08, { alpha: .34, glass: true }), flame: df(null, 1, 0, { alpha: .5, glass: true, emit: 7, two: true }), redcup: df(null, .10, .05, { alpha: .80, glass: true, two: true, col: [226, 20, 26] }),
  egg: df(null, .30, .045), yolk: df(null, .16, .05), bac: df(null, .26, .05), dough: df(null, .44, .04), toast: df('f_rough', .86, .02, { ns: 1.3 }), chz: df(null, .22, .05), butter: df(null, .30, .045), paper_: df(null, .8, .03),
};
const GK = { glassy: ['GLASS', { a: 1 }], glassb: ['GLASS', { a: 1.1, c: [246, 250, 236] }], redcup: ['RED', { c: [214, 14, 22] }], icy: ['ICE', { a: .92 }], sweat: ['SWEAT', { a: .85 }], frost: ['GLASS', { a: .8 }] };
const MC = {}, DRY = new THREE.Vector4(0, 1, 0, 1e3);
export function mat(name, o = {}) {
  if (GK[name]) return gm(GK[name][0], o.back ? { ...GK[name][1], back: 1 } : GK[name][1]);
  const k = name + JSON.stringify(o, (a, b) => (b && b.isTexture ? b.uuid : a === 'bite' ? 'b' + b.id : b)); if (MC[k] && !o.fresh) return MC[k];
  const m = makeMat(name, 'P', { ...(DEF[name] ? { def: DEF[name] } : {}), pxl: true, ...o }); if (!o.fresh) MC[k] = m; return m;
}
// ---- a small mesh kit: y up, colours per vertex, one mesh per material at the end ----------------------
export class Kit {
  constructor(seed = 1) { this.g = {}; this.ms = [new THREE.Matrix4()]; this.cs = [[255, 255, 255]]; this.r = mul32(seed * 7919 + 13); }
  R(a = 0, b = 1) { return a + (b - a) * this.r(); }
  at(x, y, z, o, fn) { if (typeof o === 'function') { fn = o; o = {}; } const m = new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, o.or || 'YXZ')), v3(o.sx || o.s || 1, o.sy || o.s || 1, o.sz || o.s || 1)); this.ms.push(this.ms.at(-1).clone().multiply(m)); fn(this); this.ms.pop(); return this; }
  col(r, g, b, fn) { this.cs.push([r, g, b]); fn(this); this.cs.pop(); return this; }
  push(mt, P, N, UV, I, C) {
    const g = this.g[mt] ||= { p: [], n: [], u: [], c: [], i: [] }, M = this.ms.at(-1), NM = new THREE.Matrix3().getNormalMatrix(M), v = v3(0, 0, 0), b = g.p.length / 3, c0 = this.cs.at(-1);
    for (let i = 0; i < P.length; i++) { v.set(...P[i]).applyMatrix4(M); g.p.push(v.x, v.y, v.z); v.set(...N[i]).applyMatrix3(NM).normalize(); g.n.push(v.x, v.y, v.z); g.u.push(UV[i][0], UV[i][1]); const c = C ? C[i] : c0; g.c.push(c[0], c[1], c[2]); }
    const flip = M.determinant() < 0; for (let i = 0; i < I.length; i += 3) flip ? g.i.push(I[i] + b, I[i + 2] + b, I[i + 1] + b) : g.i.push(I[i] + b, I[i + 1] + b, I[i + 2] + b); return this;
  }
  /** prof [[r,y]...] from the bottom up the outside; o.col(i,t,row)->rgb, o.uv = [u0,v0,u1,v1], o.arc, o.wob(a,y)->scale */
  lathe(mt, prof, seg = 24, o = {}) {
    const k = prof.length, sn = [], L = [0]; for (let i = 0; i < k - 1; i++) { const a = prof[i + 1][0] - prof[i][0], b = prof[i + 1][1] - prof[i][1], l = hypot(a, b) || 1e-9; sn.push([b / l, -a / l]); L.push(L[i] + l); }
    const P = [], N = [], U = [], C = [], I = [], lo = [], hi = [], [a0, a1] = o.arc || [0, TAU], sh = cos((o.sharp ?? 38) * PI / 180), us = o.us || .05;
    for (let i = 0; i < k; i++) {
      const a = sn[max(0, i - 1)], b = sn[min(k - 2, i)], smooth = i === 0 || i === k - 1 || a[0] * b[0] + a[1] * b[1] > sh; const ns = smooth ? [[a[0] + b[0], a[1] + b[1]]] : [a, b];
      ns.forEach((n, w) => { const l = hypot(...n) || 1; if (w === 0) lo[i] = P.length; hi[i] = P.length; for (let j = 0; j <= seg; j++) { const t = a0 + (a1 - a0) * j / seg, c = cos(t), s = sin(t), q = o.wob ? o.wob(t, prof[i][1], i) : 1; P.push([prof[i][0] * c * q, prof[i][1], prof[i][0] * s * q]); N.push([n[0] / l * c, n[1] / l, n[0] / l * s]); U.push(o.uv ? [o.uv[0] + (o.uv[2] - o.uv[0]) * (1 - j / seg), o.uv[1] + (o.uv[3] - o.uv[1]) * L[i] / L[k - 1]] : [prof[i][0] < 1e-4 ? 0 : t * max(prof[i][0], .01) / us, L[i] / us]); C.push(o.col ? o.col(i, t, prof[i]) : this.cs.at(-1)); } });
    }
    for (let i = 0; i < k - 1; i++) for (let j = 0; j < seg; j++) { const a = hi[i] + j, b = lo[i + 1] + j; if (prof[i][0] > 1e-6) I.push(a, b + 1, a + 1); if (prof[i + 1][0] > 1e-6) I.push(a, b, b + 1); }
    return this.push(mt, P, N, U, I, C);
  }
  /** free-form sheet: f(u,v)->[x,y,z] */
  grid(mt, nu, nv, f, o = {}) {
    const P = [], U = [], C = [], I = [], us = o.us || .05; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); P.push(p); U.push(o.uvf ? o.uvf(i / nu, j / nv) : [p[0] / us, p[2] / us]); C.push(o.col ? o.col(i / nu, j / nv, p) : this.cs.at(-1)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, b + 1, a, b + 1, a + 1); }
    const N = P.map(() => [0, 0, 0]); for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [P[I[i]], P[I[i + 1]], P[I[i + 2]]], x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; for (const q of [I[i], I[i + 1], I[i + 2]]) for (let k = 0; k < 3; k++) N[q][k] += n[k]; }
    if (o.wrap) for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu; for (let k = 0; k < 3; k++) N[a][k] = N[b][k] = N[a][k] + N[b][k]; }
    for (const n of N) { const l = hypot(...n) || 1; n[0] /= l; n[1] /= l; n[2] /= l; } if (o.flip) { for (const n of N) { n[0] *= -1; n[1] *= -1; n[2] *= -1; } for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; } return this.push(mt, P, N, U, I, C);
  }
  /** lumpy ball: radii + bump(dir)->scale */
  blob(mt, rx, ry, rz, o = {}) { const n = o.n || 10, bp = o.bump || (() => 1); return this.grid(mt, n * 2, n, (u, v) => { const a = u * TAU, t = v * PI, d = [sin(t) * cos(a), cos(t), sin(t) * sin(a)], k = bp(d); return [d[0] * rx * k, d[1] * ry * k, d[2] * rz * k]; }, { wrap: true, flip: true, us: o.us, uvf: (u, v) => [u * max(rx, rz) * 5 / (o.us || .05), v * 3 * ry / (o.us || .05)], col: o.col }); }
  box(mt, w, h, d, b = .002, o = {}) {
    const P = [], N = [], U = [], I = [], us = o.us || .05; const S = [w / 2, h / 2, d / 2]; b = min(b, S[0] * .9, S[1] * .9, S[2] * .9);
    for (let a = 0; a < 3; a++) for (const s of [1, -1]) { const u = (a + 1) % 3, v = (a + 2) % 3, q = P.length, n = [0, 0, 0]; n[a] = s; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[a] = s * S[a]; p[u] = x * (S[u] - b); p[v] = y * (S[v] - b); P.push(p); N.push(n); U.push([p[u] / us, p[v] / us]); } s > 0 ? I.push(q, q + 1, q + 2, q, q + 2, q + 3) : I.push(q, q + 2, q + 1, q, q + 3, q + 2); }
    // bevel strips
    for (let e = 0; e < 3; e++) { const u = (e + 1) % 3, v = (e + 2) % 3; for (const x of [1, -1]) for (const y of [1, -1]) { const q = P.length, A = (z, w_) => { const p = [0, 0, 0]; p[e] = z * (S[e] - b); p[u] = x * (S[u] - (w_ ? b : 0)); p[v] = y * (S[v] - (w_ ? 0 : b)); return p; }; const n1 = [0, 0, 0], n2 = [0, 0, 0]; n1[u] = x; n2[v] = y; P.push(A(-1, 0), A(1, 0), A(1, 1), A(-1, 1)); N.push(n1, n1, n2, n2); for (let k = 0; k < 4; k++) U.push([0, 0]); (x * y > 0) ? I.push(q, q + 2, q + 1, q, q + 3, q + 2) : I.push(q, q + 1, q + 2, q, q + 2, q + 3); } }
    return this.push(mt, P, N, U, I);
  }
  tube(mt, pts, r, seg = 7, o = {}) {
    const n = pts.length, V = pts.map((p) => v3(...p)), T = V.map((_, i) => V[min(n - 1, i + 1)].clone().sub(V[max(0, i - 1)]).normalize()); let u = abs(T[0].y) < .9 ? v3(0, 1, 0) : v3(1, 0, 0); const P = [], N = [], U = [], I = []; let L = 0;
    for (let i = 0; i < n; i++) { u.addScaledVector(T[i], -u.dot(T[i])).normalize(); const w = T[i].clone().cross(u), rr = typeof r === 'function' ? r(i / (n - 1)) : r; if (i) L += V[i].distanceTo(V[i - 1]); for (let j = 0; j <= seg; j++) { const a = TAU * j / seg, d = u.clone().multiplyScalar(cos(a)).addScaledVector(w, sin(a)); P.push(V[i].clone().addScaledVector(d, rr).toArray()); N.push(d.toArray()); U.push([j / seg * .4, L / (o.us || .05)]); } }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
    if (!o.open) for (const [i, s] of [[0, -1], [n - 1, 1]]) { const c = P.length; P.push(V[i].toArray()); N.push(T[i].clone().multiplyScalar(s).toArray()); U.push([0, 0]); for (let j = 0; j <= seg; j++) { P.push(P[i * (seg + 1) + j]); N.push(T[i].clone().multiplyScalar(s).toArray()); U.push([0, 0]); } for (let j = 0; j < seg; j++) s > 0 ? I.push(c, c + 1 + j, c + 2 + j) : I.push(c, c + 2 + j, c + 1 + j); }
    return this.push(mt, P, N, U, I);
  }
  cube(s) { return icecube(this, s, s * .92, s * 1.04); }
  done(o = {}) {
    const G = new THREE.Group(), tr = new Set(['glassy', 'glassb', 'frost', 'icy', 'flame', 'redcup', 'sweat']); const amb = amb0(); G.userData.amb = amb;
    for (const k in this.g) {
      const g = this.g[k], ge = new THREE.BufferGeometry(), n = g.p.length / 3, c = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) c[i * 4 + j] = min(255, g.c[i * 3 + j] * 200 / 255); c[i * 4 + 3] = 255; }
      ge.setAttribute('position', new THREE.BufferAttribute(new Float32Array(g.p), 3)); ge.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(g.n), 3)); ge.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.u), 2)); ge.setAttribute('col', new THREE.BufferAttribute(c, 4, true)); ge.setIndex(g.i);
      const obr = (r, s, cm, ge2, mt) => { if (mt.uniforms.uAmb) { mt.uniforms.uAmb.value = amb; mt.uniformsNeedUpdate = true; } }; if (['glassy', 'glassb', 'redcup', 'frost', 'icy'].includes(k)) { const w = new THREE.Mesh(ge, mat(k, { back: 1 })); w.name = k; w.renderOrder = 2; w.onBeforeRender = obr; G.add(w); }
      if (k === 'redcup') { const f = new THREE.Mesh(ge, redThrough()); f.renderOrder = 5.5; f.name = k; G.add(f); }
      const m = new THREE.Mesh(ge, mat(k.split('#')[0], { ...(o.mat || {}), ...(o.bite && !tr.has(k) ? { bite: o.bite, fresh: true } : {}) })); m.name = k; if (tr.has(k)) m.renderOrder = k === 'icy' ? 3 : k === 'sweat' ? 8 : 6; m.onBeforeRender = (r, s, cm, ge2, mt) => { if (mt.uniforms.uAmb) { mt.uniforms.uAmb.value = amb; if (k === 'sweat') mt.uniforms.uPl.value = G.userData.pl || DRY; mt.uniformsNeedUpdate = true; } }; G.add(m);
    }
    const p = v3(0, 0, 0); G.userData.relight = () => { G.getWorldPosition(p); p.y += .05; probe(p, amb); }; return G;
  }
}
// ---- liquid in a vessel: keeps a level surface whatever the glass does -------------------------------------
class Liquid {
  /** prof: inside wall [[r,y]...]; c: colour, a: opacity, top: surface colour, ta: surface opacity */
  constructor(G, prof, { c, c2, hi, a = .8, top, ta, foam = 0, foamCol = [255, 250, 236], fizz = 0 }) {
    this.prof = prof; this.G = G; this.foam = foam; this.sl = v3(0, 0, 0); this.sv = v3(0, 0, 0); this.lp = null; this.lv = v3(0, 0, 0); const H = prof.at(-1)[1], n = 60; this.vol = [0]; this.H = H; this.y0 = prof[0][1];
    const R = (y) => { for (let i = 0; i < prof.length - 1; i++) if (y <= prof[i + 1][1]) { const t = (y - prof[i][1]) / max(prof[i + 1][1] - prof[i][1], 1e-6); return lerp(prof[i][0], prof[i + 1][0], cl(t)); } return prof.at(-1)[0]; }; this.R = R;
    for (let i = 1; i <= n; i++) { const y = lerp(this.y0, H, (i - .5) / n); this.vol.push(this.vol[i - 1] + R(y) ** 2); } const T = this.vol[n]; this.vol = this.vol.map((v) => v / T);
    const K = new Kit(3); K.lathe('x', [[0, this.y0], ...prof, [0, H]], 28); const g = K.g.x, mk = (k, kind, o, ro) => { const P = new Float32Array(g.p); for (let i = 0; i < P.length; i += 3) { P[i] *= k; P[i + 2] *= k; } const ge = new THREE.BufferGeometry(), C = new Uint8Array(P.length / 3 * 4).fill(200); ge.setAttribute('position', new THREE.BufferAttribute(P, 3)); ge.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(g.n), 3)); ge.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.u), 2)); ge.setAttribute('col', new THREE.BufferAttribute(C, 4, true)); ge.setIndex(g.i);
      const m = gm(kind, { ...o, fresh: true, h0: this.y0, h1: H }), l = (v) => Math.pow(v / 255, 2.2), tp = top || hi || c; m.uniforms.uTop.value.set(l(tp[0]), l(tp[1]), l(tp[2]), ta ?? min(1, a + .15)); m.uniforms.uAmb.value = G.userData.amb; const me = new THREE.Mesh(ge, m); me.renderOrder = ro; me.frustumCulled = false; G.add(me); if (kind === 'LIQ') { const w = gm(kind, { ...o, fresh: true, back: 1, h0: this.y0, h1: H }); for (const q in m.uniforms) w.uniforms[q] = m.uniforms[q]; const mw = new THREE.Mesh(ge, w); mw.renderOrder = ro - .5; mw.frustumCulled = false; G.add(mw); } return m; };
    if (foam) this.mf = mk(.985, 'FOAM', { c: foamCol }, 1); this.m = mk(.990, 'LIQ', { c, c2, hi: hi || c.map((q) => min(255, q * 1.25 + 40)), a, fizz }, 4); this.level = 1; this.head = foam;
  }
  y(f) { f = cl(f); const n = this.vol.length - 1; let i = 0; while (i < n && this.vol[i + 1] < f) i++; const d = (this.vol[i + 1] ?? 1) - this.vol[i]; return lerp(this.y0, this.H, (i + (d > 0 ? (f - this.vol[i]) / d : 0)) / n); }
  update(dt) {
    const G = this.G, o = G.getWorldPosition(v3(0, 0, 0)), up = v3(0, 1, 0).applyQuaternion(G.getWorldQuaternion(new THREE.Quaternion())), sc = G.getWorldScale(v3(0, 0, 0)).x;
    if (this.lp && dt > 0) { const v = o.clone().sub(this.lp).divideScalar(dt), ac = v.clone().sub(this.lv).divideScalar(dt).clampLength(0, 30); this.lv.copy(v); this.sv.addScaledVector(ac, -.10 * dt * 6).addScaledVector(this.sl, -170 * dt).multiplyScalar(Math.exp(-5.2 * dt)); this.sl.addScaledVector(this.sv, dt).clampLength(0, .42); } this.lp = o.clone();
    const n = v3(this.sl.x, 1, this.sl.z).normalize(), put = (m, f) => { const p = o.clone().addScaledVector(up, this.y(f) * sc), d = f <= .0005 ? -1e3 : n.dot(p); m.uniforms.uPl.value.set(n.x, n.y, n.z, d); return d; };
    const d = put(this.m, this.level * (1 - (this.foam ? this.head * .10 : 0))); if (this.mf) { put(this.mf, this.level + this.head * .02); this.mf.uniforms.uLo.value = d - .0008; }
  }
}
// ---- vessels --------------------------------------------------------------------------------------------------
const RC = () => D.rects.labels, RK = () => D.rects.labels;
const ice = (K, n, r, y0, y1, s = .021, m = 'icy') => { for (let i = 0; i < n; i++) { const a = K.R(0, TAU), q = r * sqrt(K.R(0, 1)); (K.cubes ||= []).push({ a: (K.g.icy?.p.length || 0) / 3, x: cos(a) * q, y: lerp(y0, y1, (i + .5) / n), z: sin(a) * q, s, n }); K.at(cos(a) * q, lerp(y0, y1, (i + .5) / n), sin(a) * q, { rx: K.R(-1, 1), ry: K.R(0, 3), rz: K.R(-1, 1) }, () => icecube(K, s * K.R(.88, 1.1), s * K.R(.88, 1.1), s)); } };
const icecube = (K, w, h, d) => { const S = [w / 2, h / 2, d / 2], P = [], N = [], U = [], I = []; for (let a = 0; a < 3; a++) for (const s of [1, -1]) { const u = (a + 1) % 3, v = (a + 2) % 3, q = P.length, n = [0, 0, 0]; n[a] = s; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[a] = s * S[a]; p[u] = x * S[u]; p[v] = y * S[v]; P.push(p); N.push(n); U.push([(x + 1) / 2, (y + 1) / 2]); } s > 0 ? I.push(q, q + 1, q + 2, q, q + 2, q + 3) : I.push(q, q + 2, q + 1, q, q + 3, q + 2); } K.push('icy', P, N, U, I); };
const olive = (K, x, y, z) => K.col(120, 132, 52, () => K.at(x, y, z, { rz: PI / 2 }, () => { K.blob('smooth', .0085, .0115, .0085, { n: 9 }); K.col(196, 44, 30, () => K.at(0, .0105, 0, () => K.blob('smooth', .0034, .0022, .0034, { n: 5 }))); }));
const V = {
  bottle: { h: .232, hold: [0, .085, 0], lip: .232, inn: [[.0275, .007], [.0285, .012], [.0285, .116], [.0262, .134], [.0180, .160], [.0125, .184], [.0112, .212], [.0114, .226]],
    out: [[0, .004], [.020, .0045], [.027, 0], [.0305, .005], [.0308, .012], [.0308, .118], [.0285, .137], [.0200, .163], [.0146, .187], [.0133, .212], [.0146, .2145], [.0146, .221], [.0134, .223], [.0134, .231], [.0114, .232]] },
  martini: { h: .165, hold: [0, .05, 0], lip: .165, inn: [[.0012, .0935], [.0105, .1005], [.0560, .1610]], out: [[0, .003], [.034, .0012], [.0365, 0], [.0360, .0022], [.012, .0052], [.0052, .0085], [.0036, .018], [.0034, .070], [.0044, .084], [.0085, .0925], [.0150, .0985], [.0570, .1580], [.0578, .1650], [.0566, .1652]] },
  coupe: { h: .150, hold: [0, .05, 0], lip: .150, inn: [[.002, .0905], [.018, .0935], [.036, .1040], [.0455, .1200], [.0482, .1440]], out: [[0, .003], [.034, .0012], [.0365, 0], [.0360, .0022], [.012, .0052], [.0052, .0085], [.0036, .018], [.0034, .072], [.0060, .0845], [.0180, .0895], [.0370, .1000], [.0470, .1180], [.0496, .1420], [.0492, .1500], [.0482, .1500]] },
  rocks: { h: .092, hold: [0, .045, 0], lip: .092, inn: [[.030, .017], [.0335, .021], [.0375, .060], [.0392, .086]], out: [[0, .003], [.028, .002], [.0315, 0], [.0345, .004], [.0350, .016], [.0378, .024], [.0400, .055], [.0418, .0905], [.0410, .092], [.0396, .0915]] },
  pint: { h: .152, hold: [0, .075, 0], lip: .152, inn: [[.0275, .010], [.0290, .014], [.0408, .146]], out: [[0, .003], [.026, .002], [.0300, 0], [.0308, .004], [.0432, .1490], [.0426, .1520], [.0412, .1515]] },
  soda: { h: .188, hold: [0, .105, 0], lip: .188, inn: [[.012, .044], [.0185, .049], [.0255, .085], [.0345, .150], [.0375, .172], [.0388, .184]], out: [[0, .003], [.036, .001], [.0400, 0], [.0395, .004], [.020, .012], [.0105, .021], [.0115, .031], [.0205, .040], [.0225, .048], [.0282, .085], [.0372, .150], [.0368, .156], [.0398, .160], [.0412, .1865], [.0405, .188], [.0390, .1878]] },
  shot: { h: .062, hold: [0, .035, 0], lip: .062, inn: [[.0145, .013], [.0160, .016], [.0208, .058]], out: [[0, .002], [.0165, .001], [.0185, 0], [.0190, .003], [.0232, .0605], [.0226, .062], [.0210, .0615]] },
  tumbler: { h: .150, hold: [0, .078, 0], lip: .150, inn: [[.0245, .0135], [.0276, .0165], [.0366, .1120], [.0386, .1145], [.0412, .1470]], out: [[0, .0030], [.0215, .0022], [.0268, 0], [.0296, .0016], [.0305, .0052], [.0325, .0265], [.0434, .1440], [.0438, .1488], [.0430, .1500], [.0417, .1494]] },
  mug: { h: .096, hold: [0, .046, 0], lip: .096, inn: [[.030, .008], [.0345, .012], [.0365, .092]], out: [[0, .003], [.026, .002], [.031, 0], [.0375, .006], [.0395, .020], [.0400, .092], [.0392, .096], [.0372, .0955]] },
  tin: { h: .175, hold: [0, .08, 0], lip: .175, inn: [[.029, .004], [.031, .008], [.0435, .172]], out: [[0, .001], [.0285, 0], [.0310, .003], [.0448, .1720], [.0455, .1735], [.0448, .1750], [.0435, .1745]] },
};
export { V as VESSELS };
export class Drink {
  /** kind: key of DRINKS, or a raw spec */
  constructor(key, spec) {
    const s = this.s = spec || DRINKS[key], K = new Kit(s.seed || 5), v = V[s.v], q = v.out; this.key = key; this.v = v; this.kind = 'drink'; this.level = s.fill ?? .9; this.full = this.level;
    const seg = 28;
    if (s.v === 'mug') { const c = s.mug || [232, 228, 218]; K.col(...c, () => { K.lathe('china', [...q, ...[...v.inn].reverse(), [0, v.inn[0][1]]], seg); K.tube('china', [[.038, .078, 0], [.052, .077, 0], [.064, .066, 0], [.066, .048, 0], [.056, .030, 0], [.040, .024, 0]], .0048, 8); }); }
    else if (s.v === 'bottle') { K.col(252, 250, 240, () => K.lathe('glassb', q, seg)); this.label(K); }
    else if (s.v === 'tumbler') { K.col(255, 255, 255, () => K.lathe('redcup', q, seg)); for (const w of [PI / 2, -PI / 2]) K.lathe('cupred', [[.04010, .1040], [.04290, .1345]], 22, { arc: [w - .94, w + .94], uv: [0, 0, 1, 1] }); K.col(255, 255, 255, () => K.lathe('redcup', [...v.inn].reverse(), seg)); K.lathe('redrim', Array.from({ length: 7 }, (_, i) => [.0426 + .0010 * cos(i / 6 * TAU), .1492 + .0010 * sin(i / 6 * TAU)]), 40); }
    else if (s.v === 'tin') K.lathe('chrome', [...q, ...[...v.inn].reverse().map(([r, y]) => [r, y]), [0, .005]], seg);
    else { K.lathe('glassy', q, seg, s.v === 'rocks' && s.flute ? { wob: (a, y) => 1 + (y < .05 ? .014 : 0) * cos(a * 20) } : {}); if (s.v !== 'martini' && s.v !== 'coupe') K.lathe('glassy', [[0, v.inn[0][1] - .001], ...v.inn], seg); }
    const lip = q.at(-2); if (s.v !== 'bottle' && s.v !== 'tin' && s.v !== 'tumbler' && s.v !== 'mug') K.lathe('glassy', Array.from({ length: 7 }, (_, i) => [lip[0] - .0004 + .0011 * cos(i / 6 * TAU), v.h - .0008 + .0011 * sin(i / 6 * TAU)]), 36);
    if (s.cold ?? s.c) { const w = v.inn.filter(([r, y]) => y > (s.v === 'soda' ? .05 : s.v === 'martini' || s.v === 'coupe' ? .095 : .012)).map(([r, y]) => { let R = r + .003; for (let i = 0; i < q.length - 1; i++) if (y >= q[i][1] && y <= q[i + 1][1]) R = lerp(q[i][0], q[i + 1][0], (y - q[i][1]) / max(q[i + 1][1] - q[i][1], 1e-6)); return [R + .0004, y]; }), Y = w.at(-1)[1] - w[0][1]; if (s.v !== 'shot' && s.v !== 'tumbler' && s.v !== 'mug') K.lathe('sweat', w, 28, { uv: [0, 0, max(1, Math.round(w.at(-1)[0] * TAU / .10)), Y / .10] }); }
    this.K = K; this.obj = K.done(); if (s.ice) { const Ki = new Kit((s.seed || 5) + 1); s.ice(Ki, v, this); this.ice = Ki.done(); this.cubes = Ki.cubes || null; this.icy = this.ice.children.find((m) => m.name === 'icy')?.geometry; this.p0 = this.icy && new Float32Array(this.icy.attributes.position.array); this.salt = this.ice.children.find((m) => m.name === 'salt') || null; this.melt = 0; this.ice.userData.amb = this.obj.userData.amb; this.obj.add(this.ice); } this.gs = 0; if (s.garnish) this.dressUp(); if (s.straw) { const Kt = new Kit((s.seed || 5) + 3), [x, z, h, c1, c2, y = .016] = s.straw; straw(Kt, x, z, h, c1, c2, y); this.str = Kt.done(); this.obj.add(this.str); this.tip = v3(0, h, 0).applyEuler(new THREE.Euler(.08, 0, -.10, 'YXZ')).add(v3(x, y, z)); } const own = this.obj.userData.relight; this.obj.userData.relight = () => { own(); this.ice?.userData.relight(); this.gar?.userData.relight(); this.str?.userData.relight(); }; this.obj.userData.item = this; if (s.c) this.liq = new Liquid(this.obj, v.inn, { c: s.c, c2: s.c2, hi: s.hi, a: s.a, top: s.top, ta: s.ta, foam: s.foam || 0, foamCol: s.foamCol, fizz: s.fizz || 0 }); if (this.liq) this.liq.level = this.level; if (this.liq) { this.obj.userData.pl = this.liq.m.uniforms.uPl.value; if (s.lace) this.laced(s.lace); } this.strength = s.abv || 0; this.name = s.name; this.fizz = s.fizz; this.t = 0;
    if (s.flame) { this.fl = new Kit(8); this.fl.col(255, 150, 60, () => this.fl.lathe('flame', [[.004, 0], [.0085, .008], [.0060, .024], [0, .044]], 10)); this.fl.col(120, 160, 255, () => this.fl.lathe('flame', [[.002, .001], [.0098, .007], [.004, .016], [0, .020]], 10)); this.flame = this.fl.done(); this.flame.position.set(...s.flame); this.obj.add(this.flame); }
  }
  /** what is on it and in it. gs: how much of that you have eaten */
  dressUp() { const vis = this.gar ? this.gar.visible : true; if (this.gar) { this.obj.remove(this.gar); this.gar.traverse((m) => m.geometry?.dispose()); } const Kg = new Kit((this.s.seed || 5) + 2); this.s.garnish(Kg, this.v, this); this.gar = Kg.done(); this.gar.visible = vis; this.obj.add(this.gar); this.gar.userData.relight(); }
  laced([c, a, film]) { const K = new Kit(3); K.lathe('x', this.v.inn.map(([r, y]) => [r * .996, y]), 28); const g = K.g.x, ge = new THREE.BufferGeometry(), C = new Uint8Array(g.p.length / 3 * 4).fill(200); ge.setAttribute('position', new THREE.BufferAttribute(new Float32Array(g.p), 3)); ge.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(g.n), 3)); ge.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.u), 2)); ge.setAttribute('col', new THREE.BufferAttribute(C, 4, true)); ge.setIndex(g.i); const m = gm('LACE', { c, fresh: true }); m.uniforms.uAmb.value = this.obj.userData.amb; m.uniforms.uPl.value = this.liq.m.uniforms.uPl.value; m.uniforms.uLc.value.set(a, film); this.lace = new THREE.Mesh(ge, m); this.lace.renderOrder = 5.2; this.lace.visible = false; this.obj.add(this.lace); }
  /** the marks of being drunk from: rings on the glass, salt gone where your mouth was, olives gone from the pick */
  wear() {
    const F = this.top ?? this.full, u = 1 - this.level / max(F, .01), n = min(11, floor(u * (this.s.sips || 9) + .02)); if (this.lace) { this.lace.visible = u > .015; const R = this.lace.material.uniforms; R.uLo.value = this.liq.y(F) + .0015; if (n !== this.ln) { this.ln = n; for (let i = 0; i < 12; i++) R.uR.value[i] = i <= n && u > .015 ? this.liq.y(F * (1 - i / (this.s.sips || 9))) + .0009 * sin(i * 5.1) : 0; } }
    const st = (this.s.steps || []).filter((q) => u >= q).length; if (st !== this.gs) { const up = st > this.gs; this.gs = st; if (this.s.garnish && this.gar) this.dressUp(); if (up) this.nib = 1; }
    if (this.salt && u > .02) { const w = .30 + .80 * u, k = floor(w * 12); if (k !== this.sw) { this.sw = k; const g = this.salt.geometry, P = g.attributes.position, I = this.si ||= Array.from(g.index.array), o = [], a0 = this.side ?? PI / 2; for (let i = 0; i < I.length; i += 3) { let d = Math.atan2(P.getZ(I[i]), P.getX(I[i])) - a0; d = abs(Math.atan2(sin(d), cos(d))); if (d > w + .12 * sin(i * 1.7) || d > w * .7 && (i / 3) % 5 < 1) o.push(I[i], I[i + 1], I[i + 2]); } g.setIndex(o); } }
  }
  /** ice floats while there is something to float in, then it sits, and all the while it melts */
  float(dt) {
    const C = this.cubes, g = this.icy, L = this.liq; if (!C || !g || !L) return; const u = 1 - this.level / max(this.full, .01); this.melt = min(.55, this.melt + dt / 420); const up = v3(0, 1, 0).applyQuaternion(this.obj.quaternion.clone().invert()), key = `${this.level.toFixed(3)}|${this.melt.toFixed(2)}|${up.x.toFixed(2)}|${up.z.toFixed(2)}`; if (key === this.ik) return; this.ik = key;
    const m = 1 - this.melt - .22 * u, ys = L.y(this.level), y0 = L.y0, P = g.attributes.position, n = C.length, A = P.array, p0 = this.p0; let y = y0; C.forEach((c, i) => { const s = c.s * m, hl = s * s * s / (PI * L.R(y) ** 2 * .50), rest = max(y0 + s * .5, y + hl * .5); y += hl; const Y = this.level > .004 ? max(rest, min(c.y, ys - s * .12 - (n - 1 - i) * hl * .8)) : rest, rm = max(.0005, L.R(Y) - s * .62), r0 = hypot(c.x, c.z) || 1e-4, r = min(r0, rm), tl = hypot(up.x, up.z), k = min(1, tl * 1.2) * .75; let x = c.x / r0 * r, z = c.z / r0 * r; if (tl > .02) { x = lerp(x, -up.x / tl * rm, k); z = lerp(z, -up.z / tl * rm, k); } const a = c.a, b = i < n - 1 ? C[i + 1].a : p0.length / 3; for (let q = a; q < b; q++) { A[q * 3] = x + (p0[q * 3] - c.x) * m; A[q * 3 + 1] = Y + (p0[q * 3 + 1] - c.y) * m; A[q * 3 + 2] = z + (p0[q * 3 + 2] - c.z) * m; } }); P.needsUpdate = true;
  }
  /** things that lie on the drink go down with it */
  sink() { const f = this.s.float; if (!f || !this.gar || !this.liq) return; const y = this.liq.y(max(this.level, .004)) - this.liq.y(this.full); this.gar.position.y = max(f - this.liq.y(this.full), y); }
  label(K) { const s = this.s, r = .0311; if (s.label) K.lathe('lab', [[r, .036], [r, .106]], 18, { arc: [PI / 2 - 1.32, PI / 2 + 1.32], uv: RC()[s.label] }); K.col(206, 164, 72, () => K.lathe('foil', [[.0136, .188], [.01355, .206], [.0150, .213], [.0150, .2215], [.0137, .2235]], 24)); if (s.neck) K.lathe('gloss', [[.0232, .1560], [.0162, .1800]], 20, { col: () => [246, 236, 206] }); if (!s.open) { K.col(206, 164, 72, () => K.lathe('foil', [[.0150, .2235], [.0166, .2250], [.0152, .2320], [.0140, .2338], [0, .2340]], 24, { wob: (a, y) => (y < .2262 ? 1 + .035 * cos(a * 21) : 1) })); } }
  /** an empty glass on its way to becoming this drink */
  blank() { this.level = 0; if (this.str) this.str.visible = false; if (this.liq) { this.liq.level = 0; this.head0 = this.liq.head; } if (this.gar) this.gar.visible = false; if (this.flame) this.flame.visible = false; return this; }
  fill(f) { this.level = min(this.full, this.full * f); if (this.liq) { this.liq.level = this.level; if (this.liq.foam) this.liq.head = this.liq.foam; } }
  dress() { if (this.str) this.str.visible = true; if (this.gar) this.gar.visible = true; if (this.flame) this.flame.visible = true; }
  sip(f) { this.top ??= this.level; const a = min(this.level, f); this.level -= a; if (this.level < .012) this.level = 0; if (this.liq) { this.liq.level = this.level; if (this.liq.foam) this.liq.head = max(.10, this.liq.head - a * .45); } if (a > 0) this.wear(); return a / this.full; }
  update(dt) { this.t += dt; if (this.liq) { this.float(dt); this.sink(); this.liq.update(dt); if (this.liq.head > .12) this.liq.head -= dt * .006; } if (this.flame) { const f = 1 + .12 * sin(this.t * 23) + .08 * sin(this.t * 37); this.flame.scale.set(1, f, 1); this.flame.rotation.z = .1 * sin(this.t * 7); } }
  get empty() { return this.level <= 0; }
}
DEF.foil = df(null, .28, .75, { metal: true }); 
// garnish helpers
const twist = (K, x, y, z, c = [240, 204, 70], n = 2.2, L = .05, r = .007) => K.col(...c, () => K.at(x, y, z, () => K.grid('petal', 26, 2, (u, v) => { const a = u * n * TAU, w = (v - .5) * .010; return [cos(a) * r + (u - .5) * .004, -u * L + sin(a) * .002, sin(a) * r + w * cos(a)]; })));
const wheel = (K, x, y, z, o, rind, flesh) => K.at(x, y, z, o, () => { K.lathe('wet', [[0, -.002], [.0235, -.002], [.0250, 0], [.0235, .002], [0, .002]], 26, { col: (i, a, p) => (p[0] > .0220 ? rind : abs(sin(a * 4)) < .16 ? [250, 246, 226] : flesh) }); });
const mint = (K, x, y, z, n = 7) => { for (let i = 0; i < n; i++) { const a = i * 2.4, t = i / n; K.at(x, y + t * .018, z, { ry: a, rx: -.35 - t * .55 }, () => K.col(64 + t * 30, 128 + t * 26, 52, () => K.grid('leaf', 6, 6, (u, v) => { const w = sin(PI * min(1, v * 1.04)) ** .8 * .0125 * (1 - t * .35); return [(u - .5) * 2 * w, .004 * sin(v * 3) - abs(u - .5) * .006 + .002 * sin(v * 20 + u * 9), v * .036 * (1 - t * .3)]; }, { us: .03 }))); } };
const rosemary = (K, x, y, z, o) => K.at(x, y, z, o, () => { K.col(96, 92, 62, () => K.tube('rough', [[0, 0, 0], [0, .035, .002], [.002, .085, 0]], .0011, 5)); for (let i = 0; i < 44; i++) { const h = .012 + i / 44 * .072, a = i * 2.39; K.col(70 + i, 104 + i * .8, 66, () => K.tube('leaf', [[0, h, 0], [cos(a) * .008, h + .008, sin(a) * .008], [cos(a) * .0125, h + .017, sin(a) * .0125]], (t) => .0010 * (1 - t * .7), 4)); } });
const rim = (K, v, c, m = 'salt', dy = .009) => { const r = v.out.at(-2)[0], h = v.h; K.lathe(m, [[r + .0004, h - dy], [r + .0024, h - dy * .5], [r + .0024, h + .0010], [r - .0010, h + .0024], [r - .0034, h + .0004], [r - .0030, h - dy * .35]], 64, { us: .012, col: (i, a) => { const q = .72 + .5 * abs(sin(a * 41 + i * 7) * sin(a * 23 + i)); return c.map((x) => min(255, x * q)); }, wob: (a, y, i) => 1 + .012 * sin(a * 57 + i * 3) * sin(a * 31 + i) }); };
const straw = (K, x, z, h, c = [246, 240, 226], c2 = [206, 40, 36], y = .016) => K.at(x, y, z, { rz: -.10, rx: .08 }, () => K.lathe('gloss', [[.0030, 0], [.0030, h]].flatMap(([r, y], i, A) => (i ? Array.from({ length: 24 }, (_, k) => [r, h * (k + 1) / 24]) : [[r, y]])), 10, { col: (i, a, p) => ((((p[1] * 60 + a / TAU) % 1) + 1) % 1 < .5 ? c : c2) }));
const pearChip = (K, x, y, z, o) => K.at(x, y, z, o, () => K.grid('rough', 20, 8, (u, v) => { const a = u * TAU, r = (.028 + .008 * cos(a) - .003 * cos(3 * a)) * v; return [cos(a) * r * .82, .0026 * sin(a * 3 + v * 4) * v + .003 * v * v, sin(a) * r]; }, { us: .03, col: (u, v) => (v > .90 ? [150, 84, 40] : v < .20 ? [168, 110, 60] : [226 - v * 24, 182 - v * 30, 118 - v * 20]) }).grid('rough', 20, 8, (u, v) => { const a = u * TAU, r = (.028 + .008 * cos(a) - .003 * cos(3 * a)) * v; return [cos(a) * r * .82, .0026 * sin(a * 3 + v * 4) * v + .003 * v * v - .0012, sin(a) * r]; }, { flip: true, us: .03, col: () => [196, 146, 88] }));
export const DRINKS = {
  highwife: { name: 'High Wife', v: 'bottle', abv: .9, c: [214, 134, 16], c2: [178, 96, 8], hi: [255, 214, 96], a: .84, top: [252, 220, 130], foam: .34, foamCol: [255, 252, 240], fill: .93, label: 'highwife', open: true, sips: 9, fizz: 1, lace: [[255, 250, 236], .50, .05] },
  water: { name: 'Water', v: 'pint', abv: 0, c: [190, 214, 222], hi: [250, 255, 255], a: .26, top: [226, 240, 244], ta: .36, fill: .86, sips: 8 },
  milk: { name: 'Milk', v: 'pint', abv: 0, c: [246, 244, 236], hi: [255, 255, 252], a: 1, top: [252, 250, 244], ta: 1, fill: .80, sips: 7, lace: [[250, 248, 240], .85, .06] },
  oj: { name: 'Orange juice', v: 'pint', abv: 0, c: [250, 164, 26], c2: [226, 128, 10], hi: [255, 214, 110], a: .98, top: [255, 196, 70], ta: 1, fill: .80, sips: 7, lace: [[250, 180, 60], .5, .05] },
  coffee: { name: 'Coffee', v: 'mug', abv: 0, c: [54, 28, 14], c2: [30, 14, 8], hi: [120, 70, 36], a: 1, top: [74, 40, 20], ta: 1, fill: .88, sips: 8, cold: false },
};
// ---- tools behind the bar -------------------------------------------------------------------------------------------
/** a house bottle with a pourer: o = {c, hi, lab, name} */
export class Bottle {
  constructor(o) {
    const K = new Kit(o.lab + 3), P = [[0, .004], [.030, .004], [.0355, .001], [.0365, .006], [.0365, .165], [.0330, .185], [.0185, .212], [.0138, .228], [.0132, .284], [.0152, .286], [.0152, .300], [.0120, .301]]; this.name = o.name; this.tool = 'bottle'; this.o = o; this.kind = 'tool'; this.v = { h: .33, hold: [0, .10, 0], lip: .33, inn: [[.034, .008], [.0345, .164], [.031, .184], [.016, .213], [.0118, .230], [.0112, .280]] };
    K.lathe('glassb', P, 24); K.lathe('sign', [[.0370, .040], [.0370, .140]], 18, { arc: [PI / 2 - 1.2, PI / 2 + 1.2], uv: RC()['lab' + (o.lab % 12)] }); K.col(30, 30, 32, () => K.lathe('gloss', [[.0136, .296], [.0136, .312], [.006, .316], [0, .316]], 12)); K.tube('chrome', [[0, .312, 0], [0, .326, 0], [0, .338, .006], [0, .350, .020]], .0042, 7); this.obj = K.done(); this.obj.userData.item = this; this.level = .7; this.full = 1; this.s = { sips: 99 }; this.liq = new Liquid(this.obj, this.v.inn, { c: o.c, hi: o.hi, a: o.a ?? .82 }); this.liq.level = .7;
  }
  update(dt) { this.liq.update(dt); } sip() { return 0; }
}
export const SPIRITS = { gin: { name: 'gin', c: [178, 206, 196], hi: [246, 255, 250], a: .35, lab: 1 }, vodka: { name: 'vodka', c: [186, 208, 214], hi: [250, 255, 255], a: .32, lab: 4 }, rye: { name: 'rye', c: [176, 88, 22], hi: [246, 170, 72], lab: 7 }, tequila: { name: 'tequila', c: [222, 186, 96], hi: [255, 236, 170], a: .6, lab: 2 }, rum: { name: 'rum', c: [150, 66, 18], hi: [226, 140, 60], lab: 9 }, vermouth: { name: 'dry vermouth', c: [206, 204, 130], hi: [250, 250, 206], a: .5, lab: 5 }, lime: { name: 'lime juice', c: [186, 204, 120], hi: [240, 248, 190], a: .95, lab: 0 }, syrup: { name: 'syrup', c: [232, 214, 170], hi: [255, 246, 214], a: .5, lab: 3 }, coffee: { name: 'cold coffee', c: [44, 22, 12], hi: [120, 70, 40], a: .98, lab: 6 }, cream: { name: 'cream', c: [250, 242, 224], hi: [255, 252, 244], a: 1, lab: 8 }, pear: { name: 'pear', c: [232, 186, 84], hi: [255, 232, 160], a: .9, lab: 10 }, berry: { name: 'rhubarb', c: [226, 84, 78], hi: [255, 180, 160], a: .92, lab: 11 } };
/** simple props: opener, spoon, rag, coaster, phone, dart, jigger */
export class Tool {
  constructor(k, o = {}) {
    const K = new Kit(7); this.tool = k; this.kind = 'tool'; this.name = o.name || k; this.level = 0;
    if (k === 'coaster') { K.col(250, 246, 236, () => K.at(0, .002, 0, () => K.box('matte', .092, .004, .092, .0015))); K.push('card', [[-.0445, .0043, .0445], [.0445, .0043, .0445], [.0445, .0043, -.0445], [-.0445, .0043, -.0445]], [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]], (([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]])(RK().coaster), [0, 1, 2, 0, 2, 3]); }
    if (k === 'menu') { const w = .1395, h = .1080, up = [0, 1, 0], dn = [0, -1, 0], P = (y, f) => [[-w, y, f * h], [w, y, f * h], [w, y, -f * h], [-w, y, -f * h]], U = ([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]]; K.col(244, 236, 216, () => K.at(0, .0011, 0, () => K.box('matte', w * 2, .0014, h * 2, .0004))); K.push('card', P(.0021, 1), [up, up, up, up], U(RK().menu), [0, 1, 2, 0, 2, 3]); K.push('card', P(.0002, -1), [dn, dn, dn, dn], U(RK().menuback), [0, 1, 2, 0, 2, 3]); }
    if (k === 'patty') { K.col(150, 74, 58, () => K.lathe('meat', [[0, 0], [.046, 0], [.051, .004], [.050, .011], [.044, .0145], [0, .0150]], 30, { wob: (a, y) => 1 + .03 * sin(a * 5 + 1) + .022 * sin(a * 11) })); }
    if (k === 'spatula') { K.col(26, 26, 28, () => K.tube('gloss', [[0, .02, 0], [0, .075, .002], [0, .14, .004]], .0085, 10)); K.tube('chrome', [[0, .02, 0], [0, -.05, -.012], [0, -.115, -.050]], .0042, 8); K.at(0, -.135, -.082, { rx: -.62 }, () => K.box('chrome', .078, .0016, .092, .0006)); }
    if (k === 'shaker') { const c = o.pepper ? [58, 46, 38] : [246, 244, 238]; K.lathe('glassy', [[0, .001], [.0185, .001], [.0205, .004], [.0195, .040], [.0170, .058]], 12, {}); K.col(...c, () => K.lathe('salt', [[0, .003], [.0172, .003], [.0168, o.pepper ? .030 : .038], [0, o.pepper ? .031 : .039]], 14)); K.lathe('chrome', [[.0176, .056], [.0180, .060], [.0172, .070], [.0110, .0765], [0, .0780]], 18); }
    if (k === 'rag') K.grid('matte', 14, 10, (u, v) => [(u - .5) * .20 * (1 + .08 * sin(v * 9)), .010 + .007 * sin(u * 11 + v * 5) + .005 * sin(v * 17 + u * 3), (v - .5) * .15 * (1 + .1 * sin(u * 7))], { flip: true, col: (u, v) => (abs(v - .5) > .40 && abs(v - .5) < .45 ? [180, 40, 36] : [238, 234, 224]) }).grid('matte', 14, 10, (u, v) => [(u - .5) * .20 * (1 + .08 * sin(v * 9)), .008 + .007 * sin(u * 11 + v * 5) + .005 * sin(v * 17 + u * 3), (v - .5) * .15 * (1 + .1 * sin(u * 7))], { col: () => [226, 220, 208] });
    if (k === 'dart') { const c = o.c || [206, 40, 36]; K.lathe('chrome', [[0, 0], [.0009, .002], [.0012, .030], [.0030, .034]], 8); K.col(196, 168, 92, () => K.lathe('foil', [[.0030, .034], [.0036, .044], [.0033, .050], [.0036, .056], [.0033, .062], [.0036, .070], [.0024, .082], [0, .082]], 10)); K.col(24, 24, 26, () => K.tube('gloss', [[0, .08, 0], [0, .128, 0]], .0020, 7)); for (const a of [0, 1, 2, 3]) K.at(0, .116, 0, { ry: a * PI / 2 }, () => K.col(...c, () => K.grid('petal', 2, 3, (u, v) => [.0018 + u * .017 * (v < .2 ? v * 5 : 1) * (v > .8 ? .9 : 1), v * .036, 0], {}))); }
    if (k === 'opener') { K.box('chrome', .020, .003, .115, .001); K.at(0, 0, -.060, () => K.lathe('chrome', [[.012, -.0015], [.018, -.0015], [.018, .0015], [.012, .0015], [.012, -.0015]], 18)); }
    if (k === 'spoon') { K.tube('chrome', Array.from({ length: 26 }, (_, i) => [.0012 * cos(i * 1.4), i * .010, .0012 * sin(i * 1.4)]), .0016, 6); K.at(0, 0, 0, () => K.blob('chrome', .009, .013, .003, { n: 8 })); }
    if (k === 'phone') { K.col(18, 18, 22, () => K.box('gloss', .072, .150, .008, .003)); K.at(0, 0, .0043, () => K.push('scr', [[-.033, -.070, 0], [.033, -.070, 0], [.033, .070, 0], [-.033, .070, 0]], [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 2, 0, 2, 3])); }
    this.obj = K.done(); this.obj.userData.item = this;
  }
  update() { } sip() { return 0; }
}
DEF.lab = df('bits', .42, .04, { n: null }); DEF.lp = df('bits', .34, .045, { n: null }); DEF.redrim = df(null, .10, .06, { col: [236, 60, 44], emit: .12 });
DEF.scr = df(null, .2, .04, { col: [150, 180, 220], emit: .7 });
/** a thread of liquid between two points */
export class Stream {
  constructor(G) { const g = new THREE.CylinderGeometry(1, .72, 1, 8, 6, true); g.translate(0, -.5, 0); const C = new Uint8Array(g.attributes.position.count * 4).fill(200); g.setAttribute('col', new THREE.BufferAttribute(C, 4, true)); this.m = {}; this.g = g; this.G = G; this.me = null; }
  on(a, b, spec, r = .0030) { const k = JSON.stringify(spec.c); let m = this.m[k]; if (!m) { m = this.m[k] = gm('LIQ', { c: spec.c, hi: spec.hi, a: max(.55, spec.a ?? .85), fresh: true, h0: -1, h1: 0 }); m.side = THREE.DoubleSide; m.uniforms.uAmb.value = this.amb ||= amb0(); } if (!this.me) { this.me = new THREE.Mesh(this.g, m); this.me.renderOrder = 7; this.me.frustumCulled = false; this.G.add(this.me); } this.me.material = m; probe(b, this.amb); const L = max(.004, a.y - b.y), w = r * (1 + .12 * sin(this.G.t * 40)); this.me.position.copy(a).lerp(v3(b.x, a.y, b.z), .5); this.me.scale.set(w, L, w); this.me.visible = true; }
  off() { if (this.me) this.me.visible = false; }
}
export { DEF };
export function preload() { for (const k in DEF) { const m = DEF[k]; if (m.tex) tex(m.tex, true); if (m.n) tex(m.n, false); } for (const [k, o] of Object.values(GK)) gm(k, o); gm('LIQ', {}); gm('FOAM', {}); }
export const isMartiniMonday = () => new Date().getDay() === 1;
