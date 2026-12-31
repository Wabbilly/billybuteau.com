// Every door in the place. They swing away from whoever pushes, wait for people to come through, and shut behind them.
import * as THREE from 'three';
import { B } from './items.js';
const { abs, hypot, min, max, sign } = Math;
/** h = hinge, along = way the shut leaf points from the hinge, w = width, both = swings either way, open = the only way it goes if not both */
const DEF = {
  front: { n: ['door', 'doorglass'], h: [2.70, -.20], along: [1, 0], w: .88, both: 1, name: 'door', out: 1, look: 1.15 },
  side: { n: ['kdoor'], h: [-.19, 8.742], along: [0, -1], w: .84, both: 1, name: 'side door', out: 1, look: 1.1 },
  kitchen: { n: ['kitdoor'], h: [3.50, 10.392], along: [0, -1], w: .79, both: 1, swing: 1, far: [1.86, 1.42], name: 'kitchen', look: 1.2 },
  wc0: { n: ['wcdoor'], h: [3.75, 10.85], along: [1, 0], w: .80, open: 1, name: 'restroom', room: 3, look: 1.0 },
  wc1: { n: ['staffdoor'], h: [5.35, 10.85], along: [1, 0], w: .80, open: 1, name: 'restroom', room: 4, look: 1.0 },
};
export class Door {
  constructor(id, G) { const d = DEF[id]; Object.assign(this, d); this.id = id; this.G = G; this.a = 0; this.v = 0; this.t = 0; this.hold = 0; this.mid = [d.h[0] + d.along[0] * d.w / 2, d.h[1] + d.along[1] * d.w / 2]; this.nr = [-d.along[1], d.along[0]]; this.pos = B(...this.mid, 1.1); this.lock = null; this.nodes = d.n.map((k) => G.W.nodes[k]).filter(Boolean); }
  /** + on the side the leaf swings to for a positive angle */
  side(x, y) { return (x - this.mid[0]) * this.nr[0] + (y - this.mid[1]) * this.nr[1]; }
  dist(x, y) { const u = (x - this.h[0]) * this.along[0] + (y - this.h[1]) * this.along[1], k = max(0, min(this.w, u)); return hypot(x - this.h[0] - this.along[0] * k, y - this.h[1] - this.along[1] * k); }
  get wide() { return abs(this.a) > .95; } get shut() { return abs(this.a) < .06; }
  /** push from where you stand */
  push(x, y, hold = 1.0) { const s = this.both ? (abs(this.t) > .5 ? sign(this.t) : this.side(x, y) > 0 ? -1 : 1) : this.open; if (abs(this.t) < .1) this.G.snd.play('door', this.pos, .8); this.t = s * (this.far ? this.far[s < 0 ? 0 : 1] : 1.45); this.hold = max(this.hold, hold); }
  close() { this.t = 0; this.hold = 0; }
  update(dt, near) {
    if (this.hold > 0) this.hold -= dt; else if (this.t && !near && !this.stay) this.t = 0; const k = this.swing ? 20 : 26, c = this.swing ? 5.0 : 7.6, a0 = this.a; this.v += ((this.t - this.a) * k - this.v * c) * dt; if (near && this.t === 0 && abs(this.a) > .15) this.v *= .8; this.a += this.v * dt; if (this.far) { const m = this.far[this.a < 0 ? 0 : 1] + .10; if (abs(this.a) > m) { this.a = sign(this.a) * m; this.v *= -.2; } } if (!this.both && this.a * this.open < 0) { this.a = 0; this.v = 0; }
    if (abs(this.a) < .04 && abs(a0) >= .04 && this.t === 0 && !this.swing) this.G.snd.play('shut', this.pos, .7); if (abs(this.a - this.was) > .0004 || this.was === undefined) { this.was = this.a; for (const n of this.nodes) { n.rotation.y = this.a; n.updateMatrix(); n.updateMatrixWorld(true); } }
  }
  /** where a look from o along d (three.js space) lands on the leaf, or the nearest bit of it: you can push a door anywhere */
  touch(o, d, out) {
    const c = Math.cos(this.a), n = Math.sin(this.a), ux = this.along[0] * c - this.along[1] * n, uy = this.along[0] * n + this.along[1] * c, nx = -uy, ny = ux, ox = o.x - this.h[0], oy = -o.z - this.h[1], dn = d.x * nx - d.z * ny; let t = abs(dn) < 1e-4 ? -1 : -(ox * nx + oy * ny) / dn; if (t < 0) t = max(0, (this.mid[0] - o.x) * d.x - (this.mid[1] + o.z) * d.z); t = min(t, 3);
    const u = min(this.w - .05, max(.10, (ox + d.x * t) * ux + (oy - d.z * t) * uy)), z = min(1.95, max(.35, o.y + d.y * t)); return out.copy(B(this.h[0] + ux * u, this.h[1] + uy * u, z));
  }
  /** a box in the way while it is shut or nearly so */
  box() { if (abs(this.a) > .42) return null; const x1 = this.h[0] + this.along[0] * this.w, y1 = this.h[1] + this.along[1] * this.w, e = .035; return [min(this.h[0], x1) - e, max(this.h[0], x1) + e, min(this.h[1], y1) - e, max(this.h[1], y1) + e, 0, 3]; }
}
export class Doors {
  constructor(G) { this.G = G; this.all = Object.keys(DEF).map((k) => (this[k] = new Door(k, G))); }
  /** the first door a straight walk from a to b goes through */
  cross(ax, ay, bx, by) { for (const d of this.all) { const s0 = d.side(ax, ay), s1 = d.side(bx, by); if (s0 * s1 >= 0) continue; const t = s0 / (s0 - s1), x = ax + (bx - ax) * t, y = ay + (by - ay) * t, u = (x - d.h[0]) * d.along[0] + (y - d.h[1]) * d.along[1]; if (u > -.1 && u < d.w + .1) return d; } return null; }
  boxes() { const L = []; for (const d of this.all) { const b = d.box(); if (b) L.push(b); } return L; }
  update(dt, people) { for (const d of this.all) { let near = 0; for (const p of people) if (d.dist(p.x, p.y) < .52) { near = 1; break; } d.update(dt, near); } }
}
