/* The leaderboards on the website: what leaders.html and the LEADERS section of index.html share. It only reads, with the same key
   the game carries (public by design: the server decides what it opens), and only once LEADERBOARDS is on in the dev console's
   CONFIG. On localhost with ?online=local it reads the copy on this machine (npm run online:local). */
window.Wabb = (() => {
  'use strict';
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('online') === 'local';
  const live = /^(www\.)?wabbilly\.com$/.test(location.hostname);
  const base = local ? '/_online' : live ? 'https://xsabfmklevincildflnb.supabase.co' : null;
  const KEY = 'sb_publishable_ddc47yasyR83HZJllMDm0Q_vlvmoytz';
  const open = async () => {
    if (local) return true;
    if (!live) return false;
    // (a tester's browser: the game's web/online/config.ts)
    try { if (localStorage.getItem('wabb-tester') === '1') return true; } catch (e) {}
    try { return (await (await fetch('https://wabb-events.billybuteau.workers.dev/flags', { credentials: 'omit' })).json()).leaderboards === true; } catch (e) { return false; }
  };
  const ask = async (fn, args) => {
    const r = await fetch(base + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}), credentials: 'omit' });
    if (!r.ok) throw new Error(fn + ' ' + r.status);
    return r.json();
  };
  // (as the game writes them: web/online/words.ts)
  const show = (c, v) => v === null || v === undefined ? '\u2013' : c.digits === 3 ? v.toFixed(3).replace(/^(-?)0\./, '$1.') : v.toLocaleString('en-US', { minimumFractionDigits: c.digits, maximumFractionDigits: c.digits });
  const place = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  // (names are players' own: always put in as text, never as HTML)
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k !== null && k !== undefined).map(k => typeof k === 'number' ? String(k) : k)); return e; };
  return { local, open, ask, show, place, el, keep: local ? '?online=local' : '' };
})();
