// Where feet can go. A fine grid of the room and the pavement, the shortest way across it, and manners when two people meet.
const { min, max, abs, hypot, sqrt, atan2, cos, sin, PI } = Math;
const H = .11, X0 = -7, X1 = 25, Y0 = -6.4, Y1 = 25, NX = Math.round((X1 - X0) / H), NY = Math.round((Y1 - Y0) / H);   // cell size and extent, in metres on the plan
const cell = (x, y) => [min(NX - 1, max(0, Math.floor((x - X0) / H))), min(NY - 1, max(0, Math.floor((y - Y0) / H)))], mid = (i, j) => [X0 + (i + .5) * H, Y0 + (j + .5) * H];
/** rooms and lanes: 1 = behind the bar, 2 = kitchen, 3 and 4 = the restrooms, 5 = outside, 0 = the bar room */
export const zone = (x, y) => (y < -.28 || x < -.28 ? 5 : x > 5.02 && x < 6.3 && y > 3.3 && y < 9.0 ? 1 : x < 3.5 && y > 9.36 ? 2 : y > 10.85 && x < 5.1 ? 3 : y > 10.85 ? 4 : 0);
export class Nav {
  constructor(D) {
    const far = (b) => (b[1] - b[0] > 6 && b[3] - b[2] > 6 && b[0] > -29.9) || b[0] < -29 && b[2] > 11, COL = D.col.filter((b) => b[5] > .4 && b[4] < 1.3 && !far(b)), n = NX * NY, solid = this.solid = new Uint8Array(n), F = this.F = new Float32Array(n).fill(9); this.Z = new Uint8Array(n);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const [x, y] = mid(i, j), k = j * NX + i; this.Z[k] = zone(x, y); for (const b of COL) if (x > b[0] - .001 && x < b[1] + .001 && y > b[2] - .001 && y < b[3] + .001) { solid[k] = 1; break; } if (!solid[k]) for (const c of D.cyl) if (hypot(x - c[0], y - c[1]) < c[2]) { solid[k] = 1; break; } if (!solid[k] && (y < -3.02 || x < -3.02 || hypot(min(x + 1.1, 0), min(y + 1.1, 0)) > 1.95 || x > 6.7 && y > -.3 || y > 12.75 && x > -.35)) solid[k] = 1; }
    // distance to the nearest solid thing, two passes
    const at = (i, j) => (i < 0 || j < 0 || i >= NX || j >= NY ? 0 : F[j * NX + i]); for (let k = 0; k < n; k++) if (solid[k]) F[k] = 0;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; F[k] = min(F[k], at(i - 1, j) + H, at(i, j - 1) + H, at(i - 1, j - 1) + H * 1.414, at(i + 1, j - 1) + H * 1.414); }
    for (let j = NY - 1; j >= 0; j--) for (let i = NX - 1; i >= 0; i--) { const k = j * NX + i; F[k] = min(F[k], at(i + 1, j) + H, at(i, j + 1) + H, at(i + 1, j + 1) + H * 1.414, at(i - 1, j + 1) + H * 1.414); }
    // everywhere you can walk to from the middle of the room. pockets behind the stools don't count
    this.ok = new Uint8Array(n); { const q = [cell(2.9, 4.2)[1] * NX + cell(2.9, 4.2)[0]]; this.ok[q[0]] = 1; while (q.length) { const k = q.pop(), i = k % NX; for (const m of [k - 1, k + 1, k - NX, k + NX]) if (m >= 0 && m < n && !this.ok[m] && F[m] > .16 && abs(m % NX - i) < 2) { this.ok[m] = 1; q.push(m); } } }
    this.g = new Float32Array(n); this.from = new Int32Array(n); this.st = new Uint32Array(n); this.run = 0; this.people = [];
  }
  /** free room round a point */
  clear(x, y) { const fx = (x - X0) / H - .5, fy = (y - Y0) / H - .5, i = max(0, min(NX - 2, Math.floor(fx))), j = max(0, min(NY - 2, Math.floor(fy))), u = fx - i, v = fy - j, F = this.F, k = j * NX + i; return (F[k] * (1 - u) + F[k + 1] * u) * (1 - v) + (F[k + NX] * (1 - u) + F[k + NX + 1] * u) * v; }
  /** which way is away from the furniture */
  away(x, y) { const e = H, gx = this.clear(x + e, y) - this.clear(x - e, y), gy = this.clear(x, y + e) - this.clear(x, y - e), l = hypot(gx, gy) || 1; return [gx / l, gy / l]; }
  /** nearest place a body fits */
  free(x, y, r = .2, ok) { if (this.clear(x, y) >= r && (!ok || ok(x, y))) return [x, y]; for (let q = .1; q < 2.4; q += .1) for (let a = 0; a < 24; a++) { const u = x + q * cos(a * PI / 12), v = y + q * sin(a * PI / 12); if (this.clear(u, v) >= r && (!ok || ok(u, v))) return [u, v]; } return [x, y]; }
  /** A*. staff may use the lane and the kitchen, guests go round. others standing about cost a little, so you walk round them */
  path(x, y, tx, ty, o = {}) {
    const r = o.r || .19, staff = o.staff, in_ = (u, v) => { const [i, j] = cell(u, v); return this.ok[j * NX + i]; }, [si, sj] = cell(...this.free(x, y, r * .8, in_)), [ti, tj] = cell(...this.free(tx, ty, r * .8, in_)), s = sj * NX + si, t = tj * NX + ti, zt = this.Z[t], zs = this.Z[s], run = ++this.run, { g, from, st, F, Z } = this, heap = [], push = (k, f) => { let i = heap.length; heap.push([f, k]); while (i) { const p = i - 1 >> 1; if (heap[p][0] <= f) break; heap[i] = heap[p]; i = p; } heap[i] = [f, k]; }, pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
    const still = (o.around || this.people).filter((p) => p !== o.me && !p.moving), hh = (k) => { const i = k % NX, j = (k / NX) | 0, a = abs(i - ti), b = abs(j - tj); return (max(a, b) + .414 * min(a, b)) * H; };
    g[s] = 0; st[s] = run; from[s] = -1; push(s, hh(s)); let end = -1, n = 0; while (heap.length && n++ < 60000) {
      const [, k] = pop(); if (k === t) { end = k; break; } if (st[k] === run && g[k] < 0) continue; const gk = g[k], i = k % NX, j = (k / NX) | 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
        if (!a && !b) continue; const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= NX || v >= NY) continue; const q = v * NX + u, f = F[q]; if (f < r * .86 && q !== t) continue; if (a && b && (F[j * NX + u] < r * .8 || F[v * NX + i] < r * .8)) continue; const z = Z[q]; if (!staff && (z === 1 || z === 2) && z !== zt && z !== zs) continue; if ((z === 3 || z === 4) && z !== zt && z !== zs) continue;
        let c = (a && b ? 1.414 : 1) * H * (1 + max(0, .34 - f) * 3.2); if (still.length) { const [x_, y_] = mid(u, v); for (const p of still) { const d = hypot(p.x - x_, p.y - y_); if (d < .52) c += H * (.52 - d) * 9; } } const w = gk + c; if (st[q] !== run || w < g[q]) { st[q] = run; g[q] = w; from[q] = k; push(q, w + hh(q)); }
      }
    }
    if (end < 0) return null; const P = [], S0 = mid(si, sj); for (let k = end; k >= 0; k = from[k]) P.push(mid(k % NX, (k / NX) | 0)); P.reverse(); if (hypot(S0[0] - x, S0[1] - y) < .14) P[0] = [x, y]; else P.unshift([x, y]); if (P.length < 2) P.push([tx, ty]); P[P.length - 1] = [tx, ty];
    // pull the string tight
    const R = [P[0]]; let a = 0; if (this.clear(x, y) < r * .8) { R.push(P[1] || P[0]); a = min(1, P.length - 1); } while (a < P.length - 1) { let b = min(P.length - 1, a + 60); while (b > a + 1 && !this.sees(P[a], P[b], r * .92, staff ? null : [zs, zt])) b--; R.push(P[b]); a = b; } return R;
  }
  sees(a, b, r, z) { const d = hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .06); for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; if (this.clear(x, y) < r && i && i < n) return false; if (z && i && i < n) { const q = zone(x, y); if ((q === 1 || q === 2) && !z.includes(q)) return false; } } return true; }
  /** turn the way you want to go into the way you can go without walking into anybody. everyone gives half */
  steer(me, wx, wy, dt) {
    const sp = hypot(wx, wy); if (sp < .02) return [0, 0]; const L = []; for (const p of this.people) { if (p === me || p.ghost) continue; const dx = p.x - me.x, dy = p.y - me.y, d = hypot(dx, dy); if (d < 2.1 && zone(p.x, p.y) === zone(me.x, me.y) || d < .9) L.push([p, dx, dy, d]); } if (!L.length && this.clear(me.x + wx * .3, me.y + wy * .3) > .19) return [wx, wy];
    const base = atan2(wy, wx); let bx = 0, by = 0, bc = 1e9; for (const f of [1, .62, .3]) for (const da of [0, -.22, .22, -.45, .45, -.75, .75, -1.1, 1.1, -1.55, 1.55]) {
      const a = base + da, vx = cos(a) * sp * f, vy = sin(a) * sp * f; let c = hypot(vx - wx, vy - wy) / sp * 1.0 + (da > 0 ? .05 : 0) + hypot(vx - (me.vx || 0), vy - (me.vy || 0)) * .22;
      for (const [p, dx, dy, d] of L) {
        const mv = p.moving && !p.firm, k = mv ? 2 : 1, rx = vx * k - (mv ? (me.vx || 0) : 0) - (p.vx || 0), ry = vy * k - (mv ? (me.vy || 0) : 0) - (p.vy || 0), R = .22 + (p.rad || .22); if (d < R) { const q = (vx * dx + vy * dy) / (d || 1); c += (R - d) * 5 + max(0, q) * 7; continue; }
        const B = dx * rx + dy * ry; if (B <= 0) continue; const V = rx * rx + ry * ry, disc = B * B - V * (d * d - R * R); if (disc <= 0) continue; const t = (B - sqrt(disc)) / V; if (t < 1.7) c += (1.7 - t) * (1.7 - t) * 1.5 * (me.first ? .55 : 1);
      }
      if (!me.staff) { const z = zone(me.x + vx * .3, me.y + vy * .3); if (z !== zone(me.x, me.y) && (z === 1 || z === 2)) c += 4; }
      for (const t of [.16, .36]) { const q = this.clear(me.x + vx * t, me.y + vy * t), w = me.slack ?? .185; if (q < w) c += (w - q) * 26; } if (c < bc) { bc = c; bx = vx; by = vy; }
    }
    if (bc > 2.4) { bx *= .15; by *= .15; } return [bx, by];
  }
  /** keep a body out of the furniture */
  nudge(p, r = .175) { const c = this.clear(p.x, p.y); if (c < r) { const [a, b] = this.away(p.x, p.y); p.x += a * (r - c); p.y += b * (r - c); } }
}
