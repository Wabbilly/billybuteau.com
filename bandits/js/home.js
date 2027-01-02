// The home page: a live shot of the corner sign with a small menu beside it, then the swing out to the street.
import * as THREE from 'three';
import { B, cl, lerp, sm } from './items.js';
import { damp } from './crowd.js';
import * as W from './world.js';
import { Letters } from './letters.js';
import { nm } from './service.js';
const { sin, cos, tan, atan, atan2, hypot, PI, min, max } = Math, R2 = Math.SQRT1_2, DEG = 180 / PI;
const $ = (s) => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const NAMES = { day: 'Bright day', grey: 'Grey day', gold: 'Golden hour', dusk: 'Dusk', night: 'Night', close: 'Lights up' }, HOURS = Object.keys(NAMES);
// the sign hangs straight out of the corner of the bricks. a point on it: s metres out from the corner, z metres up
const CORNER = -.35, on = (s, z, d = 0) => [CORNER - s * R2 + d * R2, CORNER - s * R2 - d * R2, z];
const SIGN = { in: -.02, out: 1.09, top: 2.81, low: 1.75 };
// where the swing leaves you: standing in the middle of Bedford, the whole front ahead of you
const END = { x: 1.72, y: -5.78, eye: 1.35, look: [1.50, -.35, 1.96], tallLook: [2.45, -.35, 1.72] };
const SWING = 2.7;

