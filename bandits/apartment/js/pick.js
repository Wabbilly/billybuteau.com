// What you are pointing at. The cursor feels for the real shape of things, and if it only just misses, for whatever is closest. Also the line round it.
import * as THREE from 'three';
const { min, max, abs, tan, cos, sin, PI, acos, atan, hypot } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mask = (lv) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { lv: { value: lv }, fi: { value: 0 } }, vertexShader: 'varying float z; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); z=-v.z; gl_Position=projectionMatrix*v; }', fragmentShader: 'uniform float lv,fi; varying float z; void main(){ gl_FragColor=vec4(lv,z,1.,fi); }' });
const RING = [[1, 0], [.707, .707], [0, 1], [-.707, .707], [-1, 0], [-.707, -.707], [0, -1], [.707, -.707]];
export class Pick {
  constructor(G) {
    this.G = G; this.N = G.W.nodes; this.m1 = mask(1); this.m2 = mask(.62); this.sc = new THREE.Scene(); this.sc.matrixWorldAutoUpdate = false; this.rc = new THREE.Raycaster(); this.rc.near = .02; this.rc.far = 4; this.k = 0; this.cur = null; this.more = []; this.mt = 0; this.box = {};
  }
  /** a stand-in for one mesh: the same corners, only ever drawn as a mask */
  one(m, src = m) { const q = m.userData.pk ||= new THREE.Mesh(m.geometry, this.m1); q.matrixAutoUpdate = q.matrixWorldAutoUpdate = false; q.userData.src = src; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); return q; }
  /** a piece of the room that was built in one lump: every triangle inside the box (x0,x1,y0,y1,z0,z1, builder's axes) made of one of these materials */
  cut(cat, b, mats, take) {
    const M = this.N[cat], g = M.geometry, I = g.index, P = g.attributes.position, ix = [], pc = V(), gr = g.groups, of = M.geometry.userData.gn ||= (this.G.W.D.meshes.find((e) => e.cat === cat) || this.G.W.D.nodes.find((e) => e.name === cat)).groups.map((r) => r[0]), off = M.position; let mi = -1;
    const inn = (i) => { const x = P.getX(i) + off.x, z = P.getY(i) + off.y, y = -(P.getZ(i) + off.z); return x >= b[0] && x <= b[1] && y >= b[2] && y <= b[3] && z >= b[4] && z <= b[5]; };
    gr.forEach((q, k) => { if (mats && !mats.includes(of[k])) return; for (let i = q.start; i < q.start + q.count; i += 3) { const a = I.getX(i), c = I.getX(i + 1), d = I.getX(i + 2); if (a !== c && inn(a) && inn(c) && inn(d)) { ix.push(a, c, d); mi = k; if (take) { I.setX(i, a); I.setX(i + 1, a); I.setX(i + 2, a); } } } }); if (take) I.needsUpdate = true; if (!ix.length) return null;
    const re = new Map(), J = ix.map((i) => { let q = re.get(i); if (q === undefined) re.set(i, q = re.size); return q; }), n = re.size, o = new THREE.BufferGeometry(), A = take ? Object.keys(g.attributes) : ['position']; for (const k of A) { const s = g.attributes[k], a = new s.array.constructor(n * s.itemSize); for (const [i, q] of re) for (let c = 0; c < s.itemSize; c++) a[q * s.itemSize + c] = s.array[i * s.itemSize + c]; o.setAttribute(k, new THREE.BufferAttribute(a, s.itemSize, s.normalized)); } o.setIndex(J); o.computeBoundingSphere();
    const r = new THREE.Mesh(o, take ? [M.material].flat()[mi] : this.m1); if (!take) { r.matrixAutoUpdate = r.matrixWorldAutoUpdate = false; r.userData.src = M; r.userData.own = 1; } return r;
  }
  /** cut once, when it is first needed */
  part(k, ...a) { return () => (this.box[k] ??= [this.cut(...a)].filter(Boolean)); }
  parts(...f) { return () => f.flatMap((q) => (typeof q === 'function' ? q() : q)); }
  /** a plain shape where there is a place but no thing */
  ghost(g, p, ry = 0) { const m = new THREE.Mesh(g, this.m1); m.position.copy(p); m.rotation.y = ry; m.updateMatrixWorld(true); g.computeBoundingSphere(); m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.userData.own = 1; return m; }
  /** the shapes of a thing, ready to test and draw */
  shapes(t, h = t.hi) {
    if (!h) return null; let L = typeof h === 'function' ? h() : h; if (!L) return null; if (!Array.isArray(L)) L = [L]; const out = [];
    for (const o of L) { if (!o) continue; if (o.userData.own) { out.push(o); continue; } if (o.isMesh) { out.push(this.one(o)); continue; } const c = o.userData.pl; if (c && c.n === o.children.length) { out.push(...c.L); continue; } const l = [], seen = new Set(); o.traverse((m) => { if (m.isMesh && !m.isInstancedMesh && !seen.has(m.geometry) && m.geometry.index) { seen.add(m.geometry); l.push(this.one(m)); } }); o.userData.pl = { n: o.children.length, L: l }; out.push(...l); }
    for (const q of out) { const s = q.userData.src; if (s) q.matrixWorld.copy(s.matrixWorld); } return out.length ? out : null;
  }
  ball(L) { const c = V(), a = V(), r = []; let n = 0, R = 0; for (const q of L) { const s = q.geometry.boundingSphere; r.push([a.copy(s.center).applyMatrix4(q.matrixWorld).clone(), s.radius * q.matrixWorld.getMaxScaleOnAxis()]); c.add(r[n++][0]); } c.multiplyScalar(1 / n); for (const [p, q] of r) R = max(R, p.distanceTo(c) + q); return [c, R]; }
  hit(L, O, d) { this.rc.ray.origin.copy(O); this.rc.ray.direction.copy(d); const H = []; for (const q of L) q.raycast(this.rc, H); let b = 9; for (const h of H) b = min(b, h.distance); return b; }
  /** how far the ray misses it, in steps: 0 is on it, 1 to 3 is near it, 9 is nowhere near. and how far away it is */
  feel(L, O, d, R_, most = 3) {
    const [c, R] = this.ball(L), v = c.sub(O), D = v.length(), a = acos(min(1, max(-1, v.dot(d) / D))) - (D > R ? Math.asin(min(1, R / D)) : 3); if (a > R_[most - 1] * 1.05 && a > 0) return [9, D, R]; let h = this.hit(L, O, d); if (h < 9) return [0, h, R]; if (!most) return [9, D, R];
    const u = V(0, 1, 0).cross(d).normalize(), w = d.clone().cross(u), q = V(); for (let k = 0; k < most; k++) { const s = tan(R_[k]); for (const [x, y] of RING) { h = this.hit(L, O, q.copy(d).addScaledVector(u, x * s).addScaledVector(w, y * s).normalize()); if (h < 9) return [k + 1, h, R]; } } return [9, D, R];
  }
  /** the three circles round the cursor, as angles. bigger for a thumb */
  rings() { const G = this.G, px = 2 * tan(G.cam.fov * PI / 360) / innerHeight, z = max(1, innerHeight / 900), L = !G.lean?.on ? [12, 28, 48] : G.ui.touch ? [14, 28, 46] : G.pad?.on ? [12, 26, 44] : [8, 18, 30]; return L.map((p) => p * z * px); }
  /** everything else that would take what you are holding */
  others() {
    const G = this.G, L = []; if (!G.P.held || !G.lean?.on) return L; for (const t of G.things()) { if (t === G.P.th || !t.hi || !(t.v || t.acc || t.it) || t.on && !t.on()) continue; const l = t.label(); if (!l || l === ' ') continue; const p = typeof t.at === 'function' ? t.at() : t.at; if (!p || p.distanceTo(G.cam.position) > (t.d || 1.9)) continue; L.push(t); } return L;
  }
  /** the rest of the apartment: a line, but aimed at the way it always was. found by where they are */
  dress(T) {
    const N = this.N, n = (...k) => () => k.map((q) => N[q]).filter(Boolean), c = (r, x, y, z, a, b, d, e = d, mats) => { const bx = [x - a, x + a, y - b, y + b, z - d, z + e], f = ['V', 'A'].map((q) => this.part(`${q}${r}_${x}_${y}_${z}`, q + r, bx, mats)); return () => f.flatMap((q) => q()); }, sw = (r, x, y, z) => [x, y, z, c(r, x, y, z, .055, .055, .08)];
    const L = [[2.49, 2.07, .35, n('bdoor'), 1.2], [6.79, .21, 1.23, n('lampa')], [8.90, .27, 1.40, c(2, 8.90, .27, 1.40, .23, .23, 1.39, .40, ['brass', 'bulb_floor', 'fblack', 'sh_floor'])], [9.62, .27, 1.08, c(2, 9.62, .27, 1.08, .19, .19, .335, .25)], [3.66, 3.15, 1.79, c(1, 3.66, 3.15, 1.79, .15, .15, .275, .30)], [.22, 3.96, .92, c(0, .22, 3.96, .92, .20, .20, .36, .26)], [.44, 1.03, 1.16, c(0, .44, 1.03, 1.16, .20, .20, .36, .26)],
      sw(2, 6.53, .81, 1.365), sw(1, 5.22, .80, 1.36), sw(0, 3.05, 2.72, 1.27), sw(2, 10.5, 2.04, 1.25), sw(3, 11.54, 2.23, 1.25), sw(4, 9.55, 2.15, 1.25), sw(5, 11.29, -.32, 1.26), [4.62, 2.48, 1.88, c(1, 4.617, 2.475, 1.88, .022, .022, .10, .50)], [4.70, 2.48, 2.0, c(1, 4.698, 2.482, 2.0, .022, .022, .10, .40)], [.03, 1.60, 1.05, n('blind0', 'blindbar0'), .02], [.03, 3.24, 1.25, n('blind1', 'blindbar1'), .02],
      [6.79, .32, .86, n('case', 'lid')], [7.94, .40, .24, c(2, 7.94, .33, .24, .33, .15, .19, .19)], [8.11, .24, 1.09, n('tvscr')], [6.56, .78, 1.49, c(2, 6.56, .78, 1.49, .05, .07, .12)], [11.53, 1.62, .35, n('d2'), 1.0], [9.81, 2.14, .35, n('d4'), .7], [10.75, 0, .35, n('d5'), .7], [10.33, 3.38, 1.62, n('med')], [9.94, 3.08, .31, n('cab4')], [9.20, 2.75, .66, n('tlid4'), .3], [11.04, -1.76, .57, n('tlid5'), .3],
      [12.92, 2.22, 2.33, c(3, 12.92, 2.22, 2.33, .30, .30, .20, .22)], [12.51, .52, 1.30, c(3, 12.505, .523, 1.30, .055, .055, .16, .12)], [14.13, 1.85, .66, c(3, 14.13, 1.85, .66, .07, .07, .155, .16)], [13.25, .53, 1.11, n('mon2')], [12.40, .99, 1.74, n('tv2scr')], [14.05, 3.02, 1.55, n('b2blind', 'b2bar'), .1], [14.05, 1.18, 1.75, n('cur20', 'cur21')], [10.62, 2.75, 1.35, n('cur4')], [11.24, -2.10, 1.49, n('cur5')], [14.08, 1.17, .70, c(3, 14.12, 1.17, .72, .22, .32, .21)], [14.13, .53, .86, c(3, 14.14, .53, .86, .10, .13, .13, .16)], [13.90, 1.86, .41, n('ndr')],
      [10.35, 3.34, .93, c(4, 10.35, 3.36, .92, .13, .12, .07, .13, ['chr'])], [9.17, 2.92, .68, c(4, 9.14, 2.92, .68, .06, .06, .05)], [11.03, 2.20, .98, c(4, 11.03, 2.19, .98, .11, .07, .11)], [11.39, -1.15, 1.08, c(5, 11.39, -1.15, 1.08, .13, .13, .09, .13, ['chr'])], [11.34, -1.93, .82, c(5, 11.36, -1.93, .82, .06, .06, .05)], [10.70, -2.74, 1.04, c(5, 10.70, -2.74, 1.04, .07, .11, .11)], [11.03, 2.25, .60, c(4, 11.03, 2.23, .60, .07, .11, .08)], [9.09, 3.18, .91, n('roll4')], [11.01, -2.46, .59, n('box5', 'cool5')]];
    for (const t of T) { if (t.hi || t.hl || t.seat) continue; let p = null; try { p = typeof t.at === 'function' ? t.at() : t.at; } catch { } if (!p) continue; let b = null, bd = 9; for (const q of L) { const d = hypot(q[0] - p.x, q[1] + p.z, (q[2] - p.y) * (q[4] ? .2 : 1)); if (d < (q[4] || .06) && d < bd) { bd = d; b = q; } } if (b) t.hl = b[3]; }
  }
  /** once a frame: who gets a line */
  update(dt) {
    const G = this.G, t = G.set.line !== false && G.playing && !G.frozen && !G.P.eat.o && !(G.lean.on && G.lean.over && !G.ui.touch) && !G.cook.act ? G.P.th : null, l = (t?.hi || t?.hl) && t.label(), c = l && l !== ' ' || (t?.hi || t?.hl) && t.altLabel?.() ? t : null; if (c !== this.cur) { this.cur = c; if (c) this.k = min(this.k, .35); } this.k += ((c ? 1 : 0) - this.k) * (1 - Math.exp(-(c ? 20 : 14) * dt)); if (this.k < .02 && !c) this.k = 0;
    if ((this.mt -= dt) < 0) { this.mt = .14; this.more = G.set.line === false || G.cook.act ? [] : this.others(); }
  }
  /** fill the mask. false when there is nothing to draw */
  fill() {
    const S = this.sc, c = this.cur || (this.k > 0 ? this.last : null); for (const q of S.children) q.parent = null; S.children.length = 0; if (this.cur) this.last = this.cur; const put = (t, m) => { for (const q of this.shapes(t, t.see || t.hi || t.hl) || []) { if (q.parent) continue; q.material = m; S.children.push(q); q.parent = S; } }; if (c) put(c, this.m1); for (const t of this.more) if (t !== c && (!t.on || t.on())) put(t, this.m2); this.m1.uniforms.lv.value = this.k; if (c && c !== this.fc) { const L = this.shapes(c, c.see || c.hi || c.hl); this.fc = c; this.m1.uniforms.fi.value = L ? 1 - min(1, max(0, (this.ball(L)[1] - .10) / .14)) : 0; } return S.children.length > 0;
  }
}
