// A game controller, if one is plugged in. Sticks walk and look; buttons press the same keys the keyboard does, so everything that works there works here.
const DEAD = .16, { hypot, sign, abs, min } = Math;
const curve = (x, y) => { const l = hypot(x, y); if (l < DEAD) return [0, 0]; const k = min(1, (l - DEAD) / (.94 - DEAD)); return [x / l * k, y / l * k]; };
// A use, B put down, X sip, Y menu, right trigger sip, left trigger look closer, back = tab, start = settings, d-pad up and down = choices
const MAP = { 0: 'KeyE', 1: 'KeyQ', 2: 'KeyF', 3: 'Space', 6: 'KeyZ', 7: 'KeyF', 8: 'KeyT', 9: 'Escape', 12: 'ArrowUp', 13: 'ArrowDown' };
export const NAMES = { E: 'A', Q: 'B', F: 'X', M: 'Y', Z: 'LT', 'Hold E': 'Hold A', Space: 'Y', 'W A S D': 'Left stick', Mouse: 'Right stick', Drag: 'Right stick', Click: 'Right stick', T: 'Back' };
export class Pad {
  constructor(G) { this.G = G; this.b = {}; this.on = false; this.f = this.s = 0; this.rep = 0; this.run = false; }
  send(code, down) { dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code.replace(/^Key/, '').toLowerCase(), bubbles: true, cancelable: true })); }
  /** read it once a frame */
  read(dt) {
    const G = this.G, L = navigator.getGamepads ? navigator.getGamepads() : []; let p = null; for (const q of L) if (q && q.connected && q.axes.length > 1) { p = q; break; } this.f = this.s = 0; if (!p) { this.on = false; return; }
    const [lx, ly] = curve(p.axes[0], p.axes[1]), [rx, ry] = curve(p.axes[2] || 0, p.axes[3] || 0), hit = p.buttons.some((b) => b.pressed || b.value > .4), live = hit || lx || ly || rx || ry; if (live) this.on = true; if (!this.on) return;
    const free = G.playing && !G.frozen && !G.talk.on;
    for (const i in MAP) { const b = p.buttons[i], d = !!b && (b.pressed || b.value > .4), w = !!this.b[i]; if (d === w) continue; this.b[i] = d; const c = MAP[i]; if (G.frozen) { if (d && (i === '1' || i === '9')) document.querySelector('#over .x')?.click(); const go = G.ui.open?.go; if (d && go) { if (i === '0') document.activeElement?.click(); else if (c.startsWith('Arrow')) go(i === '12' ? -1 : 1); } if (!d) this.send(c, false); continue; } if (c.startsWith('Arrow') && !G.talk.on) continue; if (c === 'KeyF' && this.b[2] && this.b[7]) continue; if (c === 'Escape' && free && !G.games.on) { if (d) G.ui.settings(); continue; } this.send(c, d); }
    if (G.ui.open?.go) { const x = abs(lx) > .5 ? sign(lx) : p.buttons[14]?.pressed ? -1 : p.buttons[15]?.pressed ? 1 : 0; if (x && x !== this.tx) G.ui.open.go(x); this.tx = x; return; } this.tx = 0;
    if (G.talk.on) { const y = abs(ly) > .5 ? sign(ly) : 0; if (y !== this.ty || y && (this.rep -= dt) < 0) { this.rep = y === this.ty ? .16 : .38; if (y) { this.send(y > 0 ? 'ArrowDown' : 'ArrowUp', true); this.send(y > 0 ? 'ArrowDown' : 'ArrowUp', false); } } this.ty = y; return; }
    if (free && G.lean?.on) { // leaning in: either stick moves your hand, the bumpers move you, the d-pad runs along the shelf
      const x = rx || lx, y = ry || ly, W = G.lean; if (x || y) W.move(min(innerWidth, Math.max(0, (W.cx ?? innerWidth / 2) + x * dt * innerWidth * .62)), min(innerHeight, Math.max(0, (W.cy ?? innerHeight / 2) + y * dt * innerWidth * .62))); for (const [i, f] of [[4, () => W.step(-1)], [5, () => W.step(1)], [14, () => W.nudge(-1)], [15, () => W.nudge(1)], [13, () => W.shelf((W.cat + 1) % 4)], [12, () => W.nudge(0)]]) { const d = !!p.buttons[i]?.pressed; if (d && !this['n' + i]) f(); this['n' + i] = d; } return; }
    if (!free) return; if (!this.f && !this.s && (lx || ly) && !this.was) G.in.fresh = true; this.was = lx || ly ? 1 : 0; this.s = lx; this.f = -ly;
    // press the left stick to hurry, until you stop
    const r = !!p.buttons[10]?.pressed; if (r && !this.r0) this.run = !this.run; this.r0 = r; if (!this.was) this.run = false;
    if (rx || ry) { const k = 60 * dt * 11, e = 1 + .9 * hypot(rx, ry) ** 3, near = G.P.th && !G.P.seat ? .62 : 1; G.P.look(rx * e * k * near, ry * e * k * .72 * near); }
  }
}
