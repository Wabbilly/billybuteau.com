// The tablet behind the bar: what it shows from across the room, and the player it opens when you touch it.
import * as THREE from 'three';
import { RECORDS, WABB, TUNES } from './sound.js';
const { PI, min, max, floor } = Math, N0 = RECORDS.length;
export const clock = (s) => `${floor(max(0, s) / 60)}:${String(floor(max(0, s) % 60)).padStart(2, '0')}`;
const LOGO = new Image(); LOGO.src = 'img/wabbaseball.png';
// the four sleeves that lean by the record player, so a record looks the same here as it does over there
const SL = [['#26123a', '#ec783c', '#f6ce78'], ['#1a464a', '#f0c460', '#e25a3c'], ['#eed6aa', '#de5c32', '#462c3c'], ['#b23228', '#fae0b4', '#f49646']];
/** the picture of whatever is on, drawn into a square */
export function cover(x, i, X, Y, S) {
  x.save(); x.beginPath(); x.rect(X, Y, S, S); x.clip(); x.translate(X, Y); x.scale(S / 256, S / 256); if (i >= N0) { x.fillStyle = '#0b0c10'; x.fillRect(0, 0, 256, 256); if (LOGO.complete && LOGO.naturalWidth) { x.imageSmoothingEnabled = S >= 180; x.drawImage(LOGO, 0, 0, 256, 256); } x.restore(); return; }
  const [a, b, c] = SL[i]; x.fillStyle = a; x.fillRect(0, 0, 256, 256); if (i === 0) for (let k = 0, r = 118; r > 10; k++, r -= 18) { x.fillStyle = k % 2 ? b : c; x.beginPath(); x.arc(128, 128, r, 0, 7); x.fill(); }
  if (i === 1) for (let k = -3; k < 8; k++) { x.fillStyle = k % 2 ? b : c; x.beginPath(); x.moveTo(0, 256 - k * 36); x.lineTo(256, 120 - k * 36); x.lineTo(256, 140 - k * 36); x.lineTo(0, 276 - k * 36); x.fill(); }
  if (i === 2) { x.fillStyle = b; x.beginPath(); x.arc(128, 110, 70, 0, 7); x.fill(); x.fillStyle = c; x.fillRect(0, 150, 256, 106); x.fillStyle = a; x.beginPath(); x.arc(128, 190, 70, 0, 7); x.fill(); }
  if (i === 3) { x.lineWidth = 12; for (let k = 0; k < 6; k++) { x.strokeStyle = k % 2 ? b : c; x.beginPath(); x.roundRect?.(26 + k * 18, 26 + k * 18, 204 - k * 36, 204 - k * 36, max(4, 34 - k * 5)); x.stroke(); } } x.restore();
}
/** the glass of the tablet, laid just in front of the black one that is baked into the room */
export class Tablet {
  constructor(G) {
    this.G = G; const c = this.c = document.createElement('canvas'); c.width = 552; c.height = 352; this.x = c.getContext('2d'); const t = this.t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
    // corners as you face it: top left, top right, bottom left, bottom right. floor plan x, y, height
    const P = [[6.4970, 8.8461, 1.1881], [6.4026, 8.5868, 1.1881], [6.4570, 8.8607, 1.0173], [6.3626, 8.6013, 1.0173]], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(([x, y, z]) => [x, z, -y]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); g.setIndex([0, 2, 1, 1, 2, 3]);
    this.m = new THREE.MeshBasicMaterial({ map: t }); this.o = new THREE.Mesh(g, this.m); this.o.name = 'tablet'; G.scene.add(this.o); this.k = ''; this.w = 0; LOGO.addEventListener('load', () => { this.k = ''; }); document.fonts?.load('700 40px Sai').then(() => { this.k = ''; }).catch(() => { });
  }
  /** redraw only when something on it changed, and only when somebody could read it */
  update(dt) {
    if ((this.w -= dt) > 0) return; this.w = .25; const S = this.G.snd, c = this.G.cam.position, d = Math.hypot(c.x - 6.43, c.z + 8.72); if (d > 9) return; const k = [S.track, S.quiet, S.busy, d < 3.5 ? floor(S.pos()) : floor(S.pos() / 10)].join(); if (k === this.k) return; this.k = k; this.draw(); this.t.needsUpdate = true;
  }
  draw() {
    const x = this.x, W = 552, H = 352, S = this.G.snd, r = S.tune, q = S.quiet; const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, q ? '#0c0b0c' : '#241a18'); g.addColorStop(1, q ? '#080708' : '#120d0e'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalAlpha = q ? .34 : 1; cover(x, S.track, 34, 40, 190); x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    const fit = (s, w, f, y, col, wt = 700) => { do { x.font = `${wt} ${f}px Sai,"Arial Narrow",Arial,sans-serif`; f -= 2; } while (x.measureText(s).width > w && f > 16); x.fillStyle = col; x.fillText(s, 250, y); }; fit(r.name, 270, 46, 106, '#fbf1dc'); fit(r.by, 270, 27, 146, '#c9b48e', 600); x.globalAlpha = 1;
    // on or off, big enough to tell from a stool
    x.fillStyle = q ? '#3a2f2c' : '#e9572b'; x.beginPath(); x.arc(281, 196, 31, 0, 7); x.fill(); x.fillStyle = '#fbf1dc'; if (q) { x.beginPath(); x.moveTo(272, 180); x.lineTo(297, 196); x.lineTo(272, 212); x.fill(); } else { x.fillRect(269, 182, 9, 28); x.fillRect(284, 182, 9, 28); } x.font = '600 27px Sai,"Arial Narrow",Arial,sans-serif'; x.fillStyle = q ? '#a8957b' : '#fbf1dc'; x.fillText(q ? 'Music is off' : S.busy ? 'Loading' : 'Playing', 328, 206);
    const L = S.busy ? 0 : S.length, now = S.busy ? 0 : S.pos(), p = L ? min(1, now / L) : 0; x.fillStyle = 'rgba(251,241,220,.18)'; x.fillRect(34, 276, W - 68, 7); x.fillStyle = q ? '#6b5a4c' : '#e9572b'; x.fillRect(34, 276, (W - 68) * p, 7); x.font = '600 23px Sai,"Arial Narrow",Arial,sans-serif'; x.fillStyle = '#a8957b'; x.fillText(clock(now), 34, 316); x.textAlign = 'right'; if (L) x.fillText(clock(L), W - 34, 316); x.textAlign = 'left';
  }
}
const IC = { back: '<path d="M7 5h3v14H7zM20 5v14L10.5 12z"/>', next: '<path d="M14 5h3v14h-3zM4 5v14l9.5-7z"/>' }, ico = (k) => `<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true">${IC[k]}</svg>`;
/** the player. it stays open while you try things, and the room only comments once you put it down */
export function tunes(ui) {
  const G = ui.G, S = G.snd, row = (r, i) => `<button class="tr" data-i="${i}"><i>${i < N0 ? '' : i - N0 + 1}</i><span>${r.name}${i < N0 ? `<small>${r.by.replace('&', '&amp;')}</small>` : ''}</span><em aria-hidden="true"><b></b><b></b><b></b></em></button>`; let did = null; const was = S.quiet;
  const s = ui.sheet(`<div class="np"><canvas width="240" height="240" aria-hidden="true"></canvas><div class="nw"><h2></h2><p></p></div><div class="pr"><div class="pb"><i></i></div><div class="tm"><span></span><span></span></div></div><div class="ct"><button data-d="-1" aria-label="Previous song">${ico('back')}</button><button class="go" data-o></button><button data-d="1" aria-label="Next song">${ico('next')}</button></div><label>Volume<input type="range" data-v min="0" max="1" step=".05" value="${G.set.music}"></label></div><div class="ls"><h3>The bar’s records</h3>${RECORDS.map(row).join('')}<h3>Wabbaseball soundtrack</h3>${WABB.map((r, i) => row(r, i + N0)).join('')}</div>`, 'tab', () => {
    clearInterval(tk); if (did === null) return; if (S.quiet !== was) G.notice.did(S.quiet ? 'musicoff' : S.tune.song ? 'wabb' : 'musicon'); else if (did === 'pick' && !S.quiet) G.notice.did(S.tune.song ? 'wabb' : 'record');
  }), $ = (q) => s.querySelector(q), cv = $('canvas').getContext('2d'); let k0 = null, i0 = null;
  const show = () => {
    const k = [S.track, S.quiet, !!S.busy].join(); if (k !== k0) { k0 = k; cover(cv, S.track, 0, 0, 240); $('h2').textContent = S.tune.name; $('.nw p').textContent = S.quiet ? 'Music is off' : S.busy ? 'Loading' : S.tune.by; $('[data-o]').textContent = S.quiet ? 'Turn it on' : 'Turn it off'; $('.paper').classList.toggle('off', S.quiet); for (const b of s.querySelectorAll('.tr')) { const on = +b.dataset.i === S.track; b.setAttribute('aria-pressed', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); } }
    if (LOGO.complete && !show.l) { show.l = 1; cover(cv, S.track, 0, 0, 240); } if (i0 !== S.track) { const b = $(`[data-i="${S.track}"]`), L = $('.ls'); if (b) { const a = b.getBoundingClientRect(), q = L.getBoundingClientRect(); if (a.top < q.top || a.bottom > q.bottom) L.scrollTop = b.offsetTop - L.offsetTop - q.height / 2 + a.height / 2; } i0 = S.track; }
    const p = S.busy ? 0 : S.pos(), L = S.busy ? 0 : S.length; $('.pb i').style.transform = `scaleX(${L ? min(1, p / L) : 0})`; const [a, b] = s.querySelectorAll('.tm span'); a.textContent = clock(p); b.textContent = L ? clock(L) : '';
  };
  const tk = setInterval(show, 250); for (const b of s.querySelectorAll('.tr')) b.onclick = () => { const i = +b.dataset.i; S.play('tick', null, .5); did = 'pick'; if (i === S.track && !S.quiet) return; S.playTrack(i, i >= N0); show(); };
  for (const b of s.querySelectorAll('[data-d]')) b.onclick = () => { const i = S.after(S.track, +b.dataset.d); S.play('tick', null, .5); did = 'pick'; S.playTrack(i, i >= N0); show(); };
  $('[data-o]').onclick = () => { S.play('tick', null, .5); did ||= 'power'; S.music(S.quiet); show(); }; $('[data-v]').oninput = (e) => G.apply('music', +e.target.value); show(); return s;
}
