// A snapshot of a plate as it sits in the window, taken with the room's own camera pipeline, for the slip at the end of the night.
const W = 240, H = 180; let S = null;
export function shoot(bar, p) {
  const G = bar.G, T = bar.THREE, post = G.post, r = post?.r; if (!r || !G.scene) return null;
  try {
    S ||= { a: new T.WebGLRenderTarget(W * 2, H * 2, { type: T.HalfFloatType, samples: 2 }), b: new T.WebGLRenderTarget(W, H, { depthBuffer: false }), cam: new T.PerspectiveCamera(30, W / H, .05, 40), px: new Uint8Array(W * H * 4), k: new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1), w: new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), at: new T.Vector3() }; S.k.needsUpdate = S.w.needsUpdate = true;
    const c = S.cam, o = bar.root.position, q = p.p, wide = p.kind === 'platter' ? 1.12 : 1, arms = G.arms?.a?.P?.root, av = arms?.visible; c.position.set(o.x + q.x + .07, o.y + q.y + .33 * wide, o.z + q.z - .43 * wide); c.lookAt(S.at.set(o.x + q.x, o.y + q.y + .022, o.z + q.z + .004)); c.updateMatrixWorld(true); if (arms) arms.visible = false;
    r.setRenderTarget(S.a); r.clear(); r.render(G.scene, c); if (arms) arms.visible = av;
    const f = post.fin.uniforms, was = {}; for (const k of ['t', 'b1', 'b2', 'ao', 'aok', 'fade', 'bz', 'blurIn', 'ex']) was[k] = f[k].value; f.t.value = S.a.texture; f.b1.value = f.b2.value = S.k; f.ao.value = S.w; f.aok.value = 0; f.fade.value = 1; f.bz.value = 0; f.blurIn.value = 0; f.ex.value = (G.ex || 1) * 1.15; post.run(post.fin, S.b); for (const k in was) f[k].value = was[k];
    r.readRenderTargetPixels(S.b, 0, 0, W, H, S.px); r.setRenderTarget(null); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), d = x.createImageData(W, H); for (let j = 0; j < H; j++) d.data.set(S.px.subarray((H - 1 - j) * W * 4, (H - j) * W * 4), j * W * 4); x.putImageData(d, 0, 0); return cv.toDataURL('image/jpeg', .86);
  } catch (e) { console.error('kitchen photo:', e); r.setRenderTarget(null); return null; }
}
