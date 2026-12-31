// The pieces of a dish, cut out of the bar's own finished plates so what you build is what gets served.
// Every piece keeps the room's own shader and gets a second skin on top: raw, cooked, burnt, melted, balled.
let T = null, FoodC = null;
const { min, max, abs, sqrt, hypot, cos, sin, PI, atan2 } = Math, cl = (x, a = 0, b = 1) => min(b, max(a, x));
export const init = (bar) => { T = bar.THREE; FoodC = bar.food.Food; };

// ---- shader: the bar's food material with cooking added ----------------------------------------------------------
const VX = [
  ['attribute vec4 col;', `attribute vec4 col; attribute vec3 col2; uniform float uOpen,uMk,uLoose,uTear; uniform mat4 uBm; varying vec3 vOb,vOn;
#ifdef KF_INST
attribute vec3 ick; varying vec3 vIck;
#endif
#ifdef KF_MORPH
attribute vec3 pos2,nor2;
#endif
float kh(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float kn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z); }`],
  ['vO=position;', 'vO=vec3(0.);'], ['vCo=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;', 'vCo=(uBm*inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;'], ['vMx=mat3(modelMatrix);', 'vMx=mat3(modelMatrix)*inverse(mat3(uBm));'],
  ['vec3 objectNormal=normal;', `vec3 objectNormal=normal;
#ifdef KF_MORPH
  objectNormal=normalize(mix(normal,nor2,uMk));
#endif`],
  ['vec3 transformed=position;', `vec3 transformed=position;
#ifdef KF_MORPH
  transformed=mix(position,pos2,uMk); transformed+=nor2*(kn(pos2*110.+7.)-.42)*uLoose*uMk*.017;
#endif
  vOb=position; vOn=objectNormal; transformed.xz+=uTear*sign(position.x+position.z*.35)*vec2(.0042,-.0014)*smoothstep(0.,.012,abs(position.x+position.z*.35));`],
  ['vec4 w=modelMatrix*vec4(transformed,1.);', `
#ifdef USE_INSTANCING
  transformed=(instanceMatrix*vec4(transformed,1.)).xyz; objectNormal=mat3(instanceMatrix)*objectNormal;
#endif
  vec4 w=modelMatrix*vec4(transformed,1.);
#ifdef BITE
  vO=(uBm*vec4(transformed,1.)).xyz;
#endif`],
  ['vC=col.rgb*col.rgb*1.6;', 'vC=mix(col.rgb*col.rgb,col2*col2,uOpen)*1.6;'],
  ['vUv=uv*uUs;', `vUv=uv*uUs;
#ifdef USE_INSTANCING
  #ifdef KF_INST
  vIck=ick; vOb+=fract(vec3(float(gl_InstanceID)*.371,float(gl_InstanceID)*.173,0.))*.4;
#endif
#endif`],
];
const FX = [
  ['void main(){', `varying vec3 vOb,vOn;
#ifdef KF_INST
varying vec3 vIck;
#endif
uniform float uTear; uniform vec4 uCk; uniform vec2 uSz; uniform vec3 uRaw,uRaw2;
float kh(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float kn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){`],
  ['vec3 A=uCol*max(vC,0.)*tx.rgb; float al0=uAlpha;', `vec3 A=uCol*max(vC,0.)*tx.rgb; float al0=uAlpha; float kwet=0.;
#ifdef KF_BEEF
  if(uTear>0.){ float tn=(kn(vOb*vec3(120.,20.,120.)+31.)-.5)*.030; if(abs(vOb.x+vOb.z*.35+tn)<uTear*.0052) discard; }
  { float n1=kn(vOb*vec3(230.,260.,230.)),n2=kn(vOb*vec3(74.,60.,74.)+3.),l=dot(tx.rgb,vec3(.34)); float hh=clamp(vOb.y/uSz.y,0.,1.),up=smoothstep(-.45,.45,vOn.y); float rr=length(vOb.xz)/uSz.x;
    float side=1.-abs(vOn.y); float d=mix(uCk.y,uCk.x,mix(up,hh*.8+up*.2,side)); float edge=smoothstep(.70,1.02,rr+(n2-.5)*.16);
    d+=uCk.z*edge*(.55+.6*n2)*step(.02,d); d+=(n1-.5)*.20*smoothstep(.0,.4,d)+(n2-.5)*.34*smoothstep(.05,.5,d);
    float g=smoothstep(.02,.16,l); vec3 raw=mix(uRaw,uRaw2,clamp(g*.55+n1*.5,0.,1.)); raw=mix(raw,vec3(.86,.66,.58),smoothstep(.70,.80,kn(vOb*vec3(300.,340.,300.)+11.))*.75);
    vec3 gry=mix(vec3(.150,.085,.058),vec3(.46,.315,.235),clamp(g*.6+n1*.45,0.,1.)); vec3 crs=tx.rgb*vec3(1.18,1.02,.92)*(.80+.5*n1); vec3 brn=vec3(.010,.0085,.008)+tx.rgb*.10;
    vec3 k=mix(raw,gry,smoothstep(.10,.42,d)); k=mix(k,crs,smoothstep(.48,.88,d)); k=mix(k,brn,smoothstep(1.28,1.75,d)); A=uCol*max(vC,0.)*k; kwet=uCk.w*(1.-smoothstep(1.2,1.6,d)); rg=mix(rg,mix(.42,.20,n1),kwet*.8); }
#endif
#ifdef KF_FRY
  { vec4 ck=uCk;
#ifdef KF_INST
  ck.xzw=vIck;
#endif
  float n1=kn(vOb*210.),n2=kn(vOb*62.+5.); float l=dot(tx.rgb,vec3(.34)); float d=ck.x+(n2-.5)*.30*smoothstep(.1,.5,ck.x); vec3 raw=mix(uRaw,uRaw2,clamp(l*1.1+(n1-.5)*.25,0.,1.));
    vec3 k=mix(raw,tx.rgb,smoothstep(.18,.92,d)); k=mix(k,tx.rgb*vec3(.50,.31,.17),smoothstep(1.18,1.55,d)); k=mix(k,vec3(.013,.010,.008)+tx.rgb*.05,smoothstep(1.55,2.0,d)); A=uCol*max(vC,0.)*k;
    rg=mix(rg,.16+.16*n1,ck.w*.85); float s=smoothstep(.80,.86,kn(vOb*620.))*ck.z; A=mix(A,vec3(.88,.86,.80),s*.8); }
#endif
#ifdef KF_BUN
  { float n1=kn(vOb*240.),n2=kn(vOb*56.+9.); float cut=
#ifdef KF_HEEL
    smoothstep(.55,.85,vOn.y)*smoothstep(uSz.y*.72,uSz.y*.90,vOb.y);
#else
    smoothstep(-.55,-.85,vOn.y)*smoothstep(uSz.y*.22,uSz.y*.10,vOb.y);
#endif
    float rr=length(vOb.xz)/uSz.x; vec3 cr=mix(vec3(.80,.62,.36),vec3(.95,.83,.60),n1*.7+n2*.3)*.82; cr*=1.-.30*smoothstep(.62,.70,kn(vOb*150.)); float d=uCk.x*(.74+.5*n2)+uCk.x*.22*smoothstep(.55,.95,rr);
    cr=mix(cr,vec3(.55,.27,.075)*(.65+.6*n1),smoothstep(.25,1.,d)); cr=mix(cr,vec3(.10,.042,.016),smoothstep(1.15,1.6,d)); cr=mix(cr,vec3(.010,.009,.008),smoothstep(1.6,2.1,d)); A=mix(A,cr*max(uCol,.0)*clamp(max(vC.r,uOpenF*.8),0.,1.2),cut); rg=mix(rg,.7,cut); N=normalize(mix(N,normalize(Ng+(vec3(n1,kn(vOb*260.+40.),n2)-.5)*.5),cut)); }
#endif
#ifdef KF_CHEESE
  { float n1=kn(vOb*150.),e=smoothstep(.72,1.,length(vOb.xz)/uSz.x); rg=mix(.34,rg*.7,uCk.x); float d=uCk.z*(.6+.8*n1)+uCk.z*e*.5; A=mix(A,vec3(.36,.13,.022)*(.6+.8*n1),smoothstep(.25,.9,d)); A=mix(A,vec3(.012,.009,.007),smoothstep(1.1,1.7,d)); }
#endif
#ifdef KF_SPICE
  { float s=smoothstep(.70,.76,kn(vOb*520.))*uCk.z,b=smoothstep(.80,.84,kn(vOb*430.+19.))*uCk.z; A=mix(A,vec3(.80,.62,.10),s*.75); A=mix(A,vec3(.02,.018,.016),b*.8); }
#endif`],
];
const patch = (src, L, what) => { for (const [a, b] of L) { if (!src.includes(a)) { console.warn('kitchen: the food shader changed,', what, a.slice(0, 40)); continue; } src = src.replace(a, () => b + '\n'); } return src; };
let VS = null, FS = null;
/** a material of your own that still follows the room's light, fog and look */
export function skin(base, kind, o = {}) {
  VS ||= patch(base.vertexShader, VX, 'vertex'); FS ||= patch(base.fragmentShader, FX, 'fragment').replace('uniform vec4 uCk;', 'uniform vec4 uCk; uniform float uOpen;').replaceAll('uOpenF', 'uOpen');
  const df = { ...base.defines }; delete df.BITE; for (const k of kind.split(' ')) if (k) df['KF_' + k] = ''; if (o.morph) df.KF_MORPH = '';
  const u = { ...base.uniforms, uCol: { value: base.uniforms.uCol.value.clone() }, uRough: { value: base.uniforms.uRough.value }, uAmb: { value: base.uniforms.uAmb?.value || Array.from({ length: 6 }, () => new T.Vector3(.1, .1, .1)) }, uOpen: { value: o.open ?? 1 }, uMk: { value: 0 }, uLoose: { value: 0 }, uTear: { value: 0 }, uCk: { value: new T.Vector4(0, 0, 0, 0) }, uSz: { value: new T.Vector2(...(o.size || [.055, .008])) }, uRaw: { value: new T.Vector3(...(o.raw || [.42, .050, .045])) }, uRaw2: { value: new T.Vector3(...(o.raw2 || [.80, .27, .225])) } };
  const m = new T.ShaderMaterial({ defines: df, uniforms: u, vertexShader: VS, fragmentShader: FS, side: base.side === T.DoubleSide && !o.two ? T.FrontSide : base.side }); if (o.two) { m.side = T.DoubleSide; m.defines.TWO = ''; } m.name = 'k_' + kind; return m;
}

