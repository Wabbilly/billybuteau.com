// What makes a bite a bite: a map of how thick a piece is, and the same skin with a hole cut in it. From the bar's kitchen.
import * as THREE from 'three';
import { BITE0 } from './world.js';
import { Kit } from './items.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { min, max, abs, sin, PI } = Math;
export const lin = (c) => V(...c.map((q) => Math.pow(q / 255, 2.2)));
/** a map of where a piece begins and ends, seen from above, so a bite knows what is solid. mx: into the space the bites are in */
const N_ = 64;
export function heights(g, mx, from = 0, count = g.index.count) {
  const P = g.attributes.position, I = g.index.array, n = P.count, X = new Float32Array(n * 3), v = V(); let x0 = 9, x1 = -9, z0 = 9, z1 = -9; const used = new Uint8Array(n); for (let i = from; i < from + count; i++) used[I[i]] = 1;
  for (let i = 0; i < n; i++) if (used[i]) { v.fromBufferAttribute(P, i); if (mx) v.applyMatrix4(mx); X[i * 3] = v.x; X[i * 3 + 1] = v.y; X[i * 3 + 2] = v.z; x0 = min(x0, v.x); x1 = max(x1, v.x); z0 = min(z0, v.z); z1 = max(z1, v.z); }
  const m = .003; x0 -= m; z0 -= m; x1 += m; z1 += m; const sx = N_ / (x1 - x0), sz = N_ / (z1 - z0), lo = new Float32Array(N_ * N_).fill(9), hi = new Float32Array(N_ * N_).fill(-9);
  for (let i = from; i < from + count; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ax = (X[a] - x0) * sx, az = (X[a + 2] - z0) * sz, bx = (X[b] - x0) * sx, bz = (X[b + 2] - z0) * sz, cx = (X[c] - x0) * sx, cz = (X[c + 2] - z0) * sz, D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    for (const [px, pz, y] of [[ax, az, X[a + 1]], [bx, bz, X[b + 1]], [cx, cz, X[c + 1]]]) { const q = (pz | 0) * N_ + (px | 0); lo[q] = min(lo[q], y); hi[q] = max(hi[q], y); } if (abs(D) < 1e-7) continue;
    for (let j = max(0, Math.floor(min(az, bz, cz))); j <= min(N_ - 1, max(az, bz, cz)); j++) for (let k = max(0, Math.floor(min(ax, bx, cx))); k <= min(N_ - 1, max(ax, bx, cx)); k++) { const u = ((bz - cz) * (k + .5 - cx) + (cx - bx) * (j + .5 - cz)) / D, w = ((cz - az) * (k + .5 - cx) + (ax - cx) * (j + .5 - cz)) / D; if (u < -.001 || w < -.001 || u + w > 1.001) continue; const y = u * X[a + 1] + w * X[b + 1] + (1 - u - w) * X[c + 1], q = j * N_ + k; if (y < lo[q]) lo[q] = y; if (y > hi[q]) hi[q] = y; } }
  // one ring of neighbours, so the edge does not blend into nothing
  const T = new Uint16Array(N_ * N_ * 2), hf = THREE.DataUtils.toHalfFloat; for (let j = 0; j < N_; j++) for (let k = 0; k < N_; k++) { const q = j * N_ + k; let l = lo[q], h = hi[q]; if (l > h) { let c = 0, sl = 0, sh = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = (j + b) * N_ + k + a; if (j + b >= 0 && j + b < N_ && k + a >= 0 && k + a < N_ && lo[r] <= hi[r]) { c++; sl += lo[r]; sh += hi[r]; } } if (c) { l = sl / c; h = sh / c; } else { l = .5; h = -.5; } } T[q * 2] = hf(l); T[q * 2 + 1] = hf(h); }
  const t = new THREE.DataTexture(T, N_, N_, THREE.RGFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return { uHt: { value: t }, uHb: { value: new THREE.Vector4(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)) }, uHon: { value: 1 } };
}
/** a diner fork: tines along +z, the end you hold behind */
let FK = null;
export function forkMesh() { const K = FK ||= (() => { const K = new Kit(4), curve = (z) => .010 * sin(max(0, min(1, (z + .062) / .062)) * PI) * -.55 - .004 * max(0, -(z + .07) / .1); K.grid('chrome', 8, 26, (u, v) => { const z = -.195 + v * .160, h = z < -.075 ? .0042 + .0040 * max(0, (-.120 - z) / .075) ** 1.4 : .0042 + .0078 * sin(min(1, (z + .075) / .040) * PI / 2); return [(u - .5) * 2 * h, curve(z) + .0011 - .0016 * (2 * u - 1) ** 2, z]; }, { flip: true }).grid('chrome', 8, 26, (u, v) => { const z = -.195 + v * .160, h = z < -.075 ? .0042 + .0040 * max(0, (-.120 - z) / .075) ** 1.4 : .0042 + .0078 * sin(min(1, (z + .075) / .040) * PI / 2); return [(u - .5) * 2 * h, curve(z) - .0010 - .0002 * (2 * u - 1) ** 2, z]; }); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .0066; K.tube('chrome', [-.038, -.026, -.013, 0].map((z) => [x, curve(z), z]), (t) => .0017 * (1 - t * .55), 6); } return K; })(); return K.done(); }
export { BITE0 };
