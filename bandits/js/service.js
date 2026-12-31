// Orders: what was asked for, who asked, who makes it, who carries it, and where it lands. Plus the paper menus lying around the room.
import * as THREE from 'three';
import { B, cl, DRINKS, Tool, isMartiniMonday } from './items.js';
import { FOOD } from './food.js';
const { sin, cos, PI, hypot, max, min, abs, random } = Math, RAD = PI / 180, BAR = 1.1145, R = (a, b) => a + random() * (b - a), pick = (L) => L[random() * L.length | 0];
export const nm = (k) => (DRINKS[k] || FOOD[k]).name;
/** what people call it out loud: one, more than one. '' in front means it is already more than one: some fries, some onion rings */
const SAY = { highwife: ['a High Wife', 'High Wives'], draft: ['a draft beer', 'draft beers'], water: ['a water', 'waters'], martini: ['a martini', 'martinis'], notso: ['a Not So Tini', 'Not So Tinis'], pear: ['a Truth or Pear', 'Truth or Pears'], bradshaw: ['a Bradshaw on Bedford', 'Bradshaws on Bedford'], espresso: ['an espresso martini', 'espresso martinis'], jungle: ['a Jungle Juice', 'Jungle Juices'], milkshake: ['a milkshake', 'milkshakes'], souvenir: ['a souvenir cup', 'souvenir cups'], pickleback: ['a pickleback', 'picklebacks'], beershot: ['a beer and a shot', 'beers and shots'], onion_dip: ['an onion dip', 'onion dips'], pickles: ['a pickle plate', 'pickle plates'], eggs: ['the deviled eggs', 'plates of deviled eggs', 1], wedge: ['a wedge salad', 'wedge salads'], tavern: ['a tavern burger', 'tavern burgers'], smash: ['a double smash', 'double smashes'], chicken: ['a lemon pepper chicken', 'lemon pepper chickens'], filet: ['a Filet O’ Bedford', 'Filets O’ Bedford'], veggie: ['a veggie delight', 'veggie delights'], fries: ['some crinkle fries', 'orders of crinkle fries', 1], rings: ['some onion rings', 'orders of onion rings', 1] }, NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
/** a martini, some fries */
export const an = (k) => SAY[k]?.[0] || nm(k);
/** martini, crinkle fries */
export const said = (k) => an(k).replace(/^(an?|some|the) /, '');
/** are the fries, is the burger */
export const many = (k) => !!SAY[k]?.[2];
export const Cap = (s) => s[0].toUpperCase() + s.slice(1);
/** two martinis, some fries and a water */
export const listed = (L) => { const n = new Map(); for (const k of L) n.set(k, (n.get(k) || 0) + 1); const P = [...n].map(([k, q]) => (q > 1 ? `${NUM[q] || q} ${SAY[k]?.[1] || nm(k)}` : an(k))); return P.length > 1 ? `${P.slice(0, -1).join(', ')} and ${P.at(-1)}` : P[0] || ''; };
const T0 = (i) => [2.22, 3.2575 + min(i, 4) * .875];
/** what already stands on the bar, as circles: tap tower and its tray, napkins, coasters, fruit, the bartender's mat, garnishes, bottles */
const LIE = [[4.60, 6.62, .06], [4.70, 6.45, .09], [4.70, 6.62, .09], [4.70, 6.79, .09], [4.50, 4.05, .085], [4.50, 7.72, .085], [4.415, 3.60, .05], [4.435, 6.93, .05], [4.44, 8.02, .06], [4.665, 3.40, .135], [4.80, 4.55, .13], [4.80, 4.72, .13], [4.80, 4.89, .13], [4.83, 5.28, .10], [4.83, 5.45, .10], [4.83, 5.62, .10], [4.86, 5.82, .08], [4.80, 6.15, .15], ...[0, 1, 2, 3].map((i) => [4.70, 7.02 + i * .066, .028]), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => [4.845, 7.62 - i * .098, .05])];
const lie = (x, y, r) => { let m = 9; for (const [a, b, q] of LIE) m = min(m, hypot(x - a, y - b) - r - q); return m; };
export class Service {
  constructor(C) { this.C = C; this.G = C.G; this.tab = []; this.T = []; this.pass = []; this.bus = []; this.calls = []; this.n = 0; this.seat = null; this.sitT = 0; this.greeted = 1; this.asked = 0; this.menus = []; this.rush = 0; }
  // ---- where things go ---------------------------------------------------------------------------------------------
  /** standing at the bar counts as being at the bar */
  atBar() { const P = this.G.P; if (P.seat) return P.seat.kind === 'bar' ? cl(P.seat.t[1], 3.6, 8.3) : null; return P.x > 3.3 && P.x < 4.4 && P.y > 3.2 && P.y < 8.7 ? cl(P.y, 3.6, 8.3) : null; }
  /** a clear spot for this in front of a seat (or in front of you at the bar), or null when there is nothing to put it on */
  dest(k, s = this.G.P.seat, who) {
    if (!s && this.atBar() === null) return null; const food = !!FOOD[k], a = (s ? s.yaw : 0) * RAD, bar = !s || s.kind === 'bar', end = s && bar && !s.id.startsWith('bar'), C = s ? [bar && !end ? 4.51 : s.t[0], end ? 2.80 : s.t[1], s.t[2]] : [4.51, this.atBar(), BAR], F = [cos(a), sin(a)], R_ = [sin(a), -cos(a)];
    if (s && !bar) { const d = hypot(s.t[0] - s.x, s.t[1] - s.y), n = [(s.t[0] - s.x) / d, (s.t[1] - s.y) / d]; if (d > .75) { C[0] = s.x + n[0] * .62; C[1] = s.y + n[1] * .62; } else { C[0] = s.t[0] - n[0] * .09; C[1] = s.t[1] - n[1] * .09; } if (s.id.startsWith('green')) { C[0] = cl(C[0], 5.0, 5.72); C[1] = cl(C[1], .98, 1.30); } }
    const S = food ? (bar ? [[0, 0], [0, .05], [0, -.05], [0, .11], [0, -.11], [0, -.31], [0, .31], [0, .42], [0, -.42], [0, -.6], [0, .6]] : [[-.03, 0], [-.02, .24], [-.02, -.24], [.10, .02]]) : bar ? [[-.02, .185], [.13, .17], [-.02, -.19], [.14, -.17], [.15, 0], [.02, .30], [.02, -.30]] : [[.02, .19], [.05, -.19], [-.10, .22], [.12, .03], [.10, .25], [-.05, -.25]]; let best = null, bs = -9;
    for (const [f, r] of S) { const p = [C[0] + F[0] * f + R_[0] * r, C[1] + F[1] * f + R_[1] * r, C[2]]; let m = 9; for (const o of this.G.placed) { if (o.tool === 'menu') continue; const q = o.obj.position; if (abs(q.y - p[2]) > .06) continue; const need = (food ? .14 : .042) + (o.kind === 'food' ? .14 : .040); m = min(m, hypot(q.x - p[0], q.z + p[1]) - need); } if (bar && !end) m = min(m, lie(p[0], p[1], food ? .135 : .042)); if (m >= 0) return p; if (m > bs) { bs = m; best = p; } } return best;
  }
  /** a clear spot for a menu in front of a bar seat */
  flat(s) { let b = [4.565, s.t[1]], m = -9; for (const d of [0, .12, -.12, .24, -.24, .34, -.34]) { const y = s.t[1] + d, q = lie(4.565, y, .135); if (q >= -.02) return [4.565, y]; if (q > m) { m = q; b = [4.565, y]; } } return b; }
  /** where someone stands to serve a seat: [[x, y], which way they face] */
  stop(s) { const i = +(/(\d)$/.exec(s.id) || [0, 0])[1], id = s.id; if (id.startsWith('bench') || id.startsWith('chair')) return [T0(i), 180]; if (id.startsWith('nw')) return [[2.02, 2.05], 222]; if (id.startsWith('green')) return [[5.12, 1.92], -80]; if (id.startsWith('out0')) return [[1.22, -1.74], 90]; if (id.startsWith('out1')) return [[-1.74, 3.05], 0]; if (id.startsWith('out2')) return [[-1.74, 6.45], 0]; if (id.startsWith('end')) return [[s.x - .40, 1.98], 62]; return [[3.42, s.y + (s.y > 7.9 ? -.36 : .36)], s.y > 7.9 ? 24 : -24]; }
  /** where someone stands to serve you, wherever you have got to */
  find() { const P = this.G.P; if (P.seat) return this.stop(P.seat); const a = this.C.a.s4; if (this.atBar() !== null) { const y = P.y + (P.y > 7.6 ? -.62 : .62); return [[3.40, y], P.y > 7.6 ? 40 : -40]; } const d = hypot(a.x - P.x, a.y - P.y) || 1, q = [P.x + (a.x - P.x) / d * .82, P.y + (a.y - P.y) / d * .82], f = this.C.nav.free(q[0], q[1], .19); return [f, Math.atan2(P.y - f[1], P.x - f[0]) / RAD]; }
  // ---- taking orders ---------------------------------------------------------------------------------------------------
  /** an order from you, any time, any place. by = who took it */
  order(L, by) {
    const G = this.G; if (!L.length) return false; let cut = 0; if (G.bz > .84 && L.some((k) => DRINKS[k]?.abv)) { cut = 1; L = ['water', 'fries', ...L.filter((k) => FOOD[k] && k !== 'fries')]; }
    for (const k of L) this.add({ key: k, me: 1, p: cut && (k === 'water' || k === 'fries') ? 0 : G.ui.price(k), hand: (by?.id === 's1' || by?.id === 's2') && this.atBar() !== null && !this.C.off.bar }); this.asked = 1; this.greeted = 1; G.ui.tabTotal(); G.snd.play('write', by ? by.P.root.position : null); if (cut) (by || this.C.a.s4).say('Let’s do a water and some fries first. On me.'); return cut ? 'cut' : true;
  }
  /** changed your mind before anybody started on it */
  cancel(t) { if (t.s !== 'new' || !this.T.includes(t)) return false; this.T = this.T.filter((q) => q !== t); const i = this.tab.findIndex((l) => l.n === nm(t.key) && l.p === t.p); if (t.p && i >= 0) this.tab.splice(i, 1); this.G.ui.tabTotal(); if (!this.mine().length) this.asked = 0; return true; }
  add(t) { t.id = ++this.n; t.s = 'new'; t.kind = DRINKS[t.key] ? 'drink' : 'food'; t.at = this.G.t; if (t.me && t.p) this.tab.push({ n: nm(t.key), p: t.p }); this.T.push(t); if (t.kind === 'food') this.G.snd.play('ticket', B(1.5, 9.36, 1.25), .8); return t; }
  /** what is waiting to be made. a mini game asks for this too */
  open(kind) { return this.T.filter((t) => t.kind === kind && t.s === 'new'); }
  /** your own things still on the way */
  mine() { return this.T.filter((t) => t.me && t.s !== 'done'); }
  /** ready: it goes on the pass for someone to carry */
  up(t, it) { t.s = 'up'; t.item = it; this.pass.push(t); if (t.kind === 'food') { this.G.snd.play('bell', B(.98, 9.34, 1.12), 1); } }
  done(t, it) { t.s = 'done'; this.T = this.T.filter((q) => q !== t); if (t.onarrive) t.onarrive(it); }
  gone(t) { this.T = this.T.filter((q) => q !== t); if (t.who) { t.who.wait = 0; t.who.say(pick(['I’ll just finish this one.', 'Forget it, we’re fine.', 'No rush. Well. A little rush.'])); } }
  who(t) { return t.me ? 'You' : t.who ? this.C.desc(t.who) : 'A table'; }
  /** while you work a station: another order, from somebody who could plausibly want it */
  demand(kind) { const C = this.C, L = Object.values(C.a).filter((a) => a.id[0] === 'p' && a.seat && !a.gone && !a.wait && !a.halt); if (!L.length) return null; const w = pick(L), k = kind === 'drink' ? C.taste(w) : pick(C.eats); return this.ask(kind, k, w); }
  /** put in an order for a guest. used by the mini games too */
  ask(kind, k, w) { if (!w) { const L = Object.values(this.C.a).filter((a) => a.id[0] === 'p' && a.seat && !a.gone && !a.wait); if (!L.length) return null; w = pick(L); } k ||= kind === 'drink' ? this.C.taste(w) : pick(this.C.eats); w.wait = 1; if (kind === 'drink' && w.seat.kind === 'bar') { w.look(() => this.C.head(this.C.tender(w.y))); w.gt = 3; if (this.C.off.bar) { w.look(() => this.G.cam.position); } w.say(pick([`${Cap(an(k))}, please.`, `Could I get ${an(k)}?`, `${Cap(an(k))}, when you have a second.`, `${Cap(an(k))}. You look like you know what you’re doing.`])); } return this.add({ key: k, who: w, onarrive: (it) => this.C.got(w, it) }); }
  /** a mini game has made it. r = { score 0..1, note, object }. drinks for the bar go straight over, everything else to the pass */
  finish(t, r = {}) {
    const G = this.G, C = this.C, q = r.score ?? 1, w = t.who, it = DRINKS[t.key] ? new C.Drink(t.key) : new C.Food(t.key); if (r.object) { r.object.getWorldPosition(it.obj.position); } else it.obj.position.copy(t.kind === 'drink' ? B(5.0, 5.0, BAR) : B(1.2, 9.9, .93)); G.add(it.obj); it.obj.userData.relight?.(); it.relight?.(); it.busy = 1; it.quality = q; G.placed.add(it); const bar = t.kind === 'drink' && (w ? w.seat?.kind === 'bar' : this.atBar() !== null);
    if (bar) { const p = this.dest(t.key, w ? w.seat : undefined, w); G.fly(it, B(...p), .45, () => G.snd.play('set', it.obj.position), ((w ? w.seat.yaw : 0) - 90) * RAD); it.busy = 0; this.done(t, it); } else { const i = t.kind === 'drink' ? [0, 1, 2, 3].find((n) => !this.pass.some((p) => p.slot === n)) ?? 0 : this.pass.some((p) => p.slot === 5) ? 6 : 5; t.slot = i; G.fly(it, t.kind === 'drink' ? B(4.60, 8.46 - i * .13, BAR) : B(i === 5 ? 1.02 : 1.32, 9.365, 1.097), .4, () => G.snd.play(it.v ? 'set' : 'plate', it.obj.position)); this.up(t, it); }
    const tip = w && q > .5 ? Math.round(1 + q * 4) : 0; if (w && !w.gone && bar && !r.quiet) { w.look(() => G.cam.position); w.gt = 4; w.say(r.note || (q > .85 ? pick(['Oh, that’s perfect.', 'You’re hired.', 'Best one I’ve had here.']) : q > .5 ? pick(['Cheers.', 'That’ll do nicely.', 'Strong. I like you.']) : pick(['This is something.', 'I ordered a drink, right?', 'Bold choice. Not mine, but bold.']))); } if (tip) { this.earn = (this.earn || 0) + tip; G.snd.play('coin', G.cam.position); G.ui.note(`+$${tip} tip`); } return tip;
  }
  // ---- your seat ----------------------------------------------------------------------------------------------------------
  sat(s) { this.seat = s; this.sitT = 0; this.greeted = 0; this.brought = 0; } left() { this.seat = null; }
  /** someone is coming because you asked them to */
  wave() { const a = this.C.a.s4; if (this.waved) { a.say(pick(['Coming!', 'One second!', 'On my way.'])); return; } this.waved = 1; const P = this.G.P; if (hypot(a.x - P.x, a.y - P.y) < 8 && a.z > -.05 === P.z > -.05) a.say(pick(['Be right there!', 'Coming!', 'One second!'])); else this.G.ui.note('She’s on her way.'); }
  pay(q) { const G = this.G; this.tab = []; this.G.ui.tabTotal(); this.G.snd.play('till', B(6.3, 8.6, 1)); const a = this.G.talk?.who || (this.atBar() !== null ? this.C.tender(this.G.P.y) : this.C.a.s4); a.look(() => this.G.cam.position); a.gt = 4; if (q >= .25) G.notice.like(a, q >= 1 ? 3 : 1); if (!q) G.notice.like(a, -1); a.smile = q >= .25 ? .9 : q ? .4 : 0; a.brow = q ? 0 : -.8; setTimeout(() => { a.smile = .15; a.brow = 0; }, 6000); a.say(pick(q >= 1 ? ['You’re out of your mind. Thank you.', 'Is this a mistake? Don’t tell me if it’s a mistake.'] : q >= .25 ? ['You’re very kind. Get home safe.', 'Oh. That’s lovely. Thank you.'] : q >= .2 ? ['Thank you. Come back and see us.', 'Appreciate it. See you tomorrow.'] : q ? ['Thanks for coming by.', 'Thank you. Watch the step.'] : ['Zero. Okay. I’m going to assume that was your thumb.', 'I see. I’ll frame it. Next to the fry.'])); }
  empty(it) { if (it.npc) return; it.done = this.G.t + (it.kind === 'food' ? 5 : 8); }
  // ---- menus: real cards you can pick up ----------------------------------------------------------------------------------
  cards() { for (const [x, y, z, w] of [[4.64, 3.68, BAR, -84], [4.64, 7.94, BAR, -96], [2.42, 9.04, 1.101, 12], [1.06, 5.40, .7508, 84], [1.10, 1.02, .7508, 174], [5.30, 1.20, .7528, -112], [1.26, -1.02, .6308, 10], [-1.02, 6.40, .6308, -84]]) this.card(x, y, z, w); }
  card(x, y, z, w = 0) { const m = new Tool('menu'); m.name = 'menu'; m.busy = 1; m.obj.position.copy(B(x, y, z)); m.obj.rotation.y = w * RAD; m.home = m.obj.position.clone(); m.hq = m.obj.quaternion.clone(); this.G.add(m.obj); this.G.placed.add(m); this.menus.push(m); m.thing = { it: m, r: .13, d: 1.75, pri: .5, at: () => m.obj.position, on: () => !m.by && !this.G.P.held?.tool, label: () => 'Pick up the menu', use: () => this.G.ui.menu(m) }; m.obj.userData.relight(); return m; }
  /** what lives on the tables: salt and pepper, and a few of the red cups with water in them. all of it can be picked up */
  tables() {
    const put = (it, x, y, z, w = 0) => { it.obj.position.copy(B(x, y, z)); it.obj.rotation.y = w; this.G.add(it.obj); this.G.placed.add(it); it.obj.userData.relight(); return it; }, sp = (x, y, z, a) => { for (const p of [0, 1]) { const t = new Tool('shaker', { pepper: p, name: p ? 'pepper' : 'salt' }); t.v = null; t.act = () => { this.G.snd.play('shakehit', null, .18); this.G.ui.note(p ? 'Pepper on everything.' : 'A little salt.'); this.G.notice.did('salt'); }; put(t, x + Math.cos(a) * .026 * (p ? 1 : -1), y + Math.sin(a) * .026 * (p ? 1 : -1), z, a); } };
    for (let i = 0; i < 6; i++) sp(.735, 2.82 + i * .875 - .225, .7508, PI / 2 + .3); sp(.72, 1.30, .7508, .2); sp(5.55, .98, .7528, .4); sp(1.32, -.78, .6308, .3); sp(-.78, 6.62, .6308, 1.2);
    for (const [x, y, z, w] of [[.80, 3.60, .7508, .4], [1.02, 3.83, .7508, -1.9], [1.40, 1.22, .7508, 2.2], [1.52, 1.02, .7508, .7], [.84, 7.09, .7508, 1.1], [1.10, 7.31, .7508, -.6]]) { const d = new this.C.Drink('water'); d.level = d.full * R(.7, 1); if (d.liq) d.liq.level = d.level; put(d, x, y, z, w); }
  }
  /** a card within reach of a seat */
  near(s) { const t = s.kind === 'bar' ? [4.6, s.t[1]] : s.t; return this.menus.find((m) => !m.by && abs(m.obj.position.y - s.t[2]) < .1 && hypot(m.obj.position.x - t[0], m.obj.position.z + t[1]) < .62); }
  update(dt) {
    const G = this.G, C = this.C, s = this.seat; if (s) {
      this.sitT += dt; if (!this.greeted && s.kind === 'bar' && this.sitT > 2.4 && !C.off.bar) { this.greeted = 1; const a = C.tender(s.t[1]); if (!a.busy) { a.look(() => G.cam.position); a.gt = 5; } a.say(pick(['Hey. What are you having?', `${G.day ? 'Afternoon' : 'Evening'}. Know what you want?`, 'Welcome in. Shout when you’re ready.', 'Good seat. What can I get you?'])); }
      if (!this.brought && !this.asked && this.sitT > 8.5) { this.brought = 1; this.bring = 1; }
    } else this.bring = 0;
    for (const it of G.placed) if (it.done && G.t > it.done && !it.npc && !this.bus.includes(it) && G.P.held !== it && !it.s?.keep) this.bus.push(it); if (this.asked && !this.mine().length && !this.tab.length) this.asked = 0;
  }
}
