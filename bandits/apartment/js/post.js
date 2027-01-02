// Image pipeline: clean (HDR + bloom + film tone) or PSX (tiny frame, dithered 15-bit colour). Also where the drinks kick in.
import * as THREE from 'three';
import { withLids } from './lids.js';
const quadGeo = new THREE.BufferGeometry(); quadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const VS = 'varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const pass = (fs, un) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 u;' + fs, uniforms: un, depthTest: false, depthWrite: false });
export class Post {
  constructor(r) {
    this.r = r; this.sc = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(quadGeo, null); this.q.frustumCulled = false; this.sc.add(this.q); this.psx = false; this.lite = 0;
    this.down = pass(`uniform sampler2D t; uniform vec2 px; uniform float th; vec3 ok(vec3 c){ return any(equal(floatBitsToUint(c)&0x7f800000u,uvec3(0x7f800000u)))?vec3(0.):c; } void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1),float(i>>1))*2.-1.; c+=clamp(ok(texture2D(t,u+o*px).rgb),0.,24.); } c*=.25; float l=max(c.r,max(c.g,c.b)); c*=max(l-th,0.)/max(l,.0001); gl_FragColor=vec4(c,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: .8 } });
    this.blur = pass(`uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,u).rgb*.2270270; c+=(texture2D(t,u+d*1.3846).rgb+texture2D(t,u-d*1.3846).rgb)*.3162162; c+=(texture2D(t,u+d*3.2308).rgb+texture2D(t,u-d*3.2308).rgb)*.0702703; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.mixp = pass(`uniform sampler2D t; uniform float a; void main(){ gl_FragColor=vec4(texture2D(t,u).rgb,a); }`, { t: { value: null }, a: { value: 1 } }); this.mixp.transparent = true;
    // the small shadows: where a glass meets the bar, a shoe meets the floor, a frame meets the wall
    this.aop = pass(`uniform highp sampler2D d; uniform vec2 px,tn; uniform float nr,fr,R;
      float Z(vec2 p){ float z=texture2D(d,p).r; return nr*fr/(fr-z*(fr-nr)); }
      vec3 P(vec2 p){ float z=Z(p); return vec3((p*2.-1.)*tn*z,-z); }
      void main(){ vec3 c=P(u); if(-c.z>18.){ gl_FragColor=vec4(1.,-c.z,0.,1.); return; }
        vec3 l=c-P(u-vec2(px.x,0.)),r=P(u+vec2(px.x,0.))-c,b=c-P(u-vec2(0.,px.y)),t=P(u+vec2(0.,px.y))-c; vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
        float rr=clamp(R/(tn.y*2.*-c.z),px.y*5.,.16),a0=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.,asp=tn.x/tn.y;
        for(int i=0;i<14;i++){ float f=(float(i)+.5)/14.,a=a0+float(i)*2.3999632; vec2 q=u+vec2(cos(a)/asp,sin(a))*rr*sqrt(f); if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) continue; vec3 v=P(q)-c; float vv=dot(v,v); s+=max(dot(v,n)-.0035*-c.z-.0012,0.)/(vv+.0016)*max(1.-vv/(R*R*1.9),0.); }
        gl_FragColor=vec4(clamp(1.-s*R*.155*mix(.22,1.,smoothstep(.55,2.4,-c.z)),0.,1.),-c.z,0.,1.); }`, { d: { value: null }, px: { value: new THREE.Vector2() }, tn: { value: new THREE.Vector2() }, nr: { value: .025 }, fr: { value: 70 }, R: { value: .20 } });
    this.aob = pass(`uniform sampler2D t; uniform vec2 d; void main(){ vec2 c=texture2D(t,u).rg; float s=c.r,w=1.; for(int i=-3;i<=3;i++){ if(i==0) continue; vec2 q=texture2D(t,u+d*float(i)).rg; float k=exp(-float(i*i)*.13)*max(0.,1.-abs(q.g-c.g)/(.03+c.g*.03)); s+=q.r*k; w+=k; } gl_FragColor=vec4(s/w,c.g,0.,1.); }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
    // a line round what you are pointing at, thinner where something stands in front of it
    this.hip = pass(`uniform sampler2D m; uniform highp sampler2D d; uniform vec2 px; uniform float nr,fr,w;
      float Z(vec2 p){ float z=texture2D(d,p).r; return nr*fr/(fr-z*(fr-nr)); }
      float see(vec4 c,vec2 p){ return c.b<.02?0.:step(c.g/c.b-.016-c.g*.012,Z(p)); }
      void main(){ vec4 c=texture2D(m,u); float e=0.; for(int i=0;i<16;i++){ float a=float(i)*.3927; vec2 q=u+vec2(cos(a),sin(a))*px*w*((i&1)==1?1.:.5); vec4 t=texture2D(m,q); e=max(e,t.r*see(t,q)); }
        gl_FragColor=vec4(max(e-c.r,0.),c.r*see(c,u)*c.a,0.,1.); }`, { m: { value: null }, d: { value: null }, px: { value: new THREE.Vector2() }, nr: { value: .025 }, fr: { value: 70 }, w: { value: 2.4 } });
    this.fin = pass(withLids(`uniform sampler2D t,b1,b2,ao,cv,hl; uniform float hk; uniform float ex,time,bz,psx,fade,vig,blurIn,grain,con,sat,aok; uniform vec2 res,lo; uniform vec3 tint;
      // AgX film curve (same maths three.js uses), plus a little punch
      vec3 agx(vec3 c){
        const mat3 A=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);
        const mat3 B=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);
        const mat3 R=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956), Q=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
        c=A*(R*c); c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.); vec3 x2=c*c,x4=x2*x2; c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
        c=pow(max(c,0.),vec3(1.16)); float l=dot(c,vec3(.2126,.7152,.0722)); c=l+(c-l)*sat;
        c=B*c; c=pow(max(c,0.),vec3(2.2)); return clamp(Q*c,0.,1.); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      float bay(vec2 p){ int x=int(mod(p.x,4.)),y=int(mod(p.y,4.)); int i=x+y*4; float m[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); return (m[i]+.5)/16.-.5; }
      vec3 S(vec2 p){ vec3 c=texture2D(t,p).rgb; return any(equal(floatBitsToUint(c)&0x7f800000u,uvec3(0x7f800000u)))?vec3(0.):c; }
      void main(){
        vec2 p=u; if(psx>.5) p=(floor(u*lo)+.5)/lo;
        vec2 c=p-.5; float r=dot(c,c);
        p+=bz*vec2(sin(p.y*7.+time*1.1)*.006+sin(p.y*17.-time*.7)*.002,cos(p.x*6.+time*.9)*.005);
        float ca=.0009+bz*.0055; vec2 o=vec2(sin(time*.55),.35*cos(time*.43))*bz*.020;
        vec3 x; vec2 k=c*ca*(1.+r*4.);
        x=vec3(S(p+k+o).r,S(p+o).g,S(p-k+o).b);
        if(bz>.08){ vec3 y=vec3(S(p+k-o).r,S(p-o).g,S(p-k-o).b); x=mix(x,y,.5*smoothstep(.08,.5,bz)); }
        if(bz>.45||blurIn>.01){ float w=(max(bz-.45,0.)*.010+blurIn*.012); vec3 s=vec3(0.); for(int i=0;i<8;i++){ float a=float(i)*.785; s+=S(p+vec2(cos(a),sin(a))*w*(.6+.4*float(i&1))); } x=mix(x,s/8.,clamp(max(bz-.45,0.)*1.6+blurIn,0.,.9)); }
        float A=texture2D(ao,p).r; { float lx=dot(x,vec3(.3,.59,.11))*ex; x*=mix(1.,A,aok*clamp(texture2D(cv,p).a,0.,1.)*smoothstep(4.,1.2,lx)); }
        // light bleeding in the film: tight and warm, not a haze
        x+=texture2D(b1,p).rgb*vec3(.20,.105,.06)*(1.+bz*3.)+texture2D(b2,p).rgb*vec3(.12,.08,.06)*(1.+bz*5.);
        x*=ex*tint; x*=1.-vig*(.34+bz*.75)*smoothstep(.07,.60,r); x=agx(x); x=pow(x,vec3(1./2.2));
        { float l=dot(x,vec3(.3,.59,.11)); x=mix(x,x*x*(3.-2.*x),con); x=mix(vec3(l),x,1.+bz*.22); { float q=smoothstep(.30,.64,x.r-max(x.g,x.b)); x.gb*=1.-.40*q; }   // lit reds stay red instead of going salmon
        x+=vec3(-.008,.002,.010)*(1.-smoothstep(0.,.35,l))+vec3(.010,.004,-.010)*smoothstep(.5,1.,l); }
        if(hk>.5){ vec2 q=texture2D(hl,p).rg; x=mix(x,vec3(1.,.86,.56),clamp(q.r*1.05,0.,.94)); x+=vec3(.085,.070,.040)*q.g; }
        if(psx>.5){ vec2 q=floor(u*lo); x+=bay(q)/31.; x=floor(clamp(x,0.,1.)*31.+.5)/31.; }
        else { // grain the size of real grain, strongest in the shadows and middle tones
          vec2 g=floor(u*res/max(1.,res.y/760.)); float n=h(g+fract(time*.37)*91.)+h(g*1.7+fract(time*.61)*57.)-1.; float l=dot(x,vec3(.3,.59,.11)); x+=n*grain*(.35+.9*exp(-(l-.32)*(l-.32)/.09))*vec3(1.05,1.,.95); }
        gl_FragColor=vec4(x*fade,1.);
      }`), { lid: { value: 0 }, blr: { value: 0 }, t: { value: null }, b1: { value: null }, b2: { value: null }, ex: { value: 1.25 }, time: { value: 0 }, bz: { value: 0 }, psx: { value: 0 }, ao: { value: null }, cv: { value: null }, hl: { value: null }, hk: { value: 0 }, grain: { value: .055 }, con: { value: .30 }, sat: { value: 1.04 }, aok: { value: 1 }, fade: { value: 1 }, vig: { value: 1 }, blurIn: { value: 0 }, res: { value: new THREE.Vector2() }, lo: { value: new THREE.Vector2(426, 240) }, tint: { value: new THREE.Vector3(1.03, 1, .96) } });
  }
  size(w, h, dpr) {
    this.w = w; this.h = h; const r = this.r; r.setPixelRatio(dpr); r.setSize(w, h, false); const W = Math.max(2, Math.floor(w * dpr)), H = Math.max(2, Math.floor(h * dpr)); this.hm?.dispose(); this.ho?.dispose(); this.hm = null; ['a', 'acc', 'q1', 'q2', 'o1', 'o2', 'm1', 'm2'].forEach((k) => this[k] && this[k].dispose());
    const lh = 240, lw = Math.max(200, Math.round(lh * w / h)); this.lo = [lw, lh]; const T = THREE.HalfFloatType, P = this.psx; const aw = P ? lw : W, ah = P ? lh : H;
    this.a = new THREE.WebGLRenderTarget(aw, ah, { type: T, samples: P || this.lite > 1 ? 0 : 4, minFilter: P ? THREE.NearestFilter : THREE.LinearFilter, magFilter: P ? THREE.NearestFilter : THREE.LinearFilter });
    const dt = new THREE.DepthTexture(aw, ah, THREE.UnsignedIntType); dt.minFilter = dt.magFilter = THREE.NearestFilter; this.a.depthTexture = dt; const am = P ? 1 : 2, ma = () => new THREE.WebGLRenderTarget(Math.max(2, aw / am | 0), Math.max(2, ah / am | 0), { type: T, depthBuffer: false, format: THREE.RGBAFormat }); this.m1 = ma(); this.m2 = ma();
    this.acc = new THREE.WebGLRenderTarget(aw, ah, { type: T, depthBuffer: false, minFilter: this.a.texture.minFilter, magFilter: this.a.texture.magFilter });
    const mk = (d) => new THREE.WebGLRenderTarget(Math.max(2, aw / d | 0), Math.max(2, ah / d | 0), { type: T, depthBuffer: false }); const s = P ? 1 : 4; this.q1 = mk(s); this.q2 = mk(s); this.o1 = mk(s * 4); this.o2 = mk(s * 4);
    this.fin.uniforms.res.value.set(W, H); this.fin.uniforms.lo.value.set(lw, lh); this.first = true;
  }
  run(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, camera, fx) {
    const r = this.r; r.setRenderTarget(this.a); r.clear(); r.render(scene, camera); let src = this.a;
    if (fx.trail > .02) { this.mixp.uniforms.t.value = this.a.texture; this.mixp.uniforms.a.value = this.first ? 1 : 1 - Math.min(.88, fx.trail); const ac = r.autoClear; r.autoClear = false; this.run(this.mixp, this.acc); r.autoClear = ac; src = this.acc; this.first = false; } else this.first = true;
    if (!this.lite) { const a = this.aop.uniforms, q = this.aob.uniforms, m = this.m1, t = Math.tan(camera.fov * Math.PI / 360); a.d.value = this.a.depthTexture; a.px.value.set(1 / m.width, 1 / m.height); a.tn.value.set(t * camera.aspect, t); a.nr.value = camera.near; a.fr.value = camera.far; this.run(this.aop, m); q.t.value = m.texture; q.d.value.set(1 / m.width, 0); this.run(this.aob, this.m2); q.t.value = this.m2.texture; q.d.value.set(0, 1 / m.height); this.run(this.aob, m); }
    this.fin.uniforms.hk.value = 0; if (fx.hi?.fill()) {
      const T = THREE.HalfFloatType, A = this.a, P = this.psx, h = this.hip.uniforms; if (!this.hm) { this.hm = new THREE.WebGLRenderTarget(A.width, A.height, { type: T, samples: P || this.lite ? 0 : 4 }); this.ho = new THREE.WebGLRenderTarget(A.width, A.height, { type: THREE.UnsignedByteType, depthBuffer: false, minFilter: A.texture.minFilter, magFilter: A.texture.magFilter }); }
      const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(); r.setClearColor(0, 0); r.setRenderTarget(this.hm); r.clear(); r.render(fx.hi.sc, camera); r.setClearColor(cc, ca);
      h.m.value = this.hm.texture; h.d.value = A.depthTexture; h.px.value.set(1 / A.width, 1 / A.height); h.nr.value = camera.near; h.fr.value = camera.far; h.w.value = P ? 1 : Math.max(1.6, A.height / 760 * 2.4); this.run(this.hip, this.ho); this.fin.uniforms.hl.value = this.ho.texture; this.fin.uniforms.hk.value = 1;
    }
    const d = this.down.uniforms, b = this.blur.uniforms; d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.th.value = 2.3 / fx.exposure; this.run(this.down, this.q1);
    b.t.value = this.q1.texture; b.d.value.set(1 / this.q1.width, 0); this.run(this.blur, this.q2); b.t.value = this.q2.texture; b.d.value.set(0, 1 / this.q1.height); this.run(this.blur, this.q1);
    d.t.value = this.q1.texture; d.px.value.set(1 / this.q1.width, 1 / this.q1.height); d.th.value = 0; this.run(this.down, this.o1);
    for (let i = 0; i < 2; i++) { b.t.value = this.o1.texture; b.d.value.set((1 + i) / this.o1.width, 0); this.run(this.blur, this.o2); b.t.value = this.o2.texture; b.d.value.set(0, (1 + i) / this.o1.height); this.run(this.blur, this.o1); }
    const f = this.fin.uniforms; f.t.value = src.texture; f.b1.value = this.q1.texture; f.b2.value = this.o1.texture; f.ao.value = this.m1.texture; f.cv.value = this.a.texture; for (const k of ['grain', 'con', 'sat', 'aok']) if (fx[k] !== undefined) f[k].value = fx[k]; f.aok.value = this.lite ? 0 : 1; if (fx.wb) f.tint.value.set(...fx.wb); f.ex.value = fx.exposure; f.time.value = fx.time % 1000; f.bz.value = fx.buzz; f.psx.value = this.psx ? 1 : 0; f.fade.value = fx.fade; f.blurIn.value = fx.blur || 0; f.lid.value = fx.lid || 0; f.blr.value = fx.bleary || 0; this.run(this.fin, null);
  }
}
