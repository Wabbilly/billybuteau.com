// What goes in every drink, what people think of it, and what kind of night it is.
import { ING } from './models.js';
const { min, max, abs, random } = Math, cl = (x, a = 0, b = 1) => min(b, max(a, x)), pick = (L) => L[random() * L.length | 0];
export const oz = (v) => { const q = Math.round(v * 4) / 4, w = Math.floor(q), f = { .25: '¼', .5: '½', .75: '¾' }[q - w] || ''; return w || !f ? `${w}${f}` : f; };

/** v: the glass. mix: ounces. alt: also fine. how: shake or stir. ice: cubes it is served over. gar: any one of these will do. work: patience in seconds */
export const RECIPE = {
  highwife: { v: 'bottle', work: 55 },
  draft: { v: 'pint', work: 75 },
  water: { v: 'tumbler', mix: { water: 9 }, ice: 2, work: 80, sum: ['Red cup', 'Ice', 'Fill it from the gun'] },
  pickleback: { v: 'shot', mix: { rye: 1.5 }, pair: 'brine', work: 75 },
  beershot: { v: 'shot', mix: { rye: 1.5 }, pair: 'highwife', work: 85 },
  souvenir: { v: 'tumbler', mix: { punch: 9 }, ice: 3, gar: ['straw'], work: 85 },
  martini: { v: 'martini', mix: { gin: 2.5, vermouth: .5 }, alt: { vodka: 'gin' }, how: 'stir', gar: ['olive', 'twist', 'bigolive'], work: 120 },
  notso: { v: 'coupe', mix: { gin: 2.5, vermouth: .5, brine: .5 }, alt: { vodka: 'gin' }, how: 'stir', gar: ['stuffed'], work: 130 },
  pear: { v: 'rocks', mix: { rye: 1.5, pear: 1.5, lime: .5 }, how: 'shake', ice: 2, rim: 1, gar: ['chip', 'rosemary'], work: 140 },
  bradshaw: { v: 'coupe', mix: { tequila: 2, berry: 1, lime: .75 }, how: 'shake', gar: ['ribbon'], work: 130 },
  espresso: { v: 'martini', mix: { vodka: 2, coffee: 1.5, syrup: .5 }, how: 'shake', hard: 1, gar: ['bean'], n: 3, work: 130 },
  milkshake: { v: 'soda', mix: { rum: 2, coffee: 3 }, top: { cream: 2 }, how: 'shake', ice: 3, gar: ['wafer'], work: 140 },
  jungle: { v: 'soda', mix: { rum: 3, lime: 1, syrup: 1, berry: 1 }, how: 'shake', ice: 3, gar: ['shell'], fire: 1, work: 150 },
};
const G_ = { olive: 'olives', twist: 'twist', bigolive: 'olive', stuffed: 'cheese olive', chip: 'dried pear', rosemary: 'rosemary', ribbon: 'rhubarb ribbon', bean: 'three beans', wafer: 'wafer straw', shell: 'lime shell', straw: 'straw' };

/** the one that ordered it wants this much of what */
const total = (m) => Object.values(m).reduce((a, b) => a + b, 0);
/** compare a glass with a recipe by proportion. water from the ice does not count against you. 1 = spot on */
export function close(mix, R) {
  const want = { ...R.mix, ...(R.top || {}) }, M = {}; let n = 0; for (const k in mix) { if (k === 'water' && !want.water) continue; const q = R.alt?.[k] && want[R.alt[k]] ? R.alt[k] : k; if (mix[k] > .02) { M[q] = (M[q] || 0) + mix[k]; n += mix[k]; } } if (n < .12) return { q: 0, n, worst: null };
  const W = total(want); let e = 0, worst = null, wd = 0; for (const k of new Set([...Object.keys(M), ...Object.keys(want)])) { const d = (M[k] || 0) / n - (want[k] || 0) / W; e += abs(d) / 2; if (abs(d) > abs(wd)) { wd = d; worst = k; } } return { q: cl(1.10 - e * 3.1), n, worst, wd, e };
}
/** what is in the tin compared with what should be: [{k, want, have}] */
export const amounts = (mix, R, part = 'mix') => Object.keys(R[part]).map((k) => { let have = mix?.[k] || 0; if (R.alt) for (const a in R.alt) if (R.alt[a] === k) have += mix?.[a] || 0; return { k, want: R[part][k], have }; });

