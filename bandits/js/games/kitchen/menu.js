// What each dish needs, in the words the tickets use, and how it is judged.
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** 1 between lo and hi, falling off to either side */
const bell = (x, a, lo, hi, z) => (x < lo ? sm(a, lo, x) : 1 - sm(hi, z, x));
/** when they asked for it well done: later than usual, and closer to a fire */
const wellQ = (d) => bell(d, .80, 1.12, 1.60, 2.05);
export const beefQ = (d) => bell(d, .30, .70, 1.32, 1.85), fryQ = (d) => bell(d, .35, .82, 1.32, 1.95), toastQ = (d) => .5 + .5 * bell(d, .10, .50, 1.30, 1.9) - (d > 1.55 ? .4 : 0), saltQ = (s) => (s < .4 ? .72 + .7 * s : s < 1.5 ? 1 : 1 - sm(1.5, 3, s) * .75);
export const NAME = { smashp: 'Beef', puck: 'Burger patty', veg: 'Veggie patty', amer: 'American cheese', white: 'White cheese', heel: 'Bun', crown: 'Bun', lettuce: 'Lettuce', tomato: 'Tomato', onion: 'Onion', rawring: 'Raw onion', pickle: 'Pickles', s_burger: 'Burger sauce', s_mayo: 'Lemon mayo', s_tartar: 'Tartar', s_green: 'Green sauce', s_caesar: 'Caesar dressing', chick: 'Chicken', fish: 'Fish', fries: 'Crinkle fries', chips: 'House chips', rings: 'Onion rings', ketchup: 'Ketchup', sauce: 'Sauce cup', dip: 'Onion dip', tartar: 'Tartar cup', lemon: 'Lemon', pinks: 'Pink onions', spear: 'Pickle spears', pchips: 'Pickle chips', egg: 'Deviled eggs', wedge: 'Iceberg wedge', crouton: 'Croutons', eleaf: 'Lettuce', plate: 'Plate', platter: 'Platter', salt: 'Salt', lemonp: 'Lemon pepper', pside: 'Pickles' };
const bun = (k, w) => ({ t: `${w}, toasted`, k: 'bun', b: k, w: 1.2 }), main = (k, n, t, w = 3) => ({ t, k: 'main', p: k, n, w }), ch = (p, n, t) => ({ t, k: 'cheese', p, n, w: .9 }), top = (L, t, w = .7) => ({ t, k: 'top', L, w }), heap = (h, t, w = 1.8) => ({ t, k: 'heap', h, w }), side = (s, t, w = .4, n = 1) => ({ t, k: 'side', s, n, w });
export const DISH = {
  smash: { plate: 'platter', short: 'Double smash', bun: 'smash', L: [bun('smash', 'Smash bun'), main('smashp', 2, '2 beef, smashed'), ch('amer', 2, 'American on each'), top(['onion', 'pickle', 's_burger'], 'Onion, pickles, burger sauce'), heap('fries', 'Fries, salt'), side('ketchup', 'Ketchup')] },
  tavern: { plate: 'plate', short: 'Tavern burger', bun: 'tav', L: [bun('tav', 'Tavern bun'), top(['lettuce'], 'Lettuce'), main('puck', 1, 'Thick patty'), ch('white', 1, 'White cheese, melted'), heap('chips', 'House chips, salt')] },
  chicken: { plate: 'plate', short: 'Lemon pepper chicken', bun: 'tav', L: [bun('tav', 'Tavern bun'), top(['lettuce'], 'Lettuce'), main('chick', 1, 'Chicken, fried hard'), { t: 'Lemon pepper', k: 'spice', w: .8 }, top(['pickle', 's_mayo'], 'Pickles, lemon mayo'), side('lemon', 'Lemon')] },
  filet: { plate: 'plate', short: 'Filet O’ Bedford', bun: 'soft', L: [bun('soft', 'Soft bun'), ch('amer', 1, 'American'), main('fish', 1, 'Square fish, fried'), top(['s_tartar'], 'Tartar'), side('tartar', 'Tartar cup'), side('lemon', 'Lemon', .3)] },
  veggie: { plate: 'plate', short: 'Veggie delight', bun: 'tav', L: [bun('tav', 'Tavern bun'), top(['lettuce', 'tomato'], 'Lettuce, tomato'), main('veg', 1, 'Veggie patty'), ch('amer', 1, 'American, melted'), top(['s_green', 'onion'], 'Green sauce, onion'), side('pside', 'Pickles', .3)] },
  fries: { plate: 'plate', short: 'Crinkle fries', L: [heap('fries', 'Fries', 2.4), { t: 'Salt', k: 'salt', h: 'fries', w: .5 }, side('ketchup', 'Ketchup', .5)] },
  rings: { plate: 'plate', short: 'Onion rings', L: [heap('rings', 'Onion rings', 2.4), { t: 'Salt', k: 'salt', h: 'rings', w: .4 }, side('sauce', 'Burger sauce cup', .5)] },
  onion_dip: { plate: 'plate', short: 'French onion dip', L: [heap('chips', 'House chips', 2.2), { t: 'Salt', k: 'salt', h: 'chips', w: .4 }, side('dip', 'Onion dip', 1)] },
  pickles: { plate: 'plate', short: 'Pickle plate', L: [side('spear', '4 spears', 1, 4), side('pchips', 'Pickle chips', .8), side('pinks', 'Pink onions', .8)] },
  eggs: { plate: 'plate', short: 'Deviled eggs', L: [side('eleaf', 'Lettuce', .4), side('egg', '6 halves', 1.6, 6)] },
  wedge: { plate: 'plate', short: 'Caesar wedge', L: [side('wedge', 'Iceberg wedge', 1.4), { t: 'Caesar dressing', k: 'dress', w: 1 }, side('crouton', 'Croutons', .6)] },
};
const bunOf = (k) => (k.startsWith('heel_') || k.startsWith('crown_') ? k.split('_')[1] : null), kin = (k) => (k === 'smashp2' ? 'smashp' : k);
/** the burger on a plate: the tallest stack with something in it */
const burger = (pl) => pl.stacks.filter((s) => !s.side).sort((a, b) => b.P.length - a.P.length)[0];
export function check(pl, key, D = DISH[key]) {
  const S = burger(pl), P = S ? S.P : [], all = pl.stacks.filter((s) => !s.side).flatMap((s) => s.P), out = [], bad = [], salty = !D.L.some((l) => l.k === 'nosalt'); let used = 0;
  for (const l of D.L) {
    let q = 0, got = 0; if (l.k === 'bun') { const h = P.find((p) => p.k.startsWith('heel_')), c = P.find((p) => p.k.startsWith('crown_')); got = (h ? .5 : 0) + (c ? .5 : 0); used += (h ? 1 : 0) + (c ? 1 : 0); if (got) { const L = [h, c].filter(Boolean); q = got * L.reduce((a, p) => a + toastQ(p.toast) * (bunOf(p.k) === l.b ? 1 : .72), 0) / L.length; if (L.some((p) => p.toast > 1.55)) bad.push('Burnt bun'); else if (L.every((p) => p.toast < .2)) bad.push('Cold bun'); if (h && P[0] !== h) { q *= .5; bad.push('Upside down'); } if (c && P.at(-1) !== c) q *= .8; } }
    else if (l.k === 'main') { const L = P.filter((p) => kin(p.k) === l.p); used += L.length; got = Math.min(1, L.length / l.n); if (L.length) { const bq = l.well ? wellQ : beefQ, f = L.map((p) => (p.beef ? (bq(p.top) + bq(p.bot)) / 2 - (p.broken ? .25 : 0) - (p.k !== 'puck' && p.smash < .7 ? .35 : 0) : p.k === 'veg' ? (fryQ(p.top) + fryQ(p.bot)) / 2 - (p.broken ? .25 : 0) : fryQ(p.done) - p.oil * .15)); q = got * cl(f.reduce((a, b) => a + b, 0) / f.length); if (L.length > l.n) q *= .9; const lo = Math.min(...L.map((p) => (p.done !== undefined && !p.beef && p.k !== 'veg' ? p.done : Math.min(p.top, p.bot)))), hi = Math.max(...L.map((p) => (p.done !== undefined && !p.beef && p.k !== 'veg' ? p.done : Math.max(p.top, p.bot)))); if (lo < .42) bad.push('Raw'); else if (hi > (l.well ? 1.8 : 1.6)) bad.push('Burnt'); else if (l.well && lo < 1.04) bad.push('Not crisp enough'); if (L.some((p) => p.broken)) bad.push('Broken patty'); } }
    else if (l.k === 'cheese') { const L = P.filter((p) => p.k === l.p), any = P.filter((p) => p.k === 'amer' || p.k === 'white'); used += L.length; got = Math.min(1, L.length / l.n); q = L.length ? got * (.45 + .55 * cl(L.reduce((a, p) => a + p.melt, 0) / L.length / .75)) : any.length ? .4 : 0; if (L.length && L.every((p) => p.melt < .3) && key !== 'filet') bad.push('Cheese never melted'); }
    else if (l.k === 'top') { const f = l.L.map((t) => P.find((p) => p.k === t || p.k === t + '3')); used += f.filter(Boolean).length; got = q = f.filter(Boolean).length / l.L.length; }
    else if (l.k === 'spice') { const c = P.find((p) => p.k === 'chick') || all.find((p) => p.k === 'chick'); got = q = c ? cl(c.salt / .7) : 0; }
    else if (l.k === 'heap') { const h = pl.heaps[l.h]; got = h ? cl(h.n / (h.max * .62)) : 0; if (h && h.n) { const s = salty && (key === 'smash' || key === 'tavern') ? saltQ(h.salt) : 1, d = h.done; q = got * (l.well ? wellQ : fryQ)(d) * s * (1 - .22 * h.oil); if (h.done < .5) bad.push('Pale ' + l.h); else if (d > (l.well ? 1.8 : 1.6)) bad.push('Burnt ' + l.h); else if (l.well && d < 1.04) bad.push('Not well done'); if (h.oil > .6) bad.push('Greasy'); if (h.salt > 2) bad.push('Too salty'); } }
    else if (l.k === 'no') { const on = all.some((p) => l.p.includes(p.k)); got = q = on || !all.length ? 0 : 1; if (on) { bad.unshift(l.say); used += P.filter((p) => l.p.includes(p.k)).length; } }
    else if (l.k === 'more') { const n = P.filter((p) => kin(p.k) === l.p).length; got = q = Math.min(1, n / l.n); used += Math.max(0, n - 1); }
    else if (l.k === 'nosalt') { const h = pl.heaps[l.h]; got = q = h && h.n && h.salt < .15 ? 1 : 0; if (h && h.salt >= .15) bad.unshift(l.say); }
    else if (l.k === 'salt') { const h = pl.heaps[l.h]; got = h && h.salt > .3 ? 1 : 0; q = h ? (h.salt > .3 ? saltQ(h.salt) : 0) : 0; }
    else if (l.k === 'side') { got = q = cl((pl.sides[l.s] || 0) / l.n); }
    else if (l.k === 'dress') { got = q = pl.sides.wedge ? cl((pl.dress || 0) / .8) : 0; }
    out.push({ t: l.t, got, q, w: l.w, no: !!l.say, off: !!l.say && bad.includes(l.say), req: l.req });
  }
  const W = out.reduce((a, l) => a + l.w, 0); let score = out.reduce((a, l) => a + l.w * l.q, 0) / W; const extra = Math.max(0, P.length - used); if (S) { score -= extra * .05; const lean = S.lean ? S.lean() : 0; if (lean > .022) { score -= .06; bad.push('Leaning'); } } if (all.length > P.length) score -= .05; if (pl.kind !== D.plate) score -= .02;
  const yes = out.filter((l) => !l.no), have = yes.reduce((a, l) => a + l.w * l.got, 0) / yes.reduce((a, l) => a + l.w, 0); return { L: out, score: cl(score), have, bad: [...new Set(bad)] };
}
/** the bar's own word for what you bite into */
export const FOOD_BITE = { tavern: 'burger', smash: 'burger', chicken: 'chicken', filet: 'fish', veggie: 'veggie' };
// ---- what people ask to have changed ---------------------------------------------------------------------------------------------
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1), low = (k) => NAME[k].toLowerCase();
const no = (what, ...p) => (L) => { for (const l of [...L]) { if (l.k === 'top') { const k = l.L.filter((q) => !p.includes(q)); if (k.length !== l.L.length) { l.L = k; l.t = cap(k.map(low).join(', ')); if (!k.length) L.splice(L.indexOf(l), 1); } } else if (l.k === 'cheese' && p.includes(l.p)) L.splice(L.indexOf(l), 1); } L.push({ t: `No ${what}`, k: 'no', p, w: 1.3, req: 1, say: `They said no ${what}` }); };
const set = (k, o) => (L) => { const l = L.find((q) => q.k === k); Object.assign(l, o, { req: 1 }); }, more = (p, n, t) => (L) => { L.push({ t, k: 'more', p, n, w: .9, req: 1 }); }, plain = (h) => (L) => { const i = L.findIndex((l) => l.k === 'salt'); if (i >= 0) L.splice(i, 1); const g = L.find((l) => l.k === 'heap'); g.t = g.t.replace(', salt', ''); L.push({ t: 'No salt', k: 'nosalt', h, w: 1, req: 1, say: 'They said no salt' }); };
const REQ = {
  smash: [no('onion', 'onion', 'rawring'), no('pickles', 'pickle', 'pickle3'), no('sauce', 's_burger'), no('cheese', 'amer', 'white'), set('cheese', { n: 3, t: 'American, three slices' }), set('main', { well: 1, t: '2 beef, extra crisp' }), set('heap', { well: 1, t: 'Fries well done, salt' }), more('pickle', 2, 'Double pickles')],
  tavern: [no('lettuce', 'lettuce'), set('cheese', { n: 2, t: 'White cheese, two slices' }), set('main', { well: 1, t: 'Thick patty, well done' }), plain('chips')],
  chicken: [no('pickles', 'pickle', 'pickle3'), no('mayo', 's_mayo'), no('lettuce', 'lettuce'), more('pickle', 2, 'Double pickles')],
  filet: [no('cheese', 'amer', 'white'), no('tartar on it', 's_tartar')],
  veggie: [no('onion', 'onion', 'rawring'), no('tomato', 'tomato'), no('cheese', 'amer', 'white')],
  fries: [plain('fries'), set('heap', { well: 1, t: 'Fries, well done' })], rings: [plain('rings')], onion_dip: [plain('chips')],
};
/** the dish with one thing changed, or null when there is nothing to change about it */
export function request(key, i) { const R = REQ[key]; if (!R) return null; const D = DISH[key], L = D.L.map((l) => ({ ...l })); R[i ?? (Math.random() * R.length | 0)](L); return { ...D, L }; }
export const requests = (key) => REQ[key]?.length || 0;
export const word = (s) => (s > .94 ? 'Perfect' : s > .84 ? 'Lovely' : s > .70 ? 'Good' : s > .52 ? 'It’ll do' : s > .34 ? 'Rough' : 'Oh no');
// ---- how a night goes ------------------------------------------------------------------------------------------------------------
const W0 = { smash: 6, tavern: 3, fries: 3, rings: 2, chicken: 2, filet: 2, veggie: 1.4, onion_dip: 1.6, pickles: .9, eggs: .9, wedge: .9 };
export const NIGHTS = [
  { n: 'First night', line: 'Fries first, then burgers. Nobody’s watching.', len: 210, cap: [1, 2, 2, 3], gap: [10, 16, 13, 10], wait: 170, W: { ...W0, veggie: .5, chicken: 1, filet: 1 } },
  { n: 'A steady one', line: 'The whole menu is on tonight.', len: 240, cap: [2, 2, 3, 3], gap: [8, 15, 12, 10], wait: 150, W: W0 },
  { n: 'Burger night', line: 'Everyone wants the double. Everyone.', len: 240, cap: [2, 3, 4, 3], gap: [6, 13, 9, 9], wait: 140, W: { ...W0, smash: 14, tavern: 6, veggie: 3 } },
  { n: 'Fry day', line: 'Both baskets down, all night.', len: 240, cap: [2, 3, 4, 4], gap: [6, 12, 8.5, 8], wait: 130, W: { ...W0, fries: 8, rings: 7, onion_dip: 6, chicken: 5, filet: 5, smash: 5 } },
  { n: 'Full house', line: 'It gets loud around the middle. Keep breathing.', len: 270, cap: [2, 4, 5, 4], gap: [5, 11, 7, 7], wait: 125, W: W0 },
];
export const night = (i) => { if (i < NIGHTS.length) return NIGHTS[i]; const k = i - NIGHTS.length, b = NIGHTS[1 + (k % 4)], h = Math.min(.45, .06 * (k + 1)); return { ...b, line: ['Same again, a little faster.', 'They heard the food was good. That’s on you.', 'Somebody told their friends.'][k % 3], cap: b.cap.map((c) => Math.min(6, c + 1)), gap: b.gap.map((g) => g * (1 - h)), wait: b.wait * (1 - h * .5) }; };
