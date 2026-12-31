// Everything that stands behind the bar in the cocktail game: bottles, glasses, tins, trays, garnishes. Modelled with the room's own kit so it takes the room's light.
import * as THREE from 'three';
import * as W from '../../world.js';
import { DRINKS, SPIRITS, VESSELS, Drink, Bottle, Kit, mat } from '../../items.js';
const { sin, cos, PI, min, max, abs, sqrt } = Math, TAU = PI * 2;
export const BAR = 1.1145, LEDGE = .864, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;

/** everything that can be in a glass: name, colour, how see-through, strength, and what it is poured from */
const S = SPIRITS, D_ = DRINKS;
export const ING = {
  gin: { ...S.gin, lab: 6, alc: .42, c: [150, 176, 166], hi: [206, 222, 214], a: .17 }, vodka: { ...S.vodka, lab: 8, alc: .40, c: [156, 172, 178], hi: [210, 222, 228], a: .15 }, rye: { ...S.rye, lab: 3, alc: .45 }, tequila: { ...S.tequila, lab: 1, c: [186, 178, 138], hi: [226, 220, 190], a: .24, alc: .40 }, rum: { ...S.rum, lab: 5, alc: .43 }, vermouth: { ...S.vermouth, lab: 4, alc: .18, c: [186, 184, 104], hi: [226, 224, 170], a: .38 },
  lime: { ...S.lime, lab: undefined, name: 'lime' }, syrup: { ...S.syrup, lab: undefined, name: 'syrup', c: [206, 178, 120], hi: [240, 222, 176], a: .42 }, coffee: { ...S.coffee, lab: undefined, name: 'cold coffee' }, cream: { ...S.cream, lab: undefined, name: 'cream' }, pear: { ...S.pear, lab: undefined, name: 'pear' }, berry: { ...S.berry, lab: undefined, name: 'rhubarb' },
  brine: { name: 'brine', c: D_.brine.c, hi: D_.brine.hi, a: .78 }, punch: { name: 'house punch', c: [178, 50, 36], hi: [226, 112, 70], a: .74, alc: .16 }, water: { name: 'water', c: [160, 184, 192], hi: [214, 228, 232], a: .15 }, beer: { name: 'beer', c: D_.draft.c, hi: D_.draft.hi, a: .93 }, wife: { name: 'High Wife', c: D_.highwife.c, hi: D_.highwife.hi, a: .84 },
};
export const lin = (v) => Math.pow(v / 255, 2.2);

// ---- shapes that are not in items.js ---------------------------------------------------------------------------------
const bott = (rb, hs, rn, hn, sh = .045, lip = .003) => ({ h: hn, lip: hn, hold: [0, hs * .55, 0], out: [[0, .004], [rb * .78, .004], [rb - .0014, 0], [rb, .006], [rb, hs], [rb * .95, hs + sh * .28], [lerp(rb, rn, .62), hs + sh * .66], [rn + .0012, hs + sh], [rn, hn - .016], [rn + lip, hn - .013], [rn + lip, hn - .002], [rn - .001, hn]], inn: [[rb - .0035, .010], [rb - .003, hs - .001], [lerp(rb, rn, .62) - .002, hs + sh * .64], [rn - .002, hn - .02]] });
const NEW = {
  g_gin: bott(.0365, .176, .0135, .262, .040), g_vodka: bott(.0330, .196, .0140, .274, .030), g_rye: bott(.0375, .158, .0140, .262, .052), g_tequila: bott(.0425, .136, .0145, .232, .040, .004), g_rum: bott(.0410, .150, .0150, .246, .034, .004), g_vermouth: bott(.0355, .180, .0130, .286, .062),
  g_mix: bott(.0350, .150, .0165, .218, .034),
  jar: { h: .172, lip: .172, hold: [0, .08, 0], inn: [[.050, .010], [.055, .016], [.055, .128], [.046, .150], [.044, .166]], out: [[0, .005], [.044, .004], [.052, 0], [.0585, .006], [.0585, .130], [.052, .148], [.0480, .155], [.0480, .168], [.0470, .172], [.0445, .1715]] },
  jug: { h: .235, lip: .235, hold: [0, .12, 0], inn: [[.056, .010], [.062, .018], [.066, .090], [.056, .165], [.052, .195], [.058, .228]], out: [[0, .005], [.050, .004], [.060, 0], [.0665, .008], [.0705, .090], [.0600, .166], [.0555, .196], [.0620, .231], [.0612, .235], [.0585, .234]] },
  mixing: { h: .165, lip: .165, hold: [0, .08, 0], inn: [[.040, .014], [.0435, .020], [.0450, .155]], out: [[0, .003], [.040, .002], [.0450, 0], [.0475, .005], [.0485, .150], [.0510, .1620], [.0500, .1650], [.0460, .1645]] },
  jigger: { h: .078, lip: .078, hold: [0, .036, 0], inn: [[.0065, .036], [.0125, .044], [.0205, .076]], out: [[0, .003], [.0150, .001], [.0180, 0], [.0178, .002], [.0070, .030], [.0066, .034], [.0135, .045], [.0218, .0765], [.0214, .0780], [.0205, .0776]] },
};
/** what each one holds to the brim, in ounces */
export const CAP = { martini: 4.4, coupe: 4.6, rocks: 5.4, pint: 15, shot: 1.75, soda: 11.5, tumbler: 13, tin: 18, mixing: 16, jigger: 2, bottle: 12, jug: 64, jar: 32 };
export const NAME = { martini: 'martini glass', coupe: 'coupe', rocks: 'rocks glass', pint: 'pint glass', shot: 'shot glass', soda: 'tall glass', tumbler: 'red cup', tin: 'shaker tin', mixing: 'mixing glass', jigger: 'jigger', bottle: 'High Wife', jug: 'house punch', jar: 'pickle jar' };

let Liquid = null;
/** a second kit hung on an object. it takes its light from the object it hangs on */
export function join(o, K, opt) {
  const g = K.done(opt), a = o.userData.amb, b = g.userData.amb, own = o.userData.relight; o.add(g); const cp = () => { for (let i = 0; i < 6; i++) b[i].copy(a[i]); }; cp(); o.userData.relight = () => { own(); cp(); }; return g;
}
export const ambOf = (o, from) => { const a = from.userData.amb, b = o.userData.amb; if (a && b) for (let i = 0; i < 6; i++) b[i].copy(a[i]); };
const swap = (o, from, to) => o.traverse((m) => { if (m.isMesh && m.name === from) m.material = mat(to); });