// ---- cutting pieces out of the finished plates ----------------------------------------------------------------------
const groups = (g) => { const ix = g.index.array, n = g.attributes.position.count, p = new Int32Array(n).map((_, i) => i), f = (i) => { while (p[i] !== i) i = p[i] = p[p[i]]; return i; }; for (let i = 0; i < ix.length; i += 3) { const a = f(ix[i]); p[f(ix[i + 1])] = a; p[f(ix[i + 2])] = f(a); } const o = new Map(); for (let i = 0; i < n; i++) { const k = f(i); if (!o.has(k)) o.set(k, []); o.get(k).push(i); } return [...o.values()]; };
/** pull some vertices out of a mesh into their own geometry. thin = [cols, rows, step u, step v, sheets] keeps a coarser net of a modelled sheet */
function take(g, V, tri) {
  const map = new Map(V.map((v, i) => [v, i])), n = V.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 4), A = g.attributes, I = [];
  V.forEach((v, i) => { P[i * 3] = A.position.getX(v); P[i * 3 + 1] = A.position.getY(v); P[i * 3 + 2] = A.position.getZ(v); N[i * 3] = A.normal.getX(v); N[i * 3 + 1] = A.normal.getY(v); N[i * 3 + 2] = A.normal.getZ(v); U[i * 2] = A.uv.getX(v); U[i * 2 + 1] = A.uv.getY(v); for (let k = 0; k < 4; k++) C[i * 4 + k] = A.col.getComponent(v, k); });
  if (tri) for (const v of tri) I.push(map.get(v)); else { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) if (map.has(ix[i])) I.push(map.get(ix[i]), map.get(ix[i + 1]), map.get(ix[i + 2])); } return { P, N, U, C, I, n };
}
/** a sheet modelled as rows x cols, made coarser. V are its vertices in order */
function thin(V, cols, rows, su, sv, sheets = 1) {
  const keep = (n, s) => { const L = []; for (let i = 0; i < n - 1; i += s) L.push(i); L.push(n - 1); return L; }, cu = keep(cols, su), cv = keep(rows, sv), out = [], tri = [];
  for (let s = 0; s < sheets; s++) { const at = (i, j) => V[s * cols * rows + j * cols + i]; for (const j of cv) for (const i of cu) out.push(at(i, j)); for (let j = 0; j < cv.length - 1; j++) for (let i = 0; i < cu.length - 1; i++) { const a = at(cu[i], cv[j]), b = at(cu[i + 1], cv[j]), c = at(cu[i + 1], cv[j + 1]), d = at(cu[i], cv[j + 1]); tri.push(a, b, c, a, c, d); } }
  if (sheets === 2) { const o = cols * rows, E = []; for (let i = 0; i < cu.length - 1; i++) { E.push([cu[i], cv[0], cu[i + 1], cv[0]], [cu[i], rows - 1, cu[i + 1], rows - 1]); } for (let j = 0; j < cv.length - 1; j++) E.push([0, cv[j], 0, cv[j + 1]], [cols - 1, cv[j], cols - 1, cv[j + 1]]); for (const [i, j, k, l] of E) { const a = V[j * cols + i], b = V[l * cols + k], c = V[o + l * cols + k], d = V[o + j * cols + i]; tri.push(a, b, c, a, c, d); } }
  return [out, tri];
}
/** wind every triangle the way its normals look, so a coarser net never turns inside out */
const face = (q) => { const { P, N, I } = q; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], x = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], y = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; if (n[0] * (N[a] + N[b] + N[c]) + n[1] * (N[a + 1] + N[b + 1] + N[c + 1]) + n[2] * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; } return q; };
/** colours as they would be out in the open: the shade baked in under the bun is lifted */
function open(q, k = .85, o = {}) {
  const { C, n } = q; { const m = [0, 0, 0]; let w = 0; for (let i = 0; i < n; i++) if (C[i * 4 + 1] > .12) { w++; for (let j = 0; j < 3; j++) m[j] += C[i * 4 + j]; } if (w) for (let i = 0; i < n; i++) if (C[i * 4 + 1] < .07) for (let j = 0; j < 3; j++) C[i * 4 + j] = max(C[i * 4 + j], m[j] / w * (o.fl || .14)); } const L = new Float32Array(n), C2 = new Float32Array(n * 3); for (let i = 0; i < n; i++) L[i] = .3 * C[i * 4] ** 2 + .55 * C[i * 4 + 1] ** 2 + .15 * C[i * 4 + 2] ** 2; const S = Array.from(L).sort((a, b) => a - b), m0 = S[Math.floor(n * .92)] || .3, m = max(m0, o.lift || 0);
  if (o.rgb || o.plain) { const c = o.rgb ? o.rgb.map((v) => (v / 255) ** 1.1 * .72) : [0, 0, 0]; if (!o.rgb) { let w = 0; for (let i = 0; i < n; i++) if (L[i] >= m0 * .97) { for (let j = 0; j < 3; j++) c[j] += C[i * 4 + j]; w++; } for (let j = 0; j < 3; j++) c[j] /= w || 1; } for (let i = 0; i < n; i++) { const s = o.rgb ? .82 + .3 * abs(sin(i * 1.7)) : 1; for (let j = 0; j < 3; j++) C2[i * 3 + j] = min(1, c[j] * s); } q.C2 = C2; return q; }
  for (let i = 0; i < n; i++) { const f = o.min ? sqrt(max(1, m * o.min / max(L[i], .002))) : sqrt(cl((m / max(L[i], .002)) ** k, 1, 60)); for (let j = 0; j < 3; j++) C2[i * 3 + j] = min(1, C[i * 4 + j] * f); } q.C2 = C2; return q;
}
function geo(q, at, morph) {
  const { P, N, U, C, C2, I, n } = q, g = new T.BufferGeometry(); for (let i = 0; i < n; i++) { P[i * 3] -= at[0]; P[i * 3 + 1] -= at[1]; P[i * 3 + 2] -= at[2]; }
  const f = (a, k) => new T.BufferAttribute(a, k); g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('uv', f(U, 2)); g.setAttribute('col', f(C, 4)); g.setAttribute('col2', f(C2, 3));
  if (morph) { const P2 = new Float32Array(n * 3), N2 = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const r = morph(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], i, n); for (let k = 0; k < 3; k++) { P2[i * 3 + k] = r[k]; N2[i * 3 + k] = r[k + 3]; } } g.setAttribute('pos2', f(P2, 3)); g.setAttribute('nor2', f(N2, 3)); }
  g.setIndex(I); g.computeBoundingBox(); g.computeBoundingSphere(); g.boundingSphere.radius += .02; return g;
}
// what is where on the finished plates. y: height of the thing underneath it, rise: how much it adds to the stack
const G_ = (f, w) => (w === 'base' ? f.base : w === 'heap' ? f.obj.children.find((g) => g.children[0]?.geometry === f.parts.find((p) => p.src)?.src.geometry) : w === 'bite' ? f.obj.children[1] : null);
const ballOf = (R, H, Rb) => (x, y, z, nx, ny, nz) => { const r = hypot(x, z), a = atan2(z, x), t = cl(r / (R * 1.04)) * PI / 2, s = ny >= 0 ? 1 : -1, d = [sin(t) * cos(a), s * cos(t), sin(t) * sin(a)]; const k = abs(ny) < .5 ? cl((y / H - .5) * 1.6, -1, 1) : 0, c = k ? sqrt(max(0, 1 - k * k * .3)) : 1; const e = k ? [cos(a) * c, k * .55, sin(a) * c] : d; return [e[0] * Rb, e[1] * Rb + Rb * .96, e[2] * Rb, ...e]; };
const flat = (sz, cu, N0) => { let a0 = null; return (x, y, z, nx, ny, nz, i, n) => { const m = n / 2, top = i < m, j = i % m, w = cu.length, u = cu[j % w] / N0 - .5, v = cu[Math.floor(j / w)] / N0 - .5; if (a0 === null) a0 = atan2(z, x); const k = 1 - .10 * cl(abs(u) * abs(v) * 4 - .55), s = morphSign, c = cos(a0), q = sin(a0), e = .7071, U = (u * -e + v * -e) * k * sz, W = (u * e * s - v * e * s) * k * sz; return [U * c - W * q, (top ? .0011 : -.0011) + .0012, U * q + W * c, 0, top ? 1 : -1, 0]; }; };
const morphSign = -1, cuts = (n, s) => { const L = []; for (let i = 0; i < n - 1; i += s) L.push(i); L.push(n - 1); return L; };
const LIST = {
  heel_smash: { d: 'smash', m: 'heel', y: .0062, rise: .0150, kind: 'BUN HEEL', size: [.053, .015], ok: .5, net: [61, 10, 2, 1] },
  heel_tav: { d: 'tavern', m: 'heel', y: .0062, rise: .0190, kind: 'BUN HEEL', size: [.054, .019], ok: .5, net: [61, 10, 2, 1] },
  heel_soft: { d: 'filet', m: 'heel', y: .0062, rise: .0170, kind: 'BUN HEEL', size: [.052, .017], ok: .5, net: [61, 10, 2, 1] },
  crown_smash: { d: 'smash', m: 'bun_smash', y: .0450, rise: .0385, kind: 'BUN', size: [.058, .0385], net: [109, 47, 3, 2] },
  crown_tav: { d: 'chicken', m: 'bun_tav', y: .0600, rise: .0430, kind: 'BUN', size: [.055, .043], net: [73, 39, 2, 2] },
  crown_soft: { d: 'filet', m: 'bun_soft', y: .0525, rise: .0400, kind: 'BUN', size: [.054, .040], net: [73, 39, 2, 2] },
  smashp: { d: 'smash', m: 'beef', part: 0, y: .0212, rise: .0080, lift: .52, fl: .55, ok: 1, kind: 'BEEF', size: [.056, .008], morph: ballOf(.056, .009, .0265) },
  smashp2: { d: 'smash', m: 'beef', part: 1, y: .0310, rise: .0080, kind: 'BEEF', size: [.058, .008], morph: ballOf(.060, .009, .0265) },
  puck: { d: 'tavern', m: 'beef', y: .0327, rise: .0195, lift: .52, fl: .55, ok: 1, kind: 'BEEF', size: [.053, .020] },
  veg: { d: 'veggie', m: 'crust', y: .0343, rise: .0155, lift: .30, kind: 'FRY', size: [.052, .016], raw: [.20, .085, .028], raw2: [.46, .27, .10] },
  amer: { d: 'smash', m: 'cheese', part: 1, y: .0390, rise: .0018, plain: 1, kind: 'CHEESE', size: [.062, .02], net: [37, 37, 2, 2, 2], morph: flat(.104, cuts(37, 2), 36) },
  white: { d: 'tavern', m: 'cheesew', part: 1, y: .0545, rise: .0030, kind: 'CHEESE', size: [.066, .02], net: [47, 47, 3, 3, 2], morph: flat(.106, cuts(47, 3), 46), ok: .9 },
  lettuce: { d: 'chicken', m: 'leaf', y: .0245, rise: .0050, two: 1, net: [47, 17, 3, 2, 2] },
  tomato: { d: 'veggie', m: 'wet', parts: [0, 1], y: .0277, rise: .0062 },
  rawring: { d: 'veggie', m: 'wet', parts: [3, 4, 5, 6], y: .0585, rise: .0015 },
  onion: { d: 'smash', m: 'wet', parts: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], y: .0405, rise: .0010, rgb: [176, 82, 118] },
  pickle: { d: 'smash', m: 'pickle', y: .0404, rise: .0036, lift: .34, nets: [27, 7, 2, 1] },
  pickle3: { d: 'chicken', m: 'pickle', y: .0560, rise: .0036, lift: .34, nets: [27, 7, 2, 1] },
  s_burger: { d: 'smash', m: 'wet', part: 13, y: .0462, rise: .0016, net: [47, 47, 3, 3, 2] },
  s_mayo: { d: 'chicken', m: 'wet', y: .0572, rise: .0030 },
  s_tartar: { d: 'filet', m: 'wet', y: .0477, rise: .0040 },
  s_green: { d: 'veggie', m: 'wet', part: 2, y: .0548, rise: .0030 },
  chick: { d: 'chicken', m: 'crust_lp', y: .0302, rise: .0235, kind: 'FRY SPICE', size: [.066, .027], raw: [.55, .40, .20], raw2: [.90, .78, .54], net: [81, 31, 2, 1] },
  fish: { d: 'filet', m: 'crust', y: .0256, rise: .0215, kind: 'FRY', size: [.046, .022], raw: [.62, .47, .24], raw2: [.93, .82, .58], net: [81, 31, 2, 1] },
  crown_smash_lo: { d: 'smash', m: 'bun_smash', y: .0450, net: [109, 47, 6, 4], kind: '' }, crown_tav_lo: { d: 'chicken', m: 'bun_tav', y: .0600, net: [73, 39, 4, 4], kind: '' }, crown_soft_lo: { d: 'filet', m: 'bun_soft', y: .0525, net: [73, 39, 4, 4], kind: '' }, heel_lo: { d: 'tavern', m: 'heel', y: .0062, net: [61, 10, 4, 1], ok: .5, kind: '' },
  chick_lo: { d: 'chicken', m: 'crust_lp', y: .0302, kind: 'FRY', size: [.066, .027], raw: [.55, .40, .20], raw2: [.90, .78, .54], net: [81, 31, 4, 3] }, fish_lo: { d: 'filet', m: 'crust', y: .0256, kind: 'FRY', size: [.046, .022], raw: [.62, .47, .24], raw2: [.93, .82, .58], net: [81, 31, 4, 3] },
  pick: { d: 'smash', m: 'pick', y: .0450, rise: 0, x: 1 },
};
const L_ = {}, FC = {}; export const food = (k) => (FC[k] ||= new FoodC(k));
/** {geo, mat, rise, kind...} for one ingredient, made once */
export function part(k) {
  if (L_[k]) return L_[k]; const s = LIST[k], f = food(s.d), me = G_(f, 'bite').children.find((m) => m.material.name === s.m), c = f.F.c; let V = groups(me.geometry); if (s.part !== undefined) V = V[s.part]; else if (s.parts) V = s.parts.flatMap((i) => V[i]); else if (!(s.net && s.net[4] === 2 && k === 'lettuce') && !s.nets) V = V.flat(); let q;
  if (k === 'lettuce' || s.nets) { const O = [], R = []; for (const L of V) { const [o, t] = thin(L, ...(s.nets || [47, 17, 3, 2, 2])); O.push(...o); R.push(...t); } q = take(me.geometry, O, R); } else if (s.net) { const [o, t] = thin(V, ...s.net); q = take(me.geometry, o, t); } else q = take(me.geometry, V);
  open(face(q), s.ok ?? .85, s); return L_[k] = { k, geo: geo(q, [c[0], s.y, -c[1]], s.morph), base: me.material, s };
}
/** one mesh of an ingredient with its own state */
export function make(k, o = {}) { const p = part(k), s = p.s, m = new T.Mesh(p.geo, skin(p.base, s.kind || '', { morph: !!s.morph, size: s.size, raw: s.raw, raw2: s.raw2, two: s.two, ...o })); m.userData.k = k; return m; }

