// The home menu as things in the street: raised letters and six little lamps standing in the same plane as the corner sign.
// The page keeps invisible buttons on top of them, so mouse, touch, keyboard and screen readers all work as usual.
import * as THREE from 'three';
import { B } from './items.js';
import { damp } from './crowd.js';
const { min, max, PI } = Math, R2 = Math.SQRT1_2, PX = 860, CREAM = [1, .86, .66];
// each hour's lamp has the color of its own light
export const LAMPS = { day: [1, .93, .74], grey: [.80, .88, .96], gold: [1, .62, .20], dusk: [.42, .56, 1], night: [.52, .40, .95], close: [1, .97, .92] };
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/** one word, drawn over whatever stands in the street (on a small screen the stop sign would cover it). front face, dark sides built from thin layers, and a soft shadow behind so it reads against a bright sky too */
class Word {
  constructor(size, thick) { this.size = size; this.thick = thick; this.g = new THREE.Group(); this.c = document.createElement('canvas'); this.s = document.createElement('canvas'); this.lit = 0; this.w = 0; }
  set(text, fit) {
    if (text === this.text) return; this.text = text; const x = this.c.getContext('2d'); let px = 200; x.font = `700 ${px}px Sai`; if (fit) this.size = fit / (x.measureText(text).width / px);
    px = Math.round(this.size * PX); x.font = `700 ${px}px Sai`; const pad = Math.ceil(px * .35), tw = Math.ceil(x.measureText(text).width), W = this.c.width = tw + pad * 2, H = this.c.height = Math.ceil(px * 1.7); x.font = `700 ${px}px Sai`; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.fillText(text, pad, px * 1.16);
    this.w = tw / PX; const s = this.s.getContext('2d'); this.s.width = W >> 1; this.s.height = H >> 1; s.filter = `blur(${px * .055}px)`; for (let i = 0; i < 2; i++) s.drawImage(this.c, 0, 0, W >> 1, H >> 1); s.globalCompositeOperation = 'source-in'; s.filter = 'none'; s.fillStyle = '#000'; s.fillRect(0, 0, W, H);
    for (const o of this.g.children) { o.geometry.dispose(); o.material.map.dispose(); o.material.dispose(); } this.g.clear(); const w = W / PX, h = H / PX, N = 9, P = [], U = [], I = [], cx = w / 2 - pad / PX, cy = h / 2 - (H - px * 1.16) / PX; // origin: left end of the baseline
    for (let k = 0; k < N; k++) { const z = this.thick * k / N; P.push(cx - w / 2, cy - h / 2, z, cx + w / 2, cy - h / 2, z, cx + w / 2, cy + h / 2, z, cx - w / 2, cy + h / 2, z); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I); const map = tex(this.c), plane = (z) => { const q = new THREE.PlaneGeometry(w, h); q.translate(cx, cy, z); return q; };
    this.sh = new THREE.Mesh(plane(-.004), new THREE.MeshBasicMaterial({ map: tex(this.s), transparent: true, depthWrite: false, depthTest: false })); this.sh.position.set(.004, -.006, 0); this.back = new THREE.Mesh(plane(-.008), this.sh.material.clone()); const wide = this.wide ||= document.createElement('canvas'), q = wide.getContext('2d'); wide.width = W >> 2; wide.height = H >> 2; q.filter = `blur(${px * .045}px)`; for (let i = 0; i < 3; i++) q.drawImage(this.c, 0, 0, W >> 2, H >> 2); q.globalCompositeOperation = 'source-in'; q.filter = 'none'; q.fillStyle = '#000'; q.fillRect(0, 0, W, H); this.back.material.map = tex(wide);
    this.side = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ map, alphaTest: .5, transparent: true, depthWrite: false, depthTest: false })); this.face = new THREE.Mesh(plane(this.thick), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false })); this.back.renderOrder = 49; this.sh.renderOrder = 50; this.side.renderOrder = 51; this.face.renderOrder = 52; this.g.add(this.back, this.sh, this.side, this.face);
  }
  /** the faces are lit from inside at every hour. by day the shade behind them is deeper and the one you point at turns the sign's orange, since a glow doesn't show in the sun */
  light(v, ex, a, day, hot) {
    if (!this.face) return; const F = this.face.material, S = this.side.material, k = day * hot, u = v * (1 + .45 * day); F.opacity = a; this.sh.material.opacity = a * (.75 + .25 * day); this.back.material.opacity = a * (.30 + .62 * day); this.side.visible = a > .5;
    const f = CREAM.map((c, i) => u * (c * (1 - k) + [1.05, .34, .13][i] * k)), e = CREAM.map((c, i) => (c * (.05 + v * [.16, .07, .04][i])) * (1 - day * .75)); F.color.setRGB(...f.map((q) => q / ex)); S.color.setRGB(...e.map((q) => q / ex));
  }
}