/** hand it over: v is the glass, pair the second thing that came with it. returns { score, note, bad } */
export function judge(v, key, pair, o = {}) {
  if (o.choice) return judgeChoice(v, o.choice, o); const R = o.R || RECIPE[key], L = []; const add = (w, q, t) => { L.push({ w, q: cl(q), t }); };
  if (key === 'highwife') { if (v.t !== 'bottle') return no(key); if (v.sealed) return { score: .30, note: 'Do I open it with my teeth?' }; add(.7, 1); add(.3, (v.oz / 11.2 - .55) / .35, ['Half of it’s on the bar.', 'Did somebody drink some of this?']); return sum(L, ['Ice cold. Thank you.', 'There she is.', 'Clear bottle. No secrets.']); }
  if (key === 'draft') { if (v.t !== 'pint' || !(v.mix.beer > .5)) return no(key); const f = (v.oz + v.foam) / v.cap, h = v.foam / max(.1, v.oz + v.foam); if (R.nofoam) { add(.45, (f - .55) / .36, ['Could I get the rest of it?']); add(.45, 1 - (h - .05) * 6, ['I said no foam.', 'What’s this white stuff? I asked for none.']); return sum(L, ['Flat to the top. That’s how I like it.', 'No foam. You listened.']); } add(.45, (f - .55) / .36, ['Could I get the rest of it?', 'Is this a sample?']); add(.40, h > .24 ? 1 - (h - .24) * 2.6 : h < .04 ? .55 : 1, h > .24 ? ['I ordered a beer, not a cappuccino.', 'There’s some beer under here somewhere.', 'Do I get a spoon?'] : ['No head on it at all. Bold.']); add(.15, 1 - v.wet * .5, ['It’s wet on the outside too.']); return sum(L, ['Look at that head. Perfect.', 'That’s a proper pour.', 'You tilted the glass. I saw.']); }
  const c = close(v.mix, R); if (c.q < .28) return c.n < .12 ? { score: .05, note: pick(['It’s a glass.', 'I think you forgot the drink.']) } : no(key);
  const W = c.worst, nm = W && ING[W].name, T = !W ? null : c.wd > 0 ? (R.mix[W] || R.top?.[W] || Object.values(R.alt || {}).includes(W) ? [`That’s mostly ${nm}.`, `Heavy on the ${nm}. Very heavy.`] : [`Is there ${nm} in this?`, `Why do I taste ${nm}?`]) : [`I can’t find the ${nm}.`, `Go easy on the ${nm}, sure. Not this easy.`];
  add(.42, c.q, T); add(.09, v.t === R.v ? 1 : .2, [`That’s an interesting glass for it.`, 'Out of the good glasses?']); const full = (v.oz + (v.foam || 0) + v.ice.length * .3) / v.cap; add(.10, (full - .42) / .30, ['Where’s the rest of it?', 'It’s a little shy of the top.']);
  if (R.how) { const s = R.how === 'shake' ? v.sh : v.st, other = R.how === 'shake' ? v.st : v.sh, hard = R.hard ? 1.35 : .85; let q = s >= hard ? 1 : s / hard, t = R.how === 'shake' ? ['It’s warm. Was there ice?', 'You waved it at the ice, didn’t you.'] : ['Stirred it once, did you.', 'It’s warm in the middle.']; if (q < .8 && other > .8) { q = .62; t = R.how === 'shake' ? ['You stirred this?'] : ['I said stirred. This one’s been in a fight.']; } if (max(s, other) > 2.6) { q = min(q, .5); t = ['It’s mostly ice water now.', 'You shook the life out of it.']; } if (R.hard && q > .8 && v.foam < .15) { q = .7; t = ['No foam. Shake it like you mean it.']; } add(.18, q, t); }
  if (R.how && !R.ice && v.ice.length) add(.06, 0, ['There’s an ice cube in my martini.'.replace('my martini', key === 'martini' || key === 'espresso' ? 'my martini' : 'this'), 'I said up. That means no ice.']); if (R.ice) add(.06, v.ice.length / R.ice, ['No ice?', 'One cube. Generous.']);
  if (R.noice && v.ice.length) add(.16, 0, ['I asked for no ice.', 'There’s ice in it. I said.']); if (R.rim) add(.08, v.rim, ['Where’s the salt?', 'You salted a third of it.']);
  if (R.gar) { const n = v.gar.filter((g) => R.gar.includes(g.t)).length, any = v.gar.length; let q = min(1, n / (R.n || 1)), t = [`No ${G_[R.gar[0]]}?`, `It usually comes with ${/^[aeiou]/.test(G_[R.gar[0]]) ? '' : ''}${G_[R.gar[0]]}.`]; if (key === 'notso' && !n && any) { q = .35; t = ['There’s no cheese in this olive.']; } else if (!n && any) { q = .3; t = ['That’s not what goes on it, but fine.']; } else if (key === 'espresso' && n && n < 3) t = ['Three beans. For luck. I count fewer.']; add(.11, q, t); }
  if (R.fire) add(.12, v.lit ? 1 : 0, ['It’s supposed to be on fire.', 'Isn’t this one meant to be burning?']); if (R.top) add(.06, v.layer ?? .4, ['The cream sank.']);
  if (R.pair) { const p = pair; let q = 0, t = R.pair === 'brine' ? ['Where’s the brine?'] : ['And the beer?']; if (p) { q = R.pair === 'brine' ? cl((p.mix.brine || 0) / 1.1) : p.sealed ? .4 : 1; t = R.pair === 'brine' ? ['That’s a short brine.'] : ['The beer’s still shut.']; } add(.25, q, t); }
  add(.06, 1 - v.wet * .7, ['It’s dripping down my sleeve.', 'Could I get a napkin with that?']); if (o.wet > .5) add(.05, 0, ['You set it in a puddle.']);
  return sum(L, GOOD[key] || GOOD.any);
}
const no = (k) => ({ score: .08, wrong: 1, note: pick(['That’s not what I ordered.', `This is not ${/^[AEIOU]/.test(k) ? 'an' : 'a'} ${NM(k)}.`, 'Whose is this?', 'I’m not sure what this is. Neither are you.']) });
let NM = (k) => k; export const names = (f) => { NM = f; };
function sum(L, good) { let w = 0, s = 0, b = null, bl = 0; for (const l of L) { w += l.w; s += l.w * l.q; const loss = l.w * (1 - l.q); if (loss > bl && l.t) { bl = loss; b = l; } } const score = s / w; return { score, note: score > .90 || !b ? pick(good) : pick(b.t), why: b?.t[0], fine: score > .9 }; }
const GOOD = {
  any: ['Oh, that’s perfect.', 'Best one tonight.', 'You’re hired.', 'I’ll have that again.'], martini: ['Cold enough to hurt a little.', 'That’s a martini.', 'You didn’t bruise it. Thank you.'], notso: ['Goat cheese. In an olive. Genius.', 'Filthy. I love it.'], pear: ['The salt. The salt makes it.', 'Truth. This is great.'], bradshaw: ['It’s the color of the sign. I love it.', 'Look at that ribbon.'], espresso: ['Three beans. Good luck to me.', 'I’m going to be up until Thursday.'], milkshake: ['I’m not sharing this.', 'I drank it up.'], jungle: ['It’s on fire. It’s actually on fire.', 'Somebody film this.'], souvenir: ['I’m keeping the cup.', 'That’s my fourth cup. I have a set.'], pickleback: ['Don’t think. Just drink. Perfect.', 'The brine fixes everything.'], beershot: ['The full dinner. Thank you.', 'That’ll do it.'], water: ['Free and good.', 'I should do this more often.'],
};
/** the steps on the ticket. s = { tin: what is being mixed in, glass: the best glass out, pair } */
export function steps(key, s, R = RECIPE[key]) {
  const v = s.glass, L = [], A = (t, done, sub) => L.push({ t, done: !!done, sub });
  if (key === 'highwife') { A('Fridge, behind you', v); A('Pop it on the opener', v && !v.sealed); A('Slide it over', 0); return L; }
  if (key === 'draft') { const f = v ? (v.oz + v.foam) / v.cap : 0; if (R.nofoam) { A('Pint glass under a tap', v && (f > .01 || v.tap >= 0)); A('Tilt it all the way, open the tap a little', f > .55); A('No foam at all', f > .85 && v.foam / (v.oz + v.foam) < .09); return L; } A('Pint glass under a tap', v && (f > .01 || v.tap >= 0)); A('Tilt it, or pour slow', f > .55); A('Let it settle, top it up', f > .88 && v.foam / (v.oz + v.foam) < .26); return L; }
  const g = (n) => ({ martini: 'martini glass', coupe: 'coupe', rocks: 'rocks glass', soda: 'tall glass', tumbler: 'red cup', shot: 'shot glass' }[n]); if (R.rim) A('Salt the rim of a rocks glass', v && v.rim > .7); const m = R.how ? s.tin : v, got = v && R.how ? close(v.mix, R).n > .3 : 0;
  if (R.how) { const a = amounts(m?.mix, R), ok = got || a.every((q) => q.have > q.want * .85); A(R.how === 'stir' ? 'Mixing glass' : 'Tin', ok, got ? null : a); const h = got ? 9 : m ? (R.how === 'stir' ? m.st : m.sh) : 0; A(R.how === 'stir' ? 'Ice, then stir it' : R.hard ? 'Ice, lid, shake it hard' : 'Ice, lid, shake it', h >= (R.hard ? 1.35 : .85)); A(`Strain into a ${g(R.v)}${R.ice ? ' over ice' : ''}`, got && (!R.ice || v.ice.length >= R.ice)); }
  else { A(`${R.ice ? 'Ice in a' : 'A'} ${g(R.v)}${R.ice ? '' : ' out'}`, v && (!R.ice || v.ice.length >= R.ice)); const a = amounts(v?.mix, R); A({ souvenir: 'House punch to the top', water: 'Fill it from the gun' }[key] || 'Pour it', a.every((q) => q.have > q.want * .8), a); }
  if (R.top) { const a = amounts(v?.mix, R, 'top'); A('Cream over the top, slowly', a[0].have > a[0].want * .8, got ? a : null); }
  if (R.pair === 'brine') A('And a shot of brine', s.pair && s.pair.mix.brine > 1); if (R.pair === 'highwife') A('And an open High Wife', s.pair && !s.pair.sealed);
  if (key === 'notso') A('Big olive, into the cheese, on top', v && v.gar.some((q) => q.t === 'stuffed')); else if (R.gar) A(R.garT || { bean: 'Drop three beans on it', ribbon: 'Peel a ribbon of rhubarb', wafer: 'Wafer straw', shell: 'Lime shell on top', straw: 'Straw', chip: 'Dried pear or rosemary', olive: 'Olives or a twist' }[R.gar[0]], v && v.gar.filter((q) => R.gar.includes(q.t)).length >= (R.n || 1)); if (R.fire) A('Light it', v && v.lit); return L;
}
/** which shelf things a step needs, so the ticket can point at them */
export const NEED = { olive: 'olive', twist: 'twist', chip: 'chip', bean: 'bean', shell: 'shell' };

