// Painted glass, liquid, foam, ice and sweat: a sharper take on how old consoles faked it. Shine comes from a hand-painted map picked by which way the surface faces you.
import * as THREE from 'three';
import { U, tex, roomy } from './world.js';
const VS = /* glsl */`
varying vec3 vN,vW,vC; varying vec2 vUv; varying vec3 vO; uniform float uPsx; uniform vec2 uSnap; attribute vec4 col;
void main(){ vO=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; vUv=uv; vC=col.rgb*1.275; vC*=vC; vec4 p=projectionMatrix*viewMatrix*w; if(uPsx>.5&&p.w>.05){ vec2 q=p.xy/p.w; q=floor(q*uSnap+.5)/uSnap; p.xy=q*p.w; } gl_Position=p; }`;
const FS = /* glsl */`
precision highp float; varying vec3 vN,vW,vC; varying vec2 vUv; varying vec3 vO;
uniform vec3 uAmb[6]; uniform sampler2D cap,tx,bub; uniform samplerCube uEnv0; uniform vec3 uP0,uMn,uMx,uCol,uCol2,uHi; uniform float uA,uT,uFiz,uEnvOn,uLo,uPsx,uH0,uH1; uniform vec4 uPl,uTop;
#ifdef LACE
uniform float uR[12]; uniform vec2 uLc;
#endif
vec3 amb(vec3 n){ vec3 q=n*n; return q.x*(n.x>0.?uAmb[0]:uAmb[1])+q.y*(n.y>0.?uAmb[2]:uAmb[3])+q.z*(n.z>0.?uAmb[4]:uAmb[5]); }
vec3 envAt(vec3 R,float l){ vec3 a=(uMx-vW)/R,b=(uMn-vW)/R,f=max(a,b); float t=min(min(f.x,f.y),f.z); if(t<0.) t=2.; return textureLod(uEnv0,vW+R*t-uP0,l).rgb; }
#ifdef LACE
float lh(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float ln(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(lh(i),lh(i+vec3(1,0,0)),f.x),mix(lh(i+vec3(0,1,0)),lh(i+vec3(1,1,0)),f.x),f.y),mix(mix(lh(i+vec3(0,0,1)),lh(i+vec3(1,0,1)),f.x),mix(lh(i+vec3(0,1,1)),lh(i+vec3(1,1,1)),f.x),f.y),f.z); }
#endif
void main(){
  #ifdef LIQ
  float pd=dot(vW,uPl.xyz); if(pd>uPl.w||pd<uLo) discard;
  #endif
  vec3 V=normalize(cameraPosition-vW),N=normalize(vN); 
  #if defined(BACK)
  bool back=true;
  #elif defined(FOAM)
  bool back=!gl_FrontFacing;
  #else
  bool back=false;
  #endif
  if(back) N=-N; if(dot(N,V)<0.) N=normalize(N-V*dot(N,V)*1.02);
  vec3 X=normalize(vec3(V.z,0.,-V.x)),Y=cross(V,X); vec2 mc=vec2(dot(N,X),dot(N,Y))*.492+.5;
  vec3 all=(uAmb[0]+uAmb[1]+uAmb[2]+uAmb[3]+uAmb[4]+uAmb[5])*.1667; vec3 L=all*.85+amb(N)*.45; vec3 c; float al;
  float F=.05+.95*pow(1.-max(dot(N,V),0.),5.);
  #if defined(GLASS)
    vec4 g=texture2D(cap,mc); float nv=max(dot(N,V),0.),ph=1.-uPsx,ed=pow(1.-nv,2.4)*ph; vec3 k=mix(g.rgb,g.rgb*uCol,.7); float ga=g.a*uA*mix(1.,.34,ph); c=k*(all*1.05+.03)*ga; float e=back?.35:1.; c*=e; al=ga*e+ed*(back?.10:.30); vec3 R=reflect(-V,N); c+=envAt(R,uPsx>.5?4.:.6)*F*uEnvOn*(back?mix(.12,.30,ph):mix(.40,1.05,ph)); c+=envAt(refract(-V,N,.82),2.5)*uCol*ed*.16*(back?.3:1.);
  #elif defined(RED)
    // the souvenir cup: clear red acrylic. what is behind it is tinted by redThrough(); this adds the plastic itself, its edges and its shine
    float nv=max(dot(N,V),0.),ed=pow(1.-nv,1.8),foot=smoothstep(.022,.006,vO.y); vec3 body=L*vec3(.30,.0065,.0085)*(.34+.90*ed)+all*vec3(.42,.004,.040)*foot*.7; float lg=abs(vO.y-.1133); body*=1.-.45*smoothstep(.0014,.0004,lg)*(back?0.:1.); body+=all*vec3(.60,.10,.06)*.45*smoothstep(.0012,.0,abs(vO.y-.1152)); c=body*(back?.45:1.); al=(back?.10:.20)+.42*ed+.40*foot; al=min(al,.92); vec4 g=texture2D(cap,mc); c+=g.rgb*g.a*(all+.03)*.16*(back?.1:1.); c+=envAt(reflect(-V,N),.8)*F*.95*uEnvOn*(back?.25:1.);
  #elif defined(ICE)
    vec4 t=texture2D(tx,vUv); al=t.a*uA; c=t.rgb*(all*.75+amb(N)*.55)*al; c+=envAt(reflect(-V,N),2.)*F*.5*uEnvOn;
  #elif defined(LACE)
    // what a drink leaves on the glass on its way down: a ring for every sip, running a little, and a thin film between them
    float pd=dot(vW,uPl.xyz); if(pd<uPl.w-.0006||vO.y>uLo) discard; vec3 dp=normalize(vec3(vO.x+1e-6,0.,vO.z)); float n1=ln(vO*620.),n2=ln(vO*vec3(170.,210.,170.)+5.),n3=ln(vO*vec3(60.,90.,60.)+11.),dr=ln(dp*9.+vec3(0.,vO.y*26.,0.)),a=0.;
    for(int i=0;i<12;i++){ float r=uR[i]; if(r<=0.) break; float d=r-vO.y+(n3-.5)*.0052,run=smoothstep(.62,.86,dr),len=.0030+.0042*n2+.0150*run; a=max(a,smoothstep(-.0006,.0006,d)*(1.-smoothstep(len*.45,len,d))*(1.-.055*float(i))*mix(.55,1.,smoothstep(.30,.55,ln(dp*5.+float(i)*3.7)))); }
    float br=n1*.55+n2*.45; a*=smoothstep(.34,.50,br+a*.10); a=a*uLc.x+uLc.y*(.35+.9*n2)*smoothstep(.0,.004,uLo-vO.y); a=clamp(a,0.,1.); if(back) a*=.7; c=uCol*(all*.62+amb(N)*.38)*(.78+.40*n1)*a; al=a;
  #elif defined(SWEAT)
    vec4 t=texture2D(tx,vUv); if(back) discard; al=t.a*uA*mix(1.,.16,smoothstep(uPl.w-.006,uPl.w+.016,dot(vW,uPl.xyz))); c=t.rgb*(all+.02)*1.1*al;
  #elif defined(FOAM)
    vec2 q=(back||abs(N.y)>.7)?vO.xz*16.:vec2(atan(vO.z,vO.x)*.85,vO.y*15.); vec3 t=texture2D(tx,q).rgb; N=back?uPl.xyz:N; float ed=back?1.:smoothstep(0.,.004,pd-uLo); c=t*uCol*(all*.45+amb(N)*.42)*mix(.86,1.,ed); al=1.; if(!back){ float e=1.-pow(abs(mc.x*2.-1.),3.)*.45; c*=e; vec4 g=texture2D(cap,mc); c+=g.a*(all+.02)*.35; }
  #elif defined(LIQ)
    float hh=clamp((vO.y-uH0)/(uH1-uH0),0.,1.); vec3 b=mix(uCol2,uCol,smoothstep(0.,.75,hh));
    if(back){ c=uTop.rgb*uTop.rgb*1.05*(all*.40+uAmb[2]*.36); al=uTop.a; vec3 R=reflect(-V,uPl.xyz); float F2=.04+.96*pow(1.-max(dot(uPl.xyz,V),0.),5.); c=c*al+envAt(R,1.)*F2*uEnvOn*.8; }
    else { vec4 g=texture2D(cap,mc); float k=g.r*2.; vec3 a=k<1.?b*mix(k,1.,.10):mix(b,uHi,clamp((k-1.)*1.25,0.,1.)); float d=uPl.w-pd; a=mix(a,uHi,.55*smoothstep(.0030,.0010,d)); a*=1.-.20*smoothstep(.0085,.0045,d)*smoothstep(.0026,.0044,d); a+=uHi*.22*smoothstep(.10,0.,hh);
      al=clamp(uA*(k<1.?1.+(1.-k)*.5:1.),0.,1.); float la=dot(all,vec3(.33)); vec3 Lq=mix(vec3(la),all,.55); Lq*=.80/(1.+.35*la); a=mix(vec3(dot(a,vec3(.3,.6,.1))),a,1.12); a=max(a,0.); c=a*Lq*al;
      if(uFiz>0.){ float bb=texture2D(bub,vec2(atan(vO.z,vO.x)*.95,vO.y*8.5-uT*.16)).r+.6*texture2D(bub,vec2(atan(vO.z,vO.x)*1.6+.4,vO.y*11.-uT*.23)).r; c+=uHi*bb*uFiz*(all+.02)*.75; al=clamp(al+bb*.3*uFiz,0.,1.); }
      c+=g.a*(all+.03)*.55; al=clamp(al+g.a*.6,0.,1.); }
  #endif
  gl_FragColor=vec4(c,al);
}`;
const lin = (c) => new THREE.Vector3(...c.map((v) => Math.pow(v / 255, 2.2))), C = {}, FILT = [];
/** kind: GLASS RED ICE SWEAT FOAM LIQ LACE */
export function gm(kind, o = {}) {
  const key = kind + JSON.stringify(o); if (!o.fresh && C[key]) return C[key]; const near = (n, s) => { const t = tex(n, s); if (!t.userData.dr) { t.userData.dr = 1; FILT.push(t); } return t; };
  const un = {}; for (const k of ['uPsx', 'uSnap', 'uT', 'uEnv0', 'uEnvOn', 'uP0', 'uMn', 'uMx']) un[k] = U[k];
  Object.assign(un, { uAmb: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3(.1, .1, .1)) }, uCol: { value: lin(o.c || [255, 255, 255]) }, uCol2: { value: lin(o.c2 || o.c || [255, 255, 255]) }, uHi: { value: lin(o.hi || [255, 255, 255]) }, uA: { value: o.a ?? 1 }, uFiz: { value: o.fizz || 0 }, uPl: { value: new THREE.Vector4(0, 1, 0, 1e3) }, uLo: { value: -1e3 }, uTop: { value: new THREE.Vector4(1, 1, 1, 1) }, uH0: { value: o.h0 ?? 0 }, uH1: { value: o.h1 ?? .1 }, bub: { value: near('dr_bub', false) } });
  roomy(un); un.cap = { value: near(kind === 'LIQ' || kind === 'FOAM' ? 'dr_liq' : 'dr_glass', kind !== 'LIQ' && kind !== 'FOAM') }; un.tx = { value: kind === 'ICE' ? near('dr_ice', true) : kind === 'SWEAT' ? near('dr_sweat', true) : near('dr_foam', true) };
  if (kind === 'LACE') { un.uR = { value: new Array(12).fill(0) }; un.uLc = { value: new THREE.Vector2(.7, .1) }; }
  const m = new THREE.ShaderMaterial({ defines: { [kind]: '', ...(kind === 'FOAM' ? { LIQ: '' } : {}), ...(o.back ? { BACK: '' } : {}) }, uniforms: un, vertexShader: VS, fragmentShader: FS, side: kind === 'FOAM' || kind === 'LACE' ? THREE.DoubleSide : o.back ? THREE.BackSide : THREE.FrontSide, transparent: kind !== 'FOAM', depthWrite: kind === 'FOAM', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...(kind === 'FOAM' ? {} : { blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }) }); m.name = 'dr' + kind;
  if (!o.fresh) C[key] = m; return m;
}
/** crisp texels in PSX mode, smooth ones otherwise */
export function crisp(on) { for (const t of FILT) { t.magFilter = on ? THREE.NearestFilter : THREE.LinearFilter; t.needsUpdate = true; } }

/** red plastic takes the green and blue out of everything seen through it, twice: front wall and back wall */
let RT_ = null; export const redThrough = () => RT_ ||= new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: 'varying vec3 n,w; varying float h; void main(){ n=mat3(modelMatrix)*normal; h=position.y; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
  fragmentShader: 'varying vec3 n,w; varying float h; void main(){ float v=abs(dot(normalize(n),normalize(cameraPosition-w))); vec3 T=pow(vec3(.93,.105,.060),vec3(clamp(.40/max(v,.2),.42,1.25))); T=mix(T,vec3(.72,.05,.16),.6*smoothstep(.024,.006,h)); gl_FragColor=vec4(T,1.); }' });
