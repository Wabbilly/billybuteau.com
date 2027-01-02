// The feed: the same film that plays in the bar, one copy for both sets, so they never drift apart.
import * as THREE from 'three';
export const SMALL = (() => { const q = new URLSearchParams(location.search); return !q.has('full') && (q.has('small') || matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 600); })();
export class Feed {
  constructor(G) {
    this.G = G; this.ok = 0; this.dead = 0; this.cuts = [{ t: 0, what: '' }]; this.tc = new THREE.Vector3(.6, .7, 1); this.lt = 0; this.seen = 0; this.asked = 0;
    const s = document.createElement('canvas'); s.width = 8; s.height = 5; this.sx = s.getContext('2d', { willReadFrequently: true });
  }
  async load() {
    if (this.asked) return; this.asked = 1;
    try {
      const c = await (await fetch('data/tv.json')).json(), src = SMALL ? c.small : c.loop, v = this.v = document.createElement('video'); this.cuts = c.cuts; v.muted = v.loop = v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto';
      v.addEventListener('loadeddata', () => { const t = this.map = new THREE.VideoTexture(v); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; if (c.box) { const [x, y, w, h] = this.box = c.box; t.repeat.set(w, h); t.offset.set(x, 1 - y - h); } /* the big picture out of the bar's film, so one download does for both */ this.ok = 1; }, { once: true });
      // fetched whole, then played from memory: Safari won't play a film from a server that can't send it in pieces
      const r = await fetch(src); if (!r.ok) throw 0; v.addEventListener('error', () => { this.dead = 1; }); v.src = URL.createObjectURL(new Blob([await r.blob()], { type: 'video/mp4' })); v.load();
    } catch { this.dead = 1; }
  }
  /** which piece is on */
  get at() { const t = (this.v?.currentTime || 0) + .03; let i = 0; this.cuts.forEach((c, k) => { if (c.t <= t) i = k; }); return i; }
  /** on to the next piece, and from the last one back to the first */
  skip() { if (!this.ok) return; const n = this.cuts[(this.at + 1) % this.cuts.length]; this.v.currentTime = n.t ? n.t + .02 : 0; this.lt = .12; }
  /** seen: somebody is in the room with a set that is on */
  run(dt, seen) {
    const v = this.v; if (!this.ok) return; if (!seen) { if (!v.paused) v.pause(); return; } if (v.paused) v.play().catch(() => { });
    if ((this.lt -= dt) > 0 || v.seeking || v.readyState < 2) return; this.lt = .1; { const [x, y, w, h] = this.box || [0, 0, 1, 1], W = v.videoWidth, H = v.videoHeight; this.sx.drawImage(v, x * W, y * H, w * W, h * H, 0, 0, 8, 5); } const d = this.sx.getImageData(0, 0, 8, 5).data; let r = 0, g = 0, b = 0; for (let i = 0; i < 160; i += 4) { r += (d[i] / 255) ** 2.2; g += (d[i + 1] / 255) ** 2.2; b += (d[i + 2] / 255) ** 2.2; } const k = 3.4 / 40; this.tc.lerp(this.v3 ? this.v3.set(r * k, g * k, b * k) : this.v3 = new THREE.Vector3(r * k, g * k, b * k), .4);
  }
}
