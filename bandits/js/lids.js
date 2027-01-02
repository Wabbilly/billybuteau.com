// Your eyelids, from the inside. The same ones as in Antler Pines: they give way, catch themselves once, and then go. Used by the bar and by the apartment.
const { abs, exp, min, max, sign } = Math, cl = (x) => min(1, max(0, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export class Lids {
  constructor() { this.l = this.from = this.to = this.was = 0; this.speed = 1; this.shown = 0; this.bleary = 0; this.q = []; }
  /** 0 open, 1 shut. speed: how much of the way in a second */
  set(to, speed) { this.from = this.l; this.to = to; this.speed = speed; }
  /** at once, with no way there */
  put(l) { this.l = this.from = this.to = this.was = l; this.shown = this.bleary = l; }
  /** a run of things, each [seconds to wait, what then]. it runs on the game's own time, so it stops when the game does */
  run(list) { this.q = list.map((e) => [...e]); }
  step(dt) {
    if (this.q.length && (this.q[0][0] -= dt) <= 0) this.q.shift()[1]();
    const far = this.to - this.from; let want;
    if (abs(far) > .7 && this.speed < 1.15 && abs(this.l - this.to) > 1e-4) { const p = cl((this.l - this.from) / far); want = this.from + far * (.62 * sm(0, .40, p) - .27 * sm(.40, .58, p) + .65 * sm(.56, 1, p)); } else want = sm(0, 1, this.l);
    if (abs(this.l - this.was) > .2) this.shown = want; else { const a = this.shown + (want - this.shown) * (1 - exp(-dt * 16)), d = want - a; this.shown = abs(d) <= dt * .25 ? want : a + sign(d) * dt * .25; }
    this.was = this.l; this.bleary = cl(max(this.shown, this.bleary * exp(-dt * 1.1) - dt * .10)); const d = this.to - this.l; this.l = abs(d) <= dt * this.speed ? this.to : this.l + sign(d) * dt * this.speed;
  }
}
/** for the last pass of the picture. needs S(uv), ex, tint, time, res and h() from there */
export const LIDS = /* glsl */`
      uniform float lid,blr;
      float rn(float n){ return fract(sin(n*91.345)*47453.5453); }
      float lash(float x,float n,float s){ float q=x*n,b=0.; for(int i=-1;i<=1;i++){ float k=floor(q)+float(i),a=k+.5+(rn(k+s)-.5)*.7; b=max(b,(.45+.55*rn(k*3.7+s))*(1.-smoothstep(0.,.75,abs(q-a)))); } return b; }
      // nothing in focus, the two eyes do not quite meet, and lights swell
      vec3 bleared(vec2 p){ float asp=res.x/res.y; vec3 s=vec3(0.); float w=0.; vec2 two=vec2(5./asp,.8)*blr*blr/360.; float j=6.2832*fract(52.9829189*fract(dot(floor(p*res),vec2(.06711056,.00583715)))); for(int i=0;i<28;i++){ float f=float(i),a=f*2.39996+j; vec2 o=vec2(cos(a)/asp,sin(a)*1.35)*sqrt((f+.5)/28.)*blr*9./360.+((i&1)==0?two:-two); vec3 c=S(clamp(p+o,vec2(.002),vec2(.998))); float k=1.+2.5*smoothstep(.45,.95,min(1.,dot(c,vec3(.333))*ex)); s+=c*k; w+=k; } return s/w; }
      vec3 lids(vec3 c,vec2 p){
        float l=clamp(lid+.012*sin(time*7.3)*sin(time*3.1)*smoothstep(.05,.3,lid)*(1.-smoothstep(.85,1.,lid)),0.,1.); vec2 e=vec2(p.x*2.-1.,1.-p.y*2.); e.y+=.035*e.x*l; // nobody's are level
        float op=1.-l,wide=mix(2.6,1.22,smoothstep(0.,.75,l)),bow=1.-(e.x*e.x)/(wide*wide),meet=.34-.13*e.x*e.x,up=meet-2.35*op*bow,low=meet+1.75*op*op*bow+.05*op,bl=mix(.50,.15,smoothstep(.2,.95,l));
        float q=max(e.y-up,0.),fan=e.x*(1.-.38*q),curl=.05*sin(e.x*9.)*q,hang=max(lash(fan+curl,23.,3.),.75*lash(fan*1.03-curl,14.,11.)),seen=smoothstep(.25,.62,l),reach=.52*seen*(.35+.65*op)*(1.-.30*e.x*e.x);
        float top=1.-smoothstep(-.35*bl,.65*bl,e.y-up),la=seen*.58*hang*hang*pow(max(0.,1.-smoothstep(0.,reach*(.35+.65*hang)+.05,q)),1.4),un=1.-smoothstep(-.30*bl,.45*bl,low-e.y),dark=1.-(1.-top)*(1.-un);
        vec3 li=vec3(0.); for(int i=0;i<9;i++){ vec3 s=S(vec2(.2+.3*float(i%3),.25+.25*float(i/3)))*ex; li+=s/(1.+s); } li/=9.; float day=dot(li,vec3(.333)); // what comes through the skin
        float away=max(max(up-e.y,e.y-low),0.); vec3 skin=vec3(.190,.066,.040)*(.04+day*.80)*exp(-3.4*away)*(1.-smoothstep(.80,1.,l)); skin*=.90+.20*h(floor(p*res*.5));
        float we=(low-e.y-.02)/.035; c+=li*.10*seen*exp(-min(we*we,40.))*op; // the wet edge of the lower one
        c*=1.-.30*smoothstep(.1,.9,l); c=mix(c,vec3(.020,.012,.010),la); return mix(c,skin,clamp(dark,0.,1.)); }`;
/** put them into a picture's last pass */
export const withLids = (src) => src.replace('      void main(){', LIDS + '\n      void main(){').replace('        float A=texture2D(ao,p).r;', '        if(blr>.005) x=mix(x,bleared(p),smoothstep(0.,.22,blr));\n        float A=texture2D(ao,p).r;').replace('        if(psx>.5){ vec2 q=floor(u*lo);', '        if(lid>.002) x=lids(x,psx>.5?(floor(u*lo)+.5)/lo:u);\n        if(psx>.5){ vec2 q=floor(u*lo);').replace('gl_FragColor=vec4(x*fade,1.);', 'gl_FragColor=vec4(x*fade*(1.-smoothstep(.93,1.,lid)),1.);');