// ---- people who want it their way ----------------------------------------------------------------------------------------------------
const swap = (m, a, b) => { const o = {}; for (const k in m) o[k === a ? b : k] = m[k]; return o; };
const WAY = {
  martini: [['With vodka', (R) => ({ mix: swap(R.mix, 'gin', 'vodka'), alt: 0 })], ['Bone dry', () => ({ mix: { gin: 2.75, vermouth: .25 } })], ['Dirty', (R) => ({ mix: { ...R.mix, brine: .5 } })], ['A twist, no olives', () => ({ gar: ['twist'], garT: 'A twist, no olives' })], ['Wet', () => ({ mix: { gin: 2, vermouth: 1 } })]],
  notso: [['With vodka', (R) => ({ mix: swap(R.mix, 'gin', 'vodka'), alt: 0 })], ['Filthy', () => ({ mix: { gin: 2, vermouth: .5, brine: 1 } })]],
  pear: [['No ice', () => ({ ice: 0, noice: 1 })], ['Strong', (R) => ({ mix: { ...R.mix, rye: 2.25 } })], ['Rosemary, please', () => ({ gar: ['rosemary'], garT: 'Rosemary, not the pear' })]],
  bradshaw: [['Extra sour', (R) => ({ mix: { ...R.mix, lime: 1.25 } })], ['Go easy on the tequila', (R) => ({ mix: { ...R.mix, tequila: 1 } })]],
  espresso: [['Strong', (R) => ({ mix: { ...R.mix, vodka: 3 } })], ['Not too sweet', (R) => ({ mix: { ...R.mix, syrup: .25 } })]],
  milkshake: [['No ice', () => ({ ice: 0, noice: 1 })], ['Extra cream', () => ({ top: { cream: 3 } })]],
  jungle: [['Easy on the rum', (R) => ({ mix: { ...R.mix, rum: 1.5 } })], ['Strong', (R) => ({ mix: { ...R.mix, rum: 4 } })]],
  draft: [['No foam', () => ({ nofoam: 1 })]],
};
/** the same drink, their way: { R, tag } */
export function theirWay(key) { const W = WAY[key]; if (!W) return null; const [tag, f] = pick(W), R = RECIPE[key]; return { tag, R: { ...R, ...f(R) } }; }