export class Home {
  constructor(G) {
    this.G = G; this.mode = 'home'; this.t = 0; this.u = 0; this.rate = 1; this.mx = this.my = this.px = this.py = 0; this.lit = 0; this.shown = false;
    this.pos = V(); this.at = V(); this.c = new THREE.PerspectiveCamera(); this.still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { this.mx = e.clientX / innerWidth * 2 - 1; this.my = e.clientY / innerHeight * 2 - 1; } });
    const hurry = () => { if (this.mode === 'swing' && this.u > .08) this.rate = 3; }; addEventListener('pointerdown', hurry); addEventListener('keydown', hurry); this.hurry = hurry;
    // the page's own buttons lie invisibly over the letters
    const L = this.L = new Letters(G, HOURS, NAMES), T = $('#hTime'); T.innerHTML = HOURS.map((k) => `<button data-k="${k}" aria-label="${NAMES[k]}"></button>`).join('');
    this.hit = { go: $('#go'), name: $('#hName'), set: $('#hSet'), exit: $('#hExit') }; for (const b of T.children) { this.hit[b.dataset.k] = b; b.onclick = () => G.apply('time', b.dataset.k); }
    for (const k in this.hit) { const b = this.hit[k], hot = (v) => () => { if (v) L.hot = k; else if (L.hot === k) L.hot = null; const h = v && NAMES[k] ? k : null; if (h !== L.peek) { L.peek = h; if (L.go.face) L.label(); this.aim(); } }; b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hot(1)(); }); b.addEventListener('pointerleave', hot(0)); b.addEventListener('focus', () => { if (b.matches(':focus-visible') || G.pad.on) hot(1)(); }); b.addEventListener('blur', hot(0)); }
    $('#hName').onclick = () => this.hour(1); $('#hSet').onclick = () => G.ui.settings(); $('#hExit').onclick = (e) => this.exit(e); addEventListener('pageshow', (e) => { if (e.persisted && this.mode === 'out') { G.dip = 0; this.mode = 'home'; this.t = 0; } }); /* the browser's own Back button finds the page as it was left */ L.ready.then(() => this.place());
    addEventListener('keydown', (e) => this.keys(e)); this.sync();
  }
  hour(d) { const i = HOURS.indexOf(this.G.set.time); this.G.apply('time', HOURS[(i + d + HOURS.length) % HOURS.length]); }
  sync() { const t = this.G.set.time; $('#hName').setAttribute('aria-label', `Time of day: ${NAMES[t]}. Press for the next one`); for (const b of $('#hTime').children) b.setAttribute('aria-pressed', b.dataset.k === t); if (this.L.go.face) { this.L.label(); this.aim(); } }
  keys(e) {
    if (this.mode !== 'home' || !this.shown || this.G.ui.open || e.ctrlKey || e.metaKey || e.altKey) return; const row = [$('#go'), $('#hName'), $('#hSet'), $('#hExit')], n = row.length, a = document.activeElement, i = row.indexOf(a.closest?.('#hTime') ? row[1] : a);
    if (i < 0 && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); $('#go').click(); return; }
    if (e.code === 'Space' && a.id === 'hExit') { e.preventDefault(); a.click(); return; } // a link does not answer to Space by itself
    if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { e.preventDefault(); row[i < 0 ? 0 : (i + (e.code === 'ArrowDown' ? 1 : n - 1)) % n].focus(); }
    if (i < 2 && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { e.preventDefault(); this.hour(e.code === 'ArrowLeft' ? -1 : 1); }
  }
  /** a controller's A presses the line you are on, Play if you are on none. its start button always plays */
  press(play) { if (this.mode === 'swing') return this.hurry(); if (this.mode !== 'home' || !this.shown) return; const a = document.activeElement; if (!play && a?.closest?.('#home') && !a.disabled) a.click(); else $('#go').click(); }
  /** the shot of the sign: camera, what it looks at, lens. wide screens keep the sign right of the middle with the menu beside it, tall ones put it on top with the menu under it */
  shot(asp) {
    const D = 2.55, deg = (m) => 2 * atan(m / 2 / D) * DEG; // the lens that shows m metres of the sign's plane
    if (asp > 1.25) { const fov = max(deg(1.44), min(40, 2 * atan(tan(33 / DEG) / asp) * DEG)); return { tall: 0, p: on(.62, 1.98, D), l: on(asp < 1.6 ? 1.08 : 1.20, 2.20), fov }; }
    const v = max(1.44 / asp, 2.06), f = deg(v); return { tall: 1, p: on(.62, 1.98, D), l: on(.55, 2.83 + v * .045 + max(0, v - 2.35) * .30 - v / 2), fov: f }; // on a tall phone the sign and the menu sit together a little above the middle
  }
  /** what a notch, a home bar or rounded corners take away on each side */
  safe() { const c = getComputedStyle($('#home')), n = (k) => parseFloat(c['padding' + k]) || 0; return { t: n('Top'), r: n('Right'), b: n('Bottom'), l: n('Left') }; }
  /** fit the menu to this screen: beside the sign or under it, letters no smaller than you can read, lines tall enough for a thumb on a touch screen, and never off the edge */
  place() {
    const w = innerWidth, h = innerHeight, S = this.S = this.shot(w / h), c = this.c, L = this.L, N = this.safe(), thumb = this.G.ui.touch; c.fov = S.fov; c.aspect = w / h; c.near = .02; c.position.copy(B(...S.p)); c.lookAt(B(...S.l)); c.updateProjectionMatrix(); c.updateMatrixWorld(true); if (!L.go.face) return;
    const px = (s, z) => { const v = B(...on(s, z, .08)).project(c); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; }, pad = max(14, min(w, h) * .035), at = S.tall ? [.85, 1.3] : [1.5, 2.1], ppm = Math.abs(px(at[0], at[1])[1] - px(at[0], at[1] + .1)[1]) * 10; // pixels in a metre, where the menu stands
    const line = (thumb ? 46 : 32) / ppm, lamp = (thumb ? 45 : 28) * 6 / ppm, cap = L.go.size * .70 + .034, fit = (k, W, H) => { for (let i = 0; i < 4; i++) { L.wide = 0; L.lay(max(.122, line / k), lamp / k); k = min(k, W / L.wide, H / L.high); } L.wide = 0; L.lay(max(.122, min(line / k, (H / k - cap) / 4)), min(lamp / k, W / k)); return k; }, read = 20 / (.088 * ppm);
    if (S.tall) { const top = 1.70, W = (w - pad * 2 - N.l - N.r) / ppm, H = (h - pad - N.b - px(.55, top)[1]) / ppm, k = fit(max(read, min(1.35, W * .74 / L.go.w)), W, H); L.place(on(.55, top, .08), 0, k); }
    else { const s = SIGN.out + .13, x = px(s, 2.29)[0], W = (x - pad - N.l) / ppm, H = (h - pad * 2 - N.t - N.b) / ppm, k = fit(max(1, read), W, H); L.place(on(s, 2.29, .08), 1, k); this.keep(ppm, pad, N); }
    this.aim();
  }
  /** beside the sign, a tall block may lean past the top or the bottom of a short screen: slide it back in */
  keep(ppm, pad, N) { const L = this.L, v = V(), y = (q) => (1 - v.set(0, q, 0).applyMatrix4(L.in.matrixWorld).project(this.c).y) / 2 * innerHeight, t = y(.05) - pad - N.t, b = innerHeight - pad - N.b - y(-L.high); if (t < 0) L.in.position.y += t / ppm; else if (b < 0) L.in.position.y -= b / ppm; L.root.updateMatrixWorld(true); }
  /** lay the invisible buttons over the letters as the resting camera sees them */
  aim() {
    const L = this.L, c = this.c; if (!L.go.face || !this.S) return; const R = L.rects(), v = V(), w = innerWidth, h = innerHeight; L.root.updateMatrixWorld(true);
    for (const k in R) { const [a, b, d, e] = R[k]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const x of [a, d]) for (const y of [b, e]) { v.set(x, y, .01).applyMatrix4(L.in.matrixWorld).project(c); const X = (v.x + 1) / 2 * w, Y = (1 - v.y) / 2 * h; x0 = min(x0, X); x1 = max(x1, X); y0 = min(y0, Y); y1 = max(y1, Y); } Object.assign(this.hit[k].style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' }); }
  }
  /** the page is there: the sign catches, then the menu comes up */
  show() { if (this.shown) return; this.shown = true; this.t = 0; $('#start').classList.add('on'); }
  /** back to wabbilly.com: the sign and the letters go out, then the street, and the site opens in this tab. inside another page (the test copy on claude.ai) the link opens a tab of its own */
  exit(e) {
    const G = this.G; if (window.top !== window || e.ctrlKey || e.metaKey || e.shiftKey) { $('#hExit').target = '_blank'; return; } e.preventDefault(); if (this.mode !== 'home') return; this.mode = 'out'; this.t = 0; G.unlock(); G.snd.c && G.snd.play('chain', null, .8); setTimeout(() => { G.dip = 1; }, this.still ? 0 : 200);
    setTimeout(() => { location.href = $('#hExit').href; }, this.still ? 200 : 800);
  }
  /** out of the bar and back to the sign, from wherever you are: sitting, talking, holding something, in the middle of a job. your tab stays open, orders nobody has started on are taken off it */
  leave() {
    const G = this.G; if (!G.playing || this.off) return; this.off = 1; G.unlock(); G.dip = 1; setTimeout(() => {
      this.off = 0; const L = this.L; this.clear();
      const s = $('#start'); s.classList.remove('gone', 'hide'); s.classList.add('on'); s.inert = false; L.gone = 0; G.add(L.root); this.mode = 'home'; this.shown = true; this.t = this.u = this.w = 0; this.rate = 1; this.place(); this.step(0); G.dip = 0;
    }, this.still ? 60 : 380);
  }
  /** put down whatever you were in the middle of, and take yourself out of the room */
  clear() {
    const G = this.G; G.black.n = G.black.f = 0; const P = G.P, S = G.svc, C = G.crowd; if (G.games.on) G.games.leave(); if (G.talk.on) G.talk.leave(); P.eat.drop(); if (P.seat) { P.seat.by = null; P.seat = null; S.left(); }
      if (P.held) { const it = P.held; P.held = null; it.by = null; if (it.put) { P.held = it; it.put(); if (P.held === it) P.held = null; } else C.drop(it); }
      for (const t of S.mine()) if (!S.cancel(t)) { const i = S.tab.findIndex((l) => l.p === t.p && l.n === nm(t.key)); if (i >= 0) S.tab.splice(i, 1); t.me = 0; } // what is already being made goes back to the pass
      S.asked = S.waved = S.bring = 0; G.ui.tabTotal(); Object.assign(G.body, { gut: 0, drunk: 0 }); G.bz = 0; P.tw = 1; P.up = 0; P.sip = 0; P.x = END.x; P.y = END.y; P.vx = P.vy = 0; G.in.hold = G.in.sip = G.in.zoom = false; G.zm = 0; G.notice.in_ = 0; G.notice.q = [];
      G.playing = false; for (const k of ['#tabb', '#dot', '#touch']) $(k).classList.add('hide'); G.ui.tip([]); G.ui.sp.clear(); G.ui.sh = ''; $('#say').innerHTML = ''; $('#note').classList.remove('on');
  }
  go(quick) {
    const G = this.G; if (this.mode !== 'home') return; if (quick) { this.mode = 'done'; $('#start').classList.add('hide'); W.E.corner.value = 1; G.rem(this.L.root); this.L.gone = 1; if (new URLSearchParams(location.search).has('back')) return this.end(); G.cam.fov = G.fov; G.cam.updateProjectionMatrix(); return G.arrive(); } this.mode = 'swing'; this.u = 0; this.from = { p: this.pos.clone(), l: this.at.clone(), f: this.S.fov };
    const s = $('#start'); s.classList.add('gone'); s.inert = true; setTimeout(() => s.classList.add('hide'), 320);
    if (this.still) { G.dip = 1; setTimeout(() => { this.u = 1; this.end(); G.dip = 0; }, 340); }
  }
  step(dt) {
    this.t += dt; const G = this.G; this.L.step(dt, this.shown, this.t, this.mode === 'swing' ? this.u : this.mode === 'out' ? this.t * .5 : 0);
    // the tubes in the sign: one short catch, then on for good. never more than two blinks
    const t = this.t; W.E.corner.value = !this.shown || this.mode === 'out' ? 0 : this.still ? 1 : t < .30 ? 0 : t < .37 ? .75 : t < .50 ? .06 : lerp(.8, 1, sm(.50, 1.1, t));
    if (this.mode === 'home' || this.mode === 'out') {
      const k = this.still ? 0 : 1, S = this.S; this.px = damp(this.px, this.mx * k, 2.2, dt); this.py = damp(this.py, this.my * k, 2.2, dt); const a = G.t * k;
      this.pos.copy(B(...S.p)); const r = V(R2, 0, -R2); // along the sign, toward the bricks
      this.pos.addScaledVector(r, this.px * .13 + sin(a * .23) * .035); this.pos.y += -this.py * .07 + sin(a * .31 + 1) * .018; this.at.copy(B(...S.l)); this.fov = S.fov; this.roll = 0; return;
    }
    if (this.mode === 'swing' && !this.still) { this.u = min(1, this.u + dt * this.rate / SWING); if (!this.w && this.u > .10) { this.w = 1; G.snd.play('whoosh', null, 1.6); } this.swing(this.u); if (this.u >= 1) this.end(); }
  }
  end() {
    const G = this.G, P = G.P, E = this.goal(); this.mode = 'done'; G.rem(this.L.root); P.x = END.x; P.y = END.y; P.z = END.eye - P.eye; P.yaw = E.yaw; P.pitch = E.pitch; P.vx = P.vy = 0; G.cam.fov = G.fov; G.cam.updateProjectionMatrix(); G.arrive();
  }
  goal() { const l = innerWidth / innerHeight < 1 ? END.tallLook : END.look, dx = l[0] - END.x, dy = l[1] - END.y; return { p: B(END.x, END.y, END.eye), l: B(...l), yaw: atan2(dy, dx) * DEG, pitch: atan2(l[2] - END.eye, hypot(dx, dy)) * DEG }; }
  /** a crane move: a breath in toward the sign, out over the street in one arc, down to your own eye height, and a soft catch at the end */
  swing(u) {
    const F = this.from, E = this.goal(), e = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
    const breath = sin(PI * cl(u / .20, 0, 1)) * .10, k = e(.07, .93, u) , q = 1 - k;
    const c1 = B(2.15, -3.05, 2.35), c2 = B(3.55, -5.55, 2.30), p = this.pos.set(0, 0, 0).addScaledVector(F.p, q * q * q).addScaledVector(c1, 3 * q * q * k).addScaledVector(c2, 3 * q * k * k).addScaledVector(E.p, k * k * k);
    p.addScaledVector(F.l.clone().sub(F.p).normalize(), breath);
    const m = e(.14, .84, u), over = sin(PI * cl((u - .70) / .30, 0, 1)) * (1 - cl((u - .70) / .30, 0, 1)) * .16; // the eyes get there first and lean a touch past
    this.at.lerpVectors(F.l, E.l, m); this.at.x += over; this.fov = lerp(F.f, this.G.fov, e(.05, .80, u)) ; this.roll = -sin(PI * m) * 3.2 / DEG;
  }
  /** the last word before a frame is drawn. nobody walks through the lens either: the crowd decides who shows, so this comes after it */
  apply(cam) { for (const k in this.G.crowd.a) { const o = this.G.crowd.a[k].P.root; if (hypot(o.position.x - this.pos.x, o.position.z - this.pos.z) < .62) o.visible = false; } cam.position.copy(this.pos); cam.up.set(0, 1, 0); cam.lookAt(this.at); if (this.roll) cam.rotateZ(this.roll); if (cam.fov !== this.fov) { cam.fov = this.fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(true); }
}
