// The morning after: you wake up in one of the two beds with the door shut, and the front door takes you back to Bandits. Only with ?wake in the address, which is how the bar sends you here.
import { Lids } from './lids.js';
const RAD = Math.PI / 180, $ = (s) => document.querySelector(s);
/** the bar, if it is still there behind this page */
const bar = () => { try { return parent !== window && parent.G?.black || null; } catch { return null; } };
export class Wake {
  constructor(G) { this.G = G; this.lids = new Lids(); this.lids.put(1); this.t = -1; this.gone = 0; }
  /** which: 1 the front bedroom, 2 the back one, anything else either */
  up(which) {
    const G = this.G, P = G.P, D = G.props.doors, beds = [...G.props.beds].sort((a, b) => a.x - b.x), s = beds[+which ? which - 1 : Math.random() * 2 | 0], a = s.yaw * RAD; this.bed = s;
    for (const k of ['bed', 'bed2', 'bathA', 'bathB']) { const d = D[k]; d.a = d.t = d.v = 0; d.stay = 1; } G.dirtyL = 1; // every door is shut, yours too
    P.seat = s; s.by = P; P.x = s.x; P.y = s.y; P.z = 0; P.sx = s.x + Math.cos(a) * .04; P.sy = s.y + Math.sin(a) * .04; P.sz = s.z + .30; P.tw = 1; P.up = 0; P.yaw = P.to = s.yaw; P.pitch = 50;
    G.snd.start(); G.fade = 1; G.playing = true; for (const k of ['#tabb', '#dot']) $(k).classList.remove('hide'); if (G.ui.touch) $('#touch').classList.remove('hide'); document.body.classList.add('out'); G.cam.fov = G.fov; G.cam.updateProjectionMatrix();
    for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => G.snd.c?.state === 'suspended' && G.snd.c.resume?.(), true); // some browsers want a press on this page before they let it make a sound
    G.body.drunk = .9; // not quite gone
    this.lids.run([[1.2, () => { document.documentElement.classList.add('up'); this.lids.set(0, .42); this.t = 0; }], [2.9, () => document.body.classList.remove('out')], [.6, () => G.ui.note('Morning. You don’t remember the walk home.', 5.5)], [6.2, () => { if (G.ui.touch && P.seat === s) G.ui.note('Drag on the left side to get up.', 4.5); }]]);
  }
  step(dt) { const P = this.G.P; this.lids.step(dt); if (this.t < 0) return; if ((this.t += dt) < 4.5 && P.seat === this.bed && P.pitch > 9) { const k = P.pitch; if (this.p === undefined || Math.abs(k - this.p) < .01) this.p = P.pitch = k + (8 - k) * (1 - Math.exp(-dt * Math.min(1.4, this.t * .7))); } } // you come up off the pillow, unless you would rather look round yourself
  /** out of the front door */
  out() {
    const G = this.G; if (this.gone) return; this.gone = 1; G.frozen = true; document.body.classList.add('out'); G.dip = 1; G.snd.play('door', null, .7); G.snd.c && G.snd.out?.gain.setTargetAtTime(0, G.snd.c.currentTime + .35, .12);
    setTimeout(() => { const b = bar(); G.playing = false; if (b) b.back(); else location.href = '../index.html?go&back'; }, 750);
  }
}
