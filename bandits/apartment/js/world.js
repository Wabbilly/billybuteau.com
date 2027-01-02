// Loads the baked apartment, owns the shared shader, the lamps of each room, fog, reflections and light probes. Same engine as the bar.
import * as THREE from 'three';
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const v3 = (a) => new THREE.Vector3(...a);
const lin = (c) => { const f = (v) => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return new THREE.Vector3(f(c[0]), f(c[1]), f(c[2])); };

// ---- shared uniforms ---------------------------------------------------------------
const blackCube = new THREE.WebGLCubeRenderTarget(4).texture;
export const U = {
  uG: { value: Array.from({ length: 7 }, () => V3(0, 0, 0)) },
  uX: { value: Array.from({ length: 7 }, () => V3(0, 0, 0)) },      // outside the window: sky, gold0, gold1, street
  uSG: { value: [1, 1, 1, 1, 1, 1, 1] }, uSX: { value: [1, 1, 1, 1, 1, 1, 1] },
  uD0: { value: null }, uDa0: { value: V3(0, 0, 0) }, uDb0: { value: V3(1, 1, 1) }, uD1: { value: null }, uDa1: { value: V3(0, 0, 0) }, uDb1: { value: V3(1, 1, 1) }, uGrime: { value: null }, uGk: { value: 1 },
  uFar: { value: V3(.05, .06, .09) },
  uBall: { value: V3(0, 0, 0) }, uDisco: { value: 0 }, uDiscoA: { value: 0 },
  uFog: { value: new THREE.Vector4(.05, .06, .08, .07) }, uFs: { value: 2.5 }, uWet: { value: .8 }, uCamOut: { value: 1 }, uWin: { value: 1 }, uInset: { value: 3 }, uZen: { value: V3(.01, .015, .03) },
  uLamp: { value: V3(-2.9, 6.6, 4.65) }, uLampC: { value: V3(.5, .4, .28) },
  uPsx: { value: 0 }, uSnap: { value: new THREE.Vector2(160, 120) }, uT: { value: 0 },
  uEnv0: { value: blackCube }, uEnv1: { value: blackCube }, uEnvOn: { value: 1 },
  uP0: { value: V3(1.5, 1.4, -2.3) }, uMn: { value: V3(0, 0, -4.15) }, uMx: { value: V3(3.05, 2.62, -.82) }, uP1: { value: V3(-1.6, 1.8, -2.6) },
};
/** the three rooms: what each lamp puts into it, where its reflections are taken from, and the box they are stretched onto */
const seven = () => Array.from({ length: 7 }, () => V3(0, 0, 0)), rm = (p, a, b) => ({ G: { value: seven() }, S: { value: [1, 1, 1, 1, 1, 1, 1] }, Sv: { value: [1, 1, 1, 1, 1, 1, 1] }, env: { value: blackCube }, p0: { value: V3(...p) }, mn: { value: V3(...a) }, mx: { value: V3(...b) } });
export const RM = [rm([1.55, 1.45, -2.0], [0, 0, -4.15], [3.05, 2.62, -.82]), rm([4.75, 1.50, -2.5], [3.24, 0, -4.2], [6.13, 2.68, -.8]), rm([8.3, 1.45, -1.25], [6.53, 0, -3.2], [11.45, 2.70, 0]),
  rm([13.0, 1.5, -2.0], [11.53, 0, -3.68], [14.30, 2.78, -.34]), rm([10.0, 1.5, -2.72], [8.97, 0, -3.60], [11.39, 2.50, -2.14]), rm([11.1, 1.55, 1.25], [10.645, 0, .10], [11.54, 2.65, 3.16])];