export class Letters {
  constructor(G, hours, names) {
    this.G = G; this.hours = hours; this.names = names; this.root = new THREE.Group(); this.root.matrixAutoUpdate = false; this.in = new THREE.Group(); this.root.add(this.in); this.on = 0; this.hot = null; this.peek = null; this.box = {};
    this.go = new Word(.30, .026); this.name = new Word(.088, .012); this.set = new Word(.088, .012); this.exit = new Word(.088, .012); this.in.add(this.go.g, this.name.g, this.set.g, this.exit.g);
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(54, 48, 4, 64, 64, 60); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#e4e4e4'); g.addColorStop(.88, '#a2a2a2'); g.addColorStop(1, '#6e6e6e'); x.fillStyle = g; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); const t = tex(c);
    this.lamps = hours.map((k) => { const m = new THREE.Mesh(new THREE.CircleGeometry(.030, 40), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })), cup = new THREE.Mesh(new THREE.CylinderGeometry(.038, .038, .014, 40), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false })); cup.rotation.x = PI / 2; m.position.z = .013; cup.position.z = .005; cup.renderOrder = 51; m.renderOrder = 53; const o = new THREE.Group(); o.add(cup, m); this.in.add(o); return { k, o, m, cup, v: 0 }; });
    this.ready = document.fonts.load('700 100px Sai', 'Play Settings Back to wabbilly.com').then(() => { this.go.set('Play'); this.set.set('Settings'); this.exit.set('Back to wabbilly.com'); this.label(); this.lay(); if (!this.gone) G.add(this.root); });
  }
  label() { this.name.set(this.names[this.peek || this.G.set.time] || 'Night'); }
  /** one column: the way in, the six lamps, the hour they are set to, settings, and the way out.
      row = how tall a line is, wide = how far the lamps spread. the screen decides both (home.js), so a thumb always has room */
  lay(row = this.row || .122, wide = this.lw || 0) {
    const cap = this.go.size * .70, w = this.lw = max(wide, this.go.w), y1 = -cap - .034 - row * .5; this.row = row; this.go.g.position.set(0, -cap, 0); this.lamps.forEach((l, i) => l.o.position.set(.038 + (w - .076) * i / 5, y1, 0));
    [this.name, this.set, this.exit].forEach((o, i) => o.g.position.set(0, y1 - row * (i + 1) - .032, 0)); this.high = cap + .034 + row * 4; this.wide = max(w, this.exit.w);
  }
  /** at: the point on the sign's plane the block hangs from. side = its right edge middle, else its top middle */
  place(at, side, k = 1) { const p = B(...at), r = new THREE.Vector3(R2, 0, -R2), u = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(R2, 0, R2), w = this.wide || .6; this.root.matrix.makeBasis(r, u, n).setPosition(p); this.in.scale.setScalar(k); this.in.position.set(side ? -w * k : -w * k / 2, side ? (this.high || .7) * k / 2 : 0, 0); this.root.updateMatrixWorld(true); this.k = k; }
  /** where to press for each thing: whole lines, touching each other, so there is nothing to miss between them */
  rects() {
    const c = this.go.size * .7, h = this.row / 2, y1 = this.lamps[0].o.position.y, W = this.lw, p = (W - .076) / 10, R = { go: [-.03, -c - .034, max(W, this.go.w) + .03, .05] };
    this.lamps.forEach((l) => { const x = l.o.position.x; R[l.k] = [x - p, y1 - h, x + p, y1 + h]; }); ['name', 'set', 'exit'].forEach((k, i) => { const y = y1 - this.row * (i + 1); R[k] = [-.03, y - h, max(this[k].w, W * .6) + .03, y + h]; }); return R;
  }
  step(dt, shown, t, leaving) {
    const ex = this.G.ex || 1, day = this.day = damp(this.day ?? this.G.day, this.G.day, 12, dt), up = (d) => (!shown ? 0 : min(1, max(0, (t - d) / .35))), a = leaving ? max(0, 1 - leaving / .16) : 1; this.root.visible = shown && a > .01;
    if (!this.root.visible || !this.go.face) return; const w = (o, key, base, d) => { o.lit = damp(o.lit, (this.hot === key ? base * 1.65 : base) * (leaving ? .12 : 1), leaving ? 26 : 14, dt); o.hot = damp(o.hot || 0, this.hot === key ? 1 : 0, 14, dt); o.light(max(.02, o.lit * up(d)), ex, up(d) * a, day, o.hot); };
    w(this.go, 'go', 1.75, .55); w(this.name, 'name', 1.15, .85); w(this.set, 'set', 1.15, .95); w(this.exit, 'exit', 1.15, 1.05);
    this.lamps.forEach((l, i) => { const on = this.G.set.time === l.k; l.v = damp(l.v, (on ? 3.0 : this.hot === l.k ? 1.4 : .34) * (leaving ? .1 : 1), 14, dt); const u = up(.70 + i * .04), c = LAMPS[l.k]; l.m.material.color.setRGB(...c.map((q) => q * l.v * u / ex)); l.m.material.opacity = u * a; l.cup.visible = u * a > .5; l.cup.material.color.setRGB(...c.map((q) => (.035 + q * l.v * .05) / ex)); });
  }
}
