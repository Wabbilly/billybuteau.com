// Loose liquid: streams that fall and break, drops, and puddles that spread, run over the edge and get wiped up.
import * as THREE from 'three';
import * as W from '../../world.js';
import { ING, lin } from './models.js';
const { sin, cos, PI, min, max, abs, sqrt, random, floor, exp } = Math, TAU = PI * 2, cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const U = W.U;
/** a mix {gin: 2, ...} -> colour as light: [r, g, b, how thick]. writes into out */
export function tint(mix, out, foam = 0) {
  let w = 0, a = 0, n = 0, r = 0, g = 0, b = 0, R = 0, G = 0, B = 0; for (const k in mix) { const q = mix[k]; if (!(q > 0)) continue; const s = ING[k]; if (!s) continue; const al = s.a ?? .85, u = q * (Math.pow(al, 1.5) + .06); w += u; a += q * al; n += q; r += s.c[0] * u; g += s.c[1] * u; b += s.c[2] * u; R += s.hi[0] * u; G += s.hi[1] * u; B += s.hi[2] * u; }
  if (!w) { out[0] = out[1] = out[2] = .7; out[3] = .3; if (out.length > 4) out[4] = out[5] = out[6] = .8; return out; } out[0] = lin(r / w); out[1] = lin(g / w); out[2] = lin(b / w); out[3] = cl(a / n, .14, .98); if (out.length > 4) { out[4] = lin(R / w); out[5] = lin(G / w); out[6] = lin(B / w); } if (foam > 0) { for (let i = 0; i < 3; i++) out[i] += (.92 - out[i]) * foam; out[3] = max(out[3], foam); } return out;
}
const ENV = `uniform samplerCube uEnv0; uniform vec3 uP0,uMn,uMx; uniform float uEnvOn,uPsx;
vec3 envAt(vec3 R,vec3 P,float l){ vec3 a=(uMx-P)/R,b=(uMn-P)/R,f=max(a,b); float t=min(min(f.x,f.y),f.z); if(t<0.) t=2.; return textureLod(uEnv0,P+R*t-uP0,l).rgb; }`;
const pick = (...k) => Object.fromEntries(k.map((q) => [q, U[q]]));
const BL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
export const amb = { value: W.amb0() };
/** thin moving liquid: a coloured body, bright edges, a hard little highlight. colour and thickness come per point */
const wetMat = () => new THREE.ShaderMaterial({ ...BL, side: THREE.DoubleSide, uniforms: { ...pick('uEnv0', 'uP0', 'uMn', 'uMx', 'uEnvOn', 'uPsx', 'uSnap'), uAmb: amb },
  vertexShader: 'attribute vec4 tint; varying vec4 vT; varying vec3 vN,vW; uniform float uPsx; uniform vec2 uSnap; void main(){ vT=tint; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; vec4 p=projectionMatrix*viewMatrix*w; if(uPsx>.5&&p.w>.05){ vec2 q=p.xy/p.w; q=floor(q*uSnap+.5)/uSnap; p.xy=q*p.w; } gl_Position=p; }',
  fragmentShader: `precision highp float; varying vec4 vT; varying vec3 vN,vW; uniform vec3 uAmb[6]; ${ENV}
  void main(){ vec3 V=normalize(cameraPosition-vW),N=normalize(vN); if(dot(N,V)<0.) N=-N; vec3 q=N*N, A=q.x*(N.x>0.?uAmb[0]:uAmb[1])+q.y*(N.y>0.?uAmb[2]:uAmb[3])+q.z*(N.z>0.?uAmb[4]:uAmb[5]); vec3 all=(uAmb[0]+uAmb[1]+uAmb[2]+uAmb[3]+uAmb[4]+uAmb[5])*.1667;
    float nv=max(dot(N,V),0.),F=.05+.95*pow(1.-nv,4.),thick=mix(.55,1.,nv),al=clamp(vT.a*thick,0.,1.); vec3 L=A*.6+all*.7; vec3 c=vT.rgb*L*al*1.25; float clear=1.-smoothstep(.75,1.,vT.a); c+=envAt(reflect(-V,N),vW,uPsx>.5?4.:1.)*F*uEnvOn*.8; c+=all*pow(1.-nv,3.)*.35*clear; al=clamp(al+F*.45,0.,1.); gl_FragColor=vec4(c,al); }` });