// ---- tape and marker: how a dive labels what it decants -----------------------------------------------------------------
let tape = null; const TAPE = ['LIME', 'SYRUP', 'COFFEE', 'CREAM', 'PEAR', 'RHUBARB', 'PUNCH', 'BRINE'];
export async function tapes() {
  try { await document.fonts.load('700 40px Sai'); } catch { } const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d'); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  TAPE.forEach((t, i) => {
    const X = (i % 2) * 256, Y = (i >> 1) * 128; x.fillStyle = i % 3 === 1 ? '#e9e2cf' : '#ded4ba'; x.fillRect(X, Y, 256, 128); for (let k = 0; k < 260; k++) { x.fillStyle = `rgba(${r() < .5 ? '90,70,40' : '255,252,240'},${.05 + r() * .06})`; x.fillRect(X, Y + r() * 128, 256, 1 + r() * 2); } for (let k = 0; k < 9; k++) { x.fillStyle = `rgba(110,74,40,${r() * .10})`; x.beginPath(); x.arc(X + r() * 256, Y + r() * 128, 8 + r() * 26, 0, 7); x.fill(); }
    x.fillStyle = '#1b1a22'; x.font = '700 62px Sai, sans-serif'; x.textBaseline = 'middle'; const w = [...t].reduce((a, q) => a + x.measureText(q).width + 3, 0), k = min(1, 226 / w); let px = X + 128 - w * k / 2; for (const q of t) { x.save(); x.translate(px, Y + 66 + (r() - .5) * 9); x.rotate((r() - .5) * .16); x.scale(k, 1); x.fillText(q, 0, 0); x.restore(); px += (x.measureText(q).width + 3) * k; }
  });
  tape = new THREE.CanvasTexture(c); tape.colorSpace = THREE.SRGBColorSpace; tape.anisotropy = 8; return tape;
}
const tapeUV = (t) => { const i = TAPE.indexOf(t); return [(i % 2) * .5 + .006, 1 - ((i >> 1) + 1) * .25 + .012, (i % 2) * .5 + .494, 1 - (i >> 1) * .25 - .012]; };
const strip = (o, t, r, y, h, w = 1.0, yaw = 0) => { const K = new Kit(2); K.lathe('matte', [[r + .0008, y], [r + .0008, y + h]], 14, { arc: [PI / 2 - w + yaw, PI / 2 + w + yaw], uv: tapeUV(t) }); return join(o, K, { mat: { map: tape } }); };

// ---- things that pour ----------------------------------------------------------------------------------------------------
/** a bottle with a pourer. k is a key of ING */
export function bottle(k) {
  for (const n in NEW) VESSELS[n] ||= NEW[n]; Liquid ||= new Bottle(S.gin).liq.constructor; const I = ING[k], mix = I.lab === undefined, v = VESSELS[mix ? 'g_mix' : 'g_' + k], K = new Kit(k.length * 3 + 5), rn = v.out[8][0], rb = v.out[3][0], hs = v.out[4][1], H = v.h;
  K.col(...(k === 'vermouth' ? [196, 224, 186] : mix ? [250, 250, 244] : [246, 252, 246]), () => K.lathe('glassb', v.out, 18)); if (I.lab !== undefined) K.lathe('sign', [[rb + .0006, hs * .20], [rb + .0006, hs * .90]], 14, { arc: [PI / 2 - 1.18, PI / 2 + 1.18], uv: W.D.rects.signs['lab' + I.lab] });
  const cap = { gin: [30, 62, 46], vodka: [200, 204, 208], rye: [28, 26, 26], tequila: [26, 96, 84], rum: [146, 24, 22], vermouth: [28, 40, 84], lime: [70, 150, 58], syrup: [236, 226, 196], coffee: [70, 42, 28], cream: [246, 244, 236], pear: [226, 172, 44], berry: [206, 52, 66] }[k];
  K.col(...cap, () => K.lathe('gloss', [[rn + .0036, H - .006], [rn + .0040, H + .010], [rn - .002, H + .016], [.0052, H + .018], [0, H + .018]], 12)); K.tube('chrome', [[0, H + .014, 0], [0, H + .030, 0], [0, H + .042, .003], [-.003, H + .058, .005]], .0040, 6);
  const o = K.done(); if (mix) strip(o, { lime: 'LIME', syrup: 'SYRUP', coffee: 'COFFEE', cream: 'CREAM', pear: 'PEAR', berry: 'RHUBARB' }[k], rb, .076, .044, 1.12);
  const liq = new Liquid(o, v.inn, { c: I.c, hi: I.hi, a: I.a ?? .85 }); return { obj: o, liq, h: H + .058, r: rb, lip: V(-.004, H + .056, .005), grip: hs * .50, gr: rb, level: .92 };
}
/** glasses, tins, jars: anything open at the top */
export function vessel(t) {
  for (const n in NEW) VESSELS[n] ||= NEW[n]; const clear = !['tin', 'jigger'].includes(t), fz = ['pint', 'coupe', 'martini', 'soda', 'mixing', 'rocks', 'tumbler', 'bottle'].includes(t);
  const spec = t === 'bottle' ? { ...DRINKS.highwife, open: false, fill: .93 } : { v: t, name: NAME[t], c: [220, 220, 210], hi: [255, 255, 250], a: .5, fill: 0, sips: 9, cold: 0, foam: fz ? .5 : 0, foamCol: [255, 252, 240], seed: 5 };
  const d = new Drink('mix', spec), v = d.v, o = d.obj; if (t === 'tin') swap(o, 'chrome', 'tin'); if (t === 'jigger') { swap(o, 'glassy', 'tin'); const K = new Kit(3); K.lathe('tin', v.out, 22); K.lathe('tin', [...v.inn].reverse(), 18); for (const c of [...o.children]) if (['glassy'].includes(c.name)) o.remove(c); join(o, K); }
  if (t === 'jar') { strip(o, 'BRINE', .0585, .046, .044, .74); const K = new Kit(9); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .030; K.col(96 + i * 5, 120 + i * 4, 44, () => K.at(cos(a) * r, .020 + (i % 3) * .010, sin(a) * r, { rz: .12 * cos(a), rx: .12 * sin(a) }, () => K.lathe('wet', [[0, 0], [.009, .004], [.0125, .03], [.0125, .066], [.009, .088], [0, .093]], 9, { wob: (b, y) => 1 + .05 * sin(b * 5 + y * 200) }))); } join(o, K); }
  if (t === 'jug') { strip(o, 'PUNCH', .0700, .075, .048, .66); const K = new Kit(9); K.tube('glassb', [[.056, .190, 0], [.092, .196, 0], [.106, .160, 0], [.104, .100, 0], [.088, .062, 0], [.066, .060, 0]], .0075, 8); join(o, K); }
  if (t === 'tin') { const K = new Kit(4); K.lathe('sweat', v.out.slice(3, 7).map(([r, y]) => [r + .0007, y]), 26, { uv: [0, 0, 3, 1.7] }); d.frost = join(o, K); d.frost.visible = false; }
  const top = v.inn.at(-1), lipR = v.out.at(-3)[0];
  const st = t === 'martini' || t === 'coupe'; return { d, obj: o, liq: d.liq, v, h: v.h, rin: top[0], r: max(...v.out.map((q) => q[0])), lip: V(-lipR, v.h, 0), grip: v.hold[1] + (st ? .02 : 0), gr: st ? .006 : t === 'bottle' ? .031 : lerp(v.inn[0][0], top[0], .5) + .004, clear };
}

