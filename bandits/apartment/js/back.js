// The rooms behind the doors: the back bedroom, the bathroom off the hall, and the narrow one. What works in them, and when they need drawing at all.
import * as THREE from 'three';
import * as W from './world.js';
import { B, Kit, Stream, cl, sm } from './items.js';
import { damp } from './crowd.js';
import { Puffs } from './fx.js';
const { sin, cos, PI, min, max, abs, hypot, random } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + random() * (b - a);
/** which moving parts live where */
const HERE = { 3: ['b2blind', 'b2bar', 'cur20', 'cur21', 'ndr', 'fan2', 'chair2', 'clock2', 'mon2', 'tv2scr'], 4: ['cur4', 'med', 'cab4', 'roll4', 'tlid4'], 5: ['cur5', 'box5', 'cool5', 'tlid5', 'lcd5'] };
/** falling water: thin streaks that leave the head and spread a little */
function rain(n = 130) {
  const P = [], S = [], I = []; for (let i = 0; i < n; i++) { const s = [random(), random(), random()], b = P.length / 3; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(x, y, 0); S.push(...s); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('s', new THREE.BufferAttribute(new Float32Array(S), 3)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 0 }, H: { value: 1.8 }, d: { value: V(0, 0, 0) }, c: { value: V(.6, .7, .8) } },
    vertexShader: 'attribute vec3 s; varying float a; uniform float t,k,H; uniform vec3 d; vec3 at(float u){ float r=sqrt(s.y)*(.030+.085*u),q=s.z*6.2832; return vec3(cos(q)*r,0.,sin(q)*r)+d*(.05+.30*u)-vec3(0.,H*(u*.62+u*u*.38),0.); } void main(){ float u=fract(t*1.75+s.x),v=min(1.,u+.030*position.y); vec4 p=modelViewMatrix*vec4(at(v),1.); p.x+=position.x*.0011; a=k*smoothstep(0.,.03,u)*(.35+.65*s.z); gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying float a; uniform vec3 c; void main(){ gl_FragColor=vec4(c,a*.42); }' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 5; return o;
}
/** a small flat screen drawn by hand: gives a node its own picture */
function face(n, w, h, glow = 1) { const uv = n.geometry.attributes.uv, a = [1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < uv.count; i++) { a[0] = min(a[0], uv.getX(i)); a[1] = max(a[1], uv.getX(i)); a[2] = min(a[2], uv.getY(i)); a[3] = max(a[3], uv.getY(i)); } const u = new Float32Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { u[i * 2] = (uv.getX(i) - a[0]) / (a[1] - a[0]); u[i * 2 + 1] = (uv.getY(i) - a[2]) / (a[3] - a[2]); } n.geometry.setAttribute('uv', new THREE.BufferAttribute(u, 2)); const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map: t }); m.color.setScalar(glow); n.material = m; n.onBeforeRender = () => { }; return { c, x: c.getContext('2d'), t, m }; }
export class Back {
  constructor(G, P, Swing) {
    this.G = G; this.P = P; const N = this.N = P.N, S = this.S = P.S; Object.assign(G.lamp, { swag: 1, edi: 1, nite: 1, bathA: 1, bathB: 1, nl: 1, tv2: 0 }); Object.assign(P.lv, G.lamp);
    // hinges
    const soft = { s: ['set', 'plate'], k: 30, c: 8 }; Object.assign(P.sw, { med: new Swing(G, 'med', 'y', -1.75), cab4: new Swing(G, 'cab4', 'y', -1.7), tlid4: new Swing(G, 'tlid4', 'z', 1.66, soft), tlid5: new Swing(G, 'tlid5', 'z', -1.66, soft) }); { const s = P.sw.tlid4; s.t = s.a0 = 1; s.n.rotation.z = s.to; s.n.updateMatrixWorld(true); s.n.userData.relight(); }
    // cloth on rods. k: how much of the way is covered; the cloth is squeezed along its rod
    const cloth = (n, ax, lo, k) => ({ n: n.map((q) => N[q]), ax, lo, k, t: k }); this.cl = { drapes: cloth(['cur20', 'cur21'], 'z', .30, 0), four: cloth(['cur4'], 'z', .22, 1), five: cloth(['cur5'], 'x', .27, 0) }; for (const k in this.cl) this.draw(this.cl[k]);
    this.bl = { L: .32, t: .32, k: 0, stops: [.32, .92, 1.60] }; this.blind(); this.fan = 0; this.fs = 0; this.fa = 0; { const a = 78 * PI / 180, z = 132 * PI / 180, y = -sin(a); this.fx = V(-y * sin(z), cos(a), -(y * cos(z))).normalize(); }
    this.ac = 0; this.desk = 1; W.E.desk2.value = 1; W.E.nl.value = 1; this.dr = this.drT = 0; this.cleared = 1; this.mv = 0; this.puffs = new Puffs(G); this.tap = {}; for (const k of ['4', '5']) this.tap[k] = { on: 0, st: new Stream(G), p: B(...S['tap' + k]) };
    this.sh = {}; for (const [k, d] of [['4', V(.10, 0, -.99)], ['5', V(-.99, 0, .05)]]) { const o = rain(); o.position.copy(B(...S['head' + k])); o.material.uniforms.d.value.copy(d); o.material.uniforms.H.value = o.position.y - (k === '4' ? .10 : .19); G.add(o); this.sh[k] = { o, on: 0, k: 0, w: 0 }; }
    // the bath: a sheet of water that comes up while the spout runs
    { const K = new Kit(3); K.col(226, 236, 238, () => K.grid('twater', 48, 2, (u, v) => { const t = u * 2 * PI, c = cos(t), q = sin(t), r = (c ** 4 + q ** 4) ** -.25; return [c * r * .27 * v, 0, q * r * .60 * v]; }, { wrap: true, flip: true })); const g = K.done(); g.position.copy(B(11.025, 2.87, .09)); g.visible = false; G.add(g); this.bath = { g, on: 0, l: 0, st: new Stream(G) }; }
    this.ckf = face(N.clock2, 128, 44, 1.5); this.lcd = face(N.lcd5, 96, 40, .55); this.tm = 0; this.kg = 0; this.num(0);
    // the second set: the same box as the first, with its own place, its own light and its own switch. One feed for both
    const T = this.set2 = P.set2 = Object.create(P); T.S = { ...S, tv: S.tv2 }; T.N = { tvscr: N.tv2scr }; T.lk = 'tv2'; T.telly(); T.ts = null;
    W.SEE.cb = (r) => this.nodes(r); this.see(true); this.list();
  }
  nodes(r) { for (const k in HERE) for (const n of HERE[k]) this.N[n].visible = !!r[k] && !(this.cleared && this.mv === 0 && (n === 'box5' || n === 'cool5')); if (this.bath) this.bath.g.visible = !!r[4] && this.bath.l > .002; }
  draw(c) { const s = c.lo + (1 - c.lo) * c.k; for (const n of c.n) { n.scale[c.ax] = s; n.updateMatrixWorld(true); } }
  blind() { const b = this.bl, N = this.N; N.b2blind.scale.y = b.L; N.b2bar.position.y = N.b2bar.userData.home.y - b.L; N.b2blind.updateMatrixWorld(true); N.b2bar.updateMatrixWorld(true); }
  /** how much day gets into the back bedroom, 0..1 */
  get open() { return .04 + .42 * cl(1 - (this.bl.L - .32) / 1.2) + .54 * (1 - this.cl.drapes.k * .94); }
  num(w) { const { x, c, t } = this.lcd; x.fillStyle = w ? '#b9cba6' : '#8d9a86'; x.fillRect(0, 0, c.width, c.height); if (w) { x.fillStyle = '#1c241c'; x.font = '700 32px saira,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(w, 48, 22); } t.needsUpdate = true; }
  time() { const { x, c, t } = this.ckf, d = new Date(), h = d.getHours() % 12 || 12; x.fillStyle = '#0b0e13'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#cfe8ff'; x.font = '600 32px saira,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${h}:${String(d.getMinutes()).padStart(2, '0')}`, 64, 24); t.needsUpdate = true; }
  /** only draw what can be seen: a shut door is a wall */
  see(force) {
    const D = this.P.doors, c = this.G.cam.position, h = W.roomAt(c), o = [0, 0, 0, D.bed2, D.bathA, D.bathB].map((d) => (d ? abs(d.a) > .012 || abs(d.t) > .01 : 0)), r = [0, 1, 2, 3, 4, 5].map((k) => (k < 3 ? h < 3 || o[h] : h === k || (h < 3 && o[k]) || (o[h] && o[k])) ? 1 : 0), was = W.SEE.r;
    if (!force && r.every((v, i) => v === was[i])) return; W.SEE.r = r; W.seen(); this.nodes(r); for (let k = 3; k < 6; k++) if (r[k] && !was[k]) { if (this.G.stale?.includes(k)) { this.G.stale = this.G.stale.filter((q) => q !== k); this.G.env?.(k); } for (const n of HERE[k]) this.N[n].userData.relight?.(); }
  }
  list() {
    const G = this.G, P = this.P, S = this.S, N = this.N, held = () => G.P.held, free = () => !held() && !G.P.eat.o, sn = (k, p, v) => G.snd.play(k, p, v), fix = (p) => () => p, add = (o) => { P.things.push(o); return o; };
    for (const k of ['bed2', 'bathA', 'bathB']) { const d = P.doors[k], v = V(), f = V(); add({ door: d, d: 1.3, r: .12, pri: -.4, at: () => d.touch(G.cam.position, f.set(0, 0, -1).applyQuaternion(G.cam.quaternion), v), on: () => !G.P.eat.o, label: () => (abs(d.t) > .1 ? 'Close the door' : 'Open the door'), use: () => { if (abs(d.t) > .1) { d.t = 0; d.stay = 1; } else d.push(G.P.x, G.P.y, 1); } }); }
    for (const [k, n, r] of [['med', 'the cabinet', .16], ['cab4', 'the cabinet', .12], ['tlid4', 'the lid', .13], ['tlid5', 'the lid', .13]]) { const s = P.sw[k], lid = k[0] === 't'; add({ at: () => s.at(), r, d: 1.5, pri: lid ? 0 : s.a0 > .5 ? -1 : 0, on: free, label: () => (lid ? (s.t ? 'Put the lid down' : 'Lift the lid') : `${s.t ? 'Close' : 'Open'} ${n}`), use: () => { s.toggle(); if (k === 'med') W.glass(5, !!s.t); }, ...(lid ? { altLabel: () => 'Sit down', alt: () => G.P.sit(this.loo[k[4]]) } : {}) }); }
    this.loo = { 4: { x: 9.44, y: 2.755, z: .42, yaw: 0, kind: 'loo', t: [9.95, 3.27, .781] }, 5: { x: 11.07, y: -1.76, z: .56, yaw: 180, kind: 'loo', t: [11.44, -1.72, .886] } };
    // lamps and switches
    const lamp = (k, p, n, r = .10, dd = 1.9) => { const q = B(...p); add({ at: fix(q), r, d: dd, pri: .1, on: free, label: () => `${G.lamp[k] ? 'Turn off' : 'Turn on'} ${n}`, use: () => { G.lamp[k] = G.lamp[k] ? 0 : 1; sn(k === 'swag' ? 'chain' : 'switch', q); } }); };
    lamp('swag', [S.swag[0], S.swag[1], S.swag[2] - .02], 'the beer lamp', .20, 2.0); lamp('edi', S.edi, 'the lamp', .08); lamp('nite', S.nite2, 'the lamp', .08);
    const sw = (x, y, z, ks) => { const p = B(x, y, z); add({ at: fix(p), r: .045, d: 1.5, pri: .35, on: () => !G.P.eat.o, label: () => (ks.some((k) => G.lamp[k]) ? 'Lights off' : 'Lights on'), use: () => { const on = ks.some((k) => G.lamp[k]) ? 0 : 1; for (const k of ks) G.lamp[k] = on; sn('switch', p); } }); };
    sw(11.535, 2.225, 1.25, ['swag', 'edi']); sw(9.55, 2.145, 1.25, ['bathA']); sw(11.285, -.32, 1.26, ['bathB']);
    // the bed, the desk, the window
    for (const [x, y, z, yaw] of [[13.55, 2.90, .74, 180], [1.22, 3.45, .70, -90]]) { const p = B(x, y, z), o = { x, y, z, yaw, kind: 'bed', t: [x < 5 ? 2.6 : 14.0, x < 5 ? 3.5 : 1.95, x < 5 ? .752 : .501] }; (P.beds ||= []).push(o); add({ seat: o, at: fix(p), r: .34, d: 2.1, pri: -.35, on: () => G.P.seat !== o && !G.P.eat.o, label: () => 'Lie down', use: () => G.P.sit(o) }); }
    { const p = B(...S.mon2); add({ at: fix(p), r: .20, d: 1.8, pri: -.05, on: free, label: () => (this.desk ? 'Turn the monitor off' : 'Turn the monitor on'), use: () => { this.desk ^= 1; W.E.desk2.value = this.desk; sn('switch', p, .5); } }); }
    { const p = B(...S.tv2), T = this.set2; add({ at: fix(p), r: .34, d: 3.0, pri: -.2, on: free, ...T.tvl() }); }
    { const p = B(...S.blind2), b = this.bl, up = () => b.stops[(b.k + 1) % 3]; add({ at: fix(p), r: .30, d: 2.3, pri: -.3, on: free, label: () => (up() > b.stops[b.k] ? (up() > 1.3 ? 'Lower the blind' : 'Lower the blind halfway') : 'Raise the blind'), use: () => { b.k = (b.k + 1) % 3; b.t = b.stops[b.k]; sn('blind', p); } }); }
    const cur = (k, p, r, a, b, d = 2.2) => { const c = this.cl[k], q = B(...p); add({ at: fix(q), r, d, pri: -.25, on: free, label: () => (c.t ? a : b), use: () => { c.t = c.t ? 0 : 1; sn('sleeve', q); sn('chain', q, .5); } }); };
    cur('drapes', [14.05, 1.18, 1.75], .30, 'Open the curtains', 'Draw the curtains'); cur('four', S.cur4, .30, 'Open the curtain', 'Draw the curtain', 1.7); cur('five', S.cur5, .20, 'Open the curtain', 'Draw the curtain', 1.7);
    { const p = B(...S.ac); add({ at: fix(p), r: .14, d: 1.7, pri: 0, on: free, label: () => (this.ac ? 'Turn off the AC' : 'Turn on the AC'), use: () => { this.ac ^= 1; sn('beep', p, .5); if (this.ac) { this.acs = G.snd.run('afan', p); if (G.set.xmas) G.ui.note('In December. Sure.'); } else this.acs?.stop(); } }); }
    { const p = B(...S.fan2); add({ at: fix(p), r: .13, d: 1.7, pri: .05, on: free, label: () => (this.fan ? 'Stop the fan' : 'Start the fan'), use: () => { this.fan ^= 1; sn('switch', p); if (this.fan) this.fns = G.snd.run('afan', p); else this.fns?.stop(); } }); }
    { const n = N.ndr, v = V(); add({ at: () => v.copy(n.position).add(V(-.02, 0, 0)), r: .08, d: 1.6, pri: .05, on: free, label: () => (this.drT ? 'Close the drawer' : 'Open the drawer'), use: () => { this.drT ^= 1; sn('scrape', n.position, .5); } }); }
    // both sinks, both toilets, both showers
    for (const k of ['4', '5']) {
      const t = this.tap[k], p = t.p, wet = () => { const h = held(); return h && (h.dish || h.cup || h.isMug || h.v && !h.tool || h.ves) ? h : null; };
      add({ at: fix(p.clone().add(V(0, .02, 0))), r: .09, d: 1.4, pri: .1, on: () => !G.P.eat.o, label: () => (held() ? (wet()?.cup && wet().glass ? 'Fill it with water' : null) : t.on ? 'Turn off the water' : 'Wash your hands'), use: () => { if (held()) { if (!wet()?.cup) return; this.run(k, 1); setTimeout(() => { G.cook.fill?.('water'); }, 700); setTimeout(() => this.run(k, 0), 1300); return; } this.run(k, !t.on); } });
      const f = B(...S['toilet' + k]).add(k === '4' ? V(.10, .02, -.17) : V(-.10, .02, .17)); add({ at: fix(f), r: .07, d: 1.5, pri: .15, on: free, label: () => 'Flush', use: () => { if (this.fl) return; this.fl = 1; sn('snap', f, .5); const s = G.snd.run('flush', f); setTimeout(() => s.stop(), 2600); const q = G.snd.run('tap', f); setTimeout(() => q.stop(), 6500); setTimeout(() => { this.fl = 0; }, 3000); } });
      const h = this.sh[k], vp = B(...S['valve' + k]), box = () => k === '5' && !this.cleared; add({ at: fix(vp), r: .10, d: 1.6, pri: .2, on: () => !G.P.eat.o, label: () => (h.on ? 'Turn off the shower' : 'Turn on the shower'), use: () => { if (box()) { G.ui.note('There’s a box in it.'); return; } this.shower(k, !h.on); } });
    }
    { const b = this.bath, p = B(...S.spout4); add({ at: fix(p), r: .10, d: 1.7, pri: .15, on: free, label: () => (b.on ? 'Turn off the bath' : b.l > .02 ? 'Pull the plug' : 'Run a bath'), use: () => { if (!b.on && b.l > .02) { b.out = 1; sn('squeak', p, .5); const s = G.snd.run('drip', p); setTimeout(() => s.stop(), 7000); return; } b.on ^= 1; b.out = 0; sn('squeak', p, .5); if (b.on) b.s = G.snd.run('faucet', p); else b.s?.stop(); } }); }
    { const n = N.roll4, p = B(...S.roll4); add({ at: fix(p), r: .06, d: 1.4, pri: .1, on: free, label: () => 'Pull some paper', use: () => { this.rl = (this.rl || 0) + 5.5; sn('sleeve', p, .7); } }); }
    // the box and the cooler live in the shower. they can live in the closet
    { const p = B(...S.box5); add({ at: fix(p), r: .24, d: 1.9, pri: -.1, on: () => free() && !this.cleared, label: () => 'Move the box and the cooler', use: () => { this.cleared = 1; this.mv = .001; sn('scrape', p); setTimeout(() => sn('scrape', B(11.9, .3, .3)), 700); setTimeout(() => G.ui.note('They’re in the closet with everything else.'), 1000); } }); }
    { const p = B(11.93, .19, 1.0); add({ at: fix(p), r: .16, d: 1.4, pri: -.3, on: () => !G.P.eat.o, label: () => (this.cleared ? 'Get the box and the cooler out' : 'Closet'), use: () => { if (!this.cleared) { sn('locked', p); G.ui.note('It’s full. Don’t.'); return; } if (this.sh['5'].on) this.shower('5', 0); this.cleared = 0; this.mv = 0; for (const n of ['box5', 'cool5']) { N[n].position.copy(N[n].userData.home); N[n].updateMatrixWorld(true); } this.nodes(W.SEE.r); sn('scrape', p); setTimeout(() => G.ui.note('Back in the shower, where they usually live.'), 500); } }); }
  }
  run(k, on) { const t = this.tap[k]; if (!!on === !!t.on) return; t.on = on ? 1 : 0; this.G.snd.play('squeak', t.p, .5); if (on) t.s = this.G.snd.run('faucet', t.p); else { t.s?.stop(); t.st.off(); } }
  shower(k, on) { const h = this.sh[k]; h.on = on ? 1 : 0; this.G.snd.play('squeak', h.o.position, .6); if (on) h.s = this.G.snd.run('tap', h.o.position), h.s2 = this.G.snd.run('hiss', h.o.position); else { h.s?.stop(); h.s2?.stop(); } }
  update(dt) {
    const G = this.G, N = this.N, P = this.P, r = W.SEE.r; this.see();
    for (const k in this.cl) { const c = this.cl[k]; if (abs(c.t - c.k) > .001) { c.k += cl(c.t - c.k, -1.5 * dt, 1.5 * dt); this.draw(c); if (k === 'drapes') G.dirtyL = 1; if (abs(c.t - c.k) <= .001) { c.k = c.t; for (const n of c.n) n.userData.relight(); } } }
    const b = this.bl; if (abs(b.t - b.L) > .002) { b.L += cl(b.t - b.L, -1.5 * dt, 1.5 * dt); this.blind(); G.dirtyL = 1; if (abs(b.t - b.L) <= .002) { N.b2blind.userData.relight(); N.b2bar.userData.relight(); } }
    this.fs = damp(this.fs, this.fan ? 26 : 0, this.fan ? 1.4 : .7, dt); if (this.fs > .02) { this.fa += this.fs * dt; N.fan2.quaternion.setFromAxisAngle(this.fx, this.fa); N.fan2.updateMatrixWorld(true); }
    if (abs(this.dr - this.drT) > .001) { this.dr = damp(this.dr, this.drT, 9, dt); N.ndr.position.x = N.ndr.userData.home.x - .17 * this.dr; N.ndr.updateMatrixWorld(true); }
    if (this.rl > .01) { const d = min(this.rl, this.rl * 5 * dt + .02); this.rl -= d; N.roll4.rotateOnWorldAxis(this.ra ||= V(.957, 0, -.291).normalize(), d); N.roll4.updateMatrixWorld(true); }
    if (this.mv > 0) { this.mv = min(1, this.mv + dt / .9); const u = sm(0, 1, this.mv); for (const n of ['box5', 'cool5']) { const o = N[n]; o.position.copy(o.userData.home).add(V(-.02 * u, .30 * sin(u * PI * .5), -2.2 * u * u)); o.updateMatrixWorld(true); } if (this.mv >= 1) { this.mv = 0; this.nodes(W.SEE.r); } }
    for (const k of ['4', '5']) {
      const t = this.tap[k]; if (t.on) t.st.on(t.p, V(t.p.x, (k === '4' ? .755 : .900), t.p.z), { c: [206, 224, 230], hi: [250, 255, 255], a: .42 }, .0044); const h = this.sh[k]; h.k = damp(h.k, h.on, 5, dt); h.o.visible = h.k > .02 && !!r[+k]; if (h.o.visible) { const u = h.o.material.uniforms; u.t.value = G.t; u.k.value = h.k; if ((h.l = (h.l || 0) - dt) < 0) { h.l = .4; const q = W.probe(V(h.o.position.x, 1.4, h.o.position.z)); let s = 0; for (const a of q) s += (a.x + a.y + a.z) / 18; u.c.value.set(s * .92 + .02, s * .98 + .02, s * 1.02 + .02); } if (h.on && (h.w -= dt) < 0) { h.w = R(.12, .30); this.puffs.add(V(h.o.position.x + R(-.22, .22), R(.35, 1.6), h.o.position.z + R(-.25, .25)), { a: .10, s: .16, up: .16, d: 2.6 }); } }
    }
    { const q = this.bath, p = this.bp ||= B(...this.S.spout4); if (q.on) { q.l = min(1, q.l + dt / 26); q.st.on(p, V(p.x, .092 + .215 * q.l, p.z), { c: [206, 224, 230], hi: [250, 255, 255], a: .45 }, .0075); if (q.l >= 1) { q.on = 0; q.s?.stop(); G.snd.play('squeak', p, .5); } if (random() < dt * 3 && r[4]) this.puffs.add(V(11.03 + R(-.2, .2), .14 + .2 * q.l, -2.8 + R(-.5, .5)), { a: .10, s: .12, up: .12 }); } else q.st.off(); if (q.out) { q.l = max(0, q.l - dt / 9); if (!q.l) q.out = 0; } if (q.on || q.out) { q.g.position.y = .088 + .215 * q.l; const w = .62 + .38 * q.l; q.g.scale.set(w, 1, w); q.g.visible = !!r[4] && q.l > .002; if ((q.rl = (q.rl || 0) - dt) < 0) { q.rl = .5; q.g.userData.relight(); } } }
    this.puffs.update(dt);
    // stand on it and it tells you
    { const p = G.P, on = r[5] && p && !p.seat && hypot(p.x - 10.99, p.y + .96) < .17; this.kg = damp(this.kg, on ? 1 : 0, on ? 2.2 : 6, dt); const w = this.kg > .03 ? (this.kg > .985 ? 181.6 + G.body.food * 1.2 + G.body.water * .8 : 181.6 * this.kg * R(.985, 1.015)) : 0, s = w ? w.toFixed(1) : ''; if (s !== this.was) { this.was = s; this.num(s); } }
    if ((this.tm -= dt) < 0) { this.tm = 5; this.time(); }
  }
}