let WM = null; export const wet = () => WM ||= wetMat();

// ---- a stream: beads thrown one after another, with a skin drawn over them ----------------------------------------------------
const NN = 30, NS = 6;
export class Stream {
  constructor(root, hit) {
    this.hit = hit; this.n = []; for (let i = 0; i < NN; i++) this.n.push({ on: 0, x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0, q: 0, r: 0, id: 0, src: null, in: null, k: 0 }); this.i = 0; this.id = 0; this.acc = 0; this.was = 0; this.lx = this.ly = this.lz = 0;
    const g = this.g = new THREE.BufferGeometry(), nv = NN * NS; this.P = new Float32Array(nv * 3); this.N = new Float32Array(nv * 3); this.C = new Float32Array(nv * 4); const I = []; for (let a = 0; a < NN - 1; a++) for (let j = 0; j < NS; j++) { const p = a * NS + j, q = a * NS + (j + 1) % NS; I.push(p, p + NS, q + NS, p, q + NS, q); }
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.N, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('tint', new THREE.BufferAttribute(this.C, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I); const m = this.m = new THREE.Mesh(g, wet()); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; root.add(m); this.live = 0;
  }
  /** pour q ounces from (x, y, z) this frame. src = {mix, c: colour, ...} travels with it */
  emit(x, y, z, vx, vy, vz, q, src, dt, kr = 1) {
    const c = max(1, Math.round(dt * 60)), first = !this.was; if (first) { this.id++; this.lx = x; this.ly = y; this.lz = z; }
    for (let k = 1; k <= c; k++) { const n = this.n[this.i = (this.i + 1) % NN], f = k / c, back = dt * (1 - f); n.on = 1; n.vx = vx + (random() - .5) * .02; n.vy = vy; n.vz = vz + (random() - .5) * .02; n.x = this.lx + (x - this.lx) * f + n.vx * back; n.y = this.ly + (y - this.ly) * f + n.vy * back - 4.9 * back * back; n.z = this.lz + (z - this.lz) * f + n.vz * back; n.vy -= 9.8 * back; n.q = q / c; n.r = kr * .0036 * sqrt(cl(q / dt / 1.5, .10, 4)) * (.90 + .2 * random()); n.id = this.id; n.src = src; n.in = null; n.k = 0; }
    this.lx = x; this.ly = y; this.lz = z; this.was = 2; this.live = NN;
  }
  step(dt) {
    if (this.was > 0) this.was--; if (!this.live) return; let any = 0; for (const n of this.n) { if (!n.on) continue; n.px = n.x; n.py = n.y; n.pz = n.z; n.vy -= 9.8 * dt; n.x += n.vx * dt; n.y += n.vy * dt; n.z += n.vz * dt; n.k += dt; this.hit(n); if (n.k > 1.2) n.on = 0; if (n.on) any = 1; }
    this.draw(any); if (!any && !this.was) { this.live = 0; this.m.visible = false; }
  }
  draw(any) {
    const { P, N, C } = this; let r = 0; this.m.visible = !!any; if (!any) return; let last = null; const cap = (n, rr) => { for (let j = 0; j < NS; j++) { const v = (r * NS + j) * 3, a = j / NS * TAU, c = cos(a), s = sin(a), sq = sqrt(n.vx * n.vx + n.vz * n.vz) / (abs(n.vy) + .3); P[v] = n.x + c * rr * (1 + sq * .4); P[v + 1] = n.y; P[v + 2] = n.z + s * rr; N[v] = c; N[v + 1] = .1; N[v + 2] = s; const w = (r * NS + j) * 4, t = n.src.c; C[w] = t[0]; C[w + 1] = t[1]; C[w + 2] = t[2]; C[w + 3] = t[3]; } r++; };
    for (let k = 1; k <= NN && r < NN; k++) { const n = this.n[(this.i + k) % NN]; if (!n.on) { last = null; continue; } const rr = n.r / sqrt(max(1, abs(n.vy) * .85)); if (!last || last.id !== n.id) cap(n, 0); else cap(n, rr); last = n; const nx = this.n[(this.i + k + 1) % NN]; if (r < NN && (!nx.on || nx.id !== n.id || k === NN) && !(k === NN && this.was)) { cap(n, 0); } }
    if (last && this.was && r < NN) { const s = { x: this.lx, y: this.ly, z: this.lz, vx: 0, vy: 0, vz: 0, src: last.src }; void s; }
    while (r < NN) { const a = (r - 1) * NS * 3; for (let j = 0; j < NS * 3; j++) P[r * NS * 3 + j] = P[a + (j % 3)]; for (let j = 0; j < NS; j++) C[(r * NS + j) * 4 + 3] = 0; r++; }
    const g = this.g.attributes; g.position.needsUpdate = g.normal.needsUpdate = g.tint.needsUpdate = true;
  }
  clear() { for (const n of this.n) n.on = 0; this.live = this.was = 0; this.m.visible = false; }
}
// ---- drops: splashes, squirts, foam running down a glass -------------------------------------------------------------------------
const ND = 110, OV = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], OF = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]];
export class Drops {
  constructor(root, land) {
    this.land = land; this.d = Array.from({ length: ND }, () => ({ on: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, q: 0, c: [1, 1, 1, 1], mix: null, t: 0, run: null })); this.i = 0; this.live = 0; const g = this.g = new THREE.BufferGeometry(); this.P = new Float32Array(ND * 18); this.N = new Float32Array(ND * 18); this.C = new Float32Array(ND * 24); const I = []; for (let k = 0; k < ND; k++) { OV.forEach((o, j) => { for (let q = 0; q < 3; q++) this.N[(k * 6 + j) * 3 + q] = o[q]; }); for (const f of OF) I.push(...f.map((q) => q + k * 6)); }
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.N, 3)); g.setAttribute('tint', new THREE.BufferAttribute(this.C, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I); const m = this.m = new THREE.Mesh(g, wet()); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; root.add(m);
  }
  /** q = how much liquid it leaves behind. run = {v, a}: it slides down the outside of that glass instead of flying */
  add(x, y, z, vx, vy, vz, r, c, mix, q = 0, run = null) { const d = this.d[this.i = (this.i + 1) % ND]; d.on = 1; d.x = x; d.y = y; d.z = z; d.vx = vx; d.vy = vy; d.vz = vz; d.r = r; d.c[0] = c[0]; d.c[1] = c[1]; d.c[2] = c[2]; d.c[3] = c[3]; d.mix = mix; d.q = q; d.t = 0; d.run = run; this.live = 1; }
  burst(x, y, z, n, sp, c, mix, q = 0, r = .0022) { for (let i = 0; i < n; i++) { const a = random() * TAU, s = sp * (.3 + random() * .8); this.add(x, y, z, cos(a) * s * .6, s * (.7 + random() * .7), sin(a) * s * .6, r * (.5 + random() * .8), c, mix, q / n); } }
  step(dt) {
    if (!this.live) return; let any = 0; const { P, C } = this; for (let k = 0; k < ND; k++) { const d = this.d[k]; let r = 0, st = 1; if (d.on) { any = 1; d.t += dt; if (d.run) { const v = d.run; d.y -= (.05 + d.vy) * dt; const rr = v.rAt(d.y - v.y) + .0012; d.x = v.x + cos(d.vx) * rr; d.z = v.z + sin(d.vx) * rr; if (d.y < v.y + .004 || d.t > 3 || v.held) { d.on = 0; this.land(d, v.y); } } else { const oy = d.y; d.vy -= 9.8 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const h = this.floor(d.x, d.z); if (d.y < h && oy >= h - .03 || d.y < 0 || d.t > 1.5) { d.on = 0; this.land(d, h); } st = 1 + min(1.6, abs(d.vy) * .5); } r = d.r; } const o = k * 18; for (let j = 0; j < 6; j++) { const v = OV[j]; P[o + j * 3] = d.x + v[0] * r; P[o + j * 3 + 1] = d.y + v[1] * r * st; P[o + j * 3 + 2] = d.z + v[2] * r; const w = k * 24 + j * 4; C[w] = d.c[0]; C[w + 1] = d.c[1]; C[w + 2] = d.c[2]; C[w + 3] = d.on ? d.c[3] : 0; } }
    this.m.visible = !!any; this.live = any; this.g.attributes.position.needsUpdate = this.g.attributes.tint.needsUpdate = true;
  }
  clear() { for (const d of this.d) d.on = 0; this.live = 0; this.m.visible = false; }
}
// ---- puddles: how deep it is on every square centimetre of the bar -------------------------------------------------------------------
const CELL = .0125, DEEP = .0100;   // a cell holds this many ounces before it starts to creep outward
/** a sheet that climbs over the rubber mat, so what lands on it shows. mat = {x0, x1, z0, z1, h} */
function sheet(x0, x1, z0, z1, y, mat) { const X = [], Z = [z0], P = [], T = [], I = []; for (let i = 0; i <= 14; i++) X.push(x0 + (x1 - x0) * i / 14); if (mat) { X.push(mat.x0 - .001, mat.x0 + .001, mat.x1 - .001, mat.x1 + .001); Z.push(mat.z0 - .001, mat.z0 + .001, mat.z1 - .001, mat.z1 + .001); } Z.push(z1); X.sort((a, b) => a - b); for (const z of Z) for (const x of X) { P.push(x, y + (mat && x > mat.x0 && x < mat.x1 && z > mat.z0 && z < mat.z1 ? mat.h : 0), z); T.push(0, 0); } const n = X.length; for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; I.push(a, a + n, a + n + 1, a, a + n + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(T), 2)); g.setIndex(I); return g; }
export class Puddle {
  constructor(root, x0, x1, z0, z1, y, spill, mat) {
    this.x0 = x0; this.z0 = z0; this.y = y; this.spill = spill; const w = this.w = Math.round((x1 - x0) / CELL), h = this.h = Math.round((z1 - z0) / CELL); this.q = new Float32Array(w * h); this.b = new Float32Array(w * h); this.c = new Float32Array(w * h * 4); this.a = new Float32Array(w * h); this.px = new Uint8Array(w * h * 4); this.on = 0; this.t = 0; this.sum = 0; this.bx = [w, 0, h, 0];
    const t = this.tex = new THREE.DataTexture(this.px, w, h); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; const g = sheet(x0, x0 + w * CELL, z0, z0 + h * CELL, y, mat); const n = g.attributes.position.count; g.setAttribute('lit', this.lit = new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const uv = g.attributes.uv; for (let i = 0; i < n; i++) uv.setXY(i, (g.attributes.position.getX(i) - x0) / (w * CELL), (g.attributes.position.getZ(i) - z0) / (h * CELL));
    this.mat = new THREE.ShaderMaterial({ ...BL, uniforms: { ...pick('uEnv0', 'uP0', 'uMn', 'uMx', 'uEnvOn', 'uPsx', 'uT'), t: { value: t }, sz: { value: new THREE.Vector2(w, h) } }, vertexShader: 'attribute vec3 lit; varying vec2 u; varying vec3 vL,vW; void main(){ u=uv; vL=lit; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `precision highp float; varying vec2 u; varying vec3 vL,vW; uniform sampler2D t; uniform vec2 sz; uniform float uT; ${ENV}
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }
      vec4 S(vec2 p){ vec2 q=p*sz-.5,i=floor(q),f=q-i; f=f*f*(3.-2.*f); return texture2D(t,(i+f+.5)/sz); }
      void main(){ vec2 p=u; if(uPsx>.5) p=(floor(u*sz*1.6)+.5)/(sz*1.6); vec2 e=1.1/sz; vec4 m=S(p); float n=(vn(vW.xz*90.)-.5)*.10+(vn(vW.xz*240.)-.5)*.04, a=m.a+n*step(.02,m.a); float k=uPsx>.5?step(.20,a):smoothstep(.17,.235,a); if(k<.01) discard;
        float gx=S(p+vec2(e.x,0.)).a-S(p-vec2(e.x,0.)).a,gz=S(p+vec2(0.,e.y)).a-S(p-vec2(0.,e.y)).a; float ed=1.-smoothstep(.20,.52,a); vec3 N=normalize(vec3(-gx*ed*2.6,1.,-gz*ed*2.6)); vec3 V=normalize(cameraPosition-vW); vec3 col=m.rgb*m.rgb; float mx=max(col.r,max(col.g,col.b)),mn=min(col.r,min(col.g,col.b)); float thick=clamp(a*1.3,.25,1.); float sat=clamp((mx-mn)*1.5+(1.-mx)*.9,0.,1.); float al=mix(.16,.82,sat)*thick; float milk=smoothstep(.55,.85,mn); al=max(al,milk*.9*thick);
        vec3 c=col*vL*al*1.1; float F=.04+.96*pow(1.-max(dot(N,V),0.),5.); c+=envAt(reflect(-V,N),vW,uPsx>.5?4.:.8)*F*uEnvOn*1.15; c+=vL*pow(max(dot(N,normalize(V+vec3(0.,1.4,.2))),0.),90.)*.10; al=clamp(al+F*.6+ed*.10,0.,1.); gl_FragColor=vec4(c*k,al*k); }` });
    const m = this.m = new THREE.Mesh(g, this.mat); m.renderOrder = 1.5; m.frustumCulled = false; m.visible = false; root.add(m); this.root = root;
  }
  relight() { const v = new THREE.Vector3(), p = this.m.geometry.attributes.position, A = W.amb0(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.y += .05; this.root.localToWorld(v); W.probe(v, A); this.lit.setXYZ(i, A[2].x, A[2].y, A[2].z); } this.lit.needsUpdate = true; }
  add(x, z, q, mix, spread = 1) {
    const i = floor((x - this.x0) / CELL), j = floor((z - this.z0) / CELL); if (i < 1 || j < 1 || i >= this.w - 1 || j >= this.h - 1 || !(q > 0)) return false; const T = tint(mix, TT); let al = 0, n = 0; for (const k in mix) { n += mix[k]; al += mix[k] * (ING[k]?.alc || 0); } al = n ? al / n : 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) this.put((j + b) * this.w + i + a, q * (a || b ? .08 : .36), T, al); this.wake(i - 2, i + 2, j - 2, j + 2); return true;
  }
  put(k, q, T, al) { const o = this.q[k], s = o + q, f = q / s; this.q[k] = s; for (let c = 0; c < 4; c++) this.c[k * 4 + c] += (T[c] - this.c[k * 4 + c]) * f; this.a[k] += (al - this.a[k]) * f; }
  wake(a, b, c, d) { const B = this.bx; B[0] = max(1, min(B[0], a)); B[1] = min(this.w - 2, max(B[1], b)); B[2] = max(1, min(B[2], c)); B[3] = min(this.h - 2, max(B[3], d)); this.on = 1.2; }
  /** how wet it is here */
  at(x, z) { const i = floor((x - this.x0) / CELL), j = floor((z - this.z0) / CELL); return i < 0 || j < 0 || i >= this.w || j >= this.h ? 0 : this.q[j * this.w + i] / DEEP; }
  alc(x, z) { const i = floor((x - this.x0) / CELL), j = floor((z - this.z0) / CELL); return i < 0 || j < 0 || i >= this.w || j >= this.h ? 0 : this.a[j * this.w + i]; }
  /** take some away. returns how much was there */
  wipe(x, z, r, k) { let s = 0; const i0 = max(0, floor((x - r - this.x0) / CELL)), i1 = min(this.w - 1, floor((x + r - this.x0) / CELL)), j0 = max(0, floor((z - r - this.z0) / CELL)), j1 = min(this.h - 1, floor((z + r - this.z0) / CELL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const n = j * this.w + i, q = this.q[n]; if (q <= 0) continue; const t = min(q, q * k + .0002); this.q[n] = q - t < .0006 ? 0 : q - t; s += t; } if (s > 0) this.wake(i0, i1, j0, j1); return s; }
  step(dt) {
    if (this.on <= 0) return; this.on -= dt; if ((this.t += dt) < .045) return; this.t = 0; const { w, h, q, b } = this, B = this.bx; let a0 = w, a1 = 0, c0 = h, c1 = 0, tot = 0;
    for (let r = 0; r < 2; r++) { for (let j = max(1, B[2] - 1); j <= min(h - 2, B[3] + 1); j++) for (let i = max(1, B[0] - 1); i <= min(w - 2, B[1] + 1); i++) { const n = j * w + i, e = q[n] - DEEP; if (e <= .0002) continue; for (const o of [1, -1, w, -w]) { const d = q[n] - q[n + o]; if (d <= 0) continue; const m = min(e * .22, d * .24); b[n] -= m; b[n + o] += m; const s = max(q[n + o] + b[n + o], 1e-6), f = cl(m / s); for (let c = 0; c < 4; c++) this.c[(n + o) * 4 + c] += (this.c[n * 4 + c] - this.c[(n + o) * 4 + c]) * f; this.a[n + o] += (this.a[n] - this.a[n + o]) * f; } }
      for (let j = max(0, B[2] - 2); j <= min(h - 1, B[3] + 2); j++) for (let i = max(0, B[0] - 2); i <= min(w - 1, B[1] + 2); i++) { const n = j * w + i; if (b[n]) { q[n] += b[n]; b[n] = 0; this.on = max(this.on, .5); } } B[0] = max(1, B[0] - 1); B[1] = min(w - 2, B[1] + 1); B[2] = max(1, B[2] - 1); B[3] = min(h - 2, B[3] + 1); }
    if (this.spill) for (let i = 0; i < w; i++) { const n = (h - 2) * w + i, e = q[n] + q[n + w]; if (e > DEEP * .7) { const k = n * 4; this.spill(this.x0 + (i + .5) * CELL, e * .5, [this.c[k], this.c[k + 1], this.c[k + 2], this.c[k + 3]], this.a[n]); q[n] *= .5; q[n + w] *= .5; } }
    for (let j = max(0, B[2] - 1); j <= min(h - 1, B[3] + 1); j++) for (let i = max(0, B[0] - 1); i <= min(w - 1, B[1] + 1); i++) { const n = j * w + i, k = n * 4; if (q[n] > .0004) { a0 = min(a0, i); a1 = max(a1, i); c0 = min(c0, j); c1 = max(c1, j); tot += q[n]; } for (let c = 0; c < 3; c++) this.px[k + c] = 255 * sqrt(cl(this.c[k + c])); this.px[k + 3] = 255 * cl(q[n] / DEEP / 2.6); }
    this.sum = tot; this.bx = a1 >= a0 ? [max(1, a0), min(w - 2, a1), max(1, c0), min(h - 2, c1)] : [w, 0, h, 0]; this.m.visible = tot > .0008; this.tex.needsUpdate = true;
  }
  /** put liquid of a known colour down, used when it runs from one level to the next */
  addRaw(x, z, q, T, al) { const i = floor((x - this.x0) / CELL), j = floor((z - this.z0) / CELL); if (i < 1 || j < 1 || i >= this.w - 1 || j >= this.h - 1) return; this.put(j * this.w + i, q, T, al); this.wake(i, i, j, j); }
  clear() { this.q.fill(0); this.b.fill(0); this.px.fill(0); this.tex.needsUpdate = true; this.m.visible = false; this.on = 0; this.sum = 0; this.bx = [this.w, 0, this.h, 0]; }
}
const TT = [0, 0, 0, 0];