// ---- tools -----------------------------------------------------------------------------------------------------------------
export function tool(k) {
  const K = new Kit(11);
  if (k === 'lid') { K.lathe('tin', [[.0440, 0], [.0446, .003], [.0365, .110], [.0340, .121], [.0300, .123], [0, .1215]], 26); K.lathe('tin', [[.0430, .001], [.0350, .110], [0, .1195]].reverse(), 20); }
  if (k === 'strainer') K.col(150, 150, 154, () => { K.lathe('chrome', [[0, .0012], [.034, .0012], [.0400, 0], [.0408, .0010], [.0400, .0022], [.034, .0030], [0, .0030]], 26); K.tube('chrome', Array.from({ length: 72 }, (_, i) => { const a = i / 71 * TAU * 1.0, q = i * 1.35; return [cos(a) * (.0405 + .0032 * cos(q)), -.0030 + .0032 * sin(q), sin(a) * (.0405 + .0032 * cos(q))]; }), .0007, 3, { open: true }); K.at(0, .002, .072, () => K.box('chrome', .017, .0022, .070, .0008)); for (const a of [2.4, -2.4]) K.at(sin(a) * .046, .0018, cos(a) * .046, { ry: a }, () => K.box('chrome', .010, .0020, .018, .0006)); K.col(30, 30, 32, () => { for (let i = 0; i < 14; i++) { const a = i * 2.399, r = .0062 * sqrt(i); K.at(cos(a) * r, .0032, sin(a) * r, () => K.lathe('blackm', [[.0019, .0002], [0, .0002]], 6)); } }); });
  if (k === 'spoon') K.col(160, 160, 164, () => { K.tube('chrome', Array.from({ length: 34 }, (_, i) => [.0011 * cos(i * 1.3), .020 + i * .0082, .0011 * sin(i * 1.3)]), .0015, 5); K.at(0, .010, 0, () => K.blob('chrome', .0095, .0140, .0032, { n: 7 })); K.at(0, .300, 0, () => K.blob('chrome', .0042, .0050, .0042, { n: 6 })); });
  if (k === 'scoop') { K.grid('tin', 16, 8, (u, v) => { const a = PI * (1 + u), r = .034 * (.86 + .14 * v), z = -.052 + v * .104; return [cos(a) * r, sin(a) * r * .86 + .030 + (v < .10 ? .010 * (1 - v * 10) : 0), z]; }, { us: .03 }); K.grid('tin', 16, 8, (u, v) => { const a = PI * (1 + u), r = .0330 * (.86 + .14 * v), z = -.052 + v * .104; return [cos(a) * r, sin(a) * r * .86 + .0306 + (v < .10 ? .010 * (1 - v * 10) : 0), z]; }, { us: .03, flip: true }); K.at(0, .017, .0525, { rx: PI / 2 }, () => K.lathe('tin', [[0, 0], [.028, 0], [.0322, .0012], [0, .0014]], 16)); K.tube('tin', [[0, .016, .052], [0, .024, .080], [0, .032, .118], [0, .033, .150]], (t) => .0072 + .0022 * sin(t * PI), 8); }
  if (k === 'lighter') { K.col(196, 40, 34, () => K.box('gloss', .024, .062, .012, .004)); K.at(0, .0365, 0, () => K.box('chrome', .022, .012, .011, .002)); K.at(-.006, .043, 0, { rx: PI / 2 }, () => K.lathe('steel', [[0, -.004], [.0052, -.004], [.0052, .004], [0, .004]], 10)); }
  if (k === 'rag') for (const f of [0, 1]) K.grid('matte', 16, 12, (u, v) => { const e = min(1, 4.2 * min(u, 1 - u, v * .8, (1 - v) * .8) + .15); return [(u - .5) * .150 * (1 + .10 * sin(v * 9)), (f ? .000 : .0045) + e * (.0110 + .0080 * sin(u * 13 + v * 6) + .0055 * sin(v * 17 + u * 4)), (v - .5) * .118 * (1 + .12 * sin(u * 7))]; }, { flip: !f, us: .02, col: (u, v) => (abs(v - .5) > .36 && abs(v - .5) < .42 ? [178, 44, 40] : [226 - 14 * sin(u * 20), 220 - 12 * sin(u * 20 + v * 9), 206]) });
  if (k === 'gun') { K.col(24, 24, 26, () => { K.lathe('gloss', [[0, -.052], [.0066, -.052], [.0086, -.030], [.0120, -.010], [.0165, .002], [.0170, .040], [.0120, .052], [0, .054]], 14); K.tube('rubber', [[0, .050, 0], [0, .074, .006], [0, .092, .024]], .0062, 8); }); K.lathe('chrome', [[.0072, -.056], [.0078, -.054], [.0078, -.046], [.0070, -.044]], 12); K.col(196, 210, 224, () => K.at(0, .024, .0162, () => K.box('gloss', .013, .020, .004, .001))); }
  if (k === 'lime') { K.lathe('wet', [[0, -.0165], [.011, -.0145], [.0192, -.006], [.0216, .0024], [.0206, .0034], [.0194, .0034], [0, .0034]], 24, { col: (i, a) => (i < 4 ? [72 + 8 * sin(a * 9), 128, 40] : i === 4 ? [214, 226, 170] : abs(sin(a * 4.5)) < .15 ? [240, 244, 214] : [176, 204, 96]) }); }
  const o = K.done(); return { obj: o };
}

