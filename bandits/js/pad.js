// A game controller, if one is plugged in. Sticks walk and look; buttons press the same keys the keyboard does, so everything that works there works here.
// It also works everything a key press alone can't: the start screen, every sheet of paper, and the mini games' cursor.
const DEAD = .16, { hypot, sign, abs, min, max } = Math;
const curve = (x = 0, y = 0) => { const l = hypot(x, y); if (l < DEAD) return [0, 0]; const k = min(1, (l - DEAD) / (.94 - DEAD)); return [x / l * k, y / l * k]; };
// A use, B put down, X sip, Y menu, right trigger sip, left trigger look closer, back = tab, start = settings, press the right stick to look closer, d-pad up and down = choices
const MAP = { 0: 'KeyE', 1: 'KeyQ', 2: 'KeyF', 3: 'KeyM', 6: 'KeyZ', 7: 'KeyF', 8: 'KeyT', 9: 'Escape', 11: 'KeyZ', 12: 'ArrowUp', 13: 'ArrowDown' };
/** what each key is called on a controller, in the words of an Xbox one. name() puts them in the words of the one in your hands */
export const NAMES = { E: 'A', Q: 'B', F: 'X', M: 'Y', Z: 'LT', Space: 'B', 'W A S D': 'Left stick', 'A D': 'LB RB', Mouse: 'Right stick', Drag: 'Right stick', Click: 'Right stick', Hold: 'A', T: 'View', Esc: 'Menu' };
const PS = { A: '✕', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', View: 'Create', Menu: 'Options' }, NIN = { A: 'B', B: 'A', X: 'Y', Y: 'X', LB: 'L', RB: 'R', LT: 'ZL', RT: 'ZR', View: '−', Menu: '+' };
export class Pad {
  constructor(G) { this.G = G; this.b = {}; this.sent = {}; this.on = false; this.f = this.s = 0; this.rep = {}; this.run = false; this.p = null; this.words = null; }
  send(code, down) { this.sent[code] = down; dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code.replace(/^Key/, '').toLowerCase(), bubbles: true, cancelable: true })); }
  /** the button names in a line of text, for this make of controller */
  name(t) { const W = this.words; return W && t ? String(t).replace(/\b(LB|RB|LT|RT|View|Menu|[ABXY])\b(?!’)/g, (k) => W[k] || k) : t; }
  tips(L) { return L.map(([a, b, m]) => [this.name(NAMES[a] || a), b, m]); }
  /** a push in the hand: weak and strong motor 0..1, milliseconds */
  buzz(w, s, ms) { if (!this.on || !this.p || this.G.set.rumble === false) return; const t = performance.now(); if (t < (this.bz || 0) && s < .5) return; this.bz = t + ms * .7; try { this.p.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, weakMagnitude: w, strongMagnitude: s })?.catch?.(() => {}); } catch { } }
  /** press-and-repeat for a direction: 1 on the first frame and then every so often */
  tick(k, v, dt) { const r = this.rep[k] ||= { v: 0, t: 0 }; if (v !== r.v) { r.v = v; r.t = .36; return v; } if (v && (r.t -= dt) < 0) { r.t = .14; return v; } return 0; }
  let() { for (const c in this.sent) if (this.sent[c]) this.send(c, false); }
  /** read it once a frame */
  read(dt) {
    const G = this.G, U = G.ui, L = navigator.getGamepads ? navigator.getGamepads() : []; this.f = this.s = 0; if (!U || window.studio?.up) return; let p = null; for (const q of L) if (q && q.connected && q.axes.length > 1) { p = q; break; }
    if (!p) { if (this.p) { this.p = null; this.let(); this.b = {}; if (this.on) { U.mode(U.coarse ? 'touch' : 'keys'); this.on = false; if (G.playing && !G.frozen) U.note('The controller went away.'); } } return; }
    if (!this.p || this.p.id !== p.id) { const id = (p.id || "").toLowerCase(); this.words = /054c|sony|playstation|dualsense|dualshock|wireless controller/.test(id) && !/xbox/.test(id) ? PS : /057e|nintendo|joy-con|pro controller/.test(id) ? NIN : null; } this.p = p;
    const [lx, ly] = curve(p.axes[0], p.axes[1]), [rx, ry] = curve(p.axes[2], p.axes[3]), D = (i) => { const b = p.buttons[i]; return !!b && (b.pressed || b.value > .4); }, hit = {}, rel = {}; let any = 0; for (let i = 0; i < p.buttons.length; i++) { const d = D(i), w = !!this.b[i]; if (d) any = 1; if (d !== w) { (d ? hit : rel)[i] = 1; this.b[i] = d; } }
    if (any || lx || ly || rx || ry) { if (U.md !== 'pad') { U.mode('pad'); G.in.fresh = true; } const c = G.snd?.c; if (any && c?.state === 'suspended') c.resume?.(); } this.on = U.md === 'pad'; if (!this.on) return;
    const dx = D(14) ? -1 : D(15) ? 1 : abs(lx) > .55 && abs(lx) > abs(ly) ? sign(lx) : 0, dy = D(12) ? -1 : D(13) ? 1 : abs(ly) > .55 && abs(ly) >= abs(lx) ? sign(ly) : 0, sheet = !!U.open, where = G.asleep ? 'bye' : sheet ? 'sheet' : !G.playing ? 'home' : G.talk.on ? 'talk' : G.games.view ? 'game' : 'room'; if (where !== this.at) { this.at = where; this.let(); if (where !== 'room') this.run = false; if (where === 'game') this.eye = [G.P.yaw, G.P.pitch]; }
    if (where === 'bye') { if (hit[0] || hit[1] || hit[9]) G.home.back(); return; }
    if (where === 'sheet') { const x = this.tick('x', dx, dt), y = this.tick('y', dy, dt); if (U.open !== this.op) { this.op = U.open; U.nav(0, 0); return; } if (x || y) U.nav(x, y); if (hit[0]) U.press(); if (hit[2] || hit[4] || hit[5]) U.flip(); if (ry) U.scroll(ry * 900 * dt); if (hit[1] || hit[9]) U.back(); return; } this.op = null;
    if (where === 'home') { const x = this.tick('x', dx, dt), y = this.tick('y', dy, dt), k = (code) => G.home.keys({ code, preventDefault() { } }); if (y) k(y > 0 ? 'ArrowDown' : 'ArrowUp'); else if (x) k(x > 0 ? 'ArrowRight' : 'ArrowLeft'); if (hit[0] || hit[9]) G.home.press(!!hit[9]); return; }
    if (where === 'game') { [G.P.yaw, G.P.pitch] = this.eye; if (G.games.pad({ p, L: [lx, ly], R: [rx, ry], D, hit, rel, dx, dy, dt })) return; }
    const free = where === 'room';
    for (const i in MAP) { const c = MAP[i]; if (!hit[i] && !rel[i]) continue; const d = !!hit[i]; if (c.startsWith('Arrow') && where !== 'talk') continue; if (c === 'KeyF' && (this.b[2] && this.b[7] || !d && (this.b[2] || this.b[7]))) continue; if (c === 'KeyZ' && !d && (this.b[6] || this.b[11])) continue; if (c === 'Escape' && free && !G.games.on) { if (d) U.settings(); continue; } if (i === '1' && d && free && G.P.seat && G.P.tw >= 1 && !G.P.held && !G.P.eat.o) { G.P.stand(); continue; } this.send(c, d); }
    if (where === 'talk') { const v = abs(ry) > abs(ly) ? ry : ly, y = this.tick('y', abs(v) > .5 ? sign(v) : 0, dt); if (y) { const c = y > 0 ? 'ArrowDown' : 'ArrowUp'; this.send(c, true); this.send(c, false); } return; }
    if (!free) return; if ((lx || ly) && !this.was) G.in.fresh = true; this.was = lx || ly ? 1 : 0; this.s = lx; this.f = -ly;
    // press the left stick to hurry, until you stop
    if (hit[10]) this.run = !this.run; if (!this.was) this.run = false;
    if (rx || ry) { const k = 60 * dt * 11, e = 1 + .9 * hypot(rx, ry) ** 3, near = G.P.th && !G.P.seat ? .62 : 1; G.P.look(rx * e * k * near, ry * e * k * .72 * near); }
  }
}