// ---- bartender's choice: no recipe, only a mood ----------------------------------------------------------------------------------------
/** what an ounce of each thing brings */
export const TASTE = { gin: { strong: 1, bitter: .3 }, vodka: { strong: 1 }, rye: { strong: 1, sweet: .15 }, tequila: { strong: 1 }, rum: { strong: 1, sweet: .3 }, vermouth: { strong: .4, sweet: .3, bitter: .4 }, lime: { sour: 2.3 }, syrup: { sweet: 2.4 }, coffee: { bitter: 1.4 }, cream: { creamy: 1.7, sweet: .2 }, pear: { sweet: 1, sour: .15 }, berry: { sour: 1, sweet: .5 }, brine: { salty: 2.3, sour: .5 }, punch: { sweet: 1, strong: .4 }, beer: { bitter: .5 }, wife: { bitter: .2 } };
export const ENOUGH = { strong: .5, sweet: .4, sour: .4, salty: .28, bitter: .4, creamy: .34 }, WORD = { strong: 'strong', sweet: 'sweet', sour: 'sour', salty: 'salty', bitter: 'bitter', creamy: 'creamy' };
export const MOOD = [
  { say: 'Surprise me. Something sour, nothing sweet.', want: ['sour'], no: ['sweet'] }, { say: 'Your call. Strong. I had a day.', want: ['strong'], no: ['sweet', 'creamy'] }, { say: 'You choose. Sweet and sour.', want: ['sweet', 'sour'], no: [] },
  { say: 'Dealer’s choice. Dessert, but it has to hit.', want: ['creamy', 'strong'], no: ['sour'] }, { say: 'I need to wake up. You decide how.', want: ['bitter', 'strong'], no: ['sour'] }, { say: 'Something salty. Don’t ask.', want: ['salty', 'strong'], no: ['sweet'] },
  { say: 'I’m driving. Make me something fun anyway.', want: ['sweet', 'sour'], no: ['strong'] }, { say: 'Something creamy. No coffee, I’ll never sleep.', want: ['creamy', 'sweet'], no: ['bitter'] },
];
export function taste(mix) { const P = {}; let n = 0; for (const k in mix) if (k !== 'water') { n += mix[k]; for (const t in TASTE[k] || {}) P[t] = (P[t] || 0) + mix[k] * TASTE[k][t]; } for (const t in P) P[t] /= max(n, .01); return { P, n }; }
/** how much of a thing is too much when they asked for none */
export const LIMIT = { strong: .06, sweet: .24, sour: .2, creamy: .06, bitter: .16, salty: .1 };
export const cold = (v) => max(v.sh / .8, v.st / .8, v.ice.length / 2);
/** what a drink to somebody's taste still needs */
export function choiceSteps(C, v) { const { P, n } = taste(v?.mix || {}), some = n > .4, L = C.want.map((t) => ({ t: cap(WORD[t]), done: some && (P[t] || 0) >= ENOUGH[t] })); for (const t of C.no) L.push({ t: t === 'strong' ? 'No alcohol' : `Not ${WORD[t]}`, done: some && (P[t] || 0) <= LIMIT[t] }); L.push({ t: 'Cold: shake, stir or ice', done: some && cold(v) >= 1 }, { t: 'Half a glass or more', done: some && GLASS[v.t] && (v.oz + v.ice.length * .3) / v.cap > .45 }, { t: 'Garnish, if you like', done: some && v.gar?.length }); return L; }
/** which real drink's glass it goes out in */
export const GLASS = { martini: 'martini', coupe: 'bradshaw', rocks: 'pear', soda: 'milkshake', tumbler: 'souvenir', shot: 'pickleback', pint: 'draft' };
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const MISS = { strong: ['I can’t find the drink in this drink.', 'Is this for children?'], sweet: ['I wanted it sweeter than that.'], sour: ['That’s not sour. I’m sour.', 'My face didn’t move. Needs more sour.'], salty: ['Salty, I said. This is just wet.'], bitter: ['I’m still asleep.', 'That won’t keep anybody up.'], creamy: ['Where’s the cream?'] };
const OVER = { strong: ['There’s a drink in this. I’m driving.'], sweet: ['Oh, that’s sweet. Too sweet.', 'My teeth hurt.'], sour: ['Why is it sour?'], creamy: ['Is that milk?'], bitter: ['There’s coffee in this. I said no coffee.'], salty: ['Did you drop a pickle in this?'] };
const YES = ['What do you call that? Don’t change it.', 'I didn’t know I wanted that.', 'You should put that on the wall.', 'Okay. Okay. Wow.', 'That. That’s exactly it.'];
export function judgeChoice(v, C, o = {}) {
  const L = [], add = (w, q, t) => { L.push({ w, q: cl(q), t }); }, { P, n } = taste(v.mix); if (n < .5) return { score: .05, note: pick(['It’s a glass.', 'That’s ice water. I know ice water.']) }; const w = .56 / (C.want.length + C.no.length * .8);
  for (const t of C.want) add(w, (P[t] || 0) / ENOUGH[t], MISS[t]); for (const t of C.no) add(w * .8, 1 - ((P[t] || 0) - LIMIT[t]) / .22, OVER[t]); add(.14, cold(v), ['It’s warm.', 'Is it meant to be warm?']); add(.12, GLASS[v.t] ? (v.oz + v.foam + v.ice.length * .3) / v.cap / .5 : .1, ['That’s it? That’s all of it?', 'There’s room in this glass.']);
  add(.08, Object.keys(v.mix).filter((k) => k !== 'water' && v.mix[k] > .15).length > 1 ? 1 : 0, ['That’s one thing in a glass.', 'You just poured me a bottle.']); add(.05, v.gar.length ? 1 : .3, ['A little naked, isn’t it.']); add(.05, 1 - v.wet * .7, ['It’s dripping down my sleeve.']); if (o.wet > .5) add(.04, 0, ['You set it in a puddle.']); const r = sum(L, YES), m = min(...L.slice(0, C.want.length + C.no.length).map((l) => l.q)); r.score *= .45 + .55 * m; r.fine = r.score > .9; return r;
}
/** 2 rye, ½ lime, 1 pear */
export const recipeOf = (mix) => Object.entries(mix).filter(([k, q]) => k !== 'water' && q > .15).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, q]) => `${oz(max(.25, q))} ${ING[k].name}`).join(', ');

