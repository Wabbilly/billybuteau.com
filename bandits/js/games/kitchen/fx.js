// Smoke, steam, spitting grease, the state of the flat top, the oil in the fryer, and what all of it sounds like.
const { random, min, max, PI, sin, cos, exp, sqrt, abs, floor } = Math, R = (a, b) => a + random() * (b - a), cl = (x, a = 0, b = 1) => min(b, max(a, x));
const SNAP = 'if(uPsx>.5&&p.w>.05){ vec2 q=p.xy/p.w; q=floor(q*uSnap+.5)/uSnap; p.xy=q*p.w; }', BL = (T) => ({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
/** the brightness of a spot in the kitchen, for things with no shader of their own from the room */
export const glowOf = (o, v) => { const a = o.userData.amb; v.set(0, 0, 0); for (let i = 0; i < 6; i++) v.addScaledVector(a[i], i === 2 ? .4 : .12); return v; };
export class Puffs {
  constructor(bar, uni, n = 300) {
    const T = bar.THREE; this.T = T; this.n = n; this.P = Array.from({ length: n }, () => ({ l: 0 })); this.i = 0; const g = this.g = new T.BufferGeometry(); this.pos = new Float32Array(n * 12); this.col = new Float32Array(n * 16); this.uv = new Float32Array(n * 12); const I = []; for (let i = 0; i < n; i++) { const b = i * 4; I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    g.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('c4', new T.BufferAttribute(this.col, 4).setUsage(T.DynamicDrawUsage)); g.setAttribute('uvk', new T.BufferAttribute(this.uv, 3).setUsage(T.DynamicDrawUsage)); g.setIndex(I); this.amb = { value: new T.Vector3(1, 1, 1) };
    const m = new T.ShaderMaterial({ uniforms: { uAm: this.amb, uPsx: uni.uPsx, uSnap: uni.uSnap }, vertexShader: `attribute vec4 c4; attribute vec3 uvk; varying vec4 vC; varying vec3 vU; uniform float uPsx; uniform vec2 uSnap; void main(){ vC=c4; vU=uvk; vec4 p=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); ${SNAP} gl_Position=p; }`,
      fragmentShader: `precision highp float; varying vec4 vC; varying vec3 vU; uniform vec3 uAm; uniform float uPsx; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y); }
        void main(){ vec2 q=vU.xy; float r=length(q),a; if(vU.z>0.){ float n=vn(q*2.1+vU.z*17.)*.6+vn(q*4.7+vU.z*31.)*.4; a=smoothstep(1.,.1,r+(n-.5)*.75)*vC.a; a*=a<.0?0.:1.; } else if(vU.z<0.){ float sd=-vU.z,y=q.y*.5+.5,x=q.x+(vn(vec2(q.y*1.7-sd*9.,sd*31.))-.5)*1.5*y+(vn(vec2(q.y*4.3-sd*17.,sd*57.))-.5)*.5*y,w=mix(.62,.06,pow(y,1.25))*smoothstep(0.,.16,y),d=abs(x)/max(w,.01); a=smoothstep(1.,.35,d)*smoothstep(1.,.75,y)*vC.a; if(a<.004) discard; float h1=(1.-d)*(1.-y*.75); vec3 c=mix(vec3(.75,.07,.004),vec3(1.,.42,.06),smoothstep(.05,.42,h1)); c=mix(c,vec3(1.,.80,.36),smoothstep(.42,.85,h1)); gl_FragColor=vec4(c*vC.rgb*a,a*.45); return; } else { a=smoothstep(1.,.55,r)*vC.a; } if(a<.004) discard; gl_FragColor=vec4(vC.rgb*uAm*a,a); }`, ...BL(T), side: T.DoubleSide });
    const me = this.mesh = new T.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 9; bar.root.add(me); this.x = new T.Vector3(); this.y = new T.Vector3(); this.cam = null;
  }
  add(k, p, v, o = {}) { const q = this.P[this.i = (this.i + 1) % this.n]; q.k = k; q.x = p.x; q.y = p.y; q.z = p.z; q.vx = v[0]; q.vy = v[1]; q.vz = v[2]; q.L = q.l = o.life || 1; q.s = o.s || .02; q.g = o.g ?? 0; q.gr = o.grow ?? 0; q.c = o.c || W3; q.a = o.a ?? .3; q.sd = random() + .01; q.fl = o.floor ?? 0; return q; }
  /** one lick of fire, standing on p */
  flame(p, k) { const s = R(.020, .034) * (.55 + .75 * k); this.add(2, { x: p.x, y: p.y + s * 1.6, z: p.z }, [R(-.03, .03), R(.05, .16), R(-.02, .02)], { life: R(.26, .5), s, grow: .010, a: .95, c: [3.4, 3.4, 3.4] }); }
  steam(p, a = .16, s = .025) { this.add(1, { x: p.x + R(-.03, .03), y: p.y + .01, z: p.z + R(-.03, .03) }, [R(-.02, .02), R(.10, .22), R(-.03, .01)], { life: R(.9, 1.7), s, grow: .10, a, c: W3 }); }
  smoke(p, a = .3) { this.add(1, { x: p.x + R(-.02, .02), y: p.y + .015, z: p.z + R(-.02, .02) }, [R(-.03, .03), R(.14, .28), R(-.05, .0)], { life: R(1.3, 2.4), s: .03, grow: .16, a, c: SMK }); }
  spit(p, n = 6, k = 1) { for (let i = 0; i < n; i++) { const a = R(0, 6.28), s = R(.1, .6) * k; this.add(0, { x: p.x + cos(a) * .05, y: p.y + .006, z: p.z + sin(a) * .05 }, [cos(a) * s, R(.5, 1.7) * k, sin(a) * s], { life: R(.25, .6), s: R(.0009, .0022), g: 6.5, a: .85, c: GRS, floor: p.y }); } }
  drip(p, c = OIL) { this.add(0, p, [R(-.05, .05), 0, R(-.05, .05)], { life: .5, s: .0022, g: 8, a: .9, c }); }
  grain(p, c = W3) { this.add(0, p, [R(-.12, .12), R(-.3, 0), R(-.12, .12)], { life: .34, s: .0011, g: 6, a: .95, c }); }
  update(dt) {
    const c = this.cam, e = c.matrixWorld.elements; this.x.set(e[0], e[1], e[2]); this.y.set(e[4], e[5], e[6]); let n = 0; const { x, y, pos, col, uv } = this;
    for (const q of this.P) { if (q.l <= 0) continue; q.l -= dt; if (q.l <= 0) continue; q.vy -= q.g * dt; if (q.k) { q.vx *= 1 - .6 * dt; q.vz *= 1 - .6 * dt; } q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.fl && q.y < q.fl && q.vy < 0) { q.l = 0; continue; } const t = 1 - q.l / q.L, s = q.s + q.gr * t, S = q.k === 2 ? s * 1.9 : s, a = q.a * (q.k ? min(1, t * 5) * (1 - t) : min(1, q.l * 8)), b = n * 12;
      for (let k = 0; k < 4; k++) { const u = k === 0 || k === 3 ? -1 : 1, v = k < 2 ? -1 : 1; pos[b + k * 3] = q.x + x.x * u * s + y.x * v * S; pos[b + k * 3 + 1] = q.y + x.y * u * s + (q.k === 2 ? v : y.y * v) * S; pos[b + k * 3 + 2] = q.z + x.z * u * s + (q.k === 2 ? 0 : y.z * v) * S; uv[b + k * 3] = u; uv[b + k * 3 + 1] = v; uv[b + k * 3 + 2] = q.k === 2 ? -q.sd : q.k ? q.sd : 0; const d = n * 16 + k * 4; col[d] = q.c[0]; col[d + 1] = q.c[1]; col[d + 2] = q.c[2]; col[d + 3] = a; } n++; }
    this.g.setDrawRange(0, n * 6); this.mesh.visible = n > 0; if (n) for (const k of ['position', 'c4', 'uvk']) { const a = this.g.attributes[k]; a.clearUpdateRanges?.(); a.addUpdateRange?.(0, n * 4 * a.itemSize); a.needsUpdate = true; }
  }
  clear() { for (const q of this.P) q.l = 0; }
}
const W3 = [.95, .94, .92], SMK = [.42, .41, .42], GRS = [1.0, .82, .50], OIL = [.75, .42, .10];
/** what has happened to the flat top tonight: grease, stuck beef, burnt cheese. scraping takes it off */
export class Mess {
  constructor(bar, uni, r) { const T = bar.THREE; this.r = r; this.w = 384; this.h = 214; const c = this.c = document.createElement('canvas'); c.width = this.w; c.height = this.h; this.x = c.getContext('2d', { willReadFrequently: true }); const t = this.t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = false; t.minFilter = T.LinearFilter; this.amb = { value: new T.Vector3(1, 1, 1) }; this.k = 0; this.cd = 0; this.grid = new Float32Array(24 * 14);
    const m = new T.ShaderMaterial({ uniforms: { map: { value: t }, uAm: this.amb, uPsx: uni.uPsx, uSnap: uni.uSnap }, vertexShader: `varying vec2 vU; varying vec3 vW; uniform float uPsx; uniform vec2 uSnap; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 p=projectionMatrix*viewMatrix*w; ${SNAP} p.z-=.00006*p.w; gl_Position=p; }`, fragmentShader: `precision highp float; varying vec2 vU; varying vec3 vW; uniform sampler2D map; uniform vec3 uAm; void main(){ vec4 t=texture2D(map,vU); if(t.a<.01) discard; vec3 V=normalize(cameraPosition-vW); float wet=t.a*.10*pow(1.-V.y,2.); gl_FragColor=vec4(t.rgb*uAm+uAm*wet*.5,t.a); }`, ...BL(T) });
    const g = new T.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0); g.rotateX(-PI / 2); const me = this.mesh = new T.Mesh(g, m); me.position.set((r.x0 + r.x1) / 2, r.y + .0007, (r.z0 + r.z1) / 2); me.renderOrder = 1; bar.root.add(me); }
  p(x, z) { return [(x - this.r.x0) / (this.r.x1 - this.r.x0) * this.w, (z - this.r.z0) / (this.r.z1 - this.r.z0) * this.h]; }
  get s() { return this.w / (this.r.x1 - this.r.x0); }
  cell(x, z) { const a = floor(cl((x - this.r.x0) / (this.r.x1 - this.r.x0), 0, .999) * 24), b = floor(cl((z - this.r.z0) / (this.r.z1 - this.r.z0), 0, .999) * 14); return b * 24 + a; }
  dirt(x, z) { return this.grid[this.cell(x, z)]; }
  /** grease that creeps out from under something */
  grease(x, z, r, a = .05) { const [u, v] = this.p(x + R(-.012, .012), z + R(-.012, .012)), q = r * this.s * R(.85, 1.2), g = this.x.createRadialGradient(u, v, q * .4, u, v, q); g.addColorStop(0, `rgba(22,10,4,${a})`); g.addColorStop(.75, `rgba(34,16,5,${a * .8})`); g.addColorStop(1, 'rgba(34,16,5,0)'); this.x.fillStyle = g; this.x.fillRect(u - q, v - q, q * 2, q * 2); this.k = 1; }
  /** bits that stay behind */
  bits(x, z, r, n, c = [30, 14, 8], w = .25) { const X = this.x; for (let i = 0; i < n; i++) { const a = R(0, 6.28), q = sqrt(random()) * r, [u, v] = this.p(x + cos(a) * q, z + sin(a) * q), s = R(.0011, .0042) * this.s; X.fillStyle = `rgba(${c[0] * R(.6, 1.3) | 0},${c[1] * R(.6, 1.3) | 0},${c[2] * R(.6, 1.3) | 0},${R(.65, .98)})`; X.beginPath(); X.ellipse(u, v, s, s * R(.5, 1), a, 0, 6.29); X.fill(); this.grid[this.cell(x + cos(a) * q, z + sin(a) * q)] = min(1, this.grid[this.cell(x + cos(a) * q, z + sin(a) * q)] + w / 6); } this.k = 1; }
  scrape(x0, z0, x1, z1) { const X = this.x, [a, b] = this.p(x0, z0), [c, d] = this.p(x1, z1); X.save(); X.globalCompositeOperation = 'destination-out'; X.strokeStyle = 'rgba(0,0,0,.62)'; X.lineWidth = .088 * this.s; X.lineCap = 'butt'; X.beginPath(); X.moveTo(a, b); X.lineTo(c, d); X.stroke(); X.restore(); let got = 0; for (let k = -1; k <= 1; k++) { const i = this.cell(x1 + k * .03, z1); got += this.grid[i]; this.grid[i] *= .35; } this.k = 1; return got; }
  get total() { let s = 0; for (const v of this.grid) s += v; return s; }
  clear() { this.x.clearRect(0, 0, this.w, this.h); this.grid.fill(0); this.k = 1; }
  update(dt) { if ((this.cd -= dt) < 0 && this.k) { this.cd = .08; this.k = 0; this.t.needsUpdate = true; } }
}
/** the top of the oil over one half of the fryer. still and dark, or a rolling boil */
export class Oil {
  constructor(bar, uni, x0, x1, z0, z1, y) { const T = bar.THREE, w = x1 - x0, d = z1 - z0; this.u = { uAm: { value: new T.Vector3(1, 1, 1) }, uK: { value: new T.Vector2(0, 0) }, uTm: { value: 0 }, uPsx: uni.uPsx, uSnap: uni.uSnap, uS: { value: new T.Vector2(w, d) } };
    const m = new T.ShaderMaterial({ uniforms: this.u, vertexShader: `varying vec2 vU; varying vec3 vW; uniform float uPsx,uTm; uniform vec2 uSnap,uK; void main(){ vU=uv; vec3 q=position; float k=uv.x<.5?uK.x:uK.y; q.y+=k*.0045*(sin(q.x*170.+uTm*13.)*sin(q.z*150.-uTm*11.)); vec4 w=modelMatrix*vec4(q,1.); vW=w.xyz; vec4 p=projectionMatrix*viewMatrix*w; ${SNAP} gl_Position=p; }`,
      fragmentShader: `precision highp float; varying vec2 vU; varying vec3 vW; uniform vec3 uAm; uniform vec2 uK,uS; uniform float uTm; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float bub(vec2 p,float t,out float e){ vec2 i=floor(p),f=fract(p); float m=0.; e=0.; for(int a=-1;a<=1;a++) for(int b=-1;b<=1;b++){ vec2 g=vec2(a,b); float n=h(i+g),tt=t*(1.2+n*1.6)+n*7.,s=floor(tt),fr=fract(tt); vec2 o=vec2(h(i+g+s*3.1),h(i+g+s*5.7+9.))*.8+.1; float r=(.10+.36*n)*sqrt(fr)*(1.-smoothstep(.86,1.,fr)); float d=length(g+o-f); float ring=smoothstep(.10,.02,abs(d-r))*step(.03,r); m=max(m,ring); if(d<r) e=max(e,1.-d/r*.6); } return m; }
      void main(){ vec2 p=vU*uS; float k=mix(uK.x,uK.y,smoothstep(.47,.53,vU.x)); float e1,e2,b=bub(p*95.,uTm*1.3,e1),b2=bub(p*190.+4.,uTm*1.9,e2); vec3 V=normalize(cameraPosition-vW); float fr=pow(1.-V.y,3.); float foam=smoothstep(.15,.95,k);
      vec3 deep=vec3(.070,.024,.004),amb=vec3(.36,.150,.022); vec3 c=mix(deep,amb,.35+.35*foam); c+=vec3(.62,.44,.20)*(b*.85+b2*.55)*foam+vec3(.30,.17,.05)*max(e1,e2)*foam; float a=mix(.80,.66,foam)+.3*b*foam; c*=uAm; c+=uAm*(fr*.35+.05*b*foam); a=clamp(a,0.,1.); gl_FragColor=vec4(c*a,a); }`, ...BL(T) });
    const g = new T.PlaneGeometry(w, d, 26, 26); g.rotateX(-PI / 2); const me = this.mesh = new T.Mesh(g, m); me.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); me.renderOrder = 3; bar.root.add(me); }
}
/** the sound of the place. recordings of real meat, oil and steel, with noise built on the spot to fall back on if they have not arrived */
const SND = ['sizzle', 'boil', 'sear', 'drop', 'dunk', 'scrape0', 'scrape1', 'scrape2', 'clank0', 'clank1', 'clank2'], LOOP = { sizzle: 10, boil: 8.2 }, PAD = .15;
export class Din {
  constructor(bar) { this.bar = bar; this.G = bar.G; this.raw = {}; this.buf = {}; this.last = {}; }
  /** fetch them quietly. nothing waits for this */
  load() { for (const k of SND) fetch(this.bar.url(k + '.mp3')).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => { if (b) { this.raw[k] = b; this.decode(); } }).catch(() => {}); }
  decode() { const c = this.G?.snd?.c; if (!c) return; for (const k in this.raw) { const b = this.raw[k]; delete this.raw[k]; c.decodeAudioData(b).then((d) => { this.buf[k] = d; if (this.on && LOOP[k]) this.beds(); }).catch(() => {}); } }
  get S() { return this.G?.snd; }
  /** one recording, once. false when it is not there, so the caller can make a noise of its own */
  shot(k, at, v = .5, rate = 1, dur) { const S = this.S, c = S?.c; if (!c) return true; this.decode(); const b = this.buf[k]; if (!b) return false; const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime; s.buffer = b; s.playbackRate.value = rate; s.connect(g); g.connect(S.dest(at ? this.bar.toScene(at) : null, v)); s.start(t); if (dur) { g.gain.setValueAtTime(1, t + dur * .55); g.gain.linearRampToValueAtTime(0, t + dur); s.stop(t + dur + .02); } return true; }
  /** a different one than last time */
  one(k, at, v, rate, dur) { const i = this.last[k] = ((this.last[k] ?? 0) + 1 + (random() < .4 ? 1 : 0)) % 3; return this.shot(k + i, at, v, rate, dur); }
  clank(at, v = .4) { return this.one('clank', at, v * .5, R(.92, 1.10)) || (this.bar.sound.play('shakehit', at, v), true); }
  scrape(at, v, rate, dur) { return this.one('scrape', at, v * .6, rate, dur); }
  bed(c, dens, dec, hiss, lp, lo, hi) { const n = c.sampleRate * 3 | 0, b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let l = 0, e = 0, f = 0, amp = 0; for (let i = 0; i < n; i++) { if (random() < dens / c.sampleRate) { amp = random() ** 3 * 1.0 + .08; e = 1; f = R(lo, hi); } const w = random() * 2 - 1; l += (w - l) * lp; d[i] = (w - l) * hiss + (w * .55 + sin(i * f)) * e * amp * .5; e *= dec; } for (let i = 0; i < 2000; i++) { const k = i / 2000; d[i] = d[i] * k + d[n - 2000 + i] * (1 - k); } } return b; }
  /** the two loops that never stop: the flat top and the fryer */
  beds() {
    const S = this.S, c = S.c, mk = (k, f, q, synth) => { const o = this[k === 'sizzle' ? 'a' : 'b']; if (o && (o.real || !this.buf[k])) return o; const real = !!this.buf[k], s = c.createBufferSource(); s.buffer = real ? this.buf[k] : synth(); s.loop = true; if (real) { s.loopStart = PAD; s.loopEnd = PAD + LOOP[k]; } else s.loopEnd = s.buffer.duration - .05; const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = f; l.Q.value = q; const g = c.createGain(); g.gain.value = 0; const p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); s.connect(l); l.connect(g); g.connect(p); p.connect(S.fx); s.start(0, real ? PAD + random() * 6 : 0); if (o) this.hush(o); return { s, l, g, p, real }; };
    this.a = mk('sizzle', 5200, .4, () => this.bed(c, 210, .986, .10, .35, .25, .9)); this.b = mk('boil', 2100, .5, () => this.bed(c, 85, .9965, .16, .09, .03, .16)); this.c = c;
  }
  start() { if (!this.S?.c || this.on) return; this.decode(); this.on = 1; this.a = this.b = null; this.beds(); }
  /** g: how hard the flat top is going, f: the fryer. pg, pf: which side they are on */
  set(g, f, pg, pf, tone = 1) { if (!this.on) { this.start(); if (!this.on) return; } const t = this.c.currentTime, { a, b } = this, ka = a.real ? LV[0] : 1, kb = b.real ? LV[1] : 1; a.g.gain.setTargetAtTime(min(.85, g) * ka, t, .09); a.l.frequency.setTargetAtTime(a.real ? 5200 + 9000 * cl(tone) : 2600 + 5200 * cl(tone), t, .12); b.g.gain.setTargetAtTime(min(1, f) * kb, t, .14); b.l.frequency.setTargetAtTime(b.real ? 2600 + 9000 * cl(f) : 1300 + 2600 * cl(f), t, .2); if (a.p.pan) { a.p.pan.setTargetAtTime(pg, t, .15); b.p.pan.setTargetAtTime(pf, t, .15); } }
  hush(q) { q.g.gain.setTargetAtTime(0, this.S.c.currentTime, .06); setTimeout(() => { try { q.s.stop(); q.g.disconnect(); q.p.disconnect(); } catch { } }, 500); }
  stop() { if (!this.on) return; this.hush(this.a); this.hush(this.b); this.a = this.b = null; this.on = 0; }
}
const LV = [.8, .8];