/** which room a point is in (three.js space) */
export const roomAt = (p) => (p.x < 3.14 ? 0 : p.x < 6.30 ? 1 : p.x < 8.8 ? 2 : p.z > .055 && p.x > 10.55 && p.x < 11.7 ? 5 : p.x > 11.48 && (p.x - 11.43) * .58 - (p.z + .95) * .814 > .10 ? 3 : p.z < -2.09 && p.x > 8.85 && p.x < 11.48 ? 4 : 2);
/** what can be seen: the three front rooms always hang together, the ones behind doors only when the door is open. set by back.js */
export const SEE = { r: [1, 1, 1, 1, 1, 1], xmas: 1, only: -1 };
export function seen() { for (const k in nodes) { const c = k[0], d = k[1], two = k.length === 2; if (k === 'W') nodes[k].visible = SEE.r[0] > 0; else if (k === 'Wb') nodes[k].visible = SEE.r[3] > 0; else if (two && 'AVXY'.includes(c) && d >= '0' && d <= '5') nodes[k].visible = !!SEE.r[+d] && (c === 'X' ? !!SEE.xmas : c === 'Y' ? !SEE.xmas : true); } }
/** things that move take the reflections of the room their light was last read in */
export const roomy = (un) => { const r = () => RM[un.uAmb?.value?.room ?? 1]; for (const [k, q] of [['uEnv0', 'env'], ['uP0', 'p0'], ['uMn', 'mn'], ['uMx', 'mx']]) un[k] = { get value() { return r()[q].value; }, set value(v) { } }; return un; };
const VERT = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
attribute vec4 col; varying vec3 vC; varying float vA;
#ifdef BITE
varying vec3 vO,vCo; varying mat3 vMx;
#endif
varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying vec3 vUa;
uniform float uPsx; uniform vec2 uSnap;
#ifdef LMAP
attribute vec2 uv2; varying vec2 vLm;
#endif
#if defined(VLIT) || defined(PROBE)
varying vec3 vL;
#endif
#ifdef VLIT
attribute vec4 l0,l1,l2,l3,l4;
#ifdef SEVEN
attribute vec4 l5,l6;
#endif
uniform vec3 GRP[7]; uniform float SCL[7];
#endif
#ifdef PROBE
uniform vec3 uAmb[6];
#endif
#ifdef MORPH
attribute vec3 m0,m1,m2,m3; uniform vec4 uMo; uniform float uMs;
#endif
uniform float uUs,uCs;
void main(){
  vec3 objectNormal=normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vec3 transformed=position;
  #ifdef BITE
  vO=position;
  vCo=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
  vMx=mat3(modelMatrix);
  #endif
  #ifdef MORPH
  transformed+=(m0*uMo.x+m1*uMo.y+m2*uMo.z+m3*uMo.w)*uMs;
  #endif
  #include <skinning_vertex>
  vec4 w=modelMatrix*vec4(transformed,1.); vW=w.xyz; { vec3 q=mat3(modelMatrix)*(objectNormal/max(vec3(dot(modelMatrix[0].xyz,modelMatrix[0].xyz),dot(modelMatrix[1].xyz,modelMatrix[1].xyz),dot(modelMatrix[2].xyz,modelMatrix[2].xyz)),1e-6)); float l=dot(q,q); vN=l>1e-9?q/sqrt(l):vec3(0.,1.,0.); }
  #ifdef HASCOL
  #if defined(FOOD)
  vC=col.rgb*col.rgb*1.6;
  #elif defined(RB)
  vC=col.rgb;
  #elif defined(PERSON)
  vC=col.rgb*uCs; vC*=vC;
  #else
  vC=col.rgb*1.275; vC*=vC*(.18+.82*vC)*1.0;
  #endif
  #else
  vC=vec3(1.);
  #endif
  vUv=uv*uUs; vA=col.a;
  #ifdef LMAP
  vLm=uv2;
  #endif
  #ifdef VLIT
  vL=l0.rgb*l0.rgb*SCL[0]*GRP[0]+l1.rgb*l1.rgb*SCL[1]*GRP[1]+l2.rgb*l2.rgb*SCL[2]*GRP[2]+l3.rgb*l3.rgb*SCL[3]*GRP[3]+l4.rgb*l4.rgb*SCL[4]*GRP[4];
  #ifdef SEVEN
  vL+=l5.rgb*l5.rgb*SCL[5]*GRP[5]+l6.rgb*l6.rgb*SCL[6]*GRP[6];
  #endif
  #endif
  #ifdef PROBE
  vec3 n2=vN*vN; vL=n2.x*(vN.x>0.?uAmb[0]:uAmb[1])+n2.y*(vN.y>0.?uAmb[2]:uAmb[3])+n2.z*(vN.z>0.?uAmb[4]:uAmb[5]);
  #endif
  vec4 p=projectionMatrix*viewMatrix*w;
  if(uPsx>.5&&p.w>.05){ vec2 q=p.xy/p.w; q=floor(q*uSnap+.5)/uSnap; p.xy=q*p.w;
    #ifdef LAY
    p.z-=.0004;   // a sign on a board must stay in front of it once both have been snapped to big pixels
    #endif
  }
  vUa=vec3(vUv*p.w,p.w);
  gl_Position=p;
}`;
const FRAG = /* glsl */`
precision highp float;
#ifdef LIQ
uniform vec4 uPl; uniform vec4 uTop; uniform float uLo;
#endif
#ifdef BITE
uniform vec4 uBt[8]; uniform float uBn,uGn,uHon,uBz,uBy,uPx,uTh; uniform vec3 uIn; uniform sampler2D uHt; uniform vec4 uHb; uniform mat4 projectionMatrix; varying vec3 vO,vCo; varying mat3 vMx;
float bh(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float bn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z); }
// every bite so far: how far outside them all, and which way the cut faces. the edge has teeth in it
float bq(vec3 p,out vec3 n){ float m=1e3; n=vec3(0.,1.,0.); for(int i=0;i<8;i++){ if(float(i)>=uBn) break; vec3 d=p-uBt[i].xyz; if(uBy>0.) d.y*=uBy; float l=length(d),q=l-uBt[i].w*(.955+.045*abs(sin(atan(d.z,d.x+1e-6)*5.+float(i)*1.7+p.y*18.))); if(q<m){ m=q; n=-d/max(l,1e-5); } } return m; }
#endif
varying float vA; varying vec3 vC; varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying vec3 vUa;
uniform float uMip; uniform sampler2D cap; uniform vec3 uCol; uniform float uRough,uF0,uE,uAlpha,uNs; uniform sampler2D map,nmap;
uniform vec3 GRP[7]; uniform float SCL[7];
uniform sampler3D uD0,uD1; uniform vec3 uDa0,uDb0,uDa1,uDb1; uniform sampler2D uGrime; uniform vec3 uGr; uniform float uGk;
#ifdef LMAP
varying vec2 vLm; uniform sampler2D lm0,lm1,lm2,lm3,lm4;
#ifdef SEVEN
uniform sampler2D lm5,lm6;
#endif
#endif
#if defined(VLIT) || defined(PROBE)
varying vec3 vL;
#endif
#ifdef PXL
uniform vec3 uAmb[6];
vec3 amb(vec3 n){ vec3 q=n*n; return q.x*(n.x>0.?uAmb[0]:uAmb[1])+q.y*(n.y>0.?uAmb[2]:uAmb[3])+q.z*(n.z>0.?uAmb[4]:uAmb[5]); }
#endif
uniform vec3 uFar,uBall,uZen,uLamp,uLampC; uniform float uDisco,uDiscoA,uCamOut,uWin,uInset,uPsx,uT,uEnvOn; uniform vec4 uFog; uniform float uFs,uWet;
uniform samplerCube uEnv0,uEnv1; uniform vec3 uP0,uMn,uMx,uP1;
#ifdef MIRROR
uniform sampler2D uMirT; uniform mat4 uMirM; uniform vec4 uMirP; uniform float uMirOn;
#endif
#ifdef MIRROR
float h3(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h3(i),h3(i+vec2(1.,0.)),f.x),mix(h3(i+vec2(0.,1.)),h3(i+1.),f.x),f.y); }
#endif
float ph1(float p){ return 1.-p; }
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
#ifdef WET
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }
#endif
vec3 discoDots(vec3 P,vec3 N){
  vec3 d=P-uBall; float r=length(d); d/=r; float nl=max(dot(N,-d),0.); if(nl<=0.) return vec3(0.);
  float a=uDiscoA,c=cos(a),s=sin(a); d=vec3(d.x*c-d.z*s,d.y,d.x*s+d.z*c);
  float R=15.,th=acos(clamp(d.y,-1.,1.))/3.14159265*R,row=floor(th),n=max(4.,floor(2.*R*sin((row+.5)/R*3.14159265)*.62));
  float ph=(atan(d.z,d.x)/6.2831853+.5)*n+h1(row)*.7; vec2 q=vec2(fract(ph),fract(th))-.5; float id=h1(floor(ph)+row*31.);
  float m=smoothstep(.20,.07,length(q*vec2(1.,1.)))*step(.25,id);
  vec3 k=id<.55?vec3(1.,.82,.5):id<.75?vec3(1.,.45,.35):id<.9?vec3(.55,.75,1.):vec3(1.,.6,.9);
  return k*m*nl*uDisco*2.2/(1.+r*r*.10);
}
vec3 envAt(vec3 R,float lod){
  #ifdef OUTSIDE
  vec3 q=vW+R*9.-uP1; return textureLod(uEnv1,q,lod).rgb;
  #else
  vec3 a=(uMx-vW)/R,b=(uMn-vW)/R,f=max(a,b); float t=min(min(f.x,f.y),f.z); if(t<0.) t=2.; vec3 q=vW+R*t-uP0; return textureLod(uEnv0,q,lod).rgb;
  #endif
}
void main(){
  #ifdef LIQ
  { float pd=dot(vW,uPl.xyz); if(pd>uPl.w||pd<uLo) discard; }
  #endif
  #ifdef BITE
  // food is modelled hollow. where a bite lets you see the inside of its skin, draw the cut itself instead: walk from there toward the eye until the bite begins
  float bD=gl_FragCoord.z,bE=1.; bool bC=false; vec3 bN,bP=vO; if(bq(vO,bN)<0.) discard;
  if(!gl_FrontFacing&&uBn>.5&&uHon>.5){ vec3 d=vCo-vO; float L=length(d),t=0.; d/=L; for(int i=0;i<28;i++){ float q=bq(vO+d*t,bN); if(q<.0002){ bC=true; break; } t+=max(q*.92,.0002); if(t>L||t>.2) break; }
    if(bC){ bP=vO+d*t; vec2 h=texture2D(uHt,(bP.xz-uHb.xy)*uHb.zw).rg; bE=min(h.g-bP.y,bP.y-h.r); bC=bE>-.0007&&(uTh<=0.||h.g-bP.y<uTh); }   // but only if that point really is in this piece, not in the air in front of it
    if(bC){ vec4 q=projectionMatrix*viewMatrix*vec4(cameraPosition+(vW-cameraPosition)*(1.-t/L),1.); bD=clamp(q.z/q.w*.5+.5-uBz,0.,1.); } }
  if(uPx>.5&&!bC) discard;   // a block that is only there to be cut into
  gl_FragDepth=bD;
  #endif
  vec2 uv=vUv;
  #ifdef AFFINE
  if(uPsx>.5) uv=mix(vUv,vUa.xy/vUa.z,.5);
  #endif
  vec4 tx=vec4(1.);
  #ifdef SHARP
  tx=texture2D(map,uv,uPsx>.5?0.:-.8);   // keeps small lettering black on white from across the room
  #elif defined(MAP)
  tx=texture2D(map,uv);
  #endif
  float cutA=1.;
  #ifdef CUT
  vec2 tz=vec2(textureSize(map,0)); vec2 dx_=dFdx(uv*tz),dy_=dFdy(uv*tz); float ml=max(0.,.5*log2(max(max(dot(dx_,dx_),dot(dy_,dy_)),1e-6))); float ca=min(tx.a*(1.+min(ml,7.)*uMip)*vA,2.); if(uPsx>.5){ if(ca<.42) discard; } else { float fw=fwidth(ca); if(!(fw<1.)) fw=1.; cutA=ca>.95?1.:clamp((ca-.42)/max(fw,.02)+.5,0.,1.); if(cutA<.02) discard; }
  #endif
  vec3 N=vN/max(length(vN),1e-4); vec3 Vv=cameraPosition-vW; float dist=length(Vv); Vv/=dist;
  #ifdef TWO
  if(dot(N,Vv)<0.) N=-N;
  #endif
  vec3 Ng=N; float rg=uRough;
  #ifdef NMAP
  if(uPsx<.5){
    vec3 dp1=dFdx(vW),dp2=dFdy(vW); vec2 d1=dFdx(uv),d2=dFdy(uv); vec3 p2=cross(dp2,N),p1=cross(N,dp1);
    vec3 T=p2*d1.x+p1*d2.x,B=p2*d1.y+p1*d2.y; float im=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));
    vec3 m=texture2D(nmap,uv).xyz*2.-1.;
    #ifdef RMAP
    rg=clamp(uRough+m.z*.5,.03,1.); m.z=sqrt(max(1.-dot(m.xy,m.xy),.05));
    #endif
    m.xy*=uNs; N=normalize(T*im*m.x+B*im*m.y+N*m.z);
  }
  #endif
  #ifdef RB
  vec3 A=uCol*tx.rgb; float al0=uAlpha;
  #else
  vec3 A=uCol*max(vC,0.)*tx.rgb; float al0=uAlpha;
  #endif
  #ifdef GRIME
  if(uPsx<.5){ vec3 an=abs(Ng); vec2 gu=an.y>.6?vW.xz:(an.x>an.z?vW.zy:vW.xy); float gl=clamp(log2(dist*.62),0.,7.);
    vec3 g1=textureLod(uGrime,gu*.62+.13,gl).rgb,g2=textureLod(uGrime,gu.yx*.21+.41,max(gl-1.5,0.)).rgb;
    float low=smoothstep(.75,.02,vW.y)*(1.-smoothstep(.6,.9,an.y)); float di=clamp((g1.g*.7+g2.g*.9)*(.32+1.5*low)-.10,0.,.75)*uGr.y;
    A*=1.-di*vec3(.80,.86,.92); rg=clamp(rg+uGr.x*(g1.r*g2.r*1.5+g1.b*.25-.10)+di*.35,max(.03,min(rg,uRough*.72)),1.); }
  #endif
  float wet=0.;
  #ifdef WET
  // last night's rain: damp patches, and standing water where the street dips and along the kerb
  if(Ng.y>.9){ vec2 wp=vW.xz; float gq=(min(abs(vW.x+3.42),abs(vW.z-3.42))-.02)/.26,gut=exp(-gq*gq)*step(vW.y,-.2);
    float n=vn(wp*.62+3.1)*.56+vn(wp*1.73)*.27+vn(wp*5.3)*.12+vn(wp*17.)*.05+gut*.20+(uWet-.8)*.22-step(-.2,vW.y)*.10;
    float dm=smoothstep(.44,.60,n); wet=smoothstep(.60,.655,n); A*=mix(1.,.62,dm); A*=mix(1.,.55,wet); rg=mix(rg,rg*.72,dm); rg=mix(rg,.03,wet); N=normalize(mix(N,Ng,wet*.985)); }
  #endif
  #ifdef LIQ
  if(!gl_FrontFacing){ N=uPl.xyz; Ng=N; A=uTop.rgb; al0=uTop.a; }
  #endif
  #ifdef BITE
  if(!gl_FrontFacing){ N=-N; Ng=-Ng; float n1=bn(bP*330.),n2=bn(bP*105.+7.),n3=bn(bP*900.); vec3 k=uIn*.90;
    if(uGn>3.5){ float s=.5+.5*sin((bE*1500.+n2*5.)+bP.y*260.); k=mix(vec3(.93,.95,.62),vec3(.36,.55,.13),(1.-smoothstep(0.,.010,bE))*.75)*(.62+.42*s); }                                 // iceberg, leaf on leaf
    else if(uGn>2.5) k*=.86+.20*n2+.12*n3;                                                                                           // potato, fish, batter: pale and fluffy
    else if(uGn>1.5){ k*=mix(.48,1.42,n1)*(.72+.5*n2); k=mix(k,vec3(.62,.42,.30),smoothstep(.78,.90,bn(bP*420.+31.))*.55); }     // ground beef
    else if(uGn>.5){ k*=(.90+.20*n2)*(1.-.22*smoothstep(.60,.76,n1)); }                                                           // bread, with holes in it
    else k*=.88+.24*n1;
    if(bC){ N=normalize(vMx*bN); N=normalize(vec3(N.x,.62+.38*abs(N.y),N.z)); Ng=N; N=normalize(N+(vec3(n1,n2,n3)-.5)*(uGn>.5&&uGn<2.5?.75:.40)); if(uGn>.5&&uGn<3.5){ float e=1.-smoothstep(.0002,uGn<1.5?.0011:.0017,bE+(n1-.5)*.0008); k=mix(k,k*(uGn>1.5&&uGn<2.5?vec3(.46,.38,.34):vec3(.80,.52,.26)),e); } rg=uGn>1.5&&uGn<2.5?.48:.80; } else k*=.55;
    A=k*clamp(.55+uCol.r*.45,0.,1.); }
  #endif
  vec3 L=vec3(0.);
  #ifdef LMAP
  { vec3 t;
    #define LM(i,m) if(GRP[i].x+GRP[i].y+GRP[i].z>.001){ t=texture2D(m,vLm).rgb; L+=t*t*SCL[i]*GRP[i]; }
    LM(0,lm0) LM(1,lm1) LM(2,lm2) LM(3,lm3) LM(4,lm4)
    #ifdef SEVEN
    LM(5,lm5) LM(6,lm6)
    #endif
  }
  #endif
  #if defined(VLIT) || defined(PROBE)
  L=max(vL,0.);
  #endif
  #ifdef OUTSIDE
  vec4 dt=texture(uD1,(vW-uDa1)/uDb1);
  #else
  vec4 dt=texture(uD0,(vW-uDa0)/uDb0);
  #endif
  vec3 dv=dt.xyz*2.-1.;
  #ifdef FELT
  { float l=dot(L,vec3(.3,.55,.15)); vec3 h=L/max(l,1e-4); L=mix(vec3(1.10,.96,.74),h,.18)*(.52*pow(l,.66)+l*.12); }   // cloth evens out what falls on it
  #endif
  #if defined(LMAP) || defined(VLIT)
  L*=clamp(1.+(dot(N,dv)-dot(Ng,dv))*1.55,.22,2.1);
  #endif
  #ifdef PXL
  { vec3 av=(uAmb[0]+uAmb[1]+uAmb[2]+uAmb[3]+uAmb[4]+uAmb[5])/6.; L=amb(N); L=max(L+(L-av)*.35,L*.35); L*=clamp(.72+dot(N,dv)*.62,.30,1.30); }
  #ifdef PERSON
  L/=1.+.22*dot(L,vec3(.3,.55,.15));
  #endif
  // where the light mostly comes from, for a believable highlight and a little shape
  vec3 kd=vec3(dot(uAmb[0]-uAmb[1],vec3(.33)),dot(uAmb[2]-uAmb[3],vec3(.33)),dot(uAmb[4]-uAmb[5],vec3(.33))); float kl=length(kd); kd=kd/max(kl,1e-4); vec3 kc=amb(kd);
  #ifdef RB
  // edge smoothing reads these a little outside the triangle, where they run below 0. a negative number to a power is not a number, and that glows
  { vec3 q=clamp(vC,0.,1.); float oc=mix(q.r,q.g,clamp(kd.y*.6+.4,0.,1.)); oc=.16+.84*oc; vec3 o3=mix(vec3(oc),pow(vec3(oc),vec3(.70,.98,1.08)),q.b); L*=o3; }
  #endif
  #ifdef FOOD
  { float t=clamp(dot(N,kd)*.5+.5,0.,1.); L*=mix(vec3(1.14,.95,.80),vec3(1.05,1.02,.99),smoothstep(.1,.8,t)); }
  #endif
  #ifdef SKIN
  { float t=clamp(dot(N,kd)*.5+.5,0.,1.); L*=mix(vec3(1.10,.90,.86),vec3(1.),smoothstep(.15,.75,t)); }
  #endif
  #endif
  #ifdef FAR
  L=uFar*(.6+.4*max(N.y,0.)+.25*abs(N.x));
  #endif
  #ifndef OUTSIDE
  if(uDisco>.01) L+=discoDots(vW,Ng);
  #endif
  float lum=dot(L,vec3(.3,.55,.15));
  float nv=clamp(dot(N,Vv),0.,1.);
  vec3 c; float al=al0;
  float env=uPsx>.5?.35:1.; env*=uEnvOn;
  float lod=rg*7.;
  vec3 R=reflect(-Vv,N);
  { float rw=length(fwidth(R)); lod=max(lod,min(log2(max(rw*(
    #ifdef METAL
    70.
    #else
    190.
    #endif
    ),1.)),6.)); }   // keeps far bumpy tiles from sparkling
  #ifdef METAL
    vec3 e=envAt(R,lod+(uPsx>.5?2.:0.));
    #ifdef MIRROR
      c=A*(e*(uPsx>.5?.9:1.25)+L*.30);
      if(uMirOn>.01&&dot(Ng,uMirP.xyz)>.98&&abs(dot(vW,uMirP.xyz)-uMirP.w)<.05){ vec4 q=uMirM*vec4(vW,1.); vec2 mu=q.xy/q.w; vec3 e2=texture2D(uMirT,mu).rgb; float sm_=vn2(vW.xy*2.3+vW.zz*3.1)*.6+vn2(vW.zy*7.)*.4; c=mix(c,e2*vec3(.84,.86,.85)*(1.-.10*sm_)+L*(.006+.022*sm_*sm_),uMirOn); }
    #else
      c=A*(e*1.15+L*.28);
    #endif
  #else
    #ifdef BOTTLE
    { // map: x carries which bottle it is, y the height up its side
      float id=floor(vUv.x+.002),lv=.118+id*.014; float body=smoothstep(lv+.0025,lv-.0025,vUv.y); float green=step(A.r*1.02,A.g); vec3 gl=mix(vec3(.86,.93,.90),sqrt(max(A,.0001)),green);
      float t=clamp(nv,0.,1.); vec3 rd=refract(-Vv,N,.74); vec3 bk=envAt(rd,3.2)*.30+L*.045; bk*=.55+.9*smoothstep(-.2,.7,dv.y*.0+abs(rd.y));   // the dark shelf behind, a few lamps in it
      vec3 liq=pow(max(A,vec3(.003)),vec3(.55+.75*t)); vec3 clr=mix(vec3(.80,.88,.85),sqrt(max(A,.0001)),green); vec3 thru=bk*mix(clr,liq*mix(vec3(1.),clr,green*.5)*1.5,body);
      thru+=L*liq*body*(.30+.55*pow(1.-t,1.5)*(1.-pow(1.-t,5.)));                      // the drink itself lights up, most near its sides
      float mq=(vUv.y-lv)/.0035,men=exp(-mq*mq); thru+=L*clr*men*.10; float ed=smoothstep(.42,.12,t); thru*=1.-.72*ed; thru+=L*clr*.10*smoothstep(.10,.0,abs(t-.20)-.02);
      if(uPsx>.5) thru=A*L*1.05; c=thru; }
    #else
    c=A*L;
    #endif
    float F=uF0+(1.-uF0)*pow(1.-nv,5.)*(1.-rg*.85);
    if(env>.05&&rg<.80){
      vec3 e=envAt(R,lod);
      #ifdef FOOD
      F*=1.15*clamp(dot(vC,vec3(.5)),0.,1.);
      #elif defined(PXL)
      F*=.30;
      #ifdef SKIN
      F*=.10;
      #endif
      #endif
      #ifdef CAPG
        { vec3 X_=normalize(vec3(Vv.z,0.,-Vv.x)),Y_=cross(Vv,X_); vec3 Nc=dot(N,Vv)<0.?-N:N; vec4 g=texture2D(cap,vec2(dot(Nc,X_),dot(Nc,Y_))*.492+.5); float ph=1.-uPsx,ed=pow(1.-abs(dot(Nc,Vv)),2.4)*ph,ga=g.a*mix(.85,.30,ph); al=ga+ed*.28; c=g.rgb*(L*.95+.02)*ga+e*F*env*mix(.45,1.1,ph)+envAt(refract(-Vv,Nc,.82),2.5)*ed*.14*env; }
      #elif defined(AMBER)
        c=e*F*env*1.1; al=clamp(F*.5,0.,1.);
      #elif defined(GLASSY)
        c=A*L*al*.35+e*F*env; al=clamp(al*.8+F*.55,0.,1.);
        #ifdef PXL
        { float ed=pow(1.-nv,3.); c+=L*ed*.16; al=clamp(al+ed*.20,0.,1.); }
        #endif
      #else
        #ifdef BOTTLE
        c+=e*F*env*1.15; { vec3 h=normalize(normalize(dv+vec3(0.,.15,0.))+Vv); c+=L*(pow(max(dot(N,h),0.),180.)*5.+pow(max(dot(N,h),0.),26.)*.22)*ph1(uPsx); }
        #else
        c+=e*F*env*(1.-rg*.45)*mix(mix(1.,clamp(lum*3.,.08,1.),.85),1.,wet);
        #endif
      #endif
    }
    #ifdef GLASSY
    else c*=al;
    #endif
    #ifdef AMBER
    c+=vec3(A.r,A.g*.76,uPsx>.5?0.:-.36)*uE*(1.+2.2*pow(1.-nv,2.));   // a touch past pure orange, so the film curve lands on orange
    #endif
  #endif
  #ifdef LITA
  c+=A*uE*(1.-tx.a);
  #elif defined(AMBER)
  #else
  c+=A*uE;
  #endif
  #ifdef RIM
  c+=A*lum*.35*pow(1.-nv,3.);
  #endif
  #ifdef VELVET
  c=c*mix(.78,1.,pow(1.-nv,1.4))+L*(A*.75+vec3(.018,.026,.022))*pow(1.-nv,2.1)*1.3;
  #endif
  #ifdef PXL
  { vec3 h=normalize(kd+Vv); float nh=max(dot(N,h),0.);
    #ifdef HAIR
    vec3 tn=normalize(cross(N,vec3(.02,0.,1.)+N*.01)); tn=normalize(vec3(0.,1.,0.)-N*N.y); float th=dot(tn,h),sp=pow(max(1.-th*th,0.),24.); c+=kc*(A*1.1+.030)*sp*.55*clamp(vC.r,0.,1.);
    #else
    float sh=mix(6.,90.,(1.-rg)*(1.-rg)),ks=1.;
    #ifdef SKIN
    ks=.55;
    #elif defined(PERSON)
    ks=.35;
    #endif
    c+=kc*pow(nh,sh)*(.02+uF0)*(.6+2.2*(1.-rg))*clamp(vC.r,0.,1.)*ks;
    #ifdef FOOD
    c+=kc*pow(nh,sh*3.5)*(.02+uF0)*3.0*(1.-rg)*clamp(vC.r,0.,1.);
    #endif
    #endif
  }
  #endif
  #ifndef NOFOG
  float len=dist;
  #ifdef INSIDE
  len=uCamOut>.5?max(dist-1.5,0.):0.;
  #else
  if(uCamOut<.5) len=max(dist-uInset,0.);
  #endif
  float fg=1.-exp(-pow(max(len-uFs,0.)*uFog.a,1.75));
  vec3 vd=-Vv; float up=clamp(vd.y,0.,1.); vec3 fc=mix(uFog.rgb,uZen,pow(up,.7));
  vec3 tl=uLamp-cameraPosition; float dl=length(tl); fc+=uLampC*pow(max(dot(vd,tl/dl),0.),10.)*.6/(1.+dl*.10);
  #ifdef GLASSY
  c=mix(c,fc*al,fg);
  #else
  c=mix(c,fc,fg);
  #endif
  #endif
  #ifdef OUTSIDE
  c*=uWin;   // from a bar stool the street is bright, not blank
  #endif
  // look at the bits: some graphics drivers assume there is no such thing as not-a-number and drop an ordinary test
  if(any(equal(floatBitsToUint(c)&0x7f800000u,uvec3(0x7f800000u)))||c.r+c.g+c.b>1e5) c=clamp(A,0.,1.)*.2;
  gl_FragColor=vec4(c,al*cutA);
  #if defined(PERSON) && !defined(CUT)
  gl_FragColor.a=0.;   // faces carry their own soft shadow. the screen-space one is far too coarse for an eyelid, and it crawls
  #endif
}`;

// ---- materials ----------------------------------------------------------------------
const loader = new THREE.TextureLoader(); const texCache = {}; const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
export let D = null; const base = 'tex/';
/** a phone gets every picture at half size: less to download, and four times less to keep in memory. ?small and ?full force one or the other */
export const PHONE = (() => { const q = new URLSearchParams(location.search); return !q.has('full') && (q.has('small') || matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 600); })();
/** ?full: the big pictures from the start */
const FULL = false;
// phones and tablets get half-size pictures, or their browser runs out of room
const SMALL = matchMedia('(pointer:coarse)').matches || (navigator.deviceMemory || 8) <= 4;
function shrink(t) { const i = t.image, w = i.width, h = i.height; if (max2(w, h) <= 512) return; const c = document.createElement('canvas'); c.width = w >> 1; c.height = h >> 1; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; }
const max2 = (a, b) => (a > b ? a : b);
let maxAni = 8; export const setAni = (n) => { maxAni = n; };
export function tex(name, srgb = true, repeat = true) {
  const k = name + srgb; if (texCache[k]) return texCache[k];
  total++; let t; const got_ = () => { if (SMALL && FULL && !/_o$|^fac|^fringe|^dr_|^corner|^lm_|^win$/.test(name)) shrink(t); tick(); };
  if (LOOSE || name.startsWith('lm_')) t = loader.load(base + name + '.webp', got_, undefined, () => tick());
  else { t = new THREE.Texture(); pkReady.then(() => picture(PK[name])).then((i) => { t.image = i; if (i.close) t.flipY = false; t.needsUpdate = true; got_(); }).catch((e) => { console.warn('no picture', name, e); tick(); }); }
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAni; texCache[k] = t; return t;
}
// the pictures travel in two packs; each is cut out and decoded when its surface asks for it
const LOOSE = new URLSearchParams(location.search).has('loose'), PK = {}; let pkGo; const pkReady = new Promise((r) => { pkGo = r; });
function picture(b) { return new Promise((ok, no) => { if (!b) return no('missing'); const B_ = new Blob([b], { type: 'image/webp' }), u = URL.createObjectURL(B_), i = new Image(); i.onload = () => { ok(i); setTimeout(() => URL.revokeObjectURL(u), 4000); }; i.onerror = () => { createImageBitmap(B_, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then(ok, no); }; i.src = u; }); }
export async function packs(onp) {
  if (LOOSE) return pkGo(); const I = await (await fetch(FULL ? 'data/look.json' : 'data/small.json')).json(), n = I.map(() => 0);
  await Promise.all(I.map(async (f, i) => { const b = await fetchBytes('data/' + f.f, (q) => { n[i] = q; onp && onp(n.reduce((a, c) => a + c, 0)); }); for (const [k, o, l] of f.p) PK[k] = b.subarray(o, o + l); })); pkGo();
}
/** everybody starts on the small pictures, so you are in sooner. a computer swaps the full-size ones in afterwards, a few a second, while you play. asks for them one pack at a time and behind everything else */
export async function sharpen() {
  if (LOOSE || FULL || PHONE || SMALL) return; const nap = (t) => new Promise((r) => setTimeout(r, t));
  try {
    const I = await (await fetch('data/sharp.json', { priority: 'low' })).json();
    for (const f of I) { const b = await fetchBytes('data/' + f.f, null, { priority: 'low' }); for (const [k, o, l] of f.p) { PK[k] = b.subarray(o, o + l); const T = [texCache[k + true], texCache[k + false]].filter(Boolean); if (!T.length) continue; const i = await createImageBitmap(new Blob([PK[k]], { type: 'image/webp' }), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).catch(() => picture(PK[k])); /* unpacked off to the side, so the swap is not a hiccup */ for (const t of T) { t.dispose(); t.image = i; t.flipY = !i.close; t.needsUpdate = true; } await nap(120); } }
    return 1;
  } catch (e) { console.warn('the small pictures stay', e); }
}
let total = 0, got = 0; export const progress = { cb: null, bytes: 0 }; const tick = () => { got++; progress.cb && progress.cb(got / Math.max(total, 1)); };
export const texturesReady = () => new Promise((ok) => { const t = setInterval(() => { if (got >= total) { clearInterval(t); ok(); } }, 60); });
const shared = (cat, room = -1) => {
  const o = {}; for (const k in U) if (!['uG', 'uX', 'uSG', 'uSX'].includes(k)) o[k] = U[k];
  const outside = cat === 'B' || cat === 'W' || cat === 'F' || cat === 'OUT'; o.GRP = outside ? U.uX : U.uG; o.SCL = outside ? U.uSX : U.uSG;
  if (room >= 0 && !outside) { const r = RM[room]; o.GRP = r.G; o.SCL = cat === 'A' ? r.S : r.Sv; o.uEnv0 = r.env; o.uP0 = r.p0; o.uMn = r.mn; o.uMx = r.mx; } return o;
};
export const E = Object.fromEntries(['house', 'street', 'none', 'amber', 'floor', 'table', 'pine', 'fan', 'ceil', 'bedN', 'bedD', 'clock', 'fire', 'day', 'shaft', 'always', 'fridge', 'oven', 'tv', 'swag', 'edi', 'nite', 'bathA', 'bathB', 'nl', 'desk2', 'arc', 'corner'].map((k) => [k, { value: k === 'none' ? 0 : 1 }]));   // glow of light fittings. corner: the sign on the corner by itself, for the home page
// light pictures are only fetched once their light is switched on
const LMC = {}; const lmap = (r, i) => { const g = D.rooms[r][i]; if (!g) return dark; const k = r + g; if (LMC[k]) return LMC[k]; const w = RM[r].G.value[i]; return w.x + w.y + w.z > .001 ? (LMC[k] = tex(`lm_A${r}_${g}`, false, false)) : dark; };
export const wantLight = () => { D.rooms.forEach((L, r) => L.forEach((g, i) => lmap(r, i))); };
const dark = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); dark.needsUpdate = true;
// how much each surface shows its age: [smears in the shine, dirt, -]
const LAID = new Set(['xwalk', 'puddle', 'oilpool', 'paper_', 'screen', 'winlit', 'windark', 'mirror', 'pillglow', 'glowwhite', 'griddle']);
const GI = V3(.55, .62, 0), GB = V3(.10, .10, 0), GO = V3(.3, .55, 0), GR = { castb: V3(.08, .08, 0), nonst: V3(.10, .08, 0), strip: V3(.22, .16, 0), wallcream: V3(.20, .20, 0), wallblue: V3(.20, .18, 0), wbrick: V3(.25, .30, 0), ceilw: V3(.1, .10, 0), trimw: V3(.20, .14, 0), doorw: V3(.16, .08, 0), aptbrick: V3(.15, .30, 0), enam: V3(.35, .22, 0), plasw: V3(.35, .20, 0), couch: V3(0, .16, 0), duvet: V3(0, .10, 0), jersey: V3(0, .12, 0), cloth: V3(0, .08, 0), ticking: V3(0, .08, 0), blkwood: V3(.35, .20, 0), card_: V3(.2, .15, 0), porc: V3(.3, .15, 0), butcher: V3(.25, .18, 0), floor: V3(.30, .25, 0), verde: V3(.16, .12, 0), black: V3(.3, .3, 0), laminate: V3(.55, .30, 0), chrome: V3(.5, .3, 0), brass: V3(.6, .5, 0), tin: V3(.6, .2, 0), steel: V3(.5, .5, 0), mosaic: V3(0, .1, 0), whitetile: V3(.4, .8, 0), greentile: V3(.4, .4, 0), leather: V3(.45, .5, 0), cream: V3(.45, .62, 0), gloss: V3(.4, .35, 0), concrete: V3(.2, .75, 0), brick_low: V3(.1, .7, 0), windark: V3(.3, 0, 0) }, NOG = new Set(['picm', 'bit', 'bitfire', 'bitlit', 'mirrorish', 'popcorn', 'lcd', 'airglass', 'frost', 'lampshade', 'sh_amber', 'plasb', 'strip','mirror', 'discochip', 'pic', 'screen', 'fringe', 'moss', 'sign', 'cupred', 'cuplabel', 'glow', 'neon', 'ceiling', 'signcorner']);
/** every number a bite needs, set to nothing: materials share a program, and one left out would keep the last one's */
export const BITE0 = () => ({ uGn: { value: 0 }, uHon: { value: 0 }, uBz: { value: 0 }, uBy: { value: 1 }, uPx: { value: 0 }, uTh: { value: 0 }, uHt: { value: dark }, uHb: { value: new THREE.Vector4(0, 0, 1, 1) } });
export function makeMat(name, cat, opt = {}, room = -1) {
  const m = opt.def || D.mats[name]; if (!m) { console.warn('no material', name); return makeMat('white', cat, opt, room); }
  const probe = cat === 'P' || cat === 'OUT', far = cat === 'F';
  const df = { HASCOL: '' }; if (opt.nocol) delete df.HASCOL;
  if (cat === 'A' || cat === 'B') df.LMAP = ''; if (cat === 'V' || cat === 'T' || cat === 'W') df.VLIT = ''; if (cat === 'A' || cat === 'V' || cat === 'T') df.SEVEN = ''; if (probe) df.PROBE = ''; if (far) df.FAR = '';
  if (cat === 'B' || cat === 'W' || cat === 'F' || cat === 'OUT') df.OUTSIDE = ''; else df.INSIDE = '';
  if (m.tex) df.MAP = ''; if (['pics', 'bits', 'cards', 'picsb'].includes(m.tex)) df.SHARP = ''; if (df.SHARP === '' || LAID.has(name)) df.LAY = ''; if (m.n) df.NMAP = ''; if (m.rm) df.RMAP = ''; if (m.lita) df.LITA = ''; if (name === 'asphalt' || name === 'concrete' && cat !== 'F') df.WET = ''; const bk = 'ABVTW'.includes(cat); if (bk && !m.glass && !m.emit && !NOG.has(name)) df.GRIME = ''; if (m.metal) df.METAL = ''; if (name === 'mirror') df.MIRROR = ''; if (name === 'fringe' || m.cut) df.CUT = ''; if (name === 'bottle') df.BOTTLE = ''; if (name === 'velvet' || name === 'mustard') df.VELVET = ''; if (name === 'mustard') df.FELT = ''; if (name === 'amber' || name === 'amberrim') df.AMBER = '';
  const glassy = (m.glass || m.alpha < .98 && name !== 'fringe' && !m.cut); if (glassy) df.GLASSY = ''; if (name === 'clearglass') df.CAPG = ''; if (m.two) df.TWO = ''; if (cat !== 'A' && cat !== 'B') df.AFFINE = ''; if (opt.rim) df.RIM = ''; if (opt.person) { df.PERSON = ''; df.PXL = ''; } if (opt.rb) df.RB = ''; if (opt.morph) df.MORPH = ''; if (opt.skin) df.SKIN = ''; if (opt.hair) df.HAIR = ''; if (opt.pxl) df.PXL = ''; if (opt.liq) { df.LIQ = ''; df.PXL = ''; } if (opt.food) df.FOOD = ''; if (opt.bite) { df.BITE = ''; delete df.TWO; }
  const un = shared(cat, room); Object.assign(un, { uCol: { value: opt.col ? lin(opt.col) : name.startsWith('amber') ? lin([255, 160, 0]) : lin(m.col) }, uRough: { value: m.rough }, uF0: { value: m.f0 }, uAlpha: { value: name === 'fringe' ? 1 : m.alpha }, uNs: { value: m.ns ?? 1 }, uUs: { value: opt.us ?? 1 }, uCs: { value: opt.cs ?? 1.275 }, uE: { value: 0 }, uMip: { value: opt.mip ?? .30 }, uGr: { value: GR[name] || (!m.tex && Math.max(...m.col) < 70 ? GB : cat === 'B' || cat === 'W' ? GO : GI) } });
  if (df.MIRROR === '') Object.assign(un, { uMirT: MIR.t, uMirM: MIR.m, uMirP: MIR.p, uMirOn: MIR.on });
  if (name === 'clearglass') un.cap = { value: tex('dr_glass', true, false) };
  un.map = { value: opt.map || (m.tex ? tex(m.tex, true) : white) }; if (opt.map) df.MAP = ''; un.nmap = { value: m.n ? tex(m.n, false) : white };
  if (name === 'amber' || name === 'amberrim') un.uE = { get value() { return E.arc.value * (name === 'amber' ? .068 : .10); }, set value(v) { } };
  if (m.emit) { const g = opt.glow || E[m.grp || 'house']; un.uE = { get value() { return g.value * m.emit * (opt.emul ?? 1) * (name === 'signcorner' ? E.corner.value : 1); }, set value(v) { } }; }
  if (cat === 'A') for (let i = 0; i < 7; i++) un['lm' + i] = { get value() { return lmap(room, i); }, set value(v) { } };
  if (opt.liq) { un.uPl = { value: new THREE.Vector4(0, 1, 0, 0) }; un.uTop = { value: new THREE.Vector4(1, 1, 1, 1) }; un.uLo = { value: -1e3 }; }
  if (opt.bite) Object.assign(un, BITE0(), opt.bite);
  if (probe) { un.uAmb = { value: amb0() }; if (cat === 'P') roomy(un); }
  const M = new THREE.ShaderMaterial({ defines: df, uniforms: un, vertexShader: VERT, fragmentShader: FRAG, side: (m.two || name === 'fringe' || opt.liq || opt.bite) ? THREE.DoubleSide : THREE.FrontSide });
  if (glassy) { M.transparent = true; M.depthWrite = false; M.blending = THREE.CustomBlending; M.blendSrc = THREE.OneFactor; M.blendDst = THREE.OneMinusSrcAlphaFactor; M.blendSrcAlpha = THREE.ZeroFactor; M.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; }
  if ('CUT' in df) M.alphaToCoverage = true;
  M.name = name; return M;
}
// ---- probes: ambient cube at any point -------------------------------------------------
let PR = null;
export const amb0 = () => { const a = [0, 1, 2, 3, 4, 5].map(() => V3(.1, .1, .1)); a.room = 1; return a; };
export const isInside = () => true;
const ix = (A, v) => { let i = 0; while (i < A.length - 2 && (A[1] > A[0] ? v > A[i + 1] : v < A[i + 1])) i++; const f = Math.min(1, Math.max(0, (v - A[i]) / (A[i + 1] - A[i]))); return [i, f]; };
export function probe(p, out = amb0(), room = roomAt(p)) {
  out.room = room; const g = PR.grids[room], off = g.off, X = p.x, Z = room === 2 && p.x > 8.8 ? Math.max(p.z, -1.95) : p.z;   // past the blue wall there is only the hall
  const [xi, fx] = ix(g.x, X), [yi, fy] = ix(g.y, p.y), [zi, fz] = ix(g.z, Z), nx = g.x.length, nz = g.z.length; for (const o of out) o.set(0, 0, 0);
  D.rooms[room].forEach((name, gi) => {
    const w = RM[room].G.value[gi], d = PR.data[name]; if (!d || w.x + w.y + w.z < .001) return;
    for (let k = 0; k < 8; k++) {
      const a = k & 1, b = k >> 1 & 1, c = k >> 2, t = (a ? fx : 1 - fx) * (b ? fy : 1 - fy) * (c ? fz : 1 - fz); if (t < .001) continue;
      const i = off + ((yi + b) * nz + (zi + c)) * nx + xi + a;
      for (let f = 0; f < 6; f++) { const q = (i * 6 + f) * 3; out[f].x += d[q] * w.x * t; out[f].y += d[q + 1] * w.y * t; out[f].z += d[q + 2] * w.z * t; }
    }
  });
  return out;
}
/** give a dynamic object live lighting. call obj.userData.relight() after it moves */
export function lit(obj, dy = 0, c = null) {
  const amb = amb0(), p = V3(0, 0, 0); obj.userData.amb = amb; obj.userData.relight = () => { if (c) { obj.updateMatrixWorld(); obj.localToWorld(p.set(...c)); } else { obj.getWorldPosition(p); p.y += dy; } probe(p, amb); }; obj.userData.relight();
  obj.traverse((m) => { if (m.isMesh && [m.material].flat().some((q) => q.uniforms?.uAmb)) m.onBeforeRender = (r, s, c, g, mt) => { if (mt.uniforms?.uAmb) { mt.uniforms.uAmb.value = amb; mt.uniformsNeedUpdate = true; } }; }); return obj;
}
// coloured glass takes light away from what is behind it, wall by wall
const offMat = new THREE.MeshBasicMaterial({ visible: false });
const tintMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: 'varying vec3 n,w; void main(){ n=normal; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
  fragmentShader: 'varying vec3 n,w; void main(){ float v=abs(dot(normalize(n),normalize(cameraPosition-w))); gl_FragColor=vec4(pow(vec3(.975,.62,.045),vec3(clamp(.60/max(v,.18),.6,2.4))),1.); }' });
const pm = {}; export function pmat(name, col, extra = {}) { const k = name + (col || '') + JSON.stringify(extra); if (!pm[k]) pm[k] = makeMat(name, 'P', { nocol: true, col, ...extra }); return pm[k]; }

// ---- load -------------------------------------------------------------------------------
export const nodes = {}; export const root = new THREE.Group();
async function fetchBytes(url, onp, how) {
  const r = await fetch(url, how); if (!r.ok) throw new Error(url + ' ' + r.status); if (!r.body) return new Uint8Array(await r.arrayBuffer());
  const rd = r.body.getReader(), ch = []; let n = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); n += value.length; onp && onp(n); } const o = new Uint8Array(n); let p = 0; for (const c of ch) { o.set(c, p); p += c.length; }
  if (o[0] !== 0x89 || o[1] !== 0x50) return o;
  // mesh numbers are stored as a grey PNG: gather the picture data, inflate it, drop the filter byte in front of each row
  const v = new DataView(o.buffer), id = []; let q = 8, w = 0, h = 0; while (q < o.length) { const n = v.getUint32(q), t = v.getUint32(q + 4); if (t === 0x49484452) { w = v.getUint32(q + 8); h = v.getUint32(q + 12); } else if (t === 0x49444154) id.push(o.subarray(q + 8, q + 8 + n)); q += 12 + n; }
  let raw; if (self.DecompressionStream) raw = new Uint8Array(await new Response(new Blob(id).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  else { const { unzlibSync } = await import('https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js'); raw = unzlibSync(new Uint8Array(await new Blob(id).arrayBuffer())); }
  const out = new Uint8Array(w * h); for (let y = 0; y < h; y++) out.set(raw.subarray(y * (w + 1) + 1, (y + 1) * (w + 1)), y * w); return out;
}
/** mesh data comes in pieces small enough for any reader; put them back together */
let PT = null; const parts = () => PT ||= fetch('data/parts.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
export async function fetchPacked(k, onp) {
  const P = LOOSE ? null : (await parts())?.[k]; if (!P) return fetchBytes(`data/${k}.png`, onp); const n = P.p.map(() => 0), out = new Uint8Array(P.n); await Promise.all(P.p.map(async ([f, o, l], i) => { const b = await fetchBytes('data/' + f, (q) => { n[i] = q; onp && onp(n.reduce((a, c) => a + c, 0)); }); out.set(b.subarray(0, l), o); })); for (const x of P.x || []) unsqueeze(out, ...x); return out;
}
/** the shapes travel sorted: one number of every corner after the other, as the difference to the corner before, low bytes first and high bytes after. put them back. o, l = where, w = bytes in a number, k = numbers in a row, d = differences */
function unsqueeze(out, o, l, w, k, d) {
  const s = out.slice(o, o + l), N = l / w, n = N / k, top = w === 4 ? 0 : 32 - w * 8;
  for (let c = 0; c < k; c++) for (let r = 0, p = 0, i = c * n, q = o + c * w; r < n; r++, i++, q += k * w) {
    let v = s[i]; if (w > 1) v |= s[N + i] << 8; if (w > 2) v |= s[N * 2 + i] << 16 | s[N * 3 + i] << 24; if (d) v = p = (p + ((v >>> 1) ^ -(v & 1))) << top >>> top; out[q] = v; if (w > 1) out[q + 1] = v >>> 8; if (w > 2) { out[q + 2] = v >>> 16; out[q + 3] = v >>> 24; }
  }
}
export async function load(onp) {
  D = await (await fetch('data/world.json')).json(); const bin = (await fetchPacked('world', onp)).buffer;
  for (const [k, r] of [['brass', .20], ['chrome', .27], ['bronze', .3]]) if (D.mats[k]) D.mats[k].rough = Math.max(D.mats[k].rough, r);
  const S = D.scale; D.rooms.forEach((L, r) => { RM[r].S.value = Array.from({ length: 7 }, (_, i) => S.a[r][L[i]] ?? 1); RM[r].Sv.value = Array.from({ length: 7 }, (_, i) => S.v[r][L[i]] ?? 1); }); U.uSX.value = Array.from({ length: 7 }, (_, i) => S.o[D.outs[i]] ?? 1); U.uGrime.value = tex('grime', false);
  { let off = 0; for (const g of D.probes.grids) { g.off = off; off += g.x.length * g.y.length * g.z.length; } PR = { grids: D.probes.grids, data: {} }; for (const g in D.probes.data) { const a = new Uint16Array(bin, D.probes.data[g], D.probes.n * 3), f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) { const t = a[i] / 65535; f[i] = t * t * S.p[g]; } PR.data[g] = f; } }
  const geo = (e) => {
    const g = new THREE.BufferGeometry(), n = e.nv; const at = (T, o, k, norm) => new THREE.BufferAttribute(new T(bin, o, n * k), k, norm);
    // positions are unpacked to floats so culling, bounds and picking stay simple
    const q = new Int16Array(bin, e.pos, n * 4), P = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = q[i * 4 + k] / 32767 * e.s + e.c[k];
    const nq = new Int8Array(bin, e.nor, n * 4), N = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) N[i * 3 + k] = nq[i * 4 + k] / 127;
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', at(Int16Array, e.uv, 2, true)); g.setAttribute('col', at(Uint8Array, e.col, 4, true));
    if (e.uv2 !== undefined) g.setAttribute('uv2', at(Uint16Array, e.uv2, 2, true)); if (e.lit) e.lit.forEach((o, i) => g.setAttribute('l' + i, at(Uint8Array, o, 4, true)));
    g.setIndex(new THREE.BufferAttribute(e.wide ? new Uint32Array(bin, e.idx, e.ni) : new Uint16Array(bin, e.idx, e.ni), 1)); e.groups.forEach((r, i) => g.addGroup(r[1], r[2], i)); g.computeBoundingSphere(); return g;
  };
  // A = big surfaces with their light in a picture, V = everything else, X = December, Y = the rest of the year. The digit is the room
  for (const e of D.meshes) { const c = e.cat[0], room = c === 'W' || c === 'G' ? -1 : +e.cat[1], cat = c === 'G' ? 'P' : c === 'A' ? 'A' : c === 'W' ? 'W' : 'V'; const m = new THREE.Mesh(geo(e), e.groups.map((r) => makeMat(r[0], cat, { us: e.us }, room))); m.name = e.cat; m.matrixAutoUpdate = false; if (c === 'G') { m.renderOrder = 2; lit(m, 0, e.c); } root.add(m); nodes[e.cat] = m; }
  for (const e of D.nodes) { const m = new THREE.Mesh(geo(e), e.groups.map((r) => makeMat(r[0], 'P', { us: e.us }))); m.position.set(...e.pivot); m.name = e.name; m.userData.home = m.position.clone(); m.userData.c = e.c; root.add(m); nodes[e.name] = m; m.frustumCulled = false; lit(m, 0, e.c); }
  return D;
}
/** December or not */
export const season = (x) => { SEE.xmas = x ? 1 : 0; seen(); };
// ---- a coarse 3D map of where the light comes from, so grain, brick and cloth shade from the right side --------
const DG = [{ a: [-.2, -.05, -4.6], b: [14.9, 2.90, 8.0], n: [61, 9, 35] }, { a: [-15, -2, -16], b: [16, 14, 28], n: [12, 6, 16] }];
export function dirs(sunDir, power) {
  DG.forEach((g, o) => {
    const [nx, ny, nz] = g.n, out = g.d ||= new Uint8Array(nx * ny * nz * 4), W = power;
    const L = D.lights.filter((l) => (W[l[0]] || 0) > .001).map((l) => [l[2], l[3], l[4], l[5] * W[l[0]] / (l[1] === 'area' ? 3.14 : 12.6), l[6], l[7], l[8], l[1], roomAt({ x: l[2], z: l[4] })]);
    const day = (W.sky || 0) + (W.gold || 0); if (!o && day > .01) for (const q of [[.0, 1.5, -1.9, 1, -.25, 0, 1.6], [.0, 1.5, -3.53, 1, -.25, 0, 1.6]]) L.push([q[0], q[1], q[2], q[6] * day * .6, q[3], q[4], q[5], 'area', 0]);
    if (!o && W.street > .01) for (const z of [-1.9, -3.53]) L.push([-1.4, 3.2, z + 1.4, W.street * 3, .8, -.6, 0, 'area', 0]);
    if (!o && W.tv > .01) L.push([8.11, 1.09, -.24, W.tv * 1.5, 0, 0, -1, 'area', 2]);
    if (!o && day > .01) for (const q of [[14.2, 1.7, -3.06, -1, -.25, 0, 1.2, 3], [14.2, 1.6, -1.18, -1, -.25, 0, 1.6, 3], [9.6, 1.7, -3.36, .29, -.2, .95, .5, 4], [11.0, 1.95, 3.1, 0, -.2, -1, .4, 5]]) L.push([q[0], q[1], q[2], q[6] * day * .6, q[3], q[4], q[5], 'area', q[7]]);
    let i = 0; for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const px = g.a[0] + (x + .5) / nx * g.b[0], py = g.a[1] + (y + .5) / ny * g.b[1], pz = g.a[2] + (z + .5) / nz * g.b[2]; let sx = 0, sy = 0, sz = 0, t = 1e-4;
      const pr = o ? -1 : roomAt({ x: px, z: pz }); for (const l of L) { const dx = l[0] - px, dy = l[1] - py, dz = l[2] - pz, d2 = dx * dx + dy * dy + dz * dz + .06, d = Math.sqrt(d2); let I = l[3] / d2 * (o || l[8] === pr ? 1 : l[8] > 2 || pr > 2 ? 0 : .22); if (l[7] !== 'point') I *= Math.max(.02, -(dx * l[4] + dy * l[5] + dz * l[6]) / d); sx += dx / d * I; sy += dy / d * I; sz += dz / d * I; t += I; }
      if (o) { const k = (W.sky || 0) * 1.0; sy += k * .75; t += k; const q = (W.gold || 0) * 2.4; if (q > .01 && sunDir) { sx += sunDir.x * q; sy += sunDir.y * q; sz += sunDir.z * q; t += q; } }
      out[i++] = 127.5 + sx / t * 127; out[i++] = 127.5 + sy / t * 127; out[i++] = 127.5 + sz / t * 127; out[i++] = 255;
    }
    if (!g.t) { const T = g.t = new THREE.Data3DTexture(out, nx, ny, nz); T.format = THREE.RGBAFormat; T.type = THREE.UnsignedByteType; T.minFilter = T.magFilter = THREE.LinearFilter; T.unpackAlignment = 1; U['uD' + o].value = T; U['uDa' + o].value.set(...g.a); U['uDb' + o].value.set(...g.b); } g.t.needsUpdate = true;
  });
}
// ---- mirrors that really reflect: the scene drawn again from behind the nearest looking glass, only as big as it shows ----
export const MIR = { t: { value: null }, m: { value: new THREE.Matrix4() }, p: { value: new THREE.Vector4(1, 0, 0, 0) }, on: { value: 0 }, best: null };
const ML = [], mv = new THREE.PerspectiveCamera(); let mrt = null;
export const glass = (i, off) => { if (ML[i]) ML[i].off = off; };
export function mirrors(list) { ML.length = 0; for (const q of list) { const [n, a, b] = q; const N = V3(...n), A = V3(...a), Bb = V3(...b), c = A.clone().add(Bb).multiplyScalar(.5), ax = [0, 1, 2].filter((i) => !n[i]), P = []; for (const s of [0, 1]) for (const t of [0, 1]) { const p = c.clone(); p.setComponent(ax[0], (s ? Bb : A).getComponent(ax[0])); p.setComponent(ax[1], (t ? Bb : A).getComponent(ax[1])); P.push(p); } ML.push({ r: q[3] ?? roomAt(c), n: N, d: N.dot(c), c, P, area: Math.abs((Bb.getComponent(ax[0]) - A.getComponent(ax[0])) * (Bb.getComponent(ax[1]) - A.getComponent(ax[1]))) }); } }
const _v = V3(0, 0, 0), _w = V3(0, 0, 0), _t = V3(0, 0, 0), _q = new THREE.Vector4(), _cp = new THREE.Vector4(), _m = new THREE.Matrix4(), _pl = new THREE.Plane(), _cr = new THREE.Matrix4(), _bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
export function mirrorPass(r, scene, cam, w, h, hide, show, lite) {
  // glasses that share a wall share a pass: gather everything of each plane that is on screen
  let best = null, bs = 0; const G_ = new Map();
  for (const q of ML) {
    const dist = _v.copy(cam.position).dot(q.n) - q.d; if (dist < .02 || dist > 9 || !SEE.r[q.r] || q.off) continue; let x0 = 9, x1 = -9, y0 = 9, y1 = -9, front = 0;
    // clip the corner points against the near plane by walking along the edges
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) { _w.copy(q.P[0]).lerp(q.P[2], i / 8); _t.copy(q.P[1]).lerp(q.P[3], i / 8); _w.lerp(_t, j / 4); _q.set(_w.x, _w.y, _w.z, 1).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix); if (_q.w < .03) continue; front++; const X = _q.x / _q.w, Y = _q.y / _q.w; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    if (!front) continue; if (front < 45) { x0 -= .4; x1 += .4; y0 -= .4; y1 += .4; } x0 = Math.max(-1, x0 - .004); y0 = Math.max(-1, y0 - .004); x1 = Math.min(1, x1 + .004); y1 = Math.min(1, y1 + .004); if (x1 - x0 < .004 || y1 - y0 < .004) continue;
    const k = q.n.x + ',' + q.n.y + ',' + q.n.z + ',' + q.d.toFixed(2), g = G_.get(k) || { q, x0: 9, x1: -9, y0: 9, y1: -9, s: 0 }; g.x0 = Math.min(g.x0, x0); g.x1 = Math.max(g.x1, x1); g.y0 = Math.min(g.y0, y0); g.y1 = Math.max(g.y1, y1); g.s += (x1 - x0) * (y1 - y0) * (MIR.best === k ? 1.35 : 1); g.k = k; G_.set(k, g);
  }
  for (const g of G_.values()) if (g.s > bs) { bs = g.s; best = g; }
  const want = best && bs > .0035 ? 1 : 0; if (!want) { MIR.on.value = 0; MIR.best = null; return; }
  if (MIR.best !== best.k) { MIR.best = best.k; MIR.on.value = 0; } MIR.on.value = Math.min(1, MIR.on.value + .12);
  const n = best.q.n, d = best.q.d, RW = lite ? 512 : 1024, RH = lite ? 256 : 640; if (!mrt || mrt.width !== RW) { mrt && mrt.dispose(); mrt = new THREE.WebGLRenderTarget(RW, RH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }); }
  // the eye mirrored in the glass
  _v.copy(cam.position).addScaledVector(n, -2 * (cam.position.dot(n) - d)); _m.extractRotation(cam.matrixWorld); _w.set(0, 0, -1).applyMatrix4(_m).add(cam.position); _w.addScaledVector(n, -2 * (_w.dot(n) - d));
  mv.position.copy(_v); mv.up.set(0, 1, 0).applyMatrix4(_m).reflect(n); mv.lookAt(_w); mv.near = cam.near; mv.far = cam.far; mv.updateMatrixWorld(); mv.matrixWorldInverse.copy(mv.matrixWorld).invert(); mv.projectionMatrix.copy(cam.projectionMatrix);
  // left and right swap in a mirror, so the part of the picture we need swaps too; blow that part up to fill the target
  const X0 = -best.x1, X1 = -best.x0, Y0 = best.y0, Y1 = best.y1, pw = Math.max(16, Math.min(RW, Math.ceil((X1 - X0) * .5 * w))), ph = Math.max(16, Math.min(RH, Math.ceil((Y1 - Y0) * .5 * h)));
  _cr.set(2 / (X1 - X0), 0, 0, -(X1 + X0) / (X1 - X0), 0, 2 / (Y1 - Y0), 0, -(Y1 + Y0) / (Y1 - Y0), 0, 0, 1, 0, 0, 0, 0, 1); mv.projectionMatrix.premultiply(_cr);
  MIR.m.value.copy(_bias).multiply(mv.projectionMatrix).multiply(mv.matrixWorldInverse); { const sx = pw / RW, sy = ph / RH, e = MIR.m.value.elements; for (let i = 0; i < 4; i++) { e[i * 4] *= sx; e[i * 4 + 1] *= sy; } }
  MIR.p.value.set(n.x, n.y, n.z, d); MIR.t.value = dark;   // a glass can't read the picture while it is being drawn
  // nothing behind the glass may show: bend the near plane onto it (Lengyel)
  _pl.setFromNormalAndCoplanarPoint(n, _t.copy(n).multiplyScalar(d + .004)); _pl.applyMatrix4(mv.matrixWorldInverse); _cp.set(_pl.normal.x, _pl.normal.y, _pl.normal.z, _pl.constant);
  { const P = mv.projectionMatrix, e = P.elements; _m.copy(P).invert(); _q.set(Math.sign(_cp.x), Math.sign(_cp.y), 1, 1).applyMatrix4(_m); _cp.multiplyScalar(2 / _cp.dot(_q)); e[2] = _cp.x - e[3]; e[6] = _cp.y - e[7]; e[10] = _cp.z - e[11]; e[14] = _cp.w - e[15]; mv.projectionMatrixInverse.copy(P).invert(); }
  if (best.q.c.x > 3.1 && nodes.W.visible) hide = hide.concat([nodes.W]);   // only the bedroom glass can see the street
  const on = MIR.on.value; MIR.on.value = 0; const vis = hide.map((o) => o.visible), was = show.map((o) => o.visible); show.forEach((o) => { o.visible = true; }); hide.forEach((o) => o.visible = false); const rt = r.getRenderTarget(); mrt.viewport.set(0, 0, pw, ph); mrt.scissor.set(0, 0, pw, ph); mrt.scissorTest = true; r.setRenderTarget(mrt); r.clear(); r.render(scene, mv); r.setRenderTarget(rt); hide.forEach((o, i) => o.visible = vis[i]); show.forEach((o, i) => { o.visible = was[i]; }); MIR.on.value = on; MIR.t.value = mrt.texture;
}
// ---- reflections --------------------------------------------------------------------------
let cc = null; const NC = 256;
/** one room at a time, so switching a lamp does not cost a frame. which: 0 1 2 = rooms, 3 = the street */
export function envs(renderer, scene, hide = [], which = [0, 1, 2, 3, 4, 5, 6]) {
  if (!cc) { const mk = (s, at) => { const r = new THREE.WebGLCubeRenderTarget(s, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); const c = new THREE.CubeCamera(.05, 60, r); c.position.copy(at); return c; }; cc = [...RM.map((r) => [mk(NC, r.p0.value), mk(NC, r.p0.value)]), [mk(128, U.uP1.value), mk(128, U.uP1.value)]]; cc.i = [0, 0, 0, 0, 0, 0, 0]; }
  const vis = hide.map((h) => h.visible); hide.forEach((h) => h.visible = false); const p = U.uPsx.value, co = U.uCamOut.value, e = U.uEnvOn.value, mo = MIR.on.value; MIR.on.value = 0; U.uPsx.value = 0; U.uEnvOn.value = 0; const rt = renderer.getRenderTarget();
  const see = SEE.r; for (const k of which) { const c = cc[k][cc.i[k] ^= 1], out = k === RM.length; U.uCamOut.value = out ? 1 : 0; SEE.r = [0, 1, 2, 3, 4, 5].map((r) => (out || k < 3 ? r < 3 : r === k) ? 1 : 0); seen(); SEE.cb?.(SEE.r); c.update(renderer, scene); if (out) U.uEnv1.value = c.renderTarget.texture; else RM[k].env.value = c.renderTarget.texture; } SEE.r = see; seen(); SEE.cb?.(see);
  U.uPsx.value = p; U.uCamOut.value = co; U.uEnvOn.value = e; MIR.on.value = mo; renderer.setRenderTarget(rt); hide.forEach((h, i) => h.visible = vis[i]);
}
// ---- sky: fog colour at the horizon, zenith above, glow of the street lamp ----------------
export function sky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uFog: U.uFog, uZen: U.uZen, uLamp: U.uLamp, uLampC: U.uLampC, uWin: U.uWin }, vertexShader: 'varying vec3 v; void main(){ v=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader: 'varying vec3 v; uniform vec4 uFog; uniform vec3 uZen,uLamp,uLampC; uniform float uWin; void main(){ vec3 d=normalize(v); vec3 c=mix(uFog.rgb,uZen,pow(clamp(d.y,0.,1.),.7)); vec3 tl=uLamp-cameraPosition; float dl=length(tl); c+=uLampC*pow(max(dot(d,tl/dl),0.),10.)*.6/(1.+dl*.10); gl_FragColor=vec4(c*uWin,1.); }' });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}
export { fetchBytes, shared, lin, tick };
export const relightAll = () => { root.traverse((o) => o.userData.relight && o.userData.relight()); };
