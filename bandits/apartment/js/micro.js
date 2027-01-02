// The inside of the microwave. It was built as a solid block; this opens the front of it and puts a cavity, a glass turntable and a bulb in there.
import * as THREE from 'three';
import { Kit, B, sm } from './items.js';
const { min, max, abs, PI } = Math, F = .1598, U0 = -.212, U1 = .098, Y0 = .034, Y1 = .244, ZB = -.146, UC = (U0 + U1) / 2, ZC = (F + ZB) / 2;
export const PLATE = [3.60 + ZC, 2.77 + UC, 1.516 + .0505];
export class Micro {
  constructor(G) {
    this.G = G; const b = G.pick.cut('V1', [3.40, 3.80, 2.50, 3.03, 1.525, 1.81], ['ssd'], true); if (!b) return;
    const P = b.geometry.attributes.position, I = b.geometry.index, J = []; for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (!t.every((q) => P.getX(q) > 3.757)) J.push(...t); } b.geometry.setIndex(J); G.add(b);
    const g = this.g = new THREE.Group(); g.position.copy(B(3.60, 2.77, 1.516)); g.rotation.y = PI / 2; G.add(g);
    const f = new Kit(4), bar = (x0, x1, y0, y1) => f.at((x0 + x1) / 2, (y0 + y1) / 2, F - .002, () => f.box('matte', x1 - x0, y1 - y0, .004, .0006)); f.col(44, 44, 46, () => { bar(-.2345, U0, .0145, .2615); bar(U1, .2345, .0145, .2615); bar(U0, U1, .0145, Y0); bar(U0, U1, Y1, .2615); }); this.f = f.done(); g.add(this.f);
    const k = new Kit(6), wall = (at, s = 1) => k.grid('smooth', 12, 12, at, { flip: true, col: (u, v, p) => { const e = (a, c, w) => sm(0, w, min(a, c)), q = (.62 + .38 * e(p[0] - U0 + .012, U1 - p[0] + .012, .05)) * (.62 + .38 * e(p[1] - Y0 + .012, Y1 - p[1] + .012, .05)) * (.70 + .30 * sm(0, .06, p[2] - ZB + .012)) * s; return [214 * q, 209 * q, 199 * q]; } }), L = (a, b, t) => a + (b - a) * t;
    wall((u, v) => [L(U0, U1, u), L(Y0, Y1, v), ZB], .86); wall((u, v) => [L(U0, U1, u), Y0, L(F, ZB, v)], 1); wall((u, v) => [L(U0, U1, u), Y1, L(ZB, F, v)], .8); wall((u, v) => [U0, L(Y0, Y1, v), L(F, ZB, u)], .92); wall((u, v) => [U1, L(Y0, Y1, v), L(ZB, F, u)], .92);
    k.col(52, 50, 48, () => { for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) k.at(U1 - .0012, .160 + i * .011, -.055 + j * .011, () => k.box('matte', .001, .005, .005, .0003)); }); /* the vent */ this.k = k.done(); g.add(this.k);
    const t = new Kit(8); t.col(168, 184, 184, () => t.lathe('gloss', [[0, .0], [.118, 0], [.136, .008], [.139, .010], [.137, .0115], [.118, .0050], [.075, .0046], [.073, .0060], [.071, .0046], [0, .0046]], 48)); this.t = t.done(); this.t.position.set(UC, Y0 + .009, ZC); g.add(this.t); this.on = 0; this.relight();
  }
  /** the bulb is on while the door is open or it runs. it comes on top of what the room gives */
  bulb(L, k) { for (const A of L) if (A) A.forEach((v, i) => { const q = (i === 2 ? 1.25 : i === 3 ? .5 : .85) * k; v.x += .52 * q; v.y += .43 * q; v.z += .30 * q; }); }
  relight() { if (!this.k) return; for (const o of [this.f, this.k, this.t]) o.userData.relight(); for (const o of [this.k, this.t]) { for (const v of o.userData.amb) v.multiplyScalar(.45); this.bulb([o.userData.amb], this.on); } const d = this.G.cook?.mw; if (d) this.lit(d); }
  lit(d) { d.kind === 'food' ? d.relight() : d.obj.userData.relight(); this.bulb(d.dish ? [d.amb, d.m.amb, ...d.parts.map((q) => q.g?.userData.amb), d.fork?.userData.amb] : [d.obj.userData.amb], this.on * .9); }
  update(dt) { if (!this.k) return; const p = this.G.props, run = p.mwt > 0, on = run || p.sw.mw.a0 > .03 ? 1 : 0; if (on !== this.on) { this.on = on; this.relight(); } if (run) this.t.rotation.y += dt * .7; }
}