// ---- small things that fall ---------------------------------------------------------------------------------------------------
const mint = (K, x, y, z, n = 6) => { for (let i = 0; i < n; i++) { const a = i * 2.4, t = i / n; K.at(x, y + t * .018, z, { ry: a, rx: -.35 - t * .55 }, () => K.col(64 + t * 30, 128 + t * 26, 52, () => K.grid('leaf', 4, 4, (u, v) => { const w = sin(PI * min(1, v * 1.04)) ** .8 * .0125 * (1 - t * .35); return [(u - .5) * 2 * w, .004 * sin(v * 3) - abs(u - .5) * .006, v * .034 * (1 - t * .3)]; }, { us: .03 }))); } };
const stick = (K, L) => K.col(200, 164, 108, () => K.tube('rough', [[-L / 2, 0, 0], [L / 2, 0, 0]], .0011, 4));
const olive = (K, x, k = 1) => K.col(118, 131, 52, () => K.at(x, 0, 0, { rz: PI / 2 }, () => { K.blob('smooth', .0088 * k, .0118 * k, .0088 * k, { n: 8 }); if (k === 1) K.col(196, 44, 30, () => K.at(0, .0108, 0, () => K.blob('smooth', .0034, .0022, .0034, { n: 5 }))); }));
/** type -> { make, r (size for bumping into things), n (name) } */
export const BIT = {
  cube: { r: .0125, n: 'an ice cube', make: (K) => K.cube(.0225) },
  shard: { r: .0075, n: 'broken glass', make: (K) => K.cube(.0165) },
  olive: { r: .012, n: 'olives on a pick', make: (K) => { stick(K, .092); for (const x of [-.026, -.003, .020]) olive(K, x); } },
  bigolive: { r: .014, n: 'a big olive', make: (K) => { stick(K, .088); olive(K, 0, 1.42); K.col(70, 80, 30, () => K.at(.0168, 0, 0, () => K.blob('matte', .0014, .0048, .0048, { n: 5 }))); } },
  stuffed: { r: .014, n: 'a stuffed olive', make: (K) => { stick(K, .088); olive(K, 0, 1.42); K.col(250, 246, 236, () => { K.at(.0178, 0, 0, () => K.blob('crumb', .0066, .0070, .0068, { n: 7, bump: (d) => 1 + .14 * sin(d[1] * 14) * sin(d[2] * 11) })); K.at(.010, .0085, .004, () => K.blob('crumb', .0044, .0022, .0036, { n: 5 })); }); } },
  twist: { r: .012, n: 'a lemon twist', make: (K) => K.col(242, 204, 66, () => K.grid('petal', 28, 2, (u, v) => { const a = u * 2.3 * TAU, w = (v - .5) * .010; return [cos(a) * .0078, (u - .5) * .050 + sin(a) * .002, sin(a) * .0078 + w * cos(a)]; }, { col: (u, v) => (v < .75 ? [244, 206, 60] : [250, 240, 200]) })) },
  chip: { r: .017, n: 'a dried pear slice', make: (K) => { for (const f of [0, 1]) K.grid('rough', 20, 6, (u, v) => { const a = u * TAU, r = (.028 + .008 * cos(a) - .003 * cos(3 * a)) * v; return [cos(a) * r * .82, .0026 * sin(a * 3 + v * 4) * v + .003 * v * v - f * .0012, sin(a) * r]; }, { flip: !!f, us: .03, col: (u, v) => (f ? [196, 146, 88] : v > .90 ? [150, 84, 40] : v < .20 ? [168, 110, 60] : [226 - v * 24, 182 - v * 30, 118 - v * 20]) }); } },
  rosemary: { r: .010, n: 'rosemary', make: (K) => { K.at(0, -.045, 0, () => { K.col(96, 92, 62, () => K.tube('rough', [[0, 0, 0], [0, .035, .002], [.002, .085, 0]], .0011, 4)); for (let i = 0; i < 36; i++) { const h = .012 + i / 36 * .072, a = i * 2.39; K.col(70 + i, 104 + i * .8, 66, () => K.tube('leaf', [[0, h, 0], [cos(a) * .0125, h + .015, sin(a) * .0125]], (t) => .0010 * (1 - t * .7), 3)); } }); } },
  bean: { r: .0055, n: 'a coffee bean', make: (K) => K.col(66, 38, 24, () => K.blob('smooth', .0058, .0026, .0038, { n: 6, bump: (q) => 1 - .22 * Math.exp(-(q[2] * q[2]) / .02) * (q[1] > 0 ? 1 : 0) })) },
  shell: { r: .017, n: 'a soaked lime shell', make: (K) => { K.lathe('leaf', [[0, -.004], [.012, -.002], [.0165, .005], [.0158, .0085], [.0125, .0075], [.004, .003], [0, .0026]], 20, { us: .02, col: (i) => (i < 4 ? [96, 142, 44] : [206, 214, 140]) }); mint(K, -.020, -.002, .006, 6); } },
  straw: { r: .006, n: 'a straw', make: (K) => K.at(0, -.105, 0, () => K.lathe('gloss', Array.from({ length: 14 }, (_, i) => [.0031, .21 * i / 13]), 8, { col: (i) => (i & 1 ? [246, 240, 226] : [206, 40, 36]) })) },
  wafer: { r: .008, n: 'a wafer straw', make: (K) => K.at(0, -.0425, 0, () => K.lathe('bun', [...Array.from({ length: 14 }, (_, i) => [.0056, .085 * i / 13]), [.0042, .085], [.0040, .070]], 11, { col: (i, a, p) => ((((p[1] * 52 + a / TAU) % 1) + 1) % 1 < .5 ? [214, 168, 104] : [92, 54, 30]) })) },
  ribbon: { r: .014, n: 'a rhubarb ribbon', make: (K) => K.grid('petal', 36, 2, (u, v) => { const a = u * 5.2; return [-.036 + u * .072, .012 * sin(a * 1.6), (v - .5) * .011 + .006 * sin(a)]; }, { col: (u, v) => (v < .3 ? [206, 60, 74] : [240, 150, 130]) }) },
  cap: { r: .008, n: 'a bottle cap', make: (K) => K.col(206, 164, 72, () => K.lathe('foil', [[.0162, -.004], [.0166, -.0025], [.0150, .0025], [.0135, .0035], [0, .0036]], 20, { wob: (a, y) => (y < -.001 ? 1 + .045 * cos(a * 21) : 1) })) },
  half: { r: .018, n: 'a squeezed lime', make: (K) => K.lathe('wet', [[0, -.009], [.012, -.008], [.0205, -.002], [.0220, .0016], [.0200, .0024], [0, .0006]], 18, { col: (i, a) => (i < 4 ? [82, 134, 48] : [196, 210, 140]) }) },
};
export function bit(t) { const K = new Kit(t.length * 5 + 3); BIT[t].make(K); const o = K.done(); return o; }

// ---- the salted rim ---------------------------------------------------------------------------------------------------------------
export function rim(v) {
  const r = v.out.at(-2)[0], h = v.h, dy = .010, K = new Kit(3); K.lathe('salt', [[r + .0004, h - dy], [r + .0024, h - dy * .5], [r + .0026, h + .0010], [r - .0010, h + .0026], [r - .0034, h + .0004], [r - .0030, h - dy * .35]], 64, { us: .012, col: (i, a) => { const q = .72 + .5 * abs(sin(a * 41 + i * 7) * sin(a * 23 + i)); return [206, 92, 178].map((x) => min(255, x * q)); }, wob: (a, y, i) => 1 + .014 * sin(a * 57 + i * 3) * sin(a * 31 + i) }); return K;
}
/** a real flame: two crossed sheets of moving fire that only add light */
let FM = null; export function flame() {
  FM ||= new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uT: W.U.uT, uPsx: W.U.uPsx, uEx: { value: 1 } }, vertexShader: 'varying vec2 u; varying float s; void main(){ u=uv; vec4 w=modelMatrix*vec4(position,1.); s=fract(modelMatrix[3].x*7.3+modelMatrix[3].z*5.1)*9.; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'precision highp float; varying vec2 u; varying float s; uniform float uT,uPsx,uEx; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y); } void main(){ vec2 p=u; if(uPsx>.5) p=(floor(u*vec2(14.,22.))+.5)/vec2(14.,22.); float t=uT+s,y=p.y; float x=(p.x-.5)*2.; x+=(n(vec2(y*2.6-t*2.7,s))-.5)*1.1*y+(n(vec2(y*6.-t*5.,s+4.))-.5)*.45*y; float w=.62*pow(1.-y,.62)*smoothstep(-.06,.16,y)+.02; float d=abs(x)/w; float a=smoothstep(1.,.25,d)*smoothstep(1.,.62,y+.25*n(vec2(x*3.,y*3.-t*4.))); float core=smoothstep(.62,.0,d)*smoothstep(.72,.12,y); vec3 c=mix(vec3(1.,.26,.03),vec3(1.,.72,.26),core)*a*1.5+vec3(1.,.86,.55)*core*a*1.4; c+=vec3(.05,.16,.85)*smoothstep(1.15,.55,d)*smoothstep(.24,.02,y)*.9; gl_FragColor=vec4(c*uEx,0.); }' });
  const g = new THREE.Group(); for (const a of [0, PI / 2]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.044, .074).translate(0, .035, 0), FM); m.rotation.y = a; m.renderOrder = 9; g.add(m); } g.userData.relight = () => { }; g.userData.ex = FM.uniforms.uEx; return g;
}

