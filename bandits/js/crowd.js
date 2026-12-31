// Bodies that move: two-bone IK, walking, sitting, reaching, sipping, talking. Everything in the model's own space: +x its left, +y up, +z ahead.
import * as THREE from 'three';
import { Person } from './people.js';
import { B, cl, lerp, sm, VESSELS } from './items.js';
import { glassGrip, bend } from './grip.js';
import { floorAt } from './player.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), QN = () => new THREE.Quaternion(), { sin, cos, PI, abs, max, min, sqrt, atan2, hypot, exp, random } = Math, TAU = PI * 2, RAD = PI / 180;
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), aa = (ax, a) => QN().setFromAxisAngle(ax, a);
const perp = (v, d) => v.clone().addScaledVector(d, -v.dot(d)).normalize();
const mA = new THREE.Matrix4(), mB = new THREE.Matrix4();
function basis(d0, b0, d1, b1) { const f = (d, b, m) => { const n = d.clone().cross(b).normalize(), c = n.clone().cross(d); return m.makeBasis(d, c, n); }; f(d0, b0, mA); f(d1, b1, mB); return QN().setFromRotationMatrix(mB.multiply(mA.transpose())); }
export const damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)); const dv = (a, b, k, dt) => a.lerp(b, 1 - exp(-k * dt));
export const angd = (a, b) => { let d = (b - a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
const FN = ['index', 'middle', 'ring', 'pinky'];
class Rig {
  constructor(P) {
    this.P = P; const h = this.h = P.h; this.W = {}; this.X = {}; const dir = (a, b) => h[b].clone().sub(h[a]);
    const limb = (a, b, c) => { const u = dir(a, b), l = dir(b, c), r = { a: u.length(), b: l.length(), n: [a, b, c] }; r.du = u.normalize(); r.dl = l.normalize(); r.bu = perp(r.dl, r.du); r.bl = r.du.clone().cross(r.bu).cross(r.dl).normalize(); return r; };
    this.arm = {}; this.leg = {}; this.hand = {}; for (const s of 'lr') { this.arm[s] = limb('upperarm_' + s, 'lowerarm_' + s, 'hand_' + s); this.leg[s] = limb('thigh_' + s, 'calf_' + s, 'foot_' + s); const f = dir('hand_' + s, 'middle_01_' + s), H = { len: f.length() }; H.f = f.normalize(); H.p = perp(dir('middle_01_' + s, 'middle_03_' + s), H.f); H.ax = H.f.clone().cross(H.p).normalize(); const t = dir('thumb_01_' + s, 'thumb_03_' + s).normalize(); H.tx = t.clone().cross(H.p).normalize(); this.hand[s] = H; }
  }
  fk(n) { const p = this.P.par[n], q = this.P.b[n].quaternion; if (!p) { this.X[n] = this.P.b[n].position.clone(); this.W[n] = q.clone(); } else { this.X[n] = this.h[n].clone().sub(this.h[p]).applyQuaternion(this.W[p]).add(this.X[p]); this.W[n] = this.W[p].clone().multiply(q); } }
  set(n, W) { const p = this.P.par[n]; this.P.b[n].quaternion.copy(this.W[p]).invert().multiply(W); this.fk(n); }
  limb(r, T, pole, endW, tw = 0) {
    const [na, nb, nc] = r.n, S = this.X[na], d = T.clone().sub(S); let L = d.length(); const mx = (r.a + r.b) * .992, mn = abs(r.a - r.b) + .05; if (L > mx) { d.multiplyScalar(mx / L); L = mx; } else if (L < mn) { d.multiplyScalar(mn / max(L, 1e-4)); L = mn; }
    const u = d.clone().normalize(), pv = perp(pole, u), c = cl((r.a * r.a + L * L - r.b * r.b) / (2 * r.a * L), -1, 1), s = sqrt(1 - c * c), ud = u.clone().multiplyScalar(c).addScaledVector(pv, s), ld = d.clone().addScaledVector(ud, -r.a).normalize();
    let bu = ld.clone().addScaledVector(ud, -ld.dot(ud)); if (bu.lengthSq() < 1e-5) bu = pv.clone().negate(); bu.normalize(); const bl = ud.clone().cross(bu).cross(ld).normalize(); this.set(na, basis(r.du, r.bu, ud, bu)); let Wl = basis(r.dl, r.bl, ld, bl);
    if (endW && tw) { const q = Wl.clone().invert().multiply(endW), t = q.x * r.dl.x + q.y * r.dl.y + q.z * r.dl.z; let a = 2 * atan2(t, q.w); if (a > PI) a -= TAU; if (a < -PI) a += TAU; Wl = Wl.multiply(aa(r.dl, cl(a, -2.4, 2.4) * tw)); }
    this.set(nb, Wl); this.fk(nc); if (endW) this.set(nc, endW);
  }
}
const HAND = () => ({ t: V(), palm: V(0, -1, 0), fing: V(0, 0, 1), el: V(0, -1, -1), curl: .25, thumb: .2, w: null });
const FOOT = () => ({ t: V(), p: 0, y: 0 });
const POSE = () => ({ pel: V(), pr: V(), sp: V(), l: HAND(), r: HAND(), fl: FOOT(), fr: FOOT(), look: V() });
// soft shadow under shoes and hips, so nobody floats
let SHG = null, SHM = null, SHF = null;
function shade(w, d, foot) { if (!SHG) { SHG = new THREE.PlaneGeometry(1, 1); SHG.rotateX(-PI / 2); const mk = (k, a) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(0,0,0,${(a * (1 - i / 8) ** k).toFixed(3)})`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, color: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); }; SHM = mk(1.6, .62); SHF = mk(1.1, .78); } const m = new THREE.Mesh(SHG, foot ? SHF : SHM); m.scale.set(w, 1, d); m.renderOrder = 1; return m; }
export class Actor {
  constructor(id, x, y, yaw, o = {}) {
    this.id = id; this.P = new Person(id); this.k = this.P.k; this.x = x; this.y = y; this.z = o.z || 0; this.yaw = yaw; this.o = o; this.g = POSE(); this.s = null; this.rig = new Rig(this.P); this.t = random() * 50; this.speed = 0; this.ph = 0; this.mode = 'stand'; this.held = { l: null, r: null }; this.blink = 1 + random() * 3; this.bl = 0; this.talk = 0; this.smile = o.smile ?? .15; this.sm = 0; this.gaze = null; this.gz = V(0, 1.5, 3); this.rate = 7; this.co = []; this.name = o.name || ''; this.ge = 0; this.lean = 0; this.li = 0; this.hr = 0;
    this.sh = [shade(.62, .52), shade(.17, .33, 1), shade(.17, .33, 1)]; for (const m of this.sh) this.P.root.add(m); this.ws = this.wT = random() < .5 ? 1 : -1; this.wt_ = 3 + random() * 9; this.pose = o.pose || null;
    this.vx = this.vy = 0; this.moving = 0; this.gt = 0; this.pos(); this.stand(); this.s = this.copy(this.g);
  }
  copy(g) { const c = (h) => ({ ...h, t: h.t.clone(), palm: h.palm.clone(), fing: h.fing.clone(), el: h.el.clone() }); return { pel: g.pel.clone(), pr: g.pr.clone(), sp: g.sp.clone(), l: c(g.l), r: c(g.r), fl: { ...g.fl, t: g.fl.t.clone() }, fr: { ...g.fr, t: g.fr.t.clone() }, look: g.look.clone() }; }
  pos() { this.P.root.position.copy(B(this.x, this.y, this.z)); this.P.root.rotation.y = (this.yaw + 90) * RAD; this.P.root.updateMatrixWorld(true); }
  toL(w) { return this.P.root.worldToLocal(w.clone()); }
  run(gen) { this.co = [{ g: gen, wt: 0, wf: null }]; return this; }
  /** do this first, then go back to whatever it was */
  first(gen) { this.co.unshift({ g: gen, wt: 0, wf: null }); return this; }
  // ---- goals -------------------------------------------------------------------------------------------------
  hang(s, d = 0) { const h = this.g[s], q = s === 'l' ? 1 : -1, k = this.k; h.w = null; h.idx = undefined; const on = this.ws > 0 === q > 0; h.t.set(q * ((.212 + (on ? .010 : 0)) * k + (this.o.girth || 0)), this.g.pel.y - (on ? .072 : .056) * k, (on ? .050 : .092) * k + d); h.palm.set(-q, .05, -.38).normalize(); h.fing.set(-q * .16, -1, .34 + d * 1.2).normalize(); h.el.set(q * .55, 0, -1); h.curl = .38; h.thumb = .16; }
  stand() { const g = this.g, k = this.k, h = this.rig.h; this.mode = 'stand'; g.pel.set(0, h.pelvis.y - .012, h.pelvis.z); g.pr.set(0, 0, 0); g.sp.set(.02, 0, 0); g.fl.t.set(.105 * k, h.foot_l.y, 0); g.fr.t.set(-.105 * k, h.foot_r.y, .02); g.fl.p = g.fr.p = 0; g.fl.y = .16; g.fr.y = -.16; this.arms(); return this; }
  /** what the arms do when there is nothing to do */
  arms(kind = this.pose) {
    this.kind = kind || null;    const g = this.g, k = this.k, y = g.pel.y; this.hang('l'); this.hang('r'); const set = (s, t, palm, fing, el, curl) => { const h = g[s], q = s === 'l' ? 1 : -1; h.t.set(t[0] * q * k, y + t[1] * k, t[2] * k); h.palm.set(palm[0] * q, palm[1], palm[2]).normalize(); h.fing.set(fing[0] * q, fing[1], fing[2]).normalize(); h.el.set(el[0] * q, el[1], el[2]); h.curl = curl; };
    if (kind === 'cross') { set('l', [-.085, .235, .205], [-.15, -.35, -1], [-1, .12, -.05], [.9, -.75, .15], .35); set('r', [-.075, .275, .235], [-.15, -.3, -1], [-1, .20, -.25], [.9, -.75, .15], .30); }
    else if (kind === 'pocket') { set('l', [.165, -.075, .085], [-1, 0, -.1], [-.12, -1, .12], [1, .1, -1.1], .45); set('r', [.165, -.075, .085], [-1, 0, -.1], [-.12, -1, .12], [1, .1, -1.1], .45); }
    else if (kind === 'hip') { set('r', [.175, .055, .045], [-.7, -.1, -.7], [-.35, -.55, .7], [1.2, .1, -.55], .35); }
    return this;
  }
  /** seat = seat height above the floor, top = table height, rail = foot rail [z,y] */
  sit(seat, top, o = {}) {
    const g = this.g, k = this.k, h = this.rig.h; this.mode = 'sit'; this.top = top; const fz = o.rail ? o.rail[0] : .40 * k, fy = o.rail ? o.rail[1] : h.foot_l.y; g.pel.set(0, seat + .105 * k, -.02); g.pr.set(-.10, 0, 0); g.sp.set(.16 + (o.lean || 0), 0, 0); g.fl.t.set(.13 * k, fy, fz); g.fr.t.set(-.12 * k, fy, fz + (o.rail ? 0 : -.09)); g.fl.p = g.fr.p = o.rail ? .20 : 0; g.fl.y = .14; g.fr.y = -.14; this.o.reach = o.reach || .40;
    for (const s of 'lr') this.rest(s); return this;
  }
  /** forearm resting on the table edge */
  rest(s, dx = 0, dz = 0) { const h = this.g[s], q = s === 'l' ? 1 : -1; h.w = null; if (this.mode !== 'sit') return this.hang(s); h.t.set(q * (.15 + dx), this.top - this.z + .030, (this.o.reach || .40) - .13 + dz); h.palm.set(-q * .18, -1, .05).normalize(); h.fing.set(-q * .55, -.03, 1).normalize(); h.el.set(q * .8, -.45, -.35); h.curl = .28; h.thumb = .1; }
  /** reach for a point in the scene; palm: 'in' wraps a glass, 'down' lies on it, 'up' carries a plate, 'fwd' pushes */
  reach(s, w, how = 'in', o = {}) { const h = this.g[s]; h.idx = how === 'point' ? .10 : undefined; h.w = { p: w, how, r: o.r ?? .032, ...o }; h.curl = o.curl ?? (how === 'in' ? .52 : how === 'up' ? .18 : how === 'point' ? .82 : .22); h.thumb = o.thumb ?? (how === 'in' ? .5 : .2); h.el.set((s === 'l' ? 1 : -1) * .75, -.75, -.35); }
  aim(s) { // turn a reach into a wrist position
    const h = this.g[s], w = h.w; h.gr = null; if (!w) return;
    if (w.how === 'fix') { const f = w.p(), g = h.gr = f.g, iq = this.P.root.quaternion.clone().invert().multiply(f.q); h.t.copy(this.toL(g.at.clone().applyQuaternion(f.q).add(f.at))); h.fing.copy(g.f).applyQuaternion(iq); h.palm.copy(g.p).applyQuaternion(iq); return; }
    const p = typeof w.p === 'function' ? w.p() : w.p, L = w.local ? p.clone() : this.toL(p), q = s === 'l' ? 1 : -1, len = this.rig.hand[s].len, S = this.rig.X['upperarm_' + s] || V(q * .2, 1.4, 0), d = L.clone().sub(S); d.y = 0; d.normalize(); if (w.tilt) this.tl = w.tilt;
    // a glass: the whole hand is set to it, and turns with it
    const it = w.how === 'in' ? this.held[s]?.it || w.item : null; if (it?.v && !it.tool && it.kind === 'drink') { const g = h.gr = glassGrip(this.rig, s, it.v, VESSELS), F = aa(X, -(this.tn || 0)).multiply(aa(Y, PI + cl(atan2(d.x, max(d.z, .05)), -.9, .9) * .55)); h.t.copy(g.at).setY(g.at.y - it.v.hold[1]).applyQuaternion(F).add(L); h.fing.copy(g.f).applyQuaternion(F); h.palm.copy(g.p).applyQuaternion(F); return; }
    if (w.how === 'in') { const f = d.clone().addScaledVector(V(-q, 0, 0), .42).setY(w.fy ?? 0).normalize(), pm = V(0, 1, 0).cross(f).multiplyScalar(-q).normalize(); if (pm.x * q > 0) pm.negate(); h.fing.copy(f); h.palm.copy(pm); if (w.tilt) { const R = aa(X, w.tilt); h.fing.applyQuaternion(R); h.palm.applyQuaternion(R); } h.t.copy(L).addScaledVector(h.palm, -(w.r + .024)).addScaledVector(h.fing, -len * .95); }
    else if (w.how === 'down') { h.fing.copy(d).setY(-.12).normalize(); h.palm.set(0, -1, .1).normalize(); h.t.copy(L).addScaledVector(h.fing, -len * 1.05).add(V(0, .032, 0)); }
    else if (w.how === 'up') { h.fing.copy(d).addScaledVector(V(-q, 0, 0), .25).setY(.05).normalize(); h.palm.set(0, 1, 0); h.t.copy(L).addScaledVector(h.fing, -len * .9).add(V(0, -.026, 0)); }
    else if (w.how === 'point') { h.fing.copy(L.clone().sub(S).normalize()); h.palm.set(-q * .3, -1, 0).normalize(); h.t.copy(L).addScaledVector(h.fing, -len * 1.7); }
    else { h.fing.copy(d).setY(.25).normalize(); h.palm.copy(d).setY(-.5).normalize(); h.t.copy(L).addScaledVector(h.fing, -len * .8).addScaledVector(h.palm, -.02); }
  }
  hold(s, it, o = {}) { this.held[s] = it ? { it, o } : null; if (it) { it.by = this; } }
  /** carry pose for whatever is in the hand */
  carry(s, how = 'in') { const q = s === 'l' ? 1 : -1, k = this.k, g = this.o.girth || 0; this.reach(s, V(q * (.20 * k + g), (how === 'up' ? 1.13 : 1.10) * k, .36 * k + g), how, { local: true, r: how === 'up' ? .03 : .034 }); }
  say(text, dur) { this.line = { text, t: 0, d: (dur || 1.3 + text.length * .052) * (this.C?.G.rate || 1) }; this.talk = 1; this.onsay && this.onsay(this, text, this.line.d); return this; }
  look(w) { this.gaze = w; return this; }
  // ---- routines (generators; yield seconds or a test) ----------------------------------------------------------
  /** go somewhere: round the furniture, past other people, through doors. to = a named spot, [x, y], or a function giving [x, y] for someone who may move */
  *walk(to, o = {}) {
    const C = this.C, nav = C.nav, dyn = typeof to === 'function', at = () => (dyn ? to() : typeof to === 'string' ? C.N[to] : to), v0 = (o.v || 1.08) * (this.o.pace || 1) * (this.busy ? 1.22 : 1); if (this.seat) yield* this.rise(); const keep = this.gaze; if (!o.keep && !(this.gt > 0)) this.gaze = null;
    if (this.thru) { if (this.thru.user === this) this.thru.user = null; this.thru = null; } let T = at(), P, i, age = 0, slow = 0, tries = 0, close = 0; const plan = () => { T = at(); P = nav.path(this.x, this.y, T[0], T[1], { me: this, staff: this.staff, r: .185 }) || [[this.x, this.y], T]; i = 1; age = 0; if (!this.ghost && nav.clear(this.x, this.y) < .13 && P.length > 2) { this.ghost = 1; this.gh = .7; } }; plan();
    for (let n = 0; n < 9000; n++) {
      const dt = this.dt; age += dt; this.mode = 'walk'; this.moving = 1; if (dyn && age > .45) { const q = at(); if (hypot(q[0] - T[0], q[1] - T[1]) > .3) plan(); }
      const g = P[P.length - 1], left = hypot(g[0] - this.x, g[1] - this.y), tight = left < .7 ? min(.175, max(.03, nav.clear(g[0], g[1]) - .012)) : .175; this.slack = tight + .008; if (i >= P.length - 1 && (left < (o.near || .035) || left < .15 && (close += dt) > .45)) break;
      let [px, py] = P[i], d = hypot(px - this.x, py - this.y); while (i < P.length - 1 && d < .24) { i++; [px, py] = P[i]; d = hypot(px - this.x, py - this.y); }
      // a door on the next stretch of the way?
      if (!this.ghost) { let ax = this.x, ay = this.y, m = 1.15, D = null; for (let k = i; k < P.length && m > 0; k++) { const l = hypot(P[k][0] - ax, P[k][1] - ay) || 1e-4, u = min(1, m / l), bx = ax + (P[k][0] - ax) * u, by = ay + (P[k][1] - ay) * u; D = C.doors.cross(ax, ay, bx, by); if (D) break; m -= l; ax = P[k][0]; ay = P[k][1]; } if (D && (D !== this.thru || !D.wide && D.t === 0)) { yield* this.door(D); plan(); continue; } if (this.thru && this.thru !== D && this.thru.dist(this.x, this.y) > .62) this.through(); else if (this.thru) this.thru.hold = max(this.thru.hold, .35); }
      const ux = (px - this.x) / (d || 1), uy = (py - this.y) / (d || 1), v = v0 * (i >= P.length - 1 ? cl(left / .45, .26, 1) : 1), [wx, wy] = this.ghost ? [ux * v, uy * v] : nav.steer(this, ux * v, uy * v, dt), sp = hypot(wx, wy), wa = atan2(sp > .05 ? wy : uy, sp > .05 ? wx : ux) / RAD, a = angd(this.yaw, wa); this.yaw += a * (1 - exp(-6.5 * dt)); const face = cl(1.15 - abs(a) / 85, .10, 1);
      this.vx = damp(this.vx, wx * face, 9, dt); this.vy = damp(this.vy, wy * face, 9, dt); this.x += this.vx * dt; this.y += this.vy * dt; if (!this.ghost) nav.nudge(this, tight); this.speed = damp(this.speed, hypot(this.vx, this.vy), 10, dt); this.z = damp(this.z, floorAt(this.x, this.y), 11, dt);
      if (this.speed < .16 && left > .15) { slow += dt; if (slow > .9) { slow = 0; tries++; if (tries === 1 || tries === 3) C.excuse(this); if (tries > 5) { this.ghost = 1; this.gh = 1.1; } plan(); } } else slow = max(0, slow - dt * 2); if (this.ghost && this.gh > 0 && (this.gh -= dt) <= 0) { this.ghost = 0; tries = 0; } yield 0;
    }
    this.speed = 0; this.vx = this.vy = 0; this.moving = 0; if (this.thru && this.thru.dist(this.x, this.y) > .45) this.through(); if (o.yaw !== undefined) yield* this.turn(o.yaw); if (!(this.gt > 0)) this.gaze = keep; this.stand0();
  }
  /** clear of the doorway: let it shut, and unlock it if it was the restroom */
  through() { const t = this.thru; this.thru = null; if (!t) return; if (t.user === this) t.user = null; t.hold = min(t.hold, .15); if (t.room && t.lock === this && t.side(this.x, this.y) < 0) t.lock = null; }
  /** wait your turn, push it, let it swing, then go */
  *door(D) {
    const C = this.C, s = D.side(this.x, this.y) > 0 ? 1 : -1, busy = () => (D.user && D.user !== this) || (D.room && D.lock && D.lock !== this), spot = (out, along) => { const u = D.w * along; return [D.h[0] + D.along[0] * u + D.nr[0] * s * out, D.h[1] + D.along[1] * u + D.nr[1] * s * out]; };
    if (busy()) { let w = null; for (const k of [1.75, -.75, 2.6, -1.5]) { const q = spot(1.15, k); if (C.nav.clear(...q) > .2 && !C.nav.people.some((p) => p !== this && hypot(p.x - q[0], p.y - q[1]) < .45)) { w = q; break; } } if (w) yield* this.step(w, .8); yield* this.turn(atan2(D.mid[1] - this.y, D.mid[0] - this.x) / RAD); this.stand0(); this.moving = 0; for (let t = 0; t < 45 && busy(); t += .2) yield .2; }
    D.user = this; if (D.room && s < 0) D.lock = this; const free = !this.held.l || !this.held.r, arc = !D.both && s === D.open;
    if (!D.wide) {
      const q = arc ? D.pull || spot(.98, .55) : spot(D.swing ? .52 : .50, .62); if (D.swing) { D.push(this.x, this.y, .8); yield* this.step(q, 1.0); D.push(this.x, this.y, .8); } else { yield* this.step(q, .95); yield* this.turn(atan2(-D.nr[1] * s, -D.nr[0] * s) / RAD); }
      if (free && !D.swing) { const hd = this.held.r ? 'l' : 'r', grip = () => { const a = D.a, c = cos(a), n = sin(a), r = D.w - .09, X = D.along[0] * r, Yy = D.along[1] * r; return B(D.h[0] + X * c - Yy * n, D.h[1] + X * n + Yy * c, this.z + 1.04); }; this.reach(hd, grip, 'fwd', { rate: 9 }); yield .34; D.push(this.x, this.y, 1.2); yield .34; this.g[hd].w = null; this.hang(hd); } else if (!D.swing) { D.push(this.x, this.y, 1.2); yield .2; }
      for (let t = 0; t < 1.4 && !D.wide; t += this.dt) { D.hold = max(D.hold, .5); yield 0; }
    } D.hold = max(D.hold, .8); this.thru = D;
  }
  /** a few steps in a straight line, for doorways and between tables */
  *step(p, v = .8, o = {}) {
    for (let n = 0; n < 900; n++) { this.mode = 'walk'; const dt = this.dt, dx = p[0] - this.x, dy = p[1] - this.y, d = hypot(dx, dy); if (d < .03) break; const w = v * cl(d / .22, .3, 1), wa = o.yaw ?? atan2(dy, dx) / RAD, a = angd(this.yaw, wa); this.yaw += a * (1 - exp(-7 * dt)); const f = o.yaw === undefined ? cl(1.2 - abs(a) / 90, .12, 1) : 1; this.vx = damp(this.vx, dx / d * w * f, 9, dt); this.vy = damp(this.vy, dy / d * w * f, 9, dt); const m = hypot(this.vx, this.vy) * dt, k = m > d ? d / m : 1; this.x += this.vx * dt * k; this.y += this.vy * dt * k; this.speed = damp(this.speed, hypot(this.vx, this.vy), 10, dt); this.z = damp(this.z, floorAt(this.x, this.y), 11, dt); yield 0; } this.speed = 0; this.vx = this.vy = 0; this.stand1();
  }
  /** take a seat, the way that seat is reached */
  *sitAt(s) {
    const C = this.C; if (s.npc && s.npc !== this || s.by) return false; s.npc = this; const A = C.access(s); this.way = A; yield* this.walk(A.in[0]); this.ghost = 1; for (const p of A.in.slice(1)) yield* this.step(p, .62); yield* this.turn(s.yaw); this.settle(s); this.z0 = this.z; const x0 = this.x, y0 = this.y, z1 = s.kind === 'out' ? -.12 : 0, P = [[x0, y0], ...(A.scoot || []), [s.x, s.y]]; for (let k = 1; k < P.length; k++) { const L = hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]), T = max(.55, L / .75); for (let t = 0; t < 1;) { t = min(1, t + this.dt / T); const e = t * t * (3 - 2 * t); this.x = lerp(P[k - 1][0], P[k][0], e); this.y = lerp(P[k - 1][1], P[k][1], e); this.z = damp(this.z, z1, 8, this.dt); yield 0; } } this.z = z1; this.seat = s; this.ghost = 0; yield .2; return true;
  }
  /** the pose for a seat */
  settle(s) { const z = s.kind === 'out' ? -.12 : 0; this.sit(s.z - z, s.t[2], { rail: s.kind === 'bar' ? [.24, .27] : 0, reach: s.kind === 'bar' ? .43 : .42 }); }
  *rise() {
    const s = this.seat; if (!s) return; const A = this.way || this.C.access(s); for (const q of 'lr') if (!this.held[q]) this.g[q].w = null; this.seat = null; this.ghost = 1; const P = [[s.x, s.y], ...[...(A.scoot || [])].reverse(), A.in[A.in.length - 1]]; for (let k = 1; k < P.length; k++) { if (k === P.length - 1) this.stand1(); const L = hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]), T = max(.6, L / .7); for (let t = 0; t < 1;) { t = min(1, t + this.dt / T); const e = t * t * (3 - 2 * t); this.x = lerp(P[k - 1][0], P[k][0], e); this.y = lerp(P[k - 1][1], P[k][1], e); yield 0; } }
    if (s.npc === this) s.npc = null; for (const p of [...A.in].reverse().slice(1)) yield* this.step(p, .66); this.ghost = 0; this.way = null;
  }
  /** stand up without letting go of anything */
  stand1() { const L = { ...this.g.l }, R = { ...this.g.r }; this.stand(); if (this.held.l) Object.assign(this.g.l, L), this.carry('l', this.held.l.o.how === 'up' ? 'up' : 'in'); if (this.held.r) Object.assign(this.g.r, R), this.carry('r', this.held.r.o.how === 'up' ? 'up' : 'in'); }
  stand0() { const h = [this.g.l.w, this.g.r.w, this.g.l.curl, this.g.r.curl]; const L = { ...this.g.l }, R = { ...this.g.r }; this.stand(); if (h[0]) Object.assign(this.g.l, L); if (h[1]) Object.assign(this.g.r, R); }
  *turn(yaw) { for (let n = 0; n < 200 && abs(angd(this.yaw, yaw)) > 1.5; n++) { const a = angd(this.yaw, yaw); this.yaw += cl(a * (1 - exp(-6 * this.dt)), -260 * this.dt, 260 * this.dt); this.speed = .0; this.shuffle = 1; yield 0; } this.yaw = yaw; }
  *take(s, it, at, o = {}) { this.reach(s, at, o.how || 'in', { ...o, item: it }); yield o.t ?? .55; this.hold(s, it, { how: o.how || 'in', ...o }); it.obj.visible = true; yield .06; }
  *put(s, at, o = {}) { const h = this.held[s]; if (!h) return; const it = h.it, hp = it.v?.hold ? it.v.hold[1] : 0; this.reach(s, at.clone().add(V(0, hp, 0)), h.o.how || 'in', h.o); yield o.t ?? .6; this.held[s] = null; it.by = null; const a = it.obj.position.clone(), r0 = it.obj.rotation.y, T = o.slide ?? max(.18, a.distanceTo(at) / .9); for (let t = 0; t < 1;) { t = min(1, t + this.dt / T); const e = 1 - (1 - t) ** 3; it.obj.position.lerpVectors(a, at, e); it.obj.quaternion.setFromEuler(new THREE.Euler(0, r0, 0)); yield 0; } it.obj.position.copy(at); }
  *sip(s = 'r', n = 1) { // from the hand to the lips and back
    const h = this.held[s]; if (!h) return; const back = { ...this.g[s].w }, v = h.it.v; this.drinking = 1; h.it.side = -PI / 2; if (h.it.flame) h.it.flame.visible = false; const mouth = () => { const H = this.P.b.head, m = (this.P.mouth ? V(...this.P.mouth) : V(0, .045 * this.k, .118 * this.k)).applyMatrix4(H.matrixWorld); return m; };
    for (let i = 0; i < n; i++) { this.reach(s, () => mouth().add(V(0, v.hold[1] - v.lip, 0).applyQuaternion(aa(X, -.35).premultiply(this.P.root.quaternion))), 'in', { ...h.o, tilt: -.35, r: h.o.r }); this.tiltT = .35; yield .75; const lv = 1 - h.it.level / max(h.it.full, .01), T = .55 + lv * .75; this.tiltT = T; this.reach(s, () => mouth().add(V(0, v.hold[1] - v.lip, 0).applyQuaternion(aa(X, -T).premultiply(this.P.root.quaternion))), 'in', { ...h.o, tilt: -T }); yield .35; for (let t = 0; t < .7; t += this.dt) { h.it.sip(this.dt / .7 * (h.it.full / (h.it.s.sips || 9))); yield 0; } }
    this.tiltT = 0; this.g[s].w = back; this.g[s].w.tilt = 0; yield .7; this.drinking = 0; }
  /** a conversation: standing, they turn to you. on a stool they swing round, at a table they twist and look */
  attend(dt) {
    if (this.mode === 'walk') { this.mode = 'stand'; this.vx = this.vy = 0; this.moving = 0; this.stand1(); } this.speed = damp(this.speed, 0, 12, dt); if (this.face === undefined || this.face === null) return;
    if (this.mode === 'sit' && this.seat) { this.w0 ??= this.yaw; const a = angd(this.w0, this.face); if (this.seat.kind === 'bar') { const t = this.w0 + cl(a, -105, 105) * .86, d = angd(this.yaw, t); this.yaw += d * (1 - exp(-3.6 * dt)); if (abs(a) > 30) for (const q of 'lr') if (!this.held[q] && !(this.g[q].w)) this.lap(q); } else this.g.sp.y = cl(a * RAD * .5, -.6, .6); return; }
    const a = angd(this.yaw, this.face); if (abs(a) > 24 || this.tg) { this.tg = abs(a) > 5; this.yaw += cl(a * (1 - exp(-5 * dt)), -220 * dt, 220 * dt); this.shuffle = abs(a) > 14 ? 1 : 0; }
  }
  /** and back to the bar afterwards */
  unturn(dt) { const d = angd(this.yaw, this.w0); this.yaw += d * (1 - exp(-4 * dt)); this.g.sp.y = 0; if (abs(d) < 1.2) { this.yaw = this.w0; this.w0 = undefined; for (const q of 'lr') if (!this.held[q] && !this.g[q].w) this.rest(q); } }
  /** hands on the thighs */
  lap(s) { const h = this.g[s], q = s === 'l' ? 1 : -1, k = this.k; h.w = null; h.idx = undefined; h.t.set(q * .125 * k, this.g.pel.y + .055 * k, .27 * k); h.palm.set(-q * .25, -1, 0).normalize(); h.fing.set(-q * .28, -.12, 1).normalize(); h.el.set(q * 1, -.1, -.7); h.curl = .30; h.thumb = .1; }
  // ---- every frame -----------------------------------------------------------------------------------------------
  update(dt, cam) {
    this.dt = dt; this.t += dt; const t = this.t, g = this.g, k = this.k; this.shuffle = 0;
    if (this.halt && !this.ghost) this.attend(dt); else if (this.w0 !== undefined && this.seat) this.unturn(dt); else if (this.co.length) { const c = this.co[0]; if (c.wt > 0) c.wt -= dt; else if (!c.wf || c.wf()) { c.wf = null; let r; try { r = c.g.next(); } catch (e) { console.error(this.id, e.stack || e); this.co = []; this.C?.again(this); return; } if (r.done) this.co = this.co.filter((q) => q !== c); else if (typeof r.value === 'function') c.wf = r.value; else c.wt = (r.value || 0) - dt; } }
    this.pos(); const s = this.s, h = this.rig.h;
    // walking: feet go round, hips and hands follow
    let bob = 0, sway = 0; const mv = this.mode === 'walk' || this.speed > .03 || this.shuffle;
    if (mv) { const S = (cl(this.speed, .25, 1.6) * .50 * k + .04) * (this.o.step || 1), w = this.shuffle ? 5 : PI * max(this.speed, .3) / S; this.ph += w * dt; for (const [f, q, o] of [['fl', 1, 0], ['fr', -1, PI]]) { const a = ((this.ph + o) % TAU + TAU) % TAU, F = g[f]; let z, y = 0, p = 0; if (a < PI) { const u = a / PI; z = lerp(.5, -.5, u); p = u < .14 ? lerp(-.32, 0, u / .14) : u > .66 ? lerp(0, .62, (u - .66) / .34) : 0; y = u > .66 ? .055 * ((u - .66) / .34) ** 1.4 : 0; } else { const u = (a - PI) / PI; z = lerp(-.5, .5, u * u * (3 - 2 * u)); y = .055 * (1 - u) + .10 * sin(PI * u) * k; p = lerp(.62, -.32, u ** .8); } F.t.set(q * .085 * k, h.foot_l.y + y, z * S * (this.shuffle ? .25 : 1) - .01); F.p = p; F.y = q * .06; }
      bob = (cos(this.ph * 2) * -.016 - .012) * k; sway = sin(this.ph) * .016; g.pel.set(sway, h.pelvis.y + bob, h.pelvis.z); g.pr.set(.03, -sin(this.ph + .4) * .10, sway * 1.2); g.sp.set(.05, sin(this.ph + .4) * .13, -sway * 1.2); for (const [sd, q] of [['l', -1], ['r', 1]]) if (!g[sd].w) this.hang(sd, q * -.17 * cos(this.ph) * cl(this.speed, 0, 1.2)); }
    this.aim('l'); this.aim('r');
    const r = mv ? 26 : this.rate, rh = mv && !g.r.w ? 24 : this.rate; dv(s.pel, g.pel, r, dt); dv(s.pr, g.pr, r, dt); dv(s.sp, g.sp, mv ? 10 : this.rate * .6, dt); for (const f of ['fl', 'fr']) { dv(s[f].t, g[f].t, r, dt); s[f].p = damp(s[f].p, g[f].p, r, dt); s[f].y = damp(s[f].y, g[f].y, r, dt); }
    for (const q of 'lr') { const a = s[q], b = g[q], kr = b.w ? (b.w.rate || 9) : rh; if (b.w?.snap) { a.t.copy(b.t); a.palm.copy(b.palm); a.fing.copy(b.fing); } dv(a.t, b.t, kr, dt); dv(a.palm, b.palm, kr, dt); a.palm.normalize(); dv(a.fing, b.fing, kr, dt); a.fing.normalize(); dv(a.el, b.el, kr, dt); a.curl = damp(a.curl, b.curl, 9, dt); a.thumb = damp(a.thumb, b.thumb, 9, dt); a.ix = damp(a.ix ?? a.curl, b.idx ?? b.curl * .92, 9, dt); }
    // body
    const R = this.rig, b = this.P.b, br = sin(t * 1.5) * .008; b.pelvis.position.copy(s.pel); const st = !mv && this.mode === 'stand' ? 1 : 0; if (st && (this.wt_ -= dt) < 0) { this.wt_ = 5 + random() * 11; this.wT = -this.wT; if (!g.l.w && !g.r.w) this.arms(); } this.ws = damp(this.ws, this.wT, 1.5, dt); this.wk = damp(this.wk || 0, st, 4, dt); const ws = this.ws * this.wk;
    b.pelvis.position.x += sin(t * .43) * (this.mode === 'sit' ? .004 : mv ? 0 : .006) + ws * .034 * k; b.pelvis.position.y -= abs(ws) * .010 * k; b.pelvis.quaternion.setFromEuler(new THREE.Euler(s.pr.x + abs(ws) * .02, s.pr.y + ws * .05, s.pr.z + ws * .075, 'YXZ')); const ge = this.ge = damp(this.ge, this.talk > 0 ? 1 : 0, 4, dt), nod = ge * (sin(t * 5.3) * .025 + sin(t * 2.1) * .03);
    // reaching far leans the whole back, once the arm is nearly straight
    let ex = 0; for (const q of 'lr') if (g[q].w && !g[q].w.nolean) { const S0 = R.X['upperarm_' + q]; if (S0) { const L = (R.arm[q].a + R.arm[q].b) * .93, y = S0.y - s[q].t.y; ex = max(ex, hypot(s[q].t.x - S0.x, s[q].t.z - S0.z) - Math.sqrt(max(L * L - y * y, L * L * .16)), y - L); } } this.lean = damp(this.lean, cl(this.lean + ex * 1.8, 0, .80), 6, dt); if (ex <= 0) this.lean = damp(this.lean, 0, 1.6, dt);
    const L = s.sp.x + abs(ws) * .045 + this.lean + br + nod * .4 - (this.tw || 0); b.spine_01.quaternion.setFromEuler(new THREE.Euler(L * .36, s.sp.y * .3, s.sp.z * .3 - ws * .055, 'YXZ')); b.spine_02.quaternion.setFromEuler(new THREE.Euler(L * .32, s.sp.y * .3, s.sp.z * .3 - ws * .05, 'YXZ')); b.spine_03.quaternion.setFromEuler(new THREE.Euler(L * .32 + br, s.sp.y * .4, s.sp.z * .4 + ws * .02, 'YXZ')); for (const n of ['pelvis', 'spine_01', 'spine_02', 'spine_03']) R.fk(n);
    // head and eyes
    let ty = sin(t * .31) * .22 + sin(t * .83) * .08, tp = .04 + sin(t * .5) * .05; const HP = h.head.clone().sub(h.spine_03).applyQuaternion(R.W.spine_03).add(R.X.spine_03); HP.y += this.P.eye ? this.P.eye[1] : .06; const gw = typeof this.gaze === 'function' ? this.gaze() : this.gaze;
    if (gw) { const d = this.toL(gw).sub(HP), fy = 2 * atan2(R.W.spine_03.y, R.W.spine_03.w); ty = atan2(d.x, d.z) - fy; if (ty > PI) ty -= TAU; if (ty < -PI) ty += TAU; tp = -atan2(d.y, hypot(d.x, d.z)); } const hy = cl(ty, -1.25, 1.25), hp = cl(tp, -.55, .75); s.look.x = damp(s.look.x, hy, 5, dt); s.look.y = damp(s.look.y, hp, 5, dt); const tl = this.tlt = damp(this.tlt || 0, (this.tiltT || 0) > .4 ? .16 + (this.tiltT - .5) * .28 : 0, 5, dt);
    const ny = s.look.x, np = s.look.y - L * .85 + nod - tl + (this.laugh || 0) * -.16; b.neck_01.quaternion.setFromEuler(new THREE.Euler(np * .45, ny * .42, 0, 'YXZ')); b.head.quaternion.setFromEuler(new THREE.Euler(np * .55, ny * .58, ge * sin(t * 1.7) * .05 + sin(t * .37) * .03, 'YXZ')); R.fk('neck_01'); R.fk('head'); const ey = cl(ty - ny, -.5, .5) + (gw ? 0 : sin(t * .9) * .05), ep = cl(tp - s.look.y, -.3, .3); b.eye_l.quaternion.setFromEuler(new THREE.Euler(ep, ey, 0, 'YXZ')); b.eye_r.quaternion.copy(b.eye_l.quaternion);
    // arms
    for (const q of 'lr') { const a = s[q], H = R.hand[q], qs = q === 'l' ? 1 : -1; const up = cl((a.t.y - R.X.spine_03.y - .30 * k) * 1.1, 0, .5), fw = cl(a.t.z * .35, -.1, .28); b['clavicle_' + q].quaternion.setFromEuler(new THREE.Euler(0, -qs * fw, qs * up * .8, 'YXZ')); R.fk('clavicle_' + q); R.fk('upperarm_' + q); const T = a.t.clone(); let pl = a.palm, fi = a.fing; if (ge > .05 && !g[q].w && !(this.kind && this.mode !== 'sit')) { const n = qs * 1.3, gk = (this.gk ??= .55 + random() * .45) * (q === 'r' ? 1 : .38); T.y += ge * gk * (.030 + .05 * max(0, sin(t * 2.7 + n)) * (this.mode === 'sit' ? 1 : 1.5)); T.x += ge * gk * .03 * sin(t * 1.9 + n); T.z += ge * gk * .03 * (1 + sin(t * 2.3 + n * 2)); if (this.mode !== 'sit') { T.y += ge * .17 * k * gk; T.z += ge * .13 * gk; } fi = fi.clone().lerp(V(-qs * .35, .10, 1).normalize(), ge * .62 * gk).normalize(); pl = perp(pl.clone().lerp(V(-qs * .85, .30, .1), ge * .5 * gk), fi); } else pl = perp(pl, fi); R.limb(R.arm[q], T, a.el, basis(H.f, H.p, fi, pl), .62); const c = a.curl; for (const f of FN) { const e = f === 'index' ? a.ix ?? c * .92 : c * (f === 'pinky' ? 1.08 : 1); [.95, 1.25, .8].forEach((m, i) => b[`${f}_0${i + 1}_${q}`].quaternion.setFromAxisAngle(H.ax, (e - .12) * m)); } [.35, .5, .6].forEach((m, i) => b[`thumb_0${i + 1}_${q}`].quaternion.setFromAxisAngle(H.tx, a.thumb * m)); const gr = g[q].gr; if (gr) a.lg = gr; a.gk = damp(a.gk || 0, gr ? g[q].w?.close ?? (this.held[q] ? 1 : .3) : 0, 11, dt); if (g[q].w?.snap) a.gk = g[q].w.close ?? 1; if (a.lg && a.gk > .01) bend(R, q, a.lg, a.gk); }
    // legs
    for (const q of 'lr') { const f = s['f' + q], qs = q === 'l' ? 1 : -1, free = max(0, -ws * qs), T = f.t.clone(); T.x += free * qs * .035; T.z += free * .085 - max(0, ws * qs) * .015; R.fk('thigh_' + q); R.limb(R.leg[q], T, V(qs * ((this.mode === 'sit' ? .12 : .06) + free * .22), this.mode === 'sit' ? .7 : 0, 1), aa(Y, f.y + free * qs * .30).multiply(aa(X, f.p))); const m = this.sh[q === 'l' ? 1 : 2]; m.position.set(T.x, .0035, T.z + .06 * k); m.rotation.y = f.y + free * qs * .3; m.visible = f.t.y - h.foot_l.y < .10; }
    if (b.apron_l) { // a long apron rides on whichever knee is in front, and never follows one that goes back
      const pt = (q) => { const T = R.X['thigh_' + q], C = R.X['calf_' + q]; return atan2(C.z - T.z, T.y - C.y) - (this.a0 ||= {})[q]; }; if (!this.a0) this.a0 = Object.fromEntries(['l', 'r'].map((q) => { const T = h['thigh_' + q], C = h['calf_' + q]; return [q, atan2(C.z - T.z, T.y - C.y)]; })); const al = pt('l'), ar = pt('r'), m = max(al, ar, 0); for (const [q, v] of [['l', al], ['r', ar]]) { R.fk('apron_' + q); R.set('apron_' + q, aa(X, -(max(v, m * .72) + .06 * min(1, m * 5))).multiply(R.W.pelvis)); }
    }
    this.sh[0].position.set(b.pelvis.position.x, .003, this.mode === 'sit' ? .16 : .03); this.sh[0].scale.set(this.mode === 'sit' ? .85 : .66, 1, this.mode === 'sit' ? .95 : .56);
    this.P.root.updateMatrixWorld(true);
    // face
    this.blink -= dt; if (this.blink < 0) { this.bl = .16; this.blink = 1.6 + random() * 4; } this.bl = max(0, this.bl - dt); if (this.line) { this.line.t += dt; if (this.line.t > this.line.d) { this.line = null; this.talk = 0; } } const op = this.talk > 0 && !this.drinking ? cl(.10 + .42 * abs(sin(t * 9.1) * sin(t * 5.7 + 1)) + .2 * max(0, sin(t * 13.7)), 0, .7)  : this.laugh ? .5 * this.laugh : this.chew > 0 ? .05 + .13 * abs(sin(t * 6.2)) : 0; if (this.chew > 0) this.chew -= dt; this.mo = damp(this.mo || 0, op, 22, dt); this.sm = damp(this.sm, max(this.smile, (this.laugh || 0) * .9), 5, dt); if (this.laugh > 0) this.laugh = max(0, this.laugh - dt * .5); this.P.face(this.bl > 0 ? sin(this.bl / .16 * PI) : 0, this.mo, this.sm, this.brow || 0);
    // things in the hands
    for (const q of 'lr') { const H = this.held[q]; if (!H) continue; const it = H.it, hw = V(), hq = QN(); b['hand_' + q].getWorldPosition(hw); b['hand_' + q].getWorldQuaternion(hq); const hd = R.hand[q], pm = hd.p.clone().applyQuaternion(hq), fi = hd.f.clone().applyQuaternion(hq), how = H.o.how || 'in'; this.tn = damp(this.tn || 0, this.tiltT || 0, 7, dt); const o = it.obj;
      if (how === 'in' && g[q].gr && it.v && !it.tool) { const gr = g[q].gr, F = hq.clone().multiply(gr.q.clone().invert()); const hp = V(...it.v.hold), gp = hw.clone().add(hp.clone().sub(gr.at).applyQuaternion(F)), u = V(0, 1, 0).applyQuaternion(F), w = V(0, 1, 0).applyQuaternion(aa(X, -this.tn)).applyQuaternion(this.P.root.quaternion); F.premultiply(QN().setFromUnitVectors(u, w)); /* a full glass stays level however the wrist gets there */ o.position.copy(gp).sub(hp.applyQuaternion(F)); o.quaternion.copy(F).multiply(aa(Y, -PI)); }
      else if (how === 'in') { hw.addScaledVector(pm, (H.o.r ?? .032) + .020).addScaledVector(fi, hd.len * .95); const tilt = H.tilt ?? this.tn; o.quaternion.copy(this.P.root.quaternion).multiply(aa(X, -tilt)); if (H.o.rz) o.quaternion.multiply(aa(Z, H.o.rz)); if (H.o.ry) o.quaternion.multiply(aa(Y, H.o.ry)); const hp = it.v?.hold || H.o.hold || [0, .05, 0]; o.position.copy(hw).sub(V(...hp).applyQuaternion(o.quaternion)); }
      else if (how === 'up') { hw.addScaledVector(pm, .026).addScaledVector(fi, hd.len * 1.0); o.position.copy(hw); o.quaternion.copy(this.P.root.quaternion); } else { hw.addScaledVector(pm, .018).addScaledVector(fi, hd.len * 1.1); o.position.copy(hw); if (how === 'down') o.quaternion.copy(this.P.root.quaternion); } }
    if (this.li-- <= 0) { this.P.relight(); this.li = mv ? 2 : 12; }
  }
}
