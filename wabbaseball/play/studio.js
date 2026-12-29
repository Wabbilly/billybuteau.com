/* The Wabbilly studio intro over the game while it loads (Billy 2026-12-29). The page's LOADING cover, the game and its title come up
   underneath; when the film is over its logo stands until they are there, then it fades. A file of its own, before the bundle, so the film
   starts at once. The first time it plays through; from then on any press skips it. ?intro=off (the tests) leaves it out.
   The films: scripts/studio-intro/ (wide for a computer and a phone on its side, tall for a phone held upright). */
(() => {
  'use strict';
  const box = document.getElementById('studio');
  const q = new URLSearchParams(location.search);
  if (!box) return;
  if (q.get('intro') === 'off' || q.has('replay') || q.has('parade')) return box.remove();
  const SEEN = 'wabb-studio-seen';
  let seen = false, volume = 1; // the game's SOUND setting, 0 to 10; as it comes (7) is the film as it was made
  try { seen = localStorage.getItem(SEEN) === '1'; } catch (e) {}
  try { const s = JSON.parse(localStorage.getItem('tbd.settings.v1') || '{}'); if (typeof s.sfx === 'number') volume = Math.min(1, Math.max(0, s.sfx / 7)); } catch (e) {}
  const name = innerHeight > innerWidth ? 'wabbilly_tall' : 'wabbilly_wide', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (name === 'wabbilly_tall') box.classList.add('tall');
  const logo = document.createElement('img'), film = document.createElement('video'), word = document.createElement('div');
  logo.src = './' + name + '.jpg'; logo.alt = 'Wabbilly';
  word.id = 'studio-word';
  box.append(logo, word);

  // the page underneath is there: LOADING has gone, or it says why the game cannot run
  const ready = () => { const c = document.getElementById('web-boot'); return !c || !/^\s*LOADING/.test(c.textContent); };
  const born = performance.now();
  let over = false, gone = false, began = 0, at = 0, moved = born, overAt = 0;
  const finish = () => { if (over) return; over = true; overAt = performance.now(); fit(); word.textContent = ''; box.classList.add('logo'); try { film.pause(); } catch (e) {} };
  const leave = () => {
    if (gone) return; gone = true; clearInterval(tick);
    try { if (began) localStorage.setItem(SEEN, '1'); } catch (e) {}
    box.classList.add('gone');
    setTimeout(() => { for (const t of KINDS) removeEventListener(t, press, true); box.remove(); film.removeAttribute('src'); film.load(); }, 450);
  };

  // on a screen taller than the film the cuts fill it; from the pull back on (4.2 s) the whole name is in the picture, edge to edge
  const fit = () => { if (over || film.currentTime >= 4.2) { const k = innerWidth / (innerHeight * 9 / 16); if (k < 1) { box.style.setProperty('--k', k.toFixed(4)); box.classList.add('whole'); } else box.classList.remove('whole'); } };

  // a press is the intro's own: the title's PRESS START under it must not hear it
  const KINDS = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend', 'keydown', 'keyup'];
  const act = () => { if (over || gone) return; if (seen) finish(); else if (film.muted && began) { film.muted = false; film.volume = volume; word.textContent = ''; } };
  const press = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || /^F\d+$/.test(e.key || '')) return;
    e.stopImmediatePropagation(); if (e.cancelable && e.type !== 'touchstart') e.preventDefault();
    if (e.type === 'pointerup' || (e.type === 'keydown' && !e.repeat)) act();
  };
  for (const t of KINDS) addEventListener(t, press, { capture: true, passive: false });

  if (still) finish();
  else {
    film.playsInline = true; film.setAttribute('playsinline', ''); film.preload = 'auto'; film.disablePictureInPicture = true; film.volume = volume; film.muted = volume === 0;
    film.src = './' + name + '.mp4';
    film.addEventListener('ended', finish); film.addEventListener('error', finish);
    film.addEventListener('playing', () => {
      if (began) return; began = performance.now(); moved = began; box.classList.add('on');
      const touch = matchMedia('(pointer: coarse)').matches;
      word.textContent = seen ? (touch ? 'TAP TO SKIP' : 'ANY KEY TO SKIP') : film.muted && volume > 0 ? (touch ? 'TAP FOR SOUND' : 'CLICK FOR SOUND') : '';
    });
    box.insertBefore(film, word);
    // with sound when the browser lets it (it does after PLAY NOW); without when it does not
    film.play().catch(() => { film.muted = true; return film.play(); }).catch(() => { if (!began) finish(); });
  }
  const tick = setInterval(() => {
    const now = performance.now();
    fit();
    if (!over) {
      if (film.currentTime !== at) { at = film.currentTime; moved = now; }
      const pads = navigator.getGamepads ? [...navigator.getGamepads()] : [];
      if (pads.some((p) => p && p.buttons.some((b) => b.pressed))) act();
      // a film that never comes, or stands still, holds nobody up
      if (!document.hidden && now - moved > (began ? 2500 : ready() ? 2500 : 8000)) finish();
      return;
    }
    if (ready() && now - overAt > (still ? 1200 : 150)) return leave();
    if (!word.textContent && now - overAt > 700) word.textContent = 'LOADING\u2026';
  }, 60);
})();
