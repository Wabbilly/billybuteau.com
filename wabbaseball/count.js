/* The page's anonymous counts: views, how far down people scroll, which links they press. No cookie, nothing kept in the
   browser, nothing about who it is. What it sends is written out at wabbilly.com/wabbaseball/privacy; the numbers are in the dev
   console (SuperDev/Dev Console, ANALYTICS). Only the real site counts; a copy on this Mac sends nothing, unless it is
   opened from localhost with ?events=local (then the counts go to the dev console running here).
   To leave a browser of your own out of the counts, press "Stop counting me" on the privacy page (the same switch as the
   game's), or open the page once with ?dontcount in it (?docount undoes it). */
(() => {
  'use strict';
  const q = new URLSearchParams(location.search), host = location.hostname;
  const to = /^(www\.)?wabbilly\.com$/.test(host) ? 'https://wabb-events.billybuteau.workers.dev/v'
    : host === 'localhost' && q.get('events') === 'local' ? 'http://localhost:8787/collect/v' : null;
  let mine = false;
  try {
    if (q.has('dontcount')) localStorage.setItem('wabb-nocount', '1');
    if (q.has('docount')) localStorage.removeItem('wabb-nocount');
    mine = localStorage.getItem('wabb-nocount') === '1';
  } catch (e) {}
  if (!to || mine || navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return;

  const id = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  let ref = ''; try { ref = document.referrer && new URL(document.referrer).origin; } catch (e) {}
  const touch = navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches;
  let hits = [];
  const send = () => { navigator.sendBeacon(to, JSON.stringify({ id, site: 'wabbaseball', ref, touch, hits })); hits = []; };

  // the parts of the page, top to bottom: reached once its top is a quarter of the way up the screen (the console's names)
  const parts = [['judge', '.judge'], ['play', '#how'], ['modes', '#modes'], ['minis', '#minigames'], ['cards', '#cards'], ['parks', '#parks'], ['paper', '#paper'], ['controls', '#controls']]
    .map(([name, sel]) => [name, document.querySelector(sel)]).filter(p => p[1]);
  const seen = new Set(), reach = name => { if (!seen.has(name)) { seen.add(name); hits.push('s:' + name); } };
  let raf = 0;
  const look = () => {
    raf = 0;
    if (scrollY < 40) return;
    for (const [name, el] of parts) if (el.getBoundingClientRect().top < innerHeight * 0.75) reach(name);
    if (scrollY + innerHeight > document.documentElement.scrollHeight - 80) reach('end');
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(look); }, { passive: true });

  const press = name => { hits.push('c:' + name); send(); };
  const link = e => {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    const h = a.hostname.replace(/^www\./, '');
    const name = a.id === 'start' ? 'play-top' : a.id === 'start2' ? 'play-bottom' : h === 'github.com' ? 'github' : h === 'x.com' ? 'x' : h === 'wabbilly.com' && a.pathname === '/' ? 'home' : null;
    if (name) press(name);
  };
  addEventListener('click', link);
  addEventListener('auxclick', e => { if (e.button === 1) link(e); });
  // Enter on the first screen starts the game too (the page's own key handler has just taken it)
  addEventListener('keydown', e => { if (e.key === 'Enter' && e.defaultPrevented) press('play-top'); });

  addEventListener('visibilitychange', () => { if (document.hidden && hits.length) send(); });
  addEventListener('pagehide', () => { if (hits.length) send(); });
  const start = () => { send(); look(); };
  if (document.prerendering) document.addEventListener('prerenderingchange', start, { once: true }); else start();
})();
