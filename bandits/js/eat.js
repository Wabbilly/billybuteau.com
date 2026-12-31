// Eating with your hands: reach, lift, bite, and keep hold of it until it is gone or you put it back.
import * as THREE from 'three';
import { lerp, sm, Kit } from './items.js';
import { grip, S } from './grip.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), { sin, cos, PI, max, min, random } = Math, X = V(1, 0, 0), Y = V(0, 1, 0), E = (x, y, z) => Q().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
const YAW = { bun: 0, fork: -.62, set: -.60, pile: -.62 }, PIT = { bun: .10, fork: -.18, set: -.35, pile: -.45 };
const REST = { bun: [0, -.235, -.335], fork: [.085, -.215, -.33], set: [.055, -.195, -.33], pile: [.050, -.190, -.33] };
/** the far end of a piece, and how wide it is */
const o_tip = (n) => { if (n.tip === undefined) n.tip = n.len ? n.len[1] : 0; n.wid ??= .008; };
export class Eat {
  constructor(P) { this.P = P; this.G = P.G; this.o = null; this.st = null; this.t = 0; this.wm = 0; this.wp = 1; this.bits = []; }
  get busy() { return this.st && this.st !== 'hold'; }
  /** where on the plate you are looking */
  aim(f) { const c = this.G.cam, d = V(0, 0, -1).applyQuaternion(c.quaternion), y = f.obj.position.y + .02, t = d.y < -.02 ? (y - c.position.y) / d.y : 9; if (t > 3) return f.order[f.i]; const p = f.obj.worldToLocal(c.position.clone().addScaledVector(d, t)); return f.near(p.x, p.z); }
  label(f) { const o = this.o; if (f.empty && !o) return null; const j = this.aim(f); if (o && o.food === f && (o.j === j || o.k > 0 && !o.two)) return this.word(); return f.i === 0 && !o && f.parts.length < 2 ? `Eat the ${f.name.toLowerCase().replace('bandits', 'Bandits').replace('caesar', 'Caesar').replace('french', 'French').replace('bedford', 'Bedford')}` : f.verb(j); }
  word() { const o = this.o; return o.way === 'fork' ? 'Another forkful' : o.k ? 'Another bite' : 'Take a bite'; }
  /** E on a plate, or E with something in your hand */
  go(f) {
    if (this.busy || this.P.chew > .55) return; const o = this.o; if (!f && o) return this.set('mouth'); if (!f) return; if (o && o.food === f) { const j = f.empty ? o.j : this.aim(f); if (o.j === j || o.k > 0 && !o.two) { this.set('mouth'); return; } this.drop(true); } else if (o) this.drop(true); if (f.empty && !Object.keys(f.cur || {}).length) return;
    const j = this.aim(f), n = f.piece(j); if (!n) return; if (n.two && this.P.held) this.P.put(true); this.o = n; this.s = this.P.held ? 'l' : 'r'; this.got = 0; this.wd = 0; this.dd = 0; o_tip(n); this.wm = 0; this.wp = 1; this.G.add(n.obj); n.obj.visible = n.way === 'bun' ? false : n.way === 'fork'; if (n.way === 'fork') n.obj.visible = false; this.set('get'); this.pose(0);
  }
  set(s) { this.st = s; this.t = 0; this.a = [this.wm, this.wp]; }
  /** put it back where it came from */
  back() { if (!this.o || this.busy) return !!this.o; this.set('back'); return true; }
  drop(now) { const o = this.o; if (!o) return; this.o = null; this.st = null; this.G.rem(o.obj); if (o.leafs) o.leafs.visible = false; if (this.got && o.k < o.n) o.lay(); if (now) this.G.snd.play('plate', o.food.obj.position, .25); }
  grips() { const o = this.o; if (!o) return {}; const R = this.G.arms.a.rig, g = (s) => o.hold(R, s, grip, S); return o.two ? { l: g('l'), r: g('r') } : { [this.s]: g(this.s) }; }
  /** the thing between the plate, your hands at rest, and your mouth */
  pose(dt) {
    const o = this.o, c = this.G.cam, f = o.food, m = this.s === 'l' ? -1 : 1, e = new THREE.Euler().setFromQuaternion(c.quaternion, 'YXZ'), up = E(e.x * .45, e.y, 0), R = REST[o.way] || REST.pile, bz = this.P.go > .1 ? sin(this.P.ph * 2) * .005 : 0;
    const sway = sin(this.G.t * 1.1) * .002, rp = V(R[0] * m, R[1] + bz + sway, R[2]).applyQuaternion(up).add(c.position), rq = up.clone().multiply(E(PIT[o.way], m * YAW[o.way], 0));
    const lip = o.lips(), mq = c.quaternion.clone().multiply(E(o.way === 'bun' ? .34 : o.way === 'fork' ? -.30 : -.42, o.way === 'bun' ? 0 : -m * (o.way === 'fork' ? .55 : .70), 0)), dep = o.way === 'bun' ? .012 : .0, mp = V(0, -.070, -.050 + dep).applyQuaternion(c.quaternion).add(c.position).sub(lip.clone().applyQuaternion(mq));
    let pp, pq; if (o.way === 'fork') { const s = f.obj.localToWorld(o.stab()); s.y = f.obj.position.y + .030; pp = s; pq = E(-.95, e.y + PI + m * .35, 0).multiply(E(0, 0, 0)); } else { pp = f.obj.localToWorld(o.c.clone()); pq = f.obj.quaternion.clone().multiply(o.q0); }
    if (this.wd > 0 && f.pot) { const w = this.wd, d = f.obj.localToWorld(V(f.pot.x, f.pot.y - .004, f.pot.z)), dq = E(.62, e.y - m * .7, 0), dp = d.sub(V(0, 0, o.tip || 0).applyQuaternion(dq)); pp.lerp(dp, w); pp.y += sin(w * PI) * .03; pq.slerp(dq, w); }
    const p = rp.lerp(mp, this.wm), q = rq.slerp(mq, this.wm); p.lerp(pp, this.wp); q.slerp(pq, this.wp); p.y += sin(this.wp * PI) * .025; o.obj.position.copy(p); o.obj.quaternion.copy(q); o.obj.updateMatrixWorld(true); return p;
  }
  update(dt) {
    this.fall(dt); const o = this.o; if (!o) return; const P = this.P, G = this.G, f = o.food; this.t += dt; const t = this.t, [m0, p0] = this.a || [0, 1]; if (!f.obj.parent || P.tw < 1 && P.up || f.obj.position.distanceTo(G.cam.position) > 2.6) return this.drop();
    if (this.st === 'get') { // the hand goes out, closes, and brings it up
      const T = o.way === 'fork' ? .26 : .30; if (t > T && !this.got) { this.got = 1; o.lift(); o.obj.visible = true; G.snd.play(o.way === 'fork' ? 'clink' : 'lift', f.obj.position, .35); } if (o.way === 'fork' ? t > T + .04 : t > T + .05) this.set(o.way === 'fork' ? 'stab' : o.way === 'pile' && f.pot && f.pot.n < 24 && (this.dn = (this.dn || 0) + 1) % 3 !== 2 && !o.k ? 'dip' : 'mouth');
    } else if (this.st === 'dip') { // through the sauce first
      const k = sm(0, .30, t); this.wd = k; if (t > .30 && !this.dd) { this.dd = 1; f.dip(); G.snd.play('soft', f.obj.position, .3); this.blob(o, f); } if (t > .52) { this.dd = 0; this.set('mouth'); }
    } else if (this.st === 'stab') { const k = sm(0, .30, t); this.wm = lerp(m0, 0, k); this.wp = lerp(p0, 1, k); if (t > .36) { o.leafs.visible = true; G.snd.play('snap', f.obj.position, .22); this.set('mouth'); this.speared = 1; } }
    else if (this.st === 'mouth') {
      this.wd = max(0, (this.wd || 0) - dt * 4.5);
      if (o.way === 'fork' && !this.speared) return this.set('stab'); const T = p0 > .5 ? .46 : .26, k = sm(0, T, t); this.wp = lerp(p0, 0, sm(0, T * .8, t)); this.wm = lerp(m0, 1, k); if (t > T + .05) this.chomp();
    } else if (this.st === 'bite') { this.wm = 1; if (t > .16) this.set('down'); }
    else if (this.st === 'down') { this.wm = lerp(m0, 0, sm(0, .34, t)); if (t > .36) this.set('hold'); }
    else if (this.st === 'back') { const k = sm(0, .36, t); this.wm = 0; this.wp = lerp(p0, 1, k); if (t > .38) { G.snd.play(o.way === 'fork' ? 'clink' : 'set', f.obj.position, .4); return this.drop(); } }
    if (!this.o) return; this.pose(dt); if ((this.lt = (this.lt || 0) - dt) < 0) { this.lt = .12; o.relight?.(); f.relight(); }
  }
  /** a coat of it on the end */
  blob(o, f) { const c = f.sauce(), K = new Kit(5), z = o.tip; K.col(...c, () => K.at(0, 0, z - .004, () => K.blob('wet', min(.011, o.wid * .8 + .003), .0062, .0085, { n: 9, bump: (d) => 1 + .16 * sin(d[0] * 6 + d[1] * 4) + .10 * sin(d[2] * 9) }))); o.dab = K.done(); o.obj.add(o.dab); o.dab.updateMatrixWorld(true); o.dab.userData.relight(); }
  chomp() {
    const o = this.o, G = this.G, f = o.food, at = o.obj.localToWorld(o.lips()); if (o.leafs) o.leafs.visible = false; if (o.dab) { o.obj.remove(o.dab); o.dab = null; } this.speared = 0; const r = o.bite(); G.snd.play(o.sound, null, 1); this.P.chew = o.way === 'bun' ? 1.5 : 1.15; if (r) G.ate(f, r); if (o.way !== 'fork' && o.name !== 'eggs') this.crumb(at, f, o.way === 'bun' ? 6 : 3); if (o.k >= o.n) { this.o = null; this.st = null; G.rem(o.obj); if (o.way === 'fork') o.lay(); } else this.set('bite');
  }
  /** a few crumbs come down onto the plate */
  crumb(p, f, n) { const G = this.G, C = { pickles: [150, 160, 70] }[this.o.name] || [212, 150, 80]; this.cm ||= new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: false }); const a = f.amb[2], l = (a.x + a.y + a.z) / 3 * .8 + .02; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(this.cg ||= new THREE.TetrahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color((C[0] / 255) ** 2.2 * l, (C[1] / 255) ** 2.2 * l, (C[2] / 255) ** 2.2 * l) })); m.scale.setScalar(.0008 + random() * .0013); m.position.copy(p).add(V((random() - .5) * .02, -.012, (random() - .5) * .01)); m.rotation.set(random() * 6, random() * 6, 0); G.add(m); this.bits.push({ m, v: V((random() - .5) * .25, .05 + random() * .15, (random() - .5) * .25), y: f.obj.position.y + .004, t: 0 }); } while (this.bits.length > 40) { G.rem(this.bits.shift().m); } }
  fall(dt) { for (const b of this.bits) { b.t += dt; if (b.m.position.y > b.y) { b.v.y -= 9.8 * dt; b.m.position.addScaledVector(b.v, dt); if (b.m.position.y < b.y) b.m.position.y = b.y; } } if (this.bits.length && this.bits[0].t > 14) this.G.rem(this.bits.shift().m); }
}
