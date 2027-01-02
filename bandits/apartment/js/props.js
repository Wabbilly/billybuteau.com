// What opens, switches, spins and plays: doors, lamps, blinds, the fan, the record player, the big screen, the clocks.
import * as THREE from 'three';
import * as W from './world.js';
import { B, Kit, cl, lerp, sm } from './items.js';
import { damp } from './crowd.js';
import { Doors } from './doors.js';
import { RECORDS } from './sound.js';
import { Feed, SMALL } from './feed.js';
import { Cook } from './cook.js';
import { Back } from './back.js';
const { sin, cos, PI, min, max, abs, hypot, exp, random, floor, atan2 } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0);
/** anything hinged: node, axis, how far. s = the sounds it makes */
class Swing {
  constructor(G, n, ax, to, o = {}) { this.G = G; this.n = G.W.nodes[n]; this.ax = ax; this.to = to; this.o = o; this.a0 = 0; this.t = 0; this.v = 0; const g = this.n.geometry; if (!g.boundingBox) g.computeBoundingBox(); this.c = g.boundingBox.getCenter(V()); this.w = V(); }
  /** the middle of the leaf, wherever it is now */
  at() { return this.n.localToWorld(this.w.copy(this.c)); }
  toggle() { this.t = this.t ? 0 : 1; const s = this.o.s || ['cup', 'cupshut']; if (this.t) this.G.snd.play(s[0], this.at()); this.shutting = !this.t; }
  update(dt) { const k = this.o.k || 60, c = this.o.c || 13; if (abs(this.t - this.a0) < 1e-4 && abs(this.v) < 1e-3) return false; this.v += ((this.t - this.a0) * k - this.v * c) * dt; this.a0 += this.v * dt; if (this.a0 < 0) { this.a0 = 0; this.v *= -.15; } if (this.shutting && this.a0 < .03) { this.shutting = false; this.G.snd.play((this.o.s || ['cup', 'cupshut'])[1], this.at()); } this.n.rotation[this.ax] = this.a0 * this.to; if (abs(this.t - this.a0) < .004 && abs(this.v) < .02) { this.a0 = this.t; this.v = 0; this.n.rotation[this.ax] = this.a0 * this.to; this.n.updateMatrixWorld(true); this.n.userData.relight(); } return true; }
}
/** a record in its sleeve */
class Sleeve {
  constructor(G, i) { this.G = G; this.kind = 'tool'; this.tool = 'lp'; this.level = 0; this.hold = [.10, -.13, -.54]; this.grip = [.045, -.150, .012]; this.tiltx = -.10; this.face = -.12; this.obj = new THREE.Group(); this.set(i); }
  set(i) { this.i = i; const r = this.r = RECORDS[i], K = new Kit(4), h = .1555, q = this.G.W.D.rects.labels[r.lp]; K.col(...r.c.map((v) => v * .9), () => K.box('matte', h * 2, h * 2, .0036, .0010)); const f = (z, n) => K.push('lp', [[-h, -h, z], [h, -h, z], [h, h, z], [-h, h, z]].map((p) => (n > 0 ? p : [-p[0], p[1], p[2]])), Array(4).fill([0, 0, n]), [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]], [0, 1, 2, 0, 2, 3]); f(.0022, 1); f(-.0022, -1); K.col(24, 24, 26, () => K.at(h - .006, 0, 0, { rz: PI / 2 }, () => K.box('gloss', .29, .010, .0016, .0004))); const g = K.done(); if (this.g) this.obj.remove(this.g); this.g = g; this.obj.add(g); this.obj.userData = { item: this, relight: () => g.userData.relight() }; g.userData.relight(); this.name = `${r.name}, ${r.by}`; }
  label2() { return `Pick up ${this.r.name}`; } update() { } sip() { return 0; }
}
export class Props {
  constructor(G) {
    this.G = G; const N = this.N = G.W.nodes, S = this.S = G.W.D.spots, D = G.W.D; this.doors = new Doors(G); const bd = this.doors.bed; bd.a = bd.t = 1.19; this.open = 1; this.things = []; this.dirty = 0;
    const seal = { s: ['seal', 'sealshut'], k: 34, c: 9.5 }, ov = { s: ['ovendoor', 'cupshut'], k: 30, c: 9 };
    this.sw = { up0: new Swing(G, 'up0', 'y', -1.85), up1: new Swing(G, 'up1', 'y', 1.85), up2: new Swing(G, 'up2', 'y', -1.85), up3: new Swing(G, 'up3', 'y', 1.85), lo0: new Swing(G, 'lo0', 'y', -1.7), lo1: new Swing(G, 'lo1', 'y', -1.7), lo2: new Swing(G, 'lo2', 'y', 1.7), dw: new Swing(G, 'dw', 'x', -1.46, ov), oven: new Swing(G, 'oven', 'z', -1.42, ov), fg: new Swing(G, 'fg', 'y', 1.75, seal), fz: new Swing(G, 'fz', 'y', 1.75, seal), mw: new Swing(G, 'mw', 'y', -1.7, { k: 70, c: 14 }), lid: new Swing(G, 'lid', 'x', 1.72, { k: 26, c: 9 }) };
    // lamps: on or off, and how bright they are at this moment
    G.lamp = { fan: 1, pine: 1, amber: 1, floor: 1, table: 1, ceil: 1, bedN: 1, bedD: 1, tv: 0 }; this.lv = { ...G.lamp }; this.spin = 0; this.fanOn = 1; this.blinds = [0, 1].map((i) => ({ i, L: S['blind' + i][3], t: S['blind' + i][3], n: N['blind' + i], b: N['blindbar' + i], stops: i ? [.42, 1.20, .12] : [1.33, .66, .14], k: 0 })); for (const b of this.blinds) this.hang(b);
    this.clocks(); this.player(); this.feed = new Feed(G); this.telly(); this.list(); this.back = new Back(G, this, Swing);
  }
  hang(b) { b.n.scale.y = b.L; b.b.position.y = b.b.userData.home.y - b.L; b.n.updateMatrixWorld(true); b.b.updateMatrixWorld(true); }
  /** how much of each window is open: 0..1 */
  get panes() { return [cl(1 - this.blinds[0].L / 1.38), cl(1 - this.blinds[1].L / 1.86)]; }
  // ---- clocks run on your time -------------------------------------------------------------------------------------------
  clocks() {
    const S = this.S, mk = (p, ry, r, w = .004) => { const g = new THREE.Group(); g.position.copy(p); g.rotation.y = ry; const hand = (l, w, z) => { const K = new Kit(2); K.col(20, 18, 18, () => K.at(0, l * .42, z, () => K.box('gloss', w, l * 1.16, .0012, .0003))); const o = K.done(); g.add(o); o.userData.relight(); return o; }; const h = hand(r * .52, w * 1.5, .002), m = hand(r * .80, w, .004); this.G.add(g); return { h, m }; };
    this.ck = [mk(B(...S.clock0), PI, .088, .0040), mk(B(...S.clock1).add(V(.002, 0, 0)), PI / 2, .078, .0036), mk(B(...S.clock2).add(V(0, 0, .002)), 0, .034, .0018)]; this.tm = -1;
  }
  time() { const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60, h = d.getHours() % 12 + m / 60; for (const c of this.ck) { c.h.rotation.z = -h / 12 * 2 * PI; c.m.rotation.z = -m / 60 * 2 * PI; } }
  // ---- records --------------------------------------------------------------------------------------------------------------
  player() { this.rec = -1; this.play = 0; this.arm = 0; this.rv = 0; this.ra = 0; this.moved = 0; this.set_ = ['case', 'platter', 'arm', 'lid'].map((k) => this.N[k]); this.disc = new THREE.Group(); const p = this.N.platter; this.disc.position.copy(p.position).add(V(0, .0125, 0)); this.disc.visible = false; this.G.add(this.disc); this.lampFrom = this.N.lampa.position.clone(); this.slide = B(...this.S.caseto).sub(B(...this.S.case)); }
  press(i) { const r = RECORDS[i], K = new Kit(7), A = []; for (let k = 0; k <= 26; k++) { const q = .150 - (.150 - .054) * k / 26; A.push([q, .0016 + (k % 9 === 0 ? -.0003 : k % 2 ? .0002 : 0)]); } K.col(17, 17, 19, () => K.lathe('gloss', [[.150, 0], [.1505, .0010], ...A, [.052, .0014]], 72)); K.col(...r.c, () => K.lathe('matte', [[.052, .0016], [.0065, .0016], [.004, .0016]], 40)); K.col(238, 230, 208, () => { K.at(0, .0019, .030, () => K.box('matte', .046, .0004, .0045, .0001)); K.at(0, .0019, .038, () => K.box('matte', .030, .0004, .0032, .0001)); K.at(0, .0019, -.034, () => K.box('matte', .036, .0004, .0060, .0001)); }); const g = K.done(); this.disc.clear(); this.disc.add(g); g.userData.relight(); this.disc.userData.g = g; }
  needle(on) { const G = this.G; this.play = on ? 1 : 0; G.snd.want = !!on; G.snd.play(on ? 'needle' : 'lift', this.N.platter.position); if (on) { this.t0 = G.t; G.snd.playTrack(this.rec); const r = RECORDS[this.rec]; G.ui.note(`${r.name}. ${r.by}.`); if (r.id === 'holly' && !G.set.xmas) setTimeout(() => G.ui.note('Carols, with nothing up. Your call.'), 3200); } else G.snd.stopTrack(); }
  // ---- the big screen ---------------------------------------------------------------------------------------------------------
  telly() { this.tvOff = this.N.tvscr.material; this.tvOn = new THREE.MeshBasicMaterial(); this.tvOn.color.setScalar(1.0); this.on = 0; this.lit = 0; this.pc = -1; this.tc = this.feed.tc; }
  /** 1: on, or on to the next piece of the feed. 0: off */
  tv(d) { const G = this.G, F = this.feed; G.snd.play('switch', B(...this.S.tv), .5); if (d === 0) this.on = 0; else if (!this.on) { this.on = 1; if (F.dead) F.dead = F.asked = 0; F.load(); if (!F.ok) G.ui.note('It’s warming up.', 1.8); } else F.skip(); this.show(); }
  /** the set lights up once the feed is there */
  show() { const F = this.feed, l = this.on && F.ok ? 1 : 0; if (this.on && F.dead) { this.on = 0; this.G.ui.note('No signal.', 1.8); } if (l === this.lit) return; this.lit = l; if (l && !this.tvOn.map) { this.tvOn.map = F.map; this.tvOn.needsUpdate = true; } this.N.tvscr.material = l ? this.tvOn : this.tvOff; this.G.lamp[this.lk || 'tv'] = l; if (!l) this.hush(); }
  tvl() { return { label: () => (this.lit ? 'Skip ahead' : this.on ? 'Turn it off' : 'Turn on the TV'), use: () => this.tv(this.on && !this.lit ? 0 : 1), altLabel: () => (this.lit ? 'Turn it off' : null), alt: () => this.tv(0) }; }
  hush() { for (const s of this.ts || []) s.stop(); this.ts = null; this.nb = 0; }
  /** what comes out of it, kept low so you can talk over it. The feed has no sound of its own: the ball games get their crowd, the infomercial its salesman */
  noise(dt) {
    const S = this.G.snd, p = B(...this.S.tv), F = this.feed, c = F.at, w = F.cuts[c].what, game = /pregame|ninth|walk-off/.test(w); if (c !== this.pc) { this.pc = c; if (!game) this.hush(); this.nb = .3; } if (game && !this.ts) this.ts = [S.run('wash', p)]; if ((this.nb -= dt) > 0) return; const R = (a, b) => a + random() * (b - a);
    if (game) { this.nb = R(1.2, 4); if (random() < .3) S.n(.05, { f: 1500, q: 3, v: .3, at: p }); if (random() < .4) S.n(1.8, { f: 900, q: .5, v: .16, a: .5, at: p }); S.voice({ p: R(105, 130), k: .95 }, R(.6, 1.8), p, .35); }
    else if (w === 'infomercial') { this.nb = R(1.0, 2.2); S.voice({ p: 150, k: 1.05 }, R(.8, 2.0), p, .32); }
    else this.nb = .3;
  }
  // ---- the list ------------------------------------------------------------------------------------------------------------------
  list() {
    const G = this.G, S = this.S, L = this.things, held = () => G.P.held, free = () => !held() && !G.P.eat.o, sn = (k, p, v) => G.snd.play(k, p, v), fix = (p) => () => p, add = (o) => { L.push(o); return o; };
    // doors on hinges
    const D = { up0: ['the cupboard', .13], up1: ['the cupboard', .13], up2: ['the cupboard', .13], up3: ['the cupboard', .13], lo0: ['the cupboard', .11], lo1: ['the cupboard', .13], lo2: ['the cupboard', .13], dw: ['the dishwasher', .17], oven: ['the oven', .16], fg: ['the fridge', .20], fz: ['the freezer', .16], mw: ['the microwave', .09], lid: null };
    for (const k in D) { if (!D[k]) continue; const s = this.sw[k], [n, r] = D[k]; add({ hi: () => this.N[k], at: () => s.at(), r, d: 1.75, pri: s.a0 > .5 ? -1 : 0, on: () => !G.P.eat.o && (!held() || held().dish || held().v || held().ing || held().dough || held().ves), label: () => `${s.t ? 'Close' : 'Open'} ${n}`, use: () => { s.toggle(); if (k === 'mw' && this.mwt > 0) this.mwt = .01; }, altLabel: () => (s.t || held() ? null : k === 'mw' ? (this.mwt > 0 ? 'Stop it' : 'Give it ten seconds') : k === 'dw' ? (G.cook.dw.t > 0 ? 'Stop it' : 'Run it') : null), alt: () => { if (k === 'mw') { if (this.mwt > 0) this.mwt = .01; else { this.mwt = 10; this.mws = G.snd.run('micro', s.at().clone()); sn('beep', s.at()); } } if (k === 'dw') { G.cook.runDw(); } } }); }
    // the bedroom door
    { const d = this.doors.bed, v = V(), f = V(); add({ door: d, d: 1.3, r: .12, pri: -.4, at: () => d.touch(G.cam.position, f.set(0, 0, -1).applyQuaternion(G.cam.quaternion), v), on: () => !G.P.eat.o, label: () => (abs(d.t) > .1 ? 'Close the door' : 'Open the door'), use: () => { if (abs(d.t) > .1) { d.t = 0; d.stay = 1; } else d.push(G.P.x, G.P.y, 1); } }); }
    // lamps
    const lamp = (k, p, n, r = .10, dd = 1.9) => add({ at: typeof p === 'function' ? p : fix(p), r, d: dd, pri: .1, on: free, label: () => `${G.lamp[k] ? 'Turn off' : 'Turn on'} ${n}`, use: () => { G.lamp[k] = G.lamp[k] ? 0 : 1; sn('switch', typeof p === 'function' ? p() : p); } }), of = (g) => { const l = G.W.D.lights.find((q) => q[0] === g); return V(l[2], l[3], l[4]); };
    { const n = this.N.lampa, v = V(); lamp('amber', () => v.copy(n.position).add(V(0, .28, 0)), 'the lamp', .13); } lamp('floor', of('floor'), 'the lamp', .17, 2.0); lamp('table', of('table'), 'the lamp', .09); lamp('pine', of('pine'), 'the pineapple', .10); lamp('bedN', of('bedN'), 'the lamp', .10); lamp('bedD', of('bedD'), 'the lamp', .10);
    const sw = (x, y, z, ks, n) => { const p = B(x, y, z); add({ at: fix(p), r: .04, d: 1.5, pri: .3, on: () => !G.P.eat.o, label: () => `${ks.some((k) => G.lamp[k]) ? 'Lights off' : 'Lights on'}`, use: () => { const on = ks.some((k) => G.lamp[k]) ? 0 : 1; for (const k of ks) G.lamp[k] = on; sn('switch', p); } }); };
    sw(6.53, .808, 1.365, ['ceil']); sw(5.22, .80, 1.36, ['fan']); sw(3.05, 2.72, 1.27, ['bedN', 'bedD']); sw(10.5, 2.04, 1.25, ['ceil']);
    // two chains: light, and air
    { const p = B(...S.chain), q = B(4.66 + .05 * cos(.698), 2.45 + .05 * sin(.698), 2.0); add({ at: fix(p), r: .05, d: 1.5, pri: .5, on: free, label: () => `${G.lamp.fan ? 'Light off' : 'Light on'}`, use: () => { G.lamp.fan = G.lamp.fan ? 0 : 1; sn('chain', p); } }); add({ at: fix(q), r: .05, d: 1.5, pri: .5, on: free, label: () => (this.fanOn ? 'Stop the fan' : 'Start the fan'), use: () => { this.fanOn = this.fanOn ? 0 : 1; sn('chain', q); } }); }
    // blinds
    for (const b of this.blinds) { // aim anywhere in the window; the word is what the next pull does
      const v = V(), d = V(), Y = b.i ? [3.24, 3.83] : [1.60, 2.21], Z = b.i ? [1.25, 2.40] : [1.05, 2.35], nx = () => b.stops[(b.k + 1) % 3], lo = min(...b.stops);
      add({ at: () => { const c = G.cam; d.set(0, 0, -1).applyQuaternion(c.quaternion); const k = d.x < -.05 ? (.03 - c.position.x) / d.x : 1; v.copy(c.position).addScaledVector(d, k); return v.set(.03, max(Z[0], min(Z[1], v.y)), -max(Y[0], min(Y[1], -v.z))); }, r: .04, d: 2.4, pri: -.3, on: free, label: () => (nx() > b.stops[b.k] ? (nx() > 1.3 || b.i ? 'Lower the blind' : 'Lower the blind halfway') : nx() === lo ? 'Raise the blind' : 'Raise the blind halfway'), use: () => { b.k = (b.k + 1) % 3; b.t = b.stops[b.k]; sn('blind', v); } }); }
    // the record player, under the lamp
    { const N = this.N, pv = V(), p = () => pv.copy(N.case.position).add(V(0, .06, -.10)), lid = this.sw.lid, rp = B(...S.records);
      add({ at: () => (lid.a0 > .5 ? this.disc.position : p()), r: .13, d: 1.6, pri: .4, on: () => !G.P.eat.o && (!held() || held().tool === 'lp'), label: () => (!this.moved ? 'Pull the record player out' : !lid.t ? 'Open the record player' : held() ? (this.rec >= 0 ? 'There’s one on already' : `Put on ${held().r.name}`) : this.play ? 'Lift the needle' : this.rec >= 0 ? 'Drop the needle' : 'Pick a record from the shelf by the TV'),
        use: () => { if (!this.moved) { this.moved = .001; sn('scrape', p()); return; } if (!lid.t) return lid.toggle(); if (held()) { if (this.rec >= 0) return; this.rec = held().i; G.cook.lose(); sn('sleeve'); this.press(this.rec); this.disc.visible = true; this.needle(1); return; } if (this.rec >= 0) this.needle(!this.play); }, altLabel: () => (held() || !lid.t ? null : this.rec >= 0 ? (this.play ? null : 'Take the record off') : 'Close it'), alt: () => { if (this.rec >= 0) { const i = this.rec; this.rec = -1; this.disc.visible = false; G.cook.from = this.disc.position.clone(); G.cook.give(new Sleeve(G, i)); } else lid.toggle(); } });
      add({ at: fix(rp), r: .26, d: 1.9, pri: .1, on: () => !G.P.eat.o && (!held() || held().tool === 'lp'), label: () => (held() ? 'Flip to the next one' : 'Pull out a record'), use: () => { sn('sleeve'); if (held()) { let i = (held().i + 1) % RECORDS.length; if (i === this.rec) i = (i + 1) % RECORDS.length; held().set(i); this.li = i; } else { let i = this.li ?? floor(random() * RECORDS.length); if (i === this.rec) i = (i + 1) % RECORDS.length; G.cook.from = rp.clone().add(V(0, 0, -.2)); G.cook.give(new Sleeve(G, i)); } }, altLabel: () => (held() ? 'Slide it back' : null), alt: () => { this.li = held().i; G.cook.lose(); sn('sleeve'); } }); }
    // the screen, and the remote
    { const p = B(...S.tv), n = this.N.remote; add({ at: fix(p), r: .42, d: 2.9, pri: -.2, on: free, ...this.tvl() });
      const R = this.remote = { kind: 'tool', tool: 'remote', name: 'remote', level: 0, obj: n, hold: [.13, -.17, -.36], face: PI - .1, tiltx: .55, update() { }, sip() { return 0; }, label2: () => 'Pick up the remote', act: () => this.tv(1), alt: () => { if (this.on) this.tv(0); else this.tv(1); }, hint: () => [...(this.on && !this.lit ? [] : [['E', this.on ? 'Skip ahead' : 'Turn on the TV']]), ...(this.on ? [['F', 'Turn it off']] : [])] }; n.userData.item = R; G.placed.add(R); }
    // seats
    for (const s of G.W.D.seats) { const p = B(s.x, s.y, s.z + .04), o = { ...s }; add({ seat: o, at: fix(p), r: .17, d: 2.0, pri: -.2, on: () => G.P.seat !== o && !G.P.eat.o, label: () => (s.kind === 'couch' ? 'Sit on the couch' : 'Sit down'), use: () => { const h = held(); G.P.sit(o); if (h?.dish) setTimeout(() => { if (G.P.held === h && G.P.seat === o) G.P.put(); }, 850); } }); }
    // doors that go nowhere yet
    const shut = (x, y, n, t) => { const p = B(x, y, 1.0); add({ at: fix(p), r: .16, d: 1.4, pri: -.3, on: () => !G.P.eat.o, label: () => n, use: () => { sn('locked', p); G.ui.note(t); } }); };
    if (new URLSearchParams(location.search).has('wake')) { const p = B(5.75, .80, 1.0), d = V(), v = V(); add({ at: () => { const c = G.cam.position; d.set(0, 0, -1).applyQuaternion(G.cam.quaternion); const k = d.z > .05 ? min(3, (-.80 - c.z) / d.z) : 1; v.copy(c).addScaledVector(d, k); return v.set(max(5.47, min(6.08, v.x)), max(.35, min(1.95, v.y)), -.80); }, r: .10, d: 1.7, pri: -.3, on: () => !G.P.eat.o, label: () => 'Go out', use: () => { sn('locked', p, .5); G.ui.ask(() => G.wake.out()); } }); } // you came from Bandits, so that is where it goes
    else shut(5.75, .80, 'Go out', 'The hallway isn’t built yet. Stay in.');
    { const p = B(...S.buzz); add({ at: fix(p), r: .05, d: 1.4, pri: .3, on: free, label: () => 'Buzz someone in', use: () => { sn('buzzer', p); setTimeout(() => G.ui.note('Nobody down there.'), 900); } }); }
  }
  thrown(it, v) { const G = this.G; it.by = null; const P = G.P, p = P.spot() || P.nearby() || [P.x + cos(P.yaw * PI / 180) * .5, P.y + sin(P.yaw * PI / 180) * .5, .002]; G.placed.add(it); G.fly(it, B(...p), .3, () => G.snd.play(it.v ? 'plate' : 'set', it.obj.position)); }
  solids() { const L = [...this.doors.boxes()], o = (k, b) => { if (this.sw[k].a0 > .5) L.push(b); }; o('dw', [4.18, 4.80, 1.55, 2.20, 0, .3]); o('oven', [3.95, 4.42, 3.36, 4.13, 0, .3]); if (this.back && !this.back.cleared) L.push([10.80, 11.28, -2.95, -2.22, 0, .8]); return L; }
  tips() { return []; }
  update(dt) {
    const G = this.G, N = this.N; let live = 0; for (const k in this.sw) if (this.sw[k].update(dt)) { live = 1; } const bd = this.doors.bed, a = bd.a; this.doors.update(dt, [{ x: G.P?.x ?? 9, y: G.P?.y ?? 9 }]); if (abs(bd.a - a) > 1e-4) { G.dirtyL = 1; } else if (this.dm) N.bdoor.userData.relight(); this.dm = abs(bd.a - a) > 1e-4;
    W.E.fridge.value = max(this.sw.fg.a0, this.sw.fz.a0) > .02 ? 1 : 0; W.E.oven.value = this.sw.oven.a0 > .02 ? .8 : 0; if (this.mwt > 0) { this.mwt -= dt; if (this.mwt <= 0) { this.mws?.stop(); const p = this.sw.mw.at().clone(); for (let i = 0; i < 3; i++) setTimeout(() => G.snd.play('beep', p), i * 420); } }
    this.back.update(dt);
    this.spin = damp(this.spin, this.fanOn ? 7.2 : 0, this.fanOn ? .7 : .35, dt); N.fanb.rotation.y -= this.spin * dt;
    for (const b of this.blinds) if (abs(b.t - b.L) > .002) { b.L += cl(b.t - b.L, -1.5 * dt, 1.5 * dt); this.hang(b); G.dirtyL = 1; if (abs(b.t - b.L) <= .002) { b.n.userData.relight(); b.b.userData.relight(); } }
    if ((this.tm -= dt) < 0) { this.tm = 5; this.time(); }
    // the record player comes out from under the lamp, onto the end of the TV stand. the lamp settles where it was
    if (this.moved > 0 && this.moved < 1) { this.moved = min(1, this.moved + dt / 1.05); const u = sm(0, 1, this.moved), out = sin(u * PI) * .26, up = sin(u * PI) * .05; for (const n of this.set_) n.position.copy(n.userData.home).addScaledVector(this.slide, u).add(V(0, up, -out)); this.disc.position.copy(N.platter.position).add(V(0, .0125, 0)); N.lampa.position.copy(this.lampFrom).add(V(0, -.15 * sm(.35, .95, this.moved), 0)); if (this.moved >= 1) { G.snd.play('set', N.case.position); this.moved = 2; for (const n of [...this.set_, N.lampa]) n.userData.relight(); setTimeout(() => { if (!this.sw.lid.t) this.sw.lid.toggle(); }, 120); } }
    // thirty three and a third
    this.rv = damp(this.rv, this.play ? 3.49 : 0, 2.2, dt); this.ra += this.rv * dt; N.platter.rotation.y = -this.ra; this.disc.rotation.y = -this.ra; const at = this.play ? .43 + .33 * min(1, (G.t - this.t0) / 150) : 0; this.arm = damp(this.arm, at, 3.2, dt); N.arm.rotation.y = this.arm; N.arm.rotation.x = -.05 * sin(PI * cl(abs(this.arm - at) * 4)); if ((this.gl = (this.gl || 0) - dt) < 0) { this.gl = 1; this.disc.userData.g?.userData.relight(); for (const c of this.ck) { c.h.userData.relight(); c.m.userData.relight(); } }
    { const F = this.feed, T = this.set2, a = G.cam.position.x > 5.6, b = a && this.back && G.W.SEE.r[3]; if (G.playing && (!SMALL || a || b)) F.load(); if (this.on) { this.show(); if (this.lit) this.noise(dt); } if (T?.on) { T.show(); if (T.lit) T.noise(dt); } F.run(dt, this.lit && a || T?.lit && b); }
    // how it all sounds from where you are
    const c = G.cam.position, r = W.roomAt(c), dd = hypot(c.x - 6.8, c.z + .22), dk = [0, 0, 0, this.doors.bed2, this.doors.bathA, this.doors.bathB][r], k = r === 2 ? 1 / (1 + max(0, dd - 1) * .10) : r === 1 ? .62 : dk ? .09 + .34 * cl(abs(dk.a)) : .10 + .26 * cl(abs(bd.a)); G.snd.room(k, r === 0 ? .5 + .5 * max(...this.panes) : r === 3 ? .12 + .10 * this.back.open : .10, 1 / (1 + (hypot(c.x - 3.6, c.z + 2.95) / .9) ** 2));
  }
}
