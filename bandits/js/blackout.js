// Six drinks and no real food: your eyes shut, and you wake up at the apartment. It is a whole game of its own in apartment/, and its front door leads back here.
// Food holds it off: a whole thing eaten, or bites of several that add up to one, starts the count again.
import { Lids } from './lids.js';
export const MANY = 6;
const ROOM = 'apartment/index.html?wake';
// what the apartment needs before you can open your eyes there. asked for ahead of time, so the dark is short
const PACK = ['world.json', 'parts.json', 'people.json', 'small.json', 'sharp.json', 'tv.json'];
export class Blackout {
  constructor(G) {
    this.G = G; this.lids = new Lids(); this.n = 0; this.f = 0; this.on = 0; this.frame = null; this.v = 0;
    // while they are shutting you can look and stumble about, and nothing else
    const walk = /^(Key[WASD]|Arrow\w+|Shift\w+)$/; addEventListener('keydown', (e) => { if (this.on && !walk.test(e.code)) { e.stopImmediatePropagation(); if (e.code === 'Tab' || e.code === 'Space') e.preventDefault(); } }, true);
    addEventListener('pageshow', (e) => { if (e.persisted && this.on) this.back(); }); // the browser's own Back button finds the page as it was left
  }
  /** you finished something with alcohol in it */
  drink() { if (this.on) return; this.n++; if (this.n === MANY - 2) this.fetch(); if (this.n === MANY - 1) setTimeout(() => { if (!this.on && this.n === MANY - 1) this.G.ui.note('You should really eat something.', 4); }, 1500); if (this.n >= MANY) this.start(); }
  /** one bite out of f. total = how many bites it is */
  bite(f) { this.f += 1 / f.total; if (this.f > .999) { this.f = 0; this.n = 0; } }
  /** ask for the apartment's files while you can still see, one at a time and behind everything else */
  async fetch() {
    if (this.got) return; this.got = 1; const get = (u) => fetch(u, { priority: 'low' }).then((r) => (r.ok ? r : null)).catch(() => null), D = 'apartment/data/';
    const J = await Promise.all(PACK.map((k) => get(D + k).then((r) => r?.json()).catch(() => null))), pics = [...J[3] || [], ...(!this.G.W.PHONE && J[4]) || []]; for (const k of ['main', 'world', 'post', 'props', 'cook', 'back', 'items', 'player']) await get(`apartment/js/${k}.js`).then((r) => r?.arrayBuffer());
    for (const u of [...new Set([...Object.values(J[1] || {}).flatMap((e) => e.p.map((q) => q[0])), ...pics.map((q) => q.f)])]) await get(D + u).then((r) => r?.arrayBuffer());
  }
  start() {
    const G = this.G, L = this.lids; if (this.on || !G.playing) return; this.on = G.out = 1; this.fetch(); G.in.hold = G.in.sip = G.in.zoom = false;
    const say = () => { G.ui.close(); if (G.talk.on) G.talk.leave(); if (G.games.on) G.games.leave(); document.body.classList.add('out'); G.pad.buzz(.3, .5, 500); };
    L.run([[1.3, say], [.5, () => L.set(1, 1)], [1.3, () => L.set(.40, .7)], [3.2, () => L.set(1, 1)], [1.3, () => L.set(.55, .7)], [2.6, () => L.set(1, .8)], [1.9, () => this.cross()]]);
  }
  step(dt) {
    const L = this.lids, G = this.G; L.step(dt); if (!this.on) return; if (L.shown > .5) G.P.pitch += (-22 - G.P.pitch) * (1 - Math.exp(-.9 * dt)); // your head goes too
    if (G.snd.c && (this.v -= dt) < 0) { this.v = .1; G.snd.out?.gain.setTargetAtTime(G.snd.vol.all * (1 - .88 * L.shown), G.snd.c.currentTime, .15); }
  }
  /** your eyes are shut. a computer keeps the bar behind the apartment, as it was; a phone has no room for both, so it goes to the other page and comes back to a fresh one */
  cross() {
    const G = this.G; G.home.clear(); G.asleep = 1; G.snd.c?.suspend(); this.n = this.f = 0; G.notice.save?.();
    if (G.ui.coarse || (navigator.deviceMemory || 8) <= 4 || window.top !== window) { setTimeout(() => { location.href = ROOM; }, 450); return; }
    G.unlock(); const f = this.frame = document.createElement('iframe'); f.id = 'apt'; f.allow = 'autoplay; fullscreen; gamepad'; f.title = 'The apartment'; f.src = ROOM; f.onload = () => f.contentWindow?.focus(); document.body.append(f); f.focus();
  }
  /** out of the apartment's front door, and you are on Bedford Street again, sober */
  back() {
    const G = this.G; this.frame?.remove(); this.frame = null; this.on = G.out = 0; document.body.classList.remove('out'); this.lids.q = []; this.lids.put(0); G.asleep = 0; G.dk = 1; G.dip = 0;
    if (G.snd.c) { G.snd.c.resume(); G.snd.levels(); } focus(); G.home.end(); if (!G.ui.touch && !G.pad.on) try { document.querySelector('#c').requestPointerLock?.()?.catch?.(() => {}); } catch { }
  }
}
