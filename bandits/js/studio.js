/* The Wabbilly studio intro over the bar while it loads. Same player as wabbilly.com/wabbaseball/play, with the same films, untouched.
   The first time it plays through; from then on any press skips it. When the film is over its logo stands until the bar is ready. */
(() => {
  'use strict';
  const box = document.getElementById('studio'), q = new URLSearchParams(location.search);
  if (q.get('intro') === 'off' || (['shot', 'go', 'game'].some((k) => q.has(k)) && !q.has('intro'))) return box.remove(); // scripts and the mini game links go straight in
  let roll; const S = window.studio = { up: true, rolling: new Promise((r) => { roll = r; }) };
  const SEEN = 'bandits-studio-seen'; let seen = false, volume = 1;
  try { seen = localStorage.getItem(SEEN) === '1'; const s = JSON.parse(localStorage.getItem('bandits-set') || '{}'); if (typeof s.fx === 'number') volume = Math.min(1, Math.max(0, s.fx / .9)); } catch { }
  const name = innerHeight > innerWidth ? 'wabbilly_tall' : 'wabbilly_wide', still = matchMedia('(prefers-reduced-motion: reduce)').matches; if (name === 'wabbilly_tall') box.classList.add('tall');
  const logo = document.createElement('img'), film = document.createElement('video'), word = document.createElement('div'); logo.src = 'intro/' + name + '.jpg'; logo.alt = 'Wabbilly'; word.id = 'sWord'; box.append(logo, word);
  const ready = () => window.G && (G.ready || G.failed), born = performance.now(); let over = false, gone = false, began = 0, at = 0, moved = born, overAt = 0;
  const finish = () => { if (over) return; over = true; roll(); overAt = performance.now(); fit(); word.textContent = ''; box.classList.add('logo'); try { film.pause(); } catch { } };
  const leave = () => {
    if (gone) return; gone = true; S.up = false; clearInterval(tick); try { if (began) localStorage.setItem(SEEN, '1'); } catch { }
    box.classList.add('gone'); if (G.ready) G.home.show(); setTimeout(() => { for (const t of KINDS) removeEventListener(t, press, true); box.remove(); film.removeAttribute('src'); film.load(); }, 460);
  };
  // on a screen taller than the film the cuts fill it; from the pull back on (4.2 s) the whole name is in the picture
  const fit = () => { if (over || film.currentTime >= 4.2) { const k = innerWidth / (innerHeight * 9 / 16); if (k < 1) { box.style.setProperty('--k', k.toFixed(4)); box.classList.add('whole'); } else box.classList.remove('whole'); } };
  // a press is the intro's own: the menu under it must not hear it
  const KINDS = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend', 'keydown', 'keyup'];
  const act = () => { if (over || gone) return; if (seen) finish(); else if (film.muted && began && volume > 0) { film.muted = false; film.volume = volume; word.textContent = ''; } };
  const press = (e) => { if (e.metaKey || e.ctrlKey || e.altKey || /^F\d+$/.test(e.key || '')) return; e.stopImmediatePropagation(); if (e.cancelable && e.type !== 'touchstart') e.preventDefault(); if (e.type === 'pointerup' || (e.type === 'keydown' && !e.repeat)) act(); };
  for (const t of KINDS) addEventListener(t, press, { capture: true, passive: false });
  if (still) finish();
  else {
    film.playsInline = true; film.setAttribute('playsinline', ''); film.preload = 'auto'; film.disablePictureInPicture = true; film.volume = volume; film.muted = volume === 0;
    film.addEventListener('ended', finish); film.addEventListener('error', finish); 
    film.addEventListener('playing', () => { if (began) return; began = moved = performance.now(); box.classList.add('on'); const touch = matchMedia('(pointer: coarse)').matches; word.textContent = seen ? (touch ? 'Tap to skip' : 'Any key to skip') : film.muted && volume > 0 ? (touch ? 'Tap for sound' : 'Click for sound') : ''; });
    box.insertBefore(film, word);
    // fetched whole, then played from memory: Safari won't play a film from a server that can't send it in pieces
    fetch('intro/' + name + '.mp4').then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => { roll(); if (over) return; moved = performance.now(); film.src = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); return film.play().catch(() => { film.muted = true; return film.play(); }); }).catch(() => { if (!began) finish(); });
  }
  let held = true; const pad = () => { let d = false; try { for (const p of navigator.getGamepads?.() || []) if (p?.connected && p.buttons.some((b) => b.pressed)) d = true; } catch { } if (d && !held) act(); held = d; }; // a controller can skip it too
  const tick = setInterval(() => {
    const now = performance.now(); fit(); pad();
    if (!over) { if (film.currentTime !== at) { at = film.currentTime; moved = now; } if (!document.hidden && now - moved > (began ? 2500 : 8000)) finish(); return; } // a film that stands still holds nobody up
    if (ready() && now - overAt > (still ? 1200 : 150)) return leave();
    if (now - overAt > 700) word.textContent = `Setting up the bar, ${Math.round(window.G?.load || 0)}%`;
  }, 60);
})();
