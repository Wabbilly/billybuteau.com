// What the room makes of you. Heads turn, people lean back from a fire, somebody claps, and now and then somebody wants what the next stool is having.
import * as THREE from 'three';
const { random, cos, PI, min, max, abs, hypot, exp } = Math, TAU = PI * 2, R = (a, b) => a + random() * (b - a), pick = (L) => L[random() * L.length | 0], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const LINE = {
  smash: ['Taxi.', 'There it goes.', 'Add it to the count.', 'That was on purpose, right?', 'Was that my glass?', 'Somebody’s getting a broom.', 'That one had a family.'],
  smash3: ['How many is that?', 'Do we get a discount?', 'Are there any left?', 'I’m keeping hold of mine.'],
  fire: ['Is that part of it?', 'That’s warm. That’s very warm.', 'My sleeve is right here.', 'Should we be worried?', 'Excuse me. The bar. The bar’s on fire.'],
  out: ['And we’re back.', 'I was almost warm.', 'Ten out of ten.', 'Do that again. No, don’t.'],
  flame: ['What is that one?', 'Okay, I want to see this.', 'It’s supposed to do that, right?', 'Somebody film this.'],
  flip: ['Okay.', 'Oh, we’ve got a performer.', 'Do it again.', 'Twice.'], flipbig: ['Now you’re showing off.', 'Alright, alright.', 'That’s worth a dollar.'],
  drop: ['So close.', 'You had it. You did have it.', 'That was the good one, too.', 'Maybe just pour it.'],
  slide: ['Oh, that’s smooth.', 'I’ve always wanted that.', 'Right to the hand.', 'Just like the movies.'], slidebad: ['It kept going.', 'Was that for me?', 'That was mine, I think.'],
  gush: ['It’s everywhere.', 'You shook that.', 'I felt that one.'], lap: ['It’s in my lap.', 'It’s coming this way.', 'Could I get a towel? Or a boat?'],
  same: ['I’ll have what they’re having.', 'One of those. Whatever that is.', 'That. I want that.'], wow: ['Look at that thing.', 'That’s a drink.', 'I ordered wrong.'], bad: ['Oh no. Look at their face.', 'I’m glad I got a beer.', 'What’s in it? No. Don’t tell me.'],
};
export class Room {
  constructor(g) { this.g = g; this.L = new Map(); this.said = 0; this.lapT = 0; }
  /** guests who are sitting inside, nearest to this point first */
  near(at, n = 9, bar) { const C = this.g.bar.G.crowd, r = this.g.bar.root, v = V(), L = []; for (const k in C.a) { const a = C.a[k]; if (k[0] !== 'p' || a.gone || !a.seat || a.seat.kind === 'out' || bar && a.seat.kind !== 'bar') continue; v.copy(a.P.root.position); r.worldToLocal(v); L.push([hypot(v.x - at.x, v.z - at.z), a, v.x]); } return L.sort((p, q) => p[0] - q[0]).slice(0, n); }
  look(a, at, t) { if (a.drinking || a.halt) return; const p = this.g.bar.toScene(V(at.x, at.y ?? 1.2, at.z)); a.look(() => p); a.gt = max(a.gt || 0, t); }
  say(a, k) { if (!a || a.line || this.said > this.g.t) return; const L = LINE[k]; if (!L) return; let s = pick(L); if (s === this.ls) s = pick(L); this.ls = s; this.said = this.g.t + 2.2; a.say(s); }
  lean(a, k, t) { this.L.set(a, { k, t: this.g.t + t }); }
  brow(a, t) { a.brow = .9; this.g.later(t, () => { a.brow = 0; }); }
  /** both hands free, and nothing halfway to the mouth */
  free(a) { return a.seat && !a.held.l && !a.held.r && !a.ghost && !a.halt && !a.drinking && !(a.cl_ > this.g.t); }
  clap(a, T, slow) {
    if (!this.free(a)) return; a.cl_ = this.g.t + T + 1; const g = a.g, cp = (h) => ({ ...h, t: h.t.clone(), palm: h.palm.clone(), fing: h.fing.clone(), el: h.el.clone() }), sv = [cp(g.l), cp(g.r)], f = slow ? 1.7 : R(3.4, 4.4), p = R(0, TAU), y = () => a.top - a.z + .20; a.first(function* () {
      for (const s of 'lr') { const q = s === 'l' ? 1 : -1; a.reach(s, () => { const o = (.5 + .5 * cos(a.t * TAU * f + p)) ** 1.6; return V(q * (.004 + (slow ? .13 : .085) * o), y() + .02 * o, .30); }, 'in', { local: true, r: .004, rate: 32, nolean: true, curl: .12, thumb: .1, fy: .45 }); } for (let u = 0; u < T && !a.halt; u += a.dt) yield 0; Object.assign(a.g.l, sv[0]); Object.assign(a.g.r, sv[1]); yield .2;
    }());
  }
  film(a, T) { if (!this.free(a)) return; a.cl_ = this.g.t + T + 1; a.first(this.g.bar.G.crowd.phone(a, T)); }
  sound(k, v, d = 0, o) { this.g.later(d, () => this.g.rec(k, { x: .6, y: 1.35, z: -2.0 }, v, o)); }
  /** something happened over there. everybody nearby has an opinion */
  react(k, at, o = {}) {
    const N = this.near(at), A = N.map((q) => q[1]); if (!A.length) return; const close = N.filter((q) => q[0] < 2.2).map((q) => q[1]), g = this.g;
    switch (k) {
      case 'smash': { const n = o.n || 1; for (const [d, a] of N) if (d < 5.5) { g.later(R(.05, .25) + d * .04, () => { this.look(a, at, R(1.6, 3.2)); if (d < 2) { this.lean(a, .26, .9); this.brow(a, 1.2); } }); } this.sound('gasp', .5, .10); if (n % 3 === 0) { this.sound('slowclap', .5, 1.2); g.later(1.2, () => { for (const a of A.slice(0, 5)) this.clap(a, R(2.6, 3.6), 1); }); g.later(1.8, () => this.say(pick(A.slice(0, 3)), 'smash3')); } else { this.sound(random() < .5 ? 'woo' : 'roar', .34, .75); g.later(1.0, () => { for (const a of A.slice(0, 3)) a.laugh = 1; this.say(pick(A.slice(0, 3)), n > 3 ? 'smash3' : 'smash'); }); } break; }
      case 'fire': for (const [d, a] of N) if (d < 5) { this.look(a, at, 5); if (d < 1.6) { this.lean(a, .34, 4.5); this.brow(a, 3); } } this.sound('gasp', .55, .1, { i: 3 }); g.later(.9, () => this.say(close[0] || A[0], 'fire')); break;
      case 'out': this.sound('clap', .42, .15); for (const a of A.slice(0, 5)) { this.look(a, at, 2.5); this.clap(a, R(1.6, 2.8)); this.L.delete(a); } g.later(.7, () => this.say(pick(A.slice(0, 3)), 'out')); break;
      case 'flame': for (const a of A.slice(0, 6)) this.look(a, at, R(3, 6)); this.sound('gasp', .32, .2, { i: 1 }); if (A[1] && random() < .6) this.film(A[1], 5); g.later(.9, () => this.say(A[0], 'flame')); break;
      case 'flip': { const n = o.n || 1; for (const a of A.slice(0, 5)) this.look(a, { x: at.x, y: 1.5, z: at.z }, 1.8); if (n >= 2) { this.sound('woo', .20 + n * .07, .05); for (const a of A.slice(0, 3)) { a.laugh = .8; if (n >= 3) this.clap(a, 1.6); } } if (random() < .55 || n >= 3) g.later(.4, () => this.say(pick(A.slice(0, 3)), n >= 3 ? 'flipbig' : 'flip')); break; }
      case 'drop': this.sound('aww', .55, .25); for (const a of A.slice(0, 6)) { this.look(a, at, 2.4); this.brow(a, 1.2); } g.later(1.2, () => this.say(pick(A.slice(0, 3)), 'drop')); break;
      case 'slide': for (const a of A.slice(0, 4)) this.look(a, at, 1.6); if (o.far) this.sound('woo', .30, .1); g.later(.5, () => this.say(o.w || A[0], 'slide')); break;
      case 'slidebad': for (const a of A.slice(0, 5)) this.look(a, at, 1.6); g.later(.8, () => this.say(pick(A.slice(0, 2)), 'slidebad')); break;
      case 'gush': this.sound('laugh', .34, .35, { i: 1 + (random() * 2 | 0) }); for (const a of A.slice(0, 4)) { this.look(a, at, 1.8); a.laugh = .8; } g.later(.8, () => this.say(A[0], 'gush')); break;
      case 'bad': if (random() < .6) this.sound('laugh', .28, .9, { i: 1 + (random() * 2 | 0) }); for (const a of A.slice(1, 4)) { this.look(a, at, 2); a.laugh = .7; } if (A[1]) g.later(1.6, () => this.say(A[1], 'bad')); break;
      case 'streak': { const n = o.n || 4; this.sound(n >= 8 ? 'roar' : 'clap', n >= 8 ? .5 : .36, .2); for (const a of A.slice(0, n >= 8 ? 7 : 4)) { this.look(a, at, 2.4); this.clap(a, R(1.4, 2.6)); a.laugh = .5; } break; }
      case 'inspect': for (const a of A.slice(0, 6)) this.look(a, { x: -1.4, y: 1.5, z: -2.6 }, 3); if (o.good) { this.sound('clap', .5, .3); for (const a of A.slice(0, 6)) this.clap(a, R(2, 3)); } else this.sound('aww', .5, .3); break;
    }
  }
  /** a good looking drink sells the next one. the one on the next stool, or nobody */
  envy(c, at) { const L = this.near(at, 4).map((q) => q[1]).filter((a) => a !== c.w && !a.wait && !a.halt && !a.line); if (!L.length) return null; const a = L[0]; this.look(a, at, 3.5); if (random() < .5) { this.say(a, 'wow'); return null; } this.say(a, 'same'); return a; }
  step(dt) {
    const g = this.g; for (const [a, l] of this.L) { const on = l.t > g.t; a.tw = (a.tw || 0) + ((on ? l.k : 0) - (a.tw || 0)) * (1 - exp(-(on ? 11 : 3) * dt)); if (!on && a.tw < .004) { a.tw = 0; this.L.delete(a); } }
    // what runs off the far side of the bar lands on somebody
    if ((this.lapT -= dt) < 0) { this.lapT = .5; if ((this.lap || 0) < g.t) for (const [d, a, x] of this.near({ x: .5, z: -1.6 }, 7, 1)) { void d; let m = 0; for (const k of [-.12, -.06, 0, .06, .12]) m = max(m, g.pb.at(x + k, -1.262)); if (m > .75) { this.lap = g.t + 22; this.lean(a, .30, 2.6); this.look(a, { x, y: 1.1, z: -1.25 }, 2.5); this.brow(a, 2); this.say(a, 'lap'); if (g.stat) g.stat.laps = (g.stat.laps || 0) + 1; break; } } }
    // a shaker going is hard not to watch
    if (g.mode === 'shake' && g.hand?.lid) { this.sh = (this.sh || 0) + dt; if (this.sh > .7 && !this.shd) { this.shd = 1; for (const [, a] of this.near({ x: g.hx, z: -1.2 }, 3, 1)) if (random() < .8) this.look(a, { x: g.hx, y: 1.35, z: -.7 }, R(1.4, 3)); } } else this.sh = this.shd = 0;
  }
  clear() { for (const a of this.L.keys()) a.tw = 0; this.L.clear(); this.lap = 0; this.said = 0; }
}