/** what the tips are for */
export const SHOP = [
  { k: 'glass', p: 25, n: 'Heavy glassware', t: 'Knock it, slide it, it stays up.' }, { k: 'pour', p: 35, n: 'Slow pourers', t: 'The rail pours a third slower.' }, { k: 'scoop', p: 40, n: 'Big clear ice', t: 'Stays in the scoop. Melts half as fast.' },
  { k: 'mat', p: 55, n: 'Thirsty bar mat', t: 'It drinks what you spill on it.' }, { k: 'jar', p: 80, n: 'A bigger tip jar', t: 'A dollar more for every good one.' }, { k: 'back', p: 110, n: 'A barback', t: 'Rinses your tins. Never says a word.' },
];

/** six nights, each one a bit more trouble than the last, and then the late one.
 *  same: how often somebody wants what they had before. way: how often it comes with a request. choice: bartender's choice. keg and insp: what goes wrong */
export const NIGHTS = [
  { n: 'Tuesday', t: 'Slow one. Learn where things are.', len: 210, max: 2, gap: [9, 14], goal: 16, first: ['highwife', 'draft', 'pickleback', 'martini'], menu: { highwife: 3, draft: 4, pickleback: 2, water: 2, martini: 1, souvenir: 2 } },
  { n: 'Wednesday', t: 'People have opinions tonight.', len: 220, max: 2, gap: [9, 14], goal: 22, way: .30, same: .10, first: ['draft', 'martini'], menu: { highwife: 2, draft: 3, pickleback: 1, beershot: 2, martini: 3, souvenir: 2, pear: 3, water: 1 } },
  { n: 'Thursday', t: 'Payday, for some of them.', len: 240, max: 3, gap: [9, 15], goal: 30, way: .18, same: .16, choice: .12, first: ['bradshaw', 'highwife', '?'], menu: { highwife: 2, draft: 3, beershot: 2, martini: 2, bradshaw: 3, espresso: 3, pear: 2, souvenir: 1, milkshake: 2 } },
  { n: 'Friday', t: 'Good luck.', len: 260, max: 4, gap: [8, 13], goal: 40, way: .16, same: .14, choice: .08, keg: 1, first: ['draft', 'draft', 'jungle'], menu: { highwife: 3, draft: 4, pickleback: 2, beershot: 2, martini: 2, notso: 2, bradshaw: 2, espresso: 2, pear: 2, jungle: 3, milkshake: 1, souvenir: 2, water: 1 } },
  { n: 'Saturday', t: 'Everybody at once.', len: 280, max: 4, gap: [6, 10], goal: 50, way: .14, same: .16, choice: .08, keg: 1, insp: 1, first: ['highwife', 'draft', 'espresso', 'highwife'], menu: { highwife: 4, draft: 5, pickleback: 2, beershot: 2, martini: 2, notso: 2, bradshaw: 2, espresso: 3, pear: 2, jungle: 2, milkshake: 2, souvenir: 3, water: 1 } },
  { n: 'Martini Monday', t: 'Ten dollars, all night. You did this to yourself.', len: 250, max: 4, gap: [8, 13], goal: 44, way: .55, same: .12, choice: .06, insp: 1, first: ['martini', 'martini'], menu: { martini: 7, notso: 4, espresso: 4, bradshaw: 1, highwife: 2, water: 2 } },
  { n: 'Open late', t: 'No clock. Three strikes and you’re closed.', late: 1, len: 1e6, max: 2, gap: [9, 13], goal: 0, way: .2, same: .16, choice: .12, keg: 1, insp: 1, first: ['draft', 'highwife'], menu: { highwife: 3, draft: 4, pickleback: 2, beershot: 2, martini: 3, notso: 2, bradshaw: 2, espresso: 2, pear: 2, jungle: 2, milkshake: 2, souvenir: 2, water: 1 } },
];