// ---- what stays put -------------------------------------------------------------------------------------------------------------------
/** where the things you take live, in station space */
export const AT = {
  mat: { x0: -.30, x1: .74, z0: -1.000, z1: -.800 },
  rack: { x: .205, z: -.645, step: .099 },
  tray: { x: 1.00, z: -.875, cw: .079, cd: .080 },
  salt: [-.49, BAR, -.900], jug: [-.700, BAR, -.905], jar: [-.895, BAR, -.900], caddy: [-1.055, BAR, -.880],
  rinser: [.195, LEDGE, -.470], lid: [.320, LEDGE, -.470], strainer: [.425, LEDGE, -.478], jigger: [.525, LEDGE, -.470], spoon: [.600, LEDGE, -.470], lighter: [.680, LEDGE, -.462], board: [.865, LEDGE, -.480], opener: [1.090, LEDGE + .004, -.405], rag: [1.235, LEDGE, -.480], gun: [1.440, LEDGE, -.520],
  tin: [-.165, BAR, -.905], mixing: [-.010, BAR, -.905], round: [1.235, BAR, -1.055],
};
export const TRAY = ['olive', 'bigolive', 'cheese', 'twist', 'chip', 'rosemary', 'bean', 'shell'];
export const traySpot = (i) => { const T = AT.tray; return [T.x + ((i % 4) - 1.5) * T.cw, BAR + .046, T.z + (i < 4 ? .5 : -.5) * T.cd]; };
export const RACK = ['gin', 'vodka', 'rye', 'tequila', 'rum', 'vermouth', 'lime', 'syrup', 'coffee', 'cream', 'pear', 'berry'];
/** the clean glasses on the steel to your left: type, x, z */
export const SHELF = [['pint', -1.205, -.630], ['soda', -1.075, -.630], ['tumbler', -.945, -.630], ['martini', -.800, -.625], ['coupe', -.650, -.625], ['rocks', -1.150, -.470], ['shot', -.985, -.460]];
export function fixed() {
  const M = AT.mat, out = []; let K = new Kit(21); const r = (a, b) => K.R(a, b), part = (x, y, z, seed) => { out.push(W.lit(K.done(), 0, [x, y, z])); K = new Kit(seed); };
  // the rubber mat you work on, with its nubs worn smooth where the tins stand
  K.col(58, 55, 53, () => K.at((M.x0 + M.x1) / 2, BAR + .0035, (M.z0 + M.z1) / 2, () => K.box('matte', M.x1 - M.x0, .007, M.z1 - M.z0, .003))); for (const [w, d, x, z] of [[M.x1 - M.x0, .006, 0, M.z0 + .003], [M.x1 - M.x0, .006, 0, M.z1 - .003]]) K.col(66, 63, 60, () => K.at((M.x0 + M.x1) / 2, BAR + .0085, z, () => K.box('matte', w, .006, d, .002)));
  K.col(84, 80, 76, () => { for (let i = 0; i < 34; i++) for (let j = 0; j < 6; j++) if ((i * 7 + j * 3) % 11) K.at(M.x0 + .022 + i * (M.x1 - M.x0 - .044) / 33, BAR + .0072, M.z0 + .022 + j * (M.z1 - M.z0 - .044) / 5, () => K.lathe('salt', [[.0080, 0], [0, .0034]], 5)); }); part(.22, 1.20, -.90, 22);
  // speed rail: a steel trough bolted to the riser
  { const n = RACK.length, x0 = AT.rack.x - .060, x1 = AT.rack.x + (n - 1) * AT.rack.step + .060, xm = (x0 + x1) / 2, w = x1 - x0, z = AT.rack.z; K.at(xm, LEDGE + .003, z, () => K.box('steel', w, .004, .108, .001)); K.at(xm, LEDGE + .026, z + .054, () => K.box('steel', w, .046, .003, .001)); K.at(xm, LEDGE + .051, z + .056, { rz: PI / 2 }, () => K.tube('chrome', [[0, -w / 2, 0], [0, w / 2, 0]], .0042, 8)); for (const x of [x0, x1]) K.at(x, LEDGE + .026, z, () => K.box('steel', .003, .046, .108, .001)); K.at(xm, LEDGE + .080, z - .054, () => K.box('steel', w, .150, .002, .0008)); for (let i = 0; i < 7; i++) K.at(x0 + .05 + i * (w - .1) / 6, LEDGE + .130, z - .0525, { rx: PI / 2 }, () => K.lathe('chrome', [[.005, 0], [.0044, .002], [0, .0024]], 8)); }
  part(.75, 1.02, -.58, 23);
  // garnish tray: black, chipped, wet
  { const T = AT.tray, W_ = T.cw * 4, D = T.cd * 2; const wall = (x, z, w, d) => K.col(52, 50, 50, () => K.at(T.x + x, BAR + .020, T.z + z, () => K.box('gloss', w, .040, d, .0015))); K.col(48, 46, 46, () => K.at(T.x, BAR + .003, T.z, () => K.box('gloss', W_ + .008, .006, D + .008, .002))); for (let i = 0; i <= 4; i++) wall((i - 2) * T.cw, 0, .0036, D + .006); for (const j of [-1, 0, 1]) wall(0, j * T.cd, W_ + .006, .0036);
    const heap = (i, n, f, ry = 1) => { const [x, y, z] = traySpot(i); for (let k = 0; k < n; k++) { const a = k * 2.4 + i, q = .025 * sqrt((k % 9 + .4) / 9); K.at(x + cos(a) * q, BAR + .012 + (k / n) * .026, z + sin(a) * q, { ry: r(0, 6), rx: ry * r(-.5, .5), rz: ry * r(-.4, .4) }, f); } };
    const ol = (k) => K.col(118, 131, 52, () => { K.at(0, 0, 0, { rz: PI / 2 }, () => K.blob('smooth', .0088 * k, .0118 * k, .0088 * k, { n: 5 })); K.col(k === 1 ? 196 : 70, k === 1 ? 44 : 80, 30, () => K.at(.0106 * k, 0, 0, () => K.blob('smooth', .0022, .0032, .0032, { n: 3 }))); }); heap(0, 9, () => ol(1)); heap(1, 7, () => ol(1.36)); heap(3, 9, () => K.col(242, 204, 66, () => K.grid('petal', 12, 1, (u, v) => { const a = u * 1.2 * TAU; return [cos(a) * .012, (u - .5) * .026, sin(a) * .012 + (v - .5) * .010]; }, { col: (u, v) => (v ? [250, 238, 190] : [244, 204, 58]) }))); heap(4, 8, () => K.at(0, .002, 0, () => K.grid('rough', 14, 3, (u, v) => { const a = u * TAU, q = (.027 + .007 * cos(a)) * v; return [cos(a) * q * .82, .004 * v * sin(a * 3), sin(a) * q]; }, { flip: true, us: .03, col: (u, v) => (v > .9 ? [150, 84, 40] : [224, 178, 112]) })), .5);
    heap(5, 6, () => K.at(0, 0, 0, { rz: PI / 2 }, () => { for (let k = 0; k < 15; k++) { const h = -.030 + k * .0044, a = k * 2.39; K.col(66 + k * 2, 104 + k * 2, 62, () => K.tube('leaf', [[0, h, 0], [cos(a) * .011, h + .012, sin(a) * .011]], .0011, 3, { open: true })); } })); heap(6, 30, () => K.col(66, 38, 24, () => K.blob('smooth', .0058, .0028, .0040, { n: 3 }))); heap(7, 6, () => K.lathe('leaf', [[0, -.004], [.012, -.002], [.0165, .005], [.0125, .0075], [0, .0026]], 12, { us: .02, col: (i) => (i < 3 ? [96, 142, 44] : [206, 214, 140]) }));
    { const [x, , z] = traySpot(2); K.at(x, BAR + .006, z, () => { K.lathe('china', [[0, .001], [.026, .001], [.0325, .006], [.0335, .032], [.0318, .034], [.0300, .032]], 22); K.col(250, 246, 234, () => K.lathe('crumb', [[.0305, .020], [.020, .0275], [.010, .024], [0, .029]], 20, { us: .02, wob: (a, y) => 1 + .06 * sin(a * 3 + y * 300) })); }); } }
  part(1.0, 1.20, -.88, 24);
  // blueberry salt on a saucer
  { const [x, y, z] = AT.salt; K.at(x, y, z, () => { K.lathe('china', [[0, .001], [.045, .001], [.066, .010], [.0675, .012], [.0650, .0125], [.045, .005], [0, .005]], 34); K.lathe('salt', [[.052, .0072], [.044, .0098], [.030, .0090], [.012, .0105], [0, .0095]], 34, { us: .014, wob: (a, i) => 1 + .06 * sin(a * 5 + i * 9), col: (i, a) => { const q = .7 + .4 * abs(sin(a * 37 + i * 5) * sin(a * 19)); return [200 * q, 88 * q, 172 * q]; } }); }); }
  // straws and wafers in a tin can
  { const [x, y, z] = AT.caddy; K.at(x, y, z, () => { K.lathe('ribbed', [[0, .001], [.036, .001], [.0375, .003], [.0375, .100], [.0382, .101], [.0365, .1015], [.0360, .010], [0, .010]], 24, { wob: (a, h) => 1 + (h > .02 && h < .085 ? .008 * sin(h * 700) : 0) }); for (let i = 0; i < 11; i++) { const a = i * 2.4, q = .022 * sqrt((i + 1) / 11), w = i % 3 === 2; K.at(cos(a) * q, .012, sin(a) * q, { rx: sin(a) * .16, rz: -cos(a) * .16 }, () => K.lathe(w ? 'bun' : 'gloss', Array.from({ length: 12 }, (_, k) => [w ? .0056 : .0031, (w ? .125 : .20) * k / 11]), 7, { col: (k, b) => (w ? (((k * .5 + b / TAU) % 1) < .5 ? [214, 168, 104] : [92, 54, 30]) : k & 1 ? [246, 240, 226] : [206, 40, 36]) })); } }); }
  part(-.75, 1.20, -.90, 25);
  // rinser: press a glass on it and it hoses the inside
  { const [x, y, z] = AT.rinser; K.at(x, y, z, () => { K.lathe('steel', [[.062, .003], [.064, .001], [.060, .0045], [.055, .002], [0, .0005]], 30); for (let i = 0; i < 6; i++) K.at(0, .004, 0, { ry: i * PI / 3 }, () => K.at(0, 0, .024, () => K.box('chrome', .0035, .0040, .046, .001))); K.lathe('chrome', [[.010, .004], [.009, .010], [.003, .013], [0, .013]], 14); }); }
  // cutting board with limes and a stick of rhubarb
  { const [x, y, z] = AT.board; K.at(x, y + .008, z, () => K.box('oak', .262, .015, .150, .004, { us: .5 })); K.at(x - .078, y + .018, z - .038, { ry: .3 }, () => { for (let i = 0; i < 3; i++) K.at(i * .026 - .03, .001, (i % 2) * .024, { ry: i, rx: .1 }, () => K.lathe('wet', [[0, -.002], [.016, -.001], [.0205, .009], [.0190, .0125], [0, .0125]], 14, { col: (k, a) => (k < 3 ? [74, 128, 42] : abs(sin(a * 4)) < .2 ? [236, 242, 208] : [176, 204, 96]) })); }); }
  // the opener, bolted to the edge of the steel
  { const [x, y, z] = AT.opener; K.at(x, y, z, () => { K.at(0, .001, 0, () => K.box('steel', .046, .004, .046, .001)); K.at(0, .022, -.012, () => K.box('steel', .040, .040, .005, .002)); K.at(0, .042, .002, () => K.lathe('chrome', [[.0165, -.002], [.0215, -.002], [.0215, .003], [.0165, .003], [.0165, -.002]], 20, { arc: [0, PI] })); K.at(0, .043, -.009, () => K.box('chrome', .012, .005, .010, .001)); for (const q of [-.015, .015]) K.at(q, .003, .014, () => K.lathe('chrome', [[.0040, 0], [.0030, .0022], [0, .0024]], 8)); }); }
  // holster for the water gun
  { const [x, y, z] = AT.gun; K.at(x, y, z, () => { K.lathe('steel', [[0, .002], [.030, .002], [.034, .004], [.036, .022], [.034, .024], [.031, .022], [.029, .007], [0, .006]], 22); }); }
  part(.85, .98, -.47, 26);
  // waiter's tray for the tables
  { const [x, y, z] = AT.round; K.at(x, y, z, () => { K.col(120, 74, 52, () => K.lathe('gloss', [[0, .002], [.150, .002], [.158, .004], [.162, .016], [.1605, .0170], [.157, .0155], [.153, .007], [0, .0065]], 44)); K.col(150, 108, 74, () => K.lathe('cork', [[.150, .0072], [0, .0074]], 40, { us: .03 })); }); }
  part(1.235, 1.20, -1.05, 27); return out;
}
/** the glasses waiting on the steel. light ones: they only have to look right from here */
export function shelf() {
  for (const n in NEW) VESSELS[n] ||= NEW[n]; const K = new Kit(5); const rim_ = (v) => K.lathe('glassy', Array.from({ length: 5 }, (_, i) => [v.out.at(-2)[0] - .0004 + .0011 * cos(i / 4 * TAU), v.h - .0008 + .0011 * sin(i / 4 * TAU)]), 20);
  K.at(-.925, LEDGE + .0012, -.548, () => K.box('rubber', .700, .0024, .300, .001));
  for (const [t, x, z] of SHELF) { const v = VESSELS[t], one = (a, b, c) => K.at(x + a, LEDGE + .0025 + b, z + c, () => { if (t === 'tumbler') { K.col(172, 20, 24, () => K.lathe('gloss', v.out, 18)); K.col(140, 14, 18, () => K.lathe('gloss', [...v.inn].reverse(), 16)); return; } K.lathe('glassy', v.out, 16); rim_(v); }); if (t === 'pint') { one(0, 0, 0); one(.002, .034, 0); one(-.001, .068, .001); } else if (t === 'tumbler') { one(0, 0, 0); one(.001, .024, 0); one(-.001, .048, 0); one(0, .072, .001); } else if (t === 'shot') { one(0, 0, 0); one(.052, 0, .004); one(.024, 0, -.046); one(.076, 0, -.040); one(.104, 0, .002); } else if (t === 'rocks') { one(0, 0, 0); one(.088, 0, .004); } else one(0, 0, 0); }
  return W.lit(K.done(), 0, [-.925, 1.02, -.55]);
}
export const stalk = () => { const K = new Kit(6); K.lathe('wet', Array.from({ length: 12 }, (_, i) => [i === 0 || i === 11 ? .002 : .0092 + .0010 * sin(i), .205 * i / 11 - .1025]), 10, { wob: (a) => 1 + .10 * cos(a * 6) - (sin(a) < -.3 ? .3 : 0), col: (i, a) => (i > 8 ? [150 + i * 5, 176, 90] : [198 + 18 * cos(a * 6), 52 + i * 5, 70]) }); return K.done(); };
export const peeler = () => { const K = new Kit(6); K.at(0, 0, 0, () => K.box('chrome', .034, .002, .012, .0008)); K.tube('chrome', [[-.017, 0, 0], [-.017, .014, .004], [0, .024, .012], [.017, .014, .004], [.017, 0, 0]], .0020, 6); K.col(30, 30, 32, () => K.tube('gloss', [[0, .024, .012], [0, .034, .040], [0, .040, .085]], .0062, 8)); return K.done(); };
/** a paper coaster with its ring stains */
export const coaster = () => { const K = new Kit(7); K.col(250, 246, 236, () => K.lathe('matte', [[.0465, 0], [.0475, .0010], [.0465, .0022], [0, .0022]], 30)); const [a, b, c, d] = (W.D.rects.cards || W.D.rects.signs).coaster; K.push('card', Array.from({ length: 26 }, (_, i) => (i ? [cos(i / 24 * TAU) * .0440, .0025, sin(i / 24 * TAU) * .0440] : [0, .0025, 0])), Array.from({ length: 26 }, () => [0, 1, 0]), Array.from({ length: 26 }, (_, i) => { const u = i ? .5 + .47 * cos(i / 24 * TAU) : .5, v = i ? .5 - .47 * sin(i / 24 * TAU) : .5; return [a + (c - a) * u, b + (d - b) * v]; }), Array.from({ length: 24 }, (_, i) => [0, i + 2, i + 1]).flat()); return K.done(); };
/** the ring that says here */
export const halo = () => { const m = new THREE.Mesh(new THREE.RingGeometry(.84, 1.0, 44).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(.95, .62, .16), transparent: true, depthWrite: false })); m.renderOrder = 2; m.visible = false; return m; };
export const shadow = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.6, 'rgba(0,0,0,.26)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, color: 0 })); m.renderOrder = 1; return m; };
/** hide the parts of the room that fall inside boxes of station space, and hand back the way to undo it */
export function cut(root, boxes) {
  const v = V(), undo = []; W.root.traverse((m) => { const g = m.geometry, ix = g?.index; if (!m.isMesh || !ix) return; m.updateMatrixWorld(true); const M = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(m.matrixWorld), p = g.attributes.position, hit = []; const names = Array.isArray(m.material) ? m.material.map((q) => q.name) : [m.material.name]; for (const [x0, x1, y0, y1, z0, z1, only] of boxes) { const rng = only && Array.isArray(m.material) ? g.groups.filter((q) => only.includes(names[q.materialIndex])).map((q) => [q.start, q.start + q.count]) : only && !only.includes(names[0]) ? [] : [[0, ix.count]]; for (const [s, e] of rng) for (let i = s; i < e; i += 3) { let ok = true; for (let k = 0; k < 3 && ok; k++) { v.fromBufferAttribute(p, ix.getX(i + k)).applyMatrix4(M); ok = v.x > x0 && v.x < x1 && v.y > y0 && v.y < y1 && v.z > z0 && v.z < z1; } if (ok) hit.push(i, ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); } } if (hit.length) undo.push({ ix, hit }); });
  return { on() { for (const { ix, hit } of undo) { for (let i = 0; i < hit.length; i += 4) { const a = hit[i + 1]; ix.setX(hit[i], a); ix.setX(hit[i] + 1, a); ix.setX(hit[i] + 2, a); } ix.needsUpdate = true; } }, off() { for (const { ix, hit } of undo) { for (let i = 0; i < hit.length; i += 4) { ix.setX(hit[i], hit[i + 1]); ix.setX(hit[i] + 1, hit[i + 2]); ix.setX(hit[i] + 2, hit[i + 3]); } ix.needsUpdate = true; } }, n: undo.reduce((a, u) => a + u.hit.length / 4, 0) };
}

