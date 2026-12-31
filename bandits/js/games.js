// The slot mini games plug into. A game lives in js/games/<id>/game.js and exports one class. The rest of the bar never has to know what is inside it.
import * as THREE from 'three';
import * as W from './world.js';
import * as items from './items.js';
import * as food from './food.js';
import { gm } from './glass.js';
const { PI, min, max, abs, cos, sin, exp } = Math, RAD = PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { B, Drink, DRINKS } = items, { Food, FOOD } = food;
/** at = where you stand on the floor plan, face = which way you look. tops are flat places [x0, x1, y0, y1, height] on the plan, spots are single points [x, y, height] */
export const STATIONS = {
  bar: {
    file: './games/bar/game.js', kind: 'drink', at: [5.66, 5.02], face: 180, r: .85, label: 'Work the bar', spare: 'well',
    tops: { ledge: [4.95, 5.27, 3.70, 8.48, .864], bartop: [4.37, 4.94, 3.32, 8.60, 1.1145], backbar: [6.20, 6.66, 3.30, 9.15, .926] },
    spots: { ice: [5.12, 4.80, .88], rail: [5.345, 5.42, .64], sink: [5.12, 7.25, .90], taps: [4.747, 6.62, 1.40], fridge: [6.30, 6.14, .60], garnish: [4.83, 5.45, 1.18], pass: [4.62, 8.40, 1.1145], glasses: [6.32, 5.00, .95] },
  },
  kitchen: {
    file: './games/kitchen/game.js', kind: 'food', at: [1.15, 10.95], face: 90, r: .9, label: 'Work the line', spare: 'line',
    tops: { griddle: [.60, 1.52, 11.72, 12.24, .915], landing: [1.54, 2.00, 11.62, 12.26, .915], prep: [.30, 2.40, 9.46, 10.10, .915], shelf: [.88, 1.62, 9.30, 9.46, 1.095] },
    spots: { basketL: [.232, 11.88, .93], basketR: [.388, 11.88, .93], pass: [1.25, 9.38, 1.10], sink: [.20, 10.56, .86], fridge: [2.45, 11.62, 1.1], bin: [2.75, 10.2, .3] },
  },
};
/** what a game gets to work with. everything is in the station's own space unless it says scene: x to your right, y up, -z away from you, origin on the floor under your feet */
export class Station {
  constructor(G, id, games) {
    const s = STATIONS[id], root = new THREE.Group(); this.G = G; this.id = id; this.games = games; this.THREE = THREE; this.items = items; this.food = food; this.root = root; root.position.copy(B(s.at[0], s.at[1], 0)); root.rotation.y = (s.face - 90) * RAD; root.updateMatrixWorld(true); root.visible = false; G.scene.add(root);
    this.tickets = []; this.cursor = { x: 0, y: 0, down: false }; const a = s.face * RAD, loc = (x, y, z) => { const dx = x - s.at[0], dy = y - s.at[1]; return V(dx * sin(a) - dy * cos(a), z, -(dx * cos(a) + dy * sin(a))); };
    this.place = { tops: {}, spots: {} }; for (const k in s.tops) { const [x0, x1, y0, y1, h] = s.tops[k], p = loc(x0, y0, h), q = loc(x1, y1, h); this.place.tops[k] = { x0: min(p.x, q.x), x1: max(p.x, q.x), z0: min(p.z, q.z), z1: max(p.z, q.z), y: h }; } for (const k in s.spots) this.place.spots[k] = loc(...s.spots[k]);
    const S = () => G.snd, w = (p) => (p ? (p.isVector3 ? root.localToWorld(p.clone()) : root.localToWorld(V(...p))) : null);
    this.sound = { play: (k, at, v) => S().play(k, w(at), v), run: (k, at) => S().run(k, w(at)), noise: (d, o = {}) => S().n(d, { ...o, at: w(o.at) }), tone: (f, d, o = {}) => S().t(f, d, { ...o, at: w(o.at) }), add: (k, url) => S().add(k, this.url(url)) };
    this.ui = { layer: null, note: (t, d) => G.ui.note(t, d), tip: (L) => { this.tipL = L; }, dot: (on) => { this.cursor.hide = !on; } };
    this.hands = { reach: (side, p, how = 'in', o = {}) => { G.arms.ext[side[0]] = { p: typeof p === 'function' ? () => w(p()) : w(p), how, o }; }, rest: (side) => { for (const q of side ? [side[0]] : ['l', 'r']) G.arms.ext[q] = null; } };
  }
  get cam() { return this.G.cam; } get time() { return this.G.t; }
  /** 'clean' is the photo look, 'psx' the PlayStation one. both have to look right */
  get look() { return this.G.set.look; } get touch() { return this.G.ui.touch; }
  /** a file that sits next to your game.js */
  url(f) { return new URL(`${STATIONS[this.id].file.replace('game.js', '')}${f}`, import.meta.url).href; }
  toScene(p) { return this.root.localToWorld(p.clone()); } toLocal(p) { return this.root.worldToLocal(p.clone()); }
  // ---- light and materials: use these, a plain three.js material will not match the room -----------------------
  /** give an object the light of the spot it is in. call o.userData.relight() after it has moved a good way */
  light(o) { return W.lit(o); }
  mat(name, o) { return items.mat(name, o); } glass(kind, o) { return gm(kind, o); } surface(name, rgb, o) { return W.pmat(name, rgb, o); }
  kit(seed) { return new items.Kit(seed); }
  /** hide or show the loose things already lying at this station, so you can put out your own */
  spare(on) { const n = W.nodes[STATIONS[this.id].spare]; if (n) n.visible = !!on; this.G.props.spare?.(this.id, !!on); }
  /** a part of the room that moves: tap0 to tap3 (rotation.z -0.55 is open), basket0 and basket1 (position.y, about 0.15 down is in the oil). put them back in leave() */
  node(k) { return W.nodes[k]; }
  // ---- the view -----------------------------------------------------------------------------------------------------
  /** take the camera and the controls: {pos, look, fov, ease}. walking stops, mouse and keys come to your mouse() and key() */
  hold(v) { this.games.hold({ pos: this.toScene(V(...v.pos)), look: this.toScene(V(...v.look)), fov: v.fov || 60, ease: v.ease ?? 4 }); }
  free() { this.games.hold(null); }
  /** a ray from the eye through the cursor, in station space */
  ray() { const c = this.G.cam, r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(this.cursor.x, this.cursor.y), c); const o = this.toLocal(r.ray.origin), d = this.toLocal(r.ray.origin.clone().add(r.ray.direction)).sub(o).normalize(); return new THREE.Ray(o, d); }
  /** where the cursor meets a flat top at height y */
  at(y) { const r = this.ray(), t = (y - r.origin.y) / r.direction.y; return t > 0 ? r.at(t, V()) : null; }
  // ---- orders -------------------------------------------------------------------------------------------------------
  /** the thing is made. r = {score 0..1, note, object}. someone takes it from here, tries it, and tips you */
  serve(t, r = {}) { const i = this.tickets.indexOf(t); if (i < 0) return 0; this.tickets.splice(i, 1); this.out_ = (this.out_ || 0) + 1; return this.G.svc.finish(t.t, { score: r.score ?? 1, object: r.object, by: this.id }); }
  /** ask for one more order now. false if nobody in the room wants anything */
  ask(key) { return this.G.svc.ask(STATIONS[this.id].kind, key); }
  /** how busy it should get by itself: 0 nobody orders but the player, 1 a normal night, 3 slammed */
  set pace(v) { this.games.pace[this.id] = v; } get pace() { return this.games.pace[this.id] ?? 1; }
  /** a line from whoever normally works here */
  say(text) { const a = this.G.crowd.worker?.(this.id); if (a) { a.look(() => this.G.cam.position); a.gt = 4; a.say(text); } }
  get saved() { try { return JSON.parse(localStorage.getItem('bandits-' + this.id) || 'null'); } catch { return null; } }
  set saved(v) { try { localStorage.setItem('bandits-' + this.id, JSON.stringify(v)); } catch { } }
  exit() { this.games.leave(); }
}
export class Games {
  constructor(G) {
    this.G = G; this.mod = {}; this.st = {}; this.busy = {}; this.none = {}; this.pace = {}; this.on = null; this.view = null; this.k = 0; this.eye = { p: V(), q: new THREE.Quaternion(), f: 60 };
    this.things = Object.keys(STATIONS).map((id) => { const s = STATIONS[id], at = B(s.at[0] + cos(s.face * RAD) * .72, s.at[1] + sin(s.face * RAD) * .72, 1.0); return { at: () => at, d: 1.5, r: .24, on: () => !!this.mod[id] && !this.on && !G.P.seat && !G.P.held, label: () => s.label, mini: 1, use: () => this.enter(id) }; });
  }
  /** the class behind a station, fetched once. none, or a broken one, leaves the plain version of that job in place */
  async load(id) {
    if (this.busy[id]) return this.busy[id]; return this.busy[id] = (async () => {
      try { const M = (await import(STATIONS[id].file)).default; if (!M) { this.none[id] = 1; return null; } const c = this.st[id] = new Station(this.G, id, this), g = new M(c); if (g.load) await g.load(); return this.mod[id] = g; } catch (e) { console.error(`The ${id} game did not load, so the plain version stays.`, e); this.none[id] = 1; return null; }
    })();
  }
  has(id) { return !!this.mod[id]; }
  /** ?game=bar puts you straight at the station */
  async start(id) { const s = STATIONS[id], P = this.G.P; if (!s) return; P.x = s.at[0]; P.y = s.at[1]; P.z = 0; P.yaw = s.face; P.pitch = -18; await this.enter(id); }
  /** one mistake in a game is not a reason to throw you out of it. only when it keeps failing for a couple of seconds does it stop, and then it can be started afresh. twice in one visit, and the plain version of the job takes over */
  guard(f) {
    try { return f(); } catch (e) {
      const t = this.G.t, L = this.errs = (this.errs || []).filter((q) => t - q < 3); if (!L.length || t - (this.errAt ?? -9) > 3) { console.error('The mini game slipped:', e); this.errAt = t; } L.push(t); if (L.length < 90 || !this.on) return;
      const id = this.on; console.error('The mini game stopped:', e); this.errs = []; this.leave(true); this.mod[id] = null; this.fails = { ...this.fails, [id]: (this.fails?.[id] || 0) + 1 }; if (this.fails[id] > 1) this.none[id] = 1; else this.busy[id] = null; this.G.ui.note('Something jammed back there. Try it again in a second.', 4);
    }
  }
  async enter(id) {
    const g = await this.load(id), G = this.G, c = this.st[id]; if (!g || this.on) return false; const s = STATIONS[id]; if (G.P.seat) G.P.stand(); G.P.tw = 1; G.P.x = s.at[0]; G.P.y = s.at[1]; G.P.z = 0; G.P.vx = G.P.vy = 0; G.P.yaw = s.face; G.P.pitch = -18;
    this.on = id; c.root.visible = true; c.ui.layer = document.createElement('div'); c.ui.layer.className = 'gm'; document.body.append(c.ui.layer); { const q = c.out = document.createElement('div'); q.className = 'gm out'; q.innerHTML = '<button>Step away</button>'; q.firstChild.onclick = () => this.leave(); document.body.append(q); } c.tipL = null; c.cursor.hide = false; c.tickets.length = 0; G.crowd.work?.(id, true); this.guard(() => g.enter && g.enter()); return true;
  }
  leave(broke) {
    const id = this.on; if (!id) return; const g = this.mod[id], c = this.st[id], G = this.G; try { g.leave && g.leave(); } catch (e) { console.error(e); } this.on = null; this.pd = 0; this.hold(null); c.hands.rest(); c.ui.layer?.remove(); c.ui.layer = null; c.out?.remove(); c.out = null; c.root.visible = false; c.spare(true); for (const t of c.tickets) t.t.s = 'new'; c.tickets.length = 0; G.crowd.work?.(id, false); if (this.out_ > 0) G.notice.did('shift_' + id); this.out_ = 0;
  }
  hold(v) { const G = this.G; if (v && !this.view) { this.eye.p.copy(G.cam.position); this.eye.q.copy(G.cam.quaternion); this.eye.f = G.cam.fov; } const was = this.view; this.view = v; document.body.classList.toggle('held', !!v); if (v && !was) { const c = this.st[this.on].cursor; c.x = c.y = 0; c.down = false; } if (!v) this.dot(null); }
  /** you changed from thumbs to a controller, or the other way, in the middle of a job. a game that keeps its own buttons hears about it through input(kind) */
  input() { const g = this.on && this.mod[this.on]; if (g?.input) this.guard(() => g.input(this.G.ui.md)); }
  /** a controller while a game holds the view. a game with a `pad` of its own does its own reading and gets the plain key presses (false). every other game gets a cursor on the sticks and a mouse button on A and the right trigger.
   *  its `keys` names what the rest press ({4: 'KeyA'}), its `card()` gives a sheet of buttons when one is up, and `hovering()` says the cursor is over something, which slows it */
  pad(q) {
    const id = this.on, g = this.mod[id], c = this.st[id].cursor; if (!g || g.pad) return false; const { L, R, D, hit, rel, dt } = q, S = Math.hypot(...L) >= Math.hypot(...R) ? L : R, l = Math.hypot(...S), P = this.G.pad, say = (kind, b = 0) => this.guard(() => g.mouse?.({ kind, x: c.x, y: c.y, dx: 0, dy: 0, button: b, down: c.down, wheel: 0 })); if (hit[9]) { this.leave(); return true; }
    const card = g.card?.(); if (card) { const B = [...card.querySelectorAll('button')]; let i = B.findIndex((b) => b.classList.contains('fx')); const d = P.tick('y', q.dy || q.dx, dt); if (i < 0 || d) { i = i < 0 ? 0 : max(0, min(B.length - 1, i + d)); B.forEach((b, k) => b.classList.toggle('fx', k === i)); B[i].scrollIntoView({ block: 'nearest' }); } if (R[1]) card.scrollTop += R[1] * 900 * dt; if (hit[0] || hit[7]) B[i].click(); this.pd = 0; return true; }
    const near = !c.down && g.hovering?.() ? .55 : 1, v = (.40 + 1.75 * l * l) * near * (D(6) ? .45 : 1) * (this.G.set.sens ** .5), W = innerHeight / innerWidth; if (l) { c.x = max(-1, min(1, c.x + S[0] * v * 1.35 * W * dt)); c.y = max(-1, min(1, c.y - S[1] * v * dt)); say('move'); }
    if (!this.on) return true; if ((hit[0] || hit[7]) && !this.pd) { this.pd = 1; c.down = true; say('down'); P.buzz(.2, .05, 35); } else if (this.pd && !D(0) && !D(7)) { this.pd = 0; c.down = false; say('up'); P.buzz(.12, 0, 25); }
    for (const i in g.keys || {}) { if (!this.on) return true; if (hit[i]) this.key({ code: g.keys[i], key: '' }, true); if (rel[i]) this.key({ code: g.keys[i], key: '' }, false); } return true;
  }
  /** the small dot follows the cursor while a game holds the view. the real pointer is usually locked away */
  dot(c) { const d = this.de ||= document.querySelector('#dot'); if (!d) return; d.style.left = c ? `${(c.x + 1) * 50}%` : ''; d.style.top = c ? `${(1 - c.y) * 50}%` : ''; d.style.visibility = c && (!this.G.locked && !this.G.pad.on || c.hide) ? 'hidden' : ''; }
  /** every frame, after the player has moved */
  update(dt) {
    const G = this.G, P = G.P; for (const id in STATIONS) if (!this.busy[id] && G.playing && Math.hypot(P.x - STATIONS[id].at[0], P.y - STATIONS[id].at[1]) < 6) this.load(id);
    const id = this.on, c = id && this.st[id], g = id && this.mod[id]; if (id) {
      for (const q of G.svc.open(STATIONS[id].kind)) { q.s = 'made'; const t = { id: q.id, key: q.key, name: (DRINKS[q.key] || FOOD[q.key]).name, you: !!q.me, who: G.svc.who(q), age: 0, wait: q.me ? 240 : 100, t: q }; c.tickets.push(t); this.guard(() => g.ticket && g.ticket(t)); if (!this.on) return; }
      for (const t of [...c.tickets]) { t.age += dt; if (t.age > t.wait && !t.you) { c.tickets.splice(c.tickets.indexOf(t), 1); G.svc.gone(t.t); this.guard(() => g.gone && g.gone(t)); if (!this.on) return; } }
      this.guard(() => g.update && g.update(dt)); if (!this.on) return; if (!this.view && Math.hypot(P.x - STATIONS[id].at[0], P.y - STATIONS[id].at[1]) > STATIONS[id].r) return this.leave();
    }
    const cam = G.cam, e = this.eye, v = this.view; if (v && c) this.dot(c.cursor); this.k = v ? min(1, this.k + dt * 1.6) : max(0, this.k - dt * 2.4); if (v) { const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(v.pos, v.look, V(0, 1, 0))), t = 1 - exp(-v.ease * dt); e.p.lerp(v.pos, t); e.q.slerp(q, t); e.f += (v.fov - e.f) * t; }
    if (this.k > 0) { const s = v ? 1 : this.k * this.k * (3 - 2 * this.k), f = G.fov || cam.fov; cam.position.lerp(e.p, s); cam.quaternion.slerp(e.q, s); const w = f + (e.f - f) * s; if (abs(cam.fov - w) > .01) { cam.fov = w; cam.updateProjectionMatrix(); this.fv = 1; } cam.updateMatrixWorld(true); } else if (this.fv) { this.fv = 0; if (G.fov) { cam.fov = G.fov; cam.updateProjectionMatrix(); } }
  }
  // ---- what the player does with mouse and keys while a game holds the view. true = the bar should ignore it ----------
  key(e, down) { const id = this.on; if (!id) return false; const g = this.mod[id]; if (down && (e.code === 'Escape' || e.code === 'KeyX')) { if (!e.repeat && !this.guard(() => g.stepBack?.())) this.leave(); return true; } let used = false; if (g.key) used = this.guard(() => g.key({ code: e.code, key: e.key, down, repeat: e.repeat })); return !!this.view || used === true; }
  mouse(kind, e, dx = 0, dy = 0) {
    if (!this.on || !this.view) return false; const c = this.st[this.on].cursor, G = this.G; if (G.locked) { const k = 2.1 / innerHeight * G.set.sens; c.x = max(-1, min(1, c.x + dx * k * innerHeight / innerWidth)); c.y = max(-1, min(1, c.y - dy * k)); } else { c.x = e.clientX / innerWidth * 2 - 1; c.y = 1 - e.clientY / innerHeight * 2; } if (kind === 'down' && !e.button) c.down = true; if (kind === 'up' && !e.button) c.down = false;
    const g = this.mod[this.on]; if (g.mouse) this.guard(() => g.mouse({ kind, x: c.x, y: c.y, dx, dy, button: e.button || 0, down: c.down, wheel: e.deltaY || 0 })); return true;
  }
  tips() { return this.on ? this.st[this.on].tipL || [['Esc', 'Step away']] : null; }
}