// ---- things that come in piles: the real heap off the plate, let in one piece at a time ----------------------------------------
const HP = {};
export function heap(dish, o = {}) {
  const f = food(dish), src = f.parts.find((p) => p.src).src, M = f.F.marks, H = HP[dish] ||= geo(open(take(src.geometry, Array.from({ length: src.geometry.attributes.position.count }, (_, i) => i)), .62), [0, 0, 0]), ge = new T.BufferGeometry(); for (const k in H.attributes) ge.setAttribute(k, H.attributes[k]); ge.setIndex(H.index); ge.boundingSphere = H.boundingSphere; const m = new T.Mesh(ge, skin(src.material, o.kind || 'FRY', { open: 0, raw: o.raw, raw2: o.raw2 })), cap = o.cap || 48;
  m.userData = { marks: M, n: M.length, i: 0, set: (i) => { i = max(0, min(M.length, Math.round(i))); m.userData.i = i; const a = i > cap ? M[i - cap - 1] : 0; ge.setDrawRange(a, i ? M[i - 1] - a : 0); m.visible = i > 0; }, at: (i, v) => { const a = i ? M[i - 1] : 0, x = ge.index.array, p = ge.attributes.position, L = M[i] - a; v.set(0, 0, 0); for (let j = 0; j < 12; j++) { const w = x[a + Math.floor(j / 12 * L)]; v.x += p.getX(w) / 12; v.y += p.getY(w) / 12; v.z += p.getZ(w) / 12; } return v; } }; m.userData.set(0); return m;
}
/** everything on a finished plate that is not the burger or the pile: the china by itself, or by material */
export function dish(key) { const f = food(key), L = {}; for (const m of f.base.children) (L[m.material.name] ||= []).push(m); return L; }
const NETS = { 187: [17, 11, 2, 2], 189: [27, 7, 2, 1], 3509: [121, 29, 3, 2], 1898: [73, 26, 3, 1], 1971: [73, 27, 3, 3], 900: [45, 20, 2, 1], 765: [45, 17, 2, 2], 1491: [71, 21, 5, 3], 481: [37, 13, 2, 2], 222: [37, 6, 2, 2], 1598: [47, 17, 3, 2, 2], 1722: [47, 17, 3, 2, 2], 4995: [111, 45, 4, 3], 5090: [97, 25, 5, 4, 2], 6618: [71, 45, 3, 3, 2], 945: [27, 35, 2, 3], 533: [41, 13, 3, 2], 346: [21, 7, 4, 2, 2], 1521: [39, 39, 2, 2] };
/** any other cut: from = 'base' | 'bite' | set number. near = [x, z, r] keeps what is round there, n caps how many bits. at = where its own middle is */
export function cut(key, from, name, o = {}) {
  const f = food(key), P = typeof from === 'number' ? f.obj.children.filter((g) => g !== f.base).slice(-f.F.sets.length)[from] : from === 'heap' ? { children: [f.parts.find((p) => p.src).src] } : G_(f, from), me = P.children.find((m) => m.material.name === name), A = me.geometry.attributes.position, O = [], R = []; let V = groups(me.geometry); if (from === 'heap') V.sort((a, b) => a[0] - b[0]);
  if (o.near) V = V.filter((L) => { let x = 0, z = 0; for (const v of L) { x += A.getX(v) / L.length; z += A.getZ(v) / L.length; } return hypot(x - o.near[0], z - o.near[1]) < o.near[2]; }); if (o.pick) V = V.filter((L, i) => o.pick(i, L)); if (o.n) V = V.slice(0, o.n); const all = new Set(), ix = me.geometry.index.array;
  for (const L of V) { const w = o.fine ? null : NETS[L.length]; if (w) { const [a, t] = thin(L, ...(o.net || w)); O.push(...a); R.push(...t); } else { O.push(...L); for (const v of L) all.add(v); } } for (let i = 0; i < ix.length; i += 3) if (all.has(ix[i])) R.push(ix[i], ix[i + 1], ix[i + 2]);
  const q = take(me.geometry, O, R); face(q); let at = o.at; if (at === 'mid') { at = [0, 9, 0]; for (let i = 0; i < q.n; i++) { at[0] += q.P[i * 3] / q.n; at[1] = min(at[1], q.P[i * 3 + 1]); at[2] += q.P[i * 3 + 2] / q.n; } }
  return { geo: geo(open(q, o.ok ?? .85, o), at || [0, 0, 0]), base: me.material };
}
/** a net of your own with one of the food pictures on it */
export function net(name, nu, nv, f, o = {}) {
  const src = { beef: ['smash', 'bite', 'beef'], fry: ['fries', 'heap'], veg: ['veggie', 'bite', 'crust'], cheese: ['smash', 'bite', 'cheese'], cheesew: ['tavern', 'bite', 'cheesew'], chip: ['onion_dip', 'heap'], wet: ['smash', 'bite', 'wet'] }[name], F = food(src[0]), base = (src[1] === 'heap' ? F.parts.find((p) => p.src).src : G_(F, 'bite').children.find((m) => m.material.name === src[2])).material;
  const n = (nu + 1) * (nv + 1), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 4), C2 = new Float32Array(n * 3), I = []; for (let j = 0, i = 0; j <= nv; j++) for (let k = 0; k <= nu; k++, i++) { const u = k / nu, v = j / nv, p = f(u, v), t = o.uv ? o.uv(u, v, p) : [p[0] / .052, p[2] / .052], c = o.col ? o.col(u, v, p) : [.72, .76, .80]; P.set(p, i * 3); U.set(t, i * 2); for (let q = 0; q < 3; q++) C[i * 4 + q] = C2[i * 3 + q] = c[q]; C[i * 4 + 3] = 1; }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, b + 1, a, b + 1, a + 1); }
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], x = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], y = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], m = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) N[q + k] += m[k]; }
  if (o.wrap) for (let j = 0; j <= nv; j++) { const a = j * (nu + 1) * 3, b = a + nu * 3; for (let k = 0; k < 3; k++) N[a + k] = N[b + k] = N[a + k] + N[b + k]; } for (let i = 0; i < n; i++) { const l = hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1, s = o.flip ? -1 : 1; for (let k = 0; k < 3; k++) N[i * 3 + k] *= s / l; } if (o.flip) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; return { geo: geo({ P, N, U, C, C2, I, n }, [0, 0, 0]), base };
}
/** many of the same, each with its own cooking: ick = [done, salt, wet] */
export function many(c, n, kind = '', o = {}) { const g = c.geo.clone(), m = skin(c.base, kind, o); m.defines.KF_INST = ''; const ick = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('ick', ick); const me = new T.InstancedMesh(g, m, n); me.count = 0; me.frustumCulled = false; me.userData.ick = ick; ick.setUsage(T.DynamicDrawUsage); me.instanceMatrix.setUsage(T.DynamicDrawUsage); return me; }
export const mesh = (c, kind = '', o = {}) => new T.Mesh(c.geo, skin(c.base, kind, o));
export { cl, thin, face, G_ as section, geo, open, take, groups };