/** saw a rectangular hole [x0, x1, y0, y1] in the flat wall of the room at depth z, keeping its texture and baked light */
export function saw(root, z, hole) {
  const v = V(), P = [V(), V(), V()], done = []; W.root.traverse((m) => {
    const g = m.geometry, ix = g?.index; if (!m.isMesh || !ix || !Array.isArray(m.material)) return; m.updateMatrixWorld(true); const M = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(m.matrixWorld), pos = g.attributes.position; for (const gr of g.groups) for (let i = gr.start; i < gr.start + gr.count; i += 3) {
      let ok = true; for (let k = 0; k < 3; k++) { P[k].fromBufferAttribute(pos, ix.getX(i + k)).applyMatrix4(M); if (abs(P[k].z - z) > .006) ok = false; } if (!ok) continue; if (max(P[0].x, P[1].x, P[2].x) < hole[0] || min(P[0].x, P[1].x, P[2].x) > hole[1] || max(P[0].y, P[1].y, P[2].y) < hole[2] || min(P[0].y, P[1].y, P[2].y) > hole[3]) continue; if (abs((P[1].x - P[0].x) * (P[2].y - P[0].y) - (P[2].x - P[0].x) * (P[1].y - P[0].y)) < .02) continue; done.push({ m, ix, i, mat: m.material[gr.materialIndex], v: [0, 1, 2].map((k) => ix.getX(i + k)), p: P.map((q) => [q.x, q.y]) });
    }
  }); const meshes = [];
  for (const d of done) {
    const at = d.m.geometry.attributes, names = Object.keys(at), get = (n, j) => Array.from({ length: at[n].itemSize }, (_, c) => at[n].getComponent(j, c)), verts = d.v.map((j, k) => ({ x: d.p[k][0], y: d.p[k][1], a: Object.fromEntries(names.map((n) => [n, get(n, j)])) })), mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), a: Object.fromEntries(names.map((n) => [n, a.a[n].map((q, c) => lerp(q, b.a[n][c], t))])) }), clip = (L, f) => { const o = []; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], fa = f(a), fb = f(b); if (fa >= 0) o.push(a); if (fa * fb < 0) o.push(mix(a, b, fa / (fa - fb))); } return o; };
    const [x0, x1, y0, y1] = hole, polys = [clip(verts, (q) => x0 - q.x), clip(verts, (q) => q.x - x1), clip(clip(clip(verts, (q) => q.x - x0), (q) => x1 - q.x), (q) => y0 - q.y), clip(clip(clip(verts, (q) => q.x - x0), (q) => x1 - q.x), (q) => q.y - y1)].filter((L) => L.length > 2), all = [], idx = []; for (const L of polys) { const b = all.length; all.push(...L); for (let i = 1; i < L.length - 1; i++) idx.push(b, b + i, b + i + 1); }
    const ge = new THREE.BufferGeometry(); for (const n of names) ge.setAttribute(n, new THREE.BufferAttribute(new Float32Array(all.flatMap((q) => q.a[n])), at[n].itemSize)); ge.setIndex(idx); const me = new THREE.Mesh(ge, d.mat); me.onBeforeRender = d.m.onBeforeRender; me.matrixAutoUpdate = false; me.matrix.copy(d.m.matrix); me.frustumCulled = false; me.visible = false; d.m.parent.add(me); me.updateMatrixWorld(true); meshes.push(me);
  }
  return { n: done.length, on() { for (const d of done) { const a = d.v[0]; for (let k = 0; k < 3; k++) d.ix.setX(d.i + k, a); d.ix.needsUpdate = true; } for (const m of meshes) m.visible = true; }, off() { for (const d of done) { for (let k = 0; k < 3; k++) d.ix.setX(d.i + k, d.v[k]); d.ix.needsUpdate = true; } for (const m of meshes) m.visible = false; } };
}
/** a cold light that does not come from the room */
export function cold(o, k) { const f = [[.55, .62, .70], [.55, .62, .70], [.42, .48, .56], [1.25, 1.40, 1.55], [.30, .34, .40], [.80, .90, 1.02]]; o.userData.relight = () => { const a = o.userData.amb; for (let i = 0; i < 6; i++) a[i].set(f[i][0] * k(), f[i][1] * k(), f[i][2] * k()); }; o.userData.relight(); return o; }
/** a High Wife for the back of the fridge, light on triangles */
export function wife() { const K = new Kit(4), v = VESSELS.bottle, d = DRINKS.highwife; K.col(...d.c, () => K.lathe('wet', [[0, .008], ...v.inn.slice(1, 6), [0, .186]], 12)); K.col(252, 250, 240, () => K.lathe('glassb', v.out.filter((_, i) => i !== 1 && i !== 3 && i !== 10), 14)); K.lathe('sign', [[.0311, .036], [.0311, .106]], 12, { arc: [PI / 2 - 1.32, PI / 2 + 1.32], uv: W.D.rects.signs.highwife }); K.col(206, 164, 72, () => K.lathe('foil', [[.0137, .188], [.0137, .206], [.0150, .213], [.0150, .2235], [.0166, .2250], [.0140, .2338], [0, .2340]], 12)); return K.done(); }
/** a shirt sleeve from the wrist to somewhere out of the picture. it bends, it does not tear */
const sm_ = (k) => { k = min(1, max(0, k)); return k * k * (3 - 2 * k); };
export class Sleeve {
  constructor(root, seed, material) {
    const NR = this.nr = 22, NS = this.ns = 14, n = (NR + 1) * (NS + 1), g = this.g = new THREE.BufferGeometry(); this.P = new Float32Array(n * 3); this.N = new Float32Array(n * 3); const uv = new Float32Array(n * 2), C = new Uint8Array(n * 4), I = []; let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; this.w = new Float32Array(n); const ph = [r() * 6, r() * 6, r() * 6, r() * 6];
    for (let i = 0; i <= NR; i++) for (let j = 0; j <= NS; j++) { const k = i * (NS + 1) + j, a = (j % NS) / NS * TAU, t = i / NR, fold = sin(t * 26 + 1.8 * sin(a + ph[0]) + ph[1]) * .55 + sin(t * 47 + 2.6 * sin(a * 2 + ph[2]) + ph[3]) * .3 + sin(a * 3 + t * 9) * .2; this.w[k] = i < 5 ? fold * .10 : fold * (.5 + .5 * sin(t * 5)) ; uv[k * 2] = j / NS + seed * .13; uv[k * 2 + 1] = t * 2.3; const sh = i === 0 ? 90 : i === 4 ? 162 : 196 + this.w[k] * 22; C[k * 4] = C[k * 4 + 1] = C[k * 4 + 2] = min(255, sh); C[k * 4 + 3] = 255; }
    for (let i = 0; i < NR; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + NS + 1; I.push(a, b, b + 1, a, b + 1, a + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.N, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('col', new THREE.BufferAttribute(C, 4, true)); g.setIndex(I); const o = this.o = new THREE.Mesh(g, material); o.frustumCulled = false; o.visible = false; root.add(o); this.a = V(); this.b = V(); this.c = V(); this.d = V(); this.p = V(); this.t = V(); this.u = V(); this.v = V();
  }
  /** w = wrist, f = which way the forearm runs back from it, e = the far end */
  set(w, f, e, k = 1) {
    const { a, b, c, d, p, t, u, v, P, N, nr: NR, ns: NS } = this, L = w.distanceTo(e); a.copy(w).addScaledVector(f, .012); b.copy(w).addScaledVector(f, min(.24, L * .4)); d.copy(e); c.copy(b).lerp(e, .55); c.y += .035; u.set(1, 0, 0);
    for (let i = 0; i <= NR; i++) { const x = (i / NR) ** 1.25, y = 1 - x, A = y * y * y, B = 3 * y * y * x, C_ = 3 * y * x * x, D_2 = x * x * x; p.set(0, 0, 0).addScaledVector(a, A).addScaledVector(b, B).addScaledVector(c, C_).addScaledVector(d, D_2); if (i > 0 && p.x > -1.6 && !this.free) { const m = w.z < -.68 ? (p.z < -.70 ? BAR + .062 : p.z < -.30 ? lerp(BAR + .062, .90, (p.z + .70) / .40) : 0) : p.z < -.26 ? lerp(LEDGE + .050, .78, sm_((p.z + .50) / .24)) : 0; if (p.y < m) p.y = lerp(p.y, m, min(1, i / 3)); } t.set(0, 0, 0).addScaledVector(a, -3 * y * y).addScaledVector(b, 3 * y * y - 6 * y * x).addScaledVector(c, 6 * y * x - 3 * x * x).addScaledVector(d, 3 * x * x).normalize(); u.addScaledVector(t, -u.dot(t)).normalize(); v.crossVectors(t, u); const R = (i === 0 ? .0350 : i < 5 ? .0398 : lerp(.0385, .054, sqrt(x))) * k, q = i < 5 ? .0014 : .0062; for (let j = 0; j <= NS; j++) { const n = i * (NS + 1) + j, g = (j % NS) / NS * TAU, co = cos(g), si = sin(g), r = R + this.w[n] * q * k; P[n * 3] = p.x + (u.x * co + v.x * si) * r; P[n * 3 + 1] = p.y + (u.y * co + v.y * si) * r; P[n * 3 + 2] = p.z + (u.z * co + v.z * si) * r; } }
    for (let i = 0; i <= NR; i++) for (let j = 0; j <= NS; j++) { const n = i * (NS + 1) + j, j0 = (j + NS - 1) % NS, j1 = (j + 1) % NS, A = max(0, i - 1) * (NS + 1) + (j % NS), B = min(NR, i + 1) * (NS + 1) + (j % NS), C_ = i * (NS + 1) + j0, E = i * (NS + 1) + j1, x1 = P[B * 3] - P[A * 3], y1 = P[B * 3 + 1] - P[A * 3 + 1], z1 = P[B * 3 + 2] - P[A * 3 + 2], x2 = P[E * 3] - P[C_ * 3], y2 = P[E * 3 + 1] - P[C_ * 3 + 1], z2 = P[E * 3 + 2] - P[C_ * 3 + 2]; let nx = y2 * z1 - z2 * y1, ny = z2 * x1 - x2 * z1, nz = x2 * y1 - y2 * x1; const l = sqrt(nx * nx + ny * ny + nz * nz) || 1; N[n * 3] = nx / l; N[n * 3 + 1] = ny / l; N[n * 3 + 2] = nz / l; }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true; this.o.visible = true;
  }
}
