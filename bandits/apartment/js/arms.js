// Your own hands: the same body mechanics as everyone else, seen from the inside.
import * as THREE from 'three';
import { Actor, damp } from './crowd.js';
import { glassGrip, grip, S } from './grip.js';
import { VESSELS } from './items.js';
const { sin, cos, PI, max, min } = Math, cl = (x, a = 0, b = 1) => min(b, max(a, x)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const TONES = [[255, 236, 222], [255, 255, 255], [214, 176, 144], [164, 118, 88], [112, 76, 58]];
class Me extends Actor {
  pos() { const c = this.cam; if (!c) return super.pos(); const f = V(0, 0, -1).applyQuaternion(c.quaternion), yaw = Math.atan2(f.x, f.z), r = this.P.root; r.rotation.set(0, yaw, 0); const k = -.085 + (this.fwd || 0); r.position.set(c.position.x + sin(yaw) * k, c.position.y - this.eyeH , c.position.z + cos(yaw) * k); r.updateMatrixWorld(true); }
}
export class Arms {
  constructor(G) { this.G = G; const a = this.a = new Me('me', 0, 0, 0, {}); a.eyeH = a.P.h.eye_l.y; a.cam = null; G.add(a.P.root); a.P.root.visible = false; a.rate = 14; a.blink = 1e9; this.on = 0; this.tch = null; this.ext = { l: null, r: null }; a.g.l.w = a.g.r.w = null; this.tone(G.set.tone ?? 1); this.drop('l'); this.drop('r'); }
  tone(i) { const l = (c) => Math.pow(c / 255, 2.2), T = TONES[i] || TONES[1]; for (const m of this.a.P.mesh) for (const t of m.material) if (t.name === 'skin') t.uniforms.uCol.value.set(l(T[0]), l(T[1]), l(T[2])); }
  drop(s) { const q = s === 'l' ? 1 : -1; this.a.reach(s, V(q * .26, this.a.eyeH - .72, .16), 'in', { local: true, r: .03, nolean: 1, rate: 10 }); this.a.g[s].curl = .4; }
  /** the glass you have just set down, until your fingers are off it */
  rel_(P) { const r = P.rel; return r && r.it.v && !r.it.tool && r.it.kind === 'drink' && r.t < .30 ? r.it : null; }
  /** a quick reach toward something you just used */
  touch(p, how = 'point') { this.tch = { p: p.clone(), t: 0, how }; }
  update(dt) {
    const G = this.G, P = G.P, a = this.a, it = P.held, eat = P.eat; a.cam = G.cam; let r = 0, l = 0; const fix = (s, o, g, snap, close, rate) => { a.reach(s, () => ({ at: o.position, q: o.quaternion, g }), 'fix', { nolean: 1, snap, close, rate }); if (s === 'r') r = 1; else l = 1; };
    // a glass sits in the hand. what you eat does too. the hand arrives first, then closes, then lifts
    const gl = it?.v && !it.tool && it.kind === 'drink' ? it : !it && this.rel_(P); if (gl) { const s = 'r', g = glassGrip(a.rig, s, gl.v, VESSELS), near = P.grab >= (P.wait || 0); fix(s, gl.obj, g, gl === it ? near : false, gl === it ? (near ? 1 : .3) : cl(1 - P.rel.t * 5, 0, 1), gl === it ? 19 : 40); }
    if (it?.ing && it.how === 'in') { const h = it.h || .1, R = it.gr; fix('r', it.obj, grip(a.rig, 'r', 'cyl' + it.k, 'wrap', { sd: S.lathe([[R, 0], [R, h * .62]]), y: h * .36, r: R, ty: .008 }), P.grab >= .3, P.grab >= .3 ? 1 : .4, 24); } else if (it && !gl) { const v = it.v, st = it.s?.v === 'martini' || it.s?.v === 'coupe', dart = it.tool === 'dart', hp = v ? v.hold[1] + (st ? .02 : 0) : 0; r = 1; a.reach('r', () => it.obj.localToWorld(it.grip ? V(...it.grip) : V(0, hp, 0)), dart ? 'point' : it.how || (v ? 'in' : 'up'), { r: it.gr || (v ? (st ? .006 : it.tool === 'bottle' ? .036 : v.inn[Math.min(1, v.inn.length - 1)][0] + .004) : .02), nolean: 1, rate: P.grab < 1 ? 16 : 60, fy: 0 }); if (dart) a.g.r.curl = .5; }
    if (eat.o) { const G_ = eat.grips(); for (const s in G_) fix(s, eat.o.obj, G_[s], !!eat.got, eat.got ? 1 : cl(eat.t * 3.2, .1, .9), 15); }
    // a small, low reach from the right side of the view. it stops short of your eyes and never crosses them
    if (this.tch && !r) { const t = this.tch; t.t += dt; r = 1; if (t.t > .62) this.tch = null; if (t.t < .30) { a.reach('r', () => { const c = G.cam, q = c.quaternion, d = t.p.clone().sub(c.position), m = min(.47, max(.30, d.length() - .06)), f = d.normalize(), x = V(1, 0, 0).applyQuaternion(q), y = V(0, 1, 0).applyQuaternion(q); return c.position.clone().addScaledVector(f, m).addScaledVector(x, .085).addScaledVector(y, -.115); }, t.how, { nolean: 1, rate: 13 }); a.g.r.curl = t.how === 'point' ? .85 : .16; a.g.r.idx = t.how === 'point' ? .10 : undefined; } else { this.drop('r'); a.g.r.idx = undefined; } } else a.g.r.idx = undefined;
    // a mini game is using your hands
    for (const s of 'lr') { const e = this.ext[s]; if (!e) continue; if (s === 'r') r = 1; else l = 1; a.reach(s, e.p, e.how, { nolean: 1, rate: 24, ...e.o }); if (e.o.curl !== undefined) a.g[s].curl = e.o.curl; a.g[s].idx = e.o.index; }
    // leaning in: the shoulders go with the hands
    { let far = 0; if (G.lean?.on) for (const s of 'lr') { const e = this.ext[s], q = e ? e.p() : s === 'r' && it ? it.obj.position : null, p = q && (q.at || q); if (p) far = max(far, Math.hypot(p.x - G.cam.position.x, p.z - G.cam.position.z) - .40); } a.fwd = damp(a.fwd || 0, min(.07, far), 9, dt); }
    if (!r) this.drop('r'); if (!l) this.drop('l'); this.on = r || l ? .5 : max(0, this.on - dt); const vis = this.on > 0 && G.playing; if (vis && !a.P.root.visible) { a.pos(); for (const s of 'lr') { a.s[s].t.set((s === 'l' ? 1 : -1) * .26, a.eyeH - .72, .16); } } a.P.root.visible = vis; if (!vis) return; a.gaze = null; a.lean = 0; a.update(dt, G.cam); if ((this.li = (this.li || 0) - dt) < 0) { this.li = .15; a.P.relight(); }
  }
}
