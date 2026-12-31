// The staff and the regulars: rigged bodies, poses solved with simple IK, blinking, talking, looking about.
import * as THREE from 'three';
import { makeMat, amb0, probe, isInside, fetchPacked, lin, U } from './world.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
let H = null, BIN = null; const cache = {};
export async function loadPeople(onp) { H = await (await fetch('data/people.json')).json(); BIN = (await fetchPacked('people', onp)).buffer; return Object.keys(H.people); }
function geometry(m) {
  const g = new THREE.BufferGeometry(), n = m.nv, at = (T, o, k, norm) => new THREE.BufferAttribute(new T(BIN, o, n * k), k, norm);
  const q = new Int16Array(BIN, m.pos, n * 4), P = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = q[i * 4 + k] / 32767 * m.s + m.c[k];
  const nq = new Int8Array(BIN, m.nor, n * 4), N = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) N[i * 3 + k] = nq[i * 4 + k] / 127;
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', at(Int16Array, m.uv, 2, true)); g.setAttribute('col', at(Uint8Array, m.col, 4, true)); g.setAttribute('skinIndex', at(Uint8Array, m.si, 4, false)); g.setAttribute('skinWeight', at(Uint8Array, m.sw, 4, true));
  if (m.mo) m.mo.forEach((o, i) => g.setAttribute('m' + i, at(Int8Array, o, 4, true)));
  g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(BIN, m.idx, m.ni) : new Uint16Array(BIN, m.idx, m.ni), 1)); m.groups.forEach((r, i) => g.addGroup(r[1], r[2], i)); return g;
}
const RBT = [236, 236, 236];
const B = (tex, col, rough, f0, o = {}) => ({ tex, col, n: null, ns: .6, rough, f0, emit: 0, alpha: 1, two: false, glass: false, metal: false, ...o });
function material(id, key, m, pp) {
  const o = { person: true, us: m.us, cs: m.cs, rb: pp.rb };
  switch (key) {
    // photographed people: colour, relief and shine come from their own pictures
    case 'rbody': return makeMat('rbody', 'P', { ...o, def: B(`r_${id}_b`, RBT, .62, .03, { n: `r_${id}_bn`, rm: true, ns: 1 }) });
    case 'rhead': return makeMat('rhead', 'P', { ...o, def: B(`r_${id}_h`, RBT, .62, .03, { n: `r_${id}_hn`, rm: true, ns: 1 }), skin: true, morph: true });
    case 'reye': return makeMat('reye', 'P', { ...o, def: B(`r_${id}_h`, RBT, .06, .04), morph: true });
    case 'ropac': return makeMat('ropac', 'P', { ...o, mip: .35, def: B(`r_${id}_o`, RBT, .55, .035, { cut: true, two: true }), morph: true });
    case 'skin': return makeMat('skin', 'P', { ...o, def: B('p_' + id, [255, 255, 255], .50, .028, { n: 'p_' + id + '_n', rm: true, ns: .9 }), skin: true, morph: true });
    default: { const d = { ...H.mats[key], two: true }; return makeMat(key, 'P', { ...o, def: d }); }
  }
}
export class Person {
  constructor(id) {
    const pp = H.people[id]; this.id = id; this.root = new THREE.Group(); this.root.rotation.order = 'YXZ'; this.k = pp.height / 1.75; this.height = pp.height; this.mouth = pp.mouth; this.eye = pp.eye;
    const bones = pp.bones.map((b) => { const o = new THREE.Bone(); o.name = b.n; return o; }); this.b = {}; this.h = {}; this.par = {};
    pp.bones.forEach((b, i) => { const h = V(...b.h), p = b.p >= 0 ? V(...pp.bones[b.p].h) : V(); bones[i].position.copy(h).sub(p); (b.p >= 0 ? bones[b.p] : this.root).add(bones[i]); this.b[b.n] = bones[i]; this.h[b.n] = h; this.par[b.n] = b.p >= 0 ? pp.bones[b.p].n : null; });
    const inv = pp.bones.map((b) => new THREE.Matrix4().makeTranslation(-b.h[0], -b.h[1], -b.h[2])); this.skel = new THREE.Skeleton(bones, inv); this.amb = amb0(); this.mo = new THREE.Vector4(); this.mesh = [];
    for (const m of pp.meshes) {
      const g = geometry(m), mats = m.groups.map((r) => material(id, r[0], m, pp)), s = new THREE.SkinnedMesh(g, mats); s.bind(this.skel, new THREE.Matrix4()); s.frustumCulled = false;
      for (const t of mats) { t.uniforms.uAmb.value = this.amb; if (m.head) { t.uniforms.uMo = { value: this.mo }; t.uniforms.uMs = { value: m.ms }; } } this.root.add(s); this.mesh.push(s); 
    }
    this.root.traverse((o) => { o.userData.person = this; }); this.face(0, 0, 0, 0);
  }
  face(blink, open, smile, brow) { this.mo.set(blink, open, smile, brow); }
  relight() { const p = V(); this.root.getWorldPosition(p); p.y += .95; probe(p, this.amb); if (isInside(p)) return; let m = 0; for (const a of this.amb) m = Math.max(m, a.x * .3 + a.y * .59 + a.z * .11); if (m > 0 && m < .38) { const k = 1 + (Math.min(3, .38 / m) - 1) * .9; for (const a of this.amb) a.multiplyScalar(k); } } // out on the pavement at night, eyes adjust: a face stays a face
}
