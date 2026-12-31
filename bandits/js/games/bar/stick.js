// A game controller behind the bar. The room's own js/pad.js already presses A, B, X and Y as keys; this moves the hand, pours with the trigger,
// turns the stick into a shake or a stir, walks the cards, and lets you feel it.
const { hypot, min, max, abs, sign, exp } = Math, cl = (x, a = -1, b = 1) => min(b, max(a, x)), DEAD = .15;
const curve = (x = 0, y = 0) => { const l = hypot(x, y); if (l < DEAD) return [0, 0]; const k = min(1, (l - DEAD) / (.95 - DEAD)) / l; return [x * k, y * k]; };
/** while one of these is going on the stick is the hand itself, not a push: how far it reaches, across and up */
const REACH = { shake: [.16, .34], stir: [.10, .16], rim: [.12, .02], peel: [.10, .02], hook: [.02, .36], tap: [.02, .36] };
const FEEL = { shakeice: [.15, .55, 70], splash: [.2, .2, 50], tinhit: [.5, .5, 80], tinpop: [.4, .3, 60], smash: [1, 1, 240], bottle: [.25, .1, 40], clink: [.25, 0, 30], set: [.2, .1, 35], stir: [.10, 0, 30], scoop: [.35, .3, 110], tin: [.3, .1, 45], salt: [.12, 0, 40], peel: [.12, 0, 30], spark: [.3, 0, 30], lift: [.2, 0, 30], strainer: [.3, .1, 40] };
const KEY = { Hold: 'RT', Click: 'A', Drag: 'A + stick', Mouse: 'Stick', Q: 'B', W: 'RB', Space: 'X', Tab: 'LB', Esc: 'Menu' };
export class Stick {
  constructor(g) { this.g = g; this.on = false; this.b = {}; this.m = null; this.x0 = this.y0 = 0; this.rep = 0; }
  /** X, and not the trigger that presses the same key */
  b2() { const b = this.p?.buttons[2]; return !!b && (b.pressed || b.value > .35); }
  /** the buttons' names, in the hints and in what the game says */
  tips(L) { return this.on ? L.map(([a, b]) => [this.nm(KEY[a] || a), b]) : L; }
  /** in the words of the controller you are holding */
  nm(t) { return this.g.bar.G.pad.name(t); }
  say(t) { if (!this.on || !t) return t; const A = this.nm('A'), T = this.nm('RT'); return t.replace(/^Drag to/, `Hold ${A} and move to`).replace(/^Click mid-swing/, `Press ${A} mid-swing`).replace(/^Click (for|to)/, `${A} $1`).replace(/^Hold (to|and)/, `Hold ${T} $1`).replace('press again', `press ${A}`); }
  buzz(w, s, ms) { this.g.bar.G.pad.buzz(w, s, ms); }
  feel(k, v = 1) { const f = FEEL[k]; if (f) this.buzz(f[0] * min(1, v + .2), f[1] * min(1, v + .2), f[2]); }
  read(dt) {
    const g = this.g; let p = null; for (const q of navigator.getGamepads?.() || []) if (q && q.connected && q.axes.length > 1) { p = q; break; } this.p = p; if (!p) { this.on = false; return; }
    const L = curve(p.axes[0], p.axes[1]), R = curve(p.axes[2], p.axes[3]), S = hypot(...L) >= hypot(...R) ? L : R, B = (i) => !!p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .35), l = hypot(...S); this.on = g.bar.G.ui.md === 'pad'; if (!this.on) return;
    const hit = (i) => { const d = B(i), w = this.b[i]; this.b[i] = d; return d === (w ?? d) ? 0 : d ? 1 : -1; }, rt = hit(7), rb = hit(5), lb = hit(4), dl = hit(14), dr = hit(15), du = hit(12), dd = hit(13), H = g.hud;
    if (H.card) { this.m = null; if (!H.card.querySelector('.fx')) H.step_(1); const y = B(12) ? -1 : B(13) ? 1 : abs(L[1]) > .5 ? sign(L[1]) : 0; if (y !== this.ty) { this.ty = y; this.rep = .36; if (y) H.step_(y); } else if (y && (this.rep -= dt) < 0) { this.rep = .15; H.step_(y); } if (R[1]) H.card.firstChild.scrollTop += R[1] * 900 * dt; if (rt > 0) H.go(); void du; void dd; return; }
    if (rt > 0) { if (g.air) g.catch2(); else if (!g.press) { this.rt = 1; g.down(); } } if (rt < 0 && this.rt) { this.rt = 0; if (g.press) g.up(); } if (rb > 0) g.toss(); if (lb > 0 || dr > 0) g.nextTicket(1); if (dl > 0) g.nextTicket(-1);
    const m = g.press?.tap !== undefined ? 'tap' : REACH[g.mode] ? g.mode : null, W = innerHeight / innerWidth;
    if (m) { if (this.m !== m) { this.m = m; this.x0 = g.cx; this.y0 = g.cy; } const [a, b] = REACH[m], k = 1 - exp(-34 * dt); g.cx += (cl(this.x0 + S[0] * a * 1.6 * W * 1.2) - g.cx) * k; g.cy += (cl(this.y0 - S[1] * b) - g.cy) * k; }
    else {
      if (this.m) { g.cx = this.x0; g.cy = this.y0; this.m = null; }
      // slower over something you could take or pour into, and slower still with the left trigger
      const near = g.hov || g.hand && g.aims(g.hand) && g.mouthAt(g.hand) ? .55 : 1, v = (.40 + 1.75 * l * l) * near * (B(6) ? .45 : 1) * g.bar.G.set.sens ** .5 * (g.mode ? .6 : 1); if (l) { g.cx = cl(g.cx + S[0] * v * 1.35 * W * dt, -.98, .98); g.cy = cl(g.cy - S[1] * v * dt, -.98, .98); }
    }
    const c = g.bar.cursor; c.x = g.cx; c.y = g.cy; if (g.pouring) this.buzz(.10 + .12 * min(1, g.pouring.rate / 2), 0, 90);
  }
}
