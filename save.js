/* The only place that reads or writes progress.
 * Pikabu cloud storage is the main copy, the browser keeps a fresher spare for the last seconds before a tab closes.
 * Every copy knows when, by which device and by which tab it was written:
 *  - the spare replaces the cloud only if this same device wrote the cloud last and the spare is newer;
 *  - a tab that finds a newer copy made by another tab stops writing, so a forgotten old tab cannot erase progress. */
(function () {
  'use strict';
  const BASE = 'robotidy_pkb_', KEYS = ['save_v1'], EVERY = 10000; // ms between cloud writes (the portal allows 100 in 5 minutes)
  const TAB = Math.random().toString(36).slice(2, 12);
  const cache = {}, wait = {}, last = {}, seen = {};
  let PREFIX = BASE, devSlot = false, stopped = false, holdUntil = 0, pid = '', sentAt = 0, timer = 0;
  const local = {
    get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { console.warn('[save]', e); return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (_) {} },
  };
  const parse = (s) => { try { return typeof s === 'string' ? JSON.parse(s) : s || null; } catch (e) { console.warn('[save] broken data', e); return null; } };
  let device = local.get(BASE + 'device');
  if (!device) { device = Math.random().toString(36).slice(2, 12); local.set(BASE + 'device', device); }
  const cloud = () => (!devSlot && SDK.pkb && SDK.pkb.storage) || null;
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));

  /** another tab has written a newer copy: this one is out of date */
  function outdated(key) {
    if (devSlot) return false;
    const s = parse(local.get(PREFIX + key));
    return !!(s && s.tab && s.tab !== TAB && s.t > (seen[key] || 0));
  }
  function stop() { if (stopped) return; stopped = true; clearTimeout(timer); note(); }

  function plan() { if (!timer && cloud() && !stopped) timer = setTimeout(() => { timer = 0; push(); }, Math.max(0, sentAt + EVERY - Date.now(), holdUntil - Date.now())); }
  async function push() {
    const c = cloud(); if (!c || stopped) return false;
    if (Date.now() < holdUntil) { plan(); return false; }
    const keys = KEYS.filter((k) => wait[k]); if (!keys.length) return true;
    clearTimeout(timer); timer = 0; sentAt = Date.now();
    const sent = {};
    try {
      keys.forEach((k) => { sent[k] = wait[k]; wait[k] = null; c.set(BASE + k, sent[k]); });
      const r = await c.flush();
      if (!r || r.success !== false) return true;
      console.warn('[save] cloud:', r.reason);
      if (r.reason === 'REVISION_CONFLICT') { stop(); return false; }
      if (r.reason === 'QUOTA_EXCEEDED') return false;
    } catch (e) { console.warn('[save] cloud:', e); }
    keys.forEach((k) => { if (!wait[k]) wait[k] = sent[k]; }); plan(); // the spare is safe in the browser, the cloud gets another try
    return false;
  }

  window.Save = {
    get stopped() { return stopped; },
    async init() {
      const c = cloud();
      pid = c ? String(SDK.pkb.player && SDK.pkb.player.id || '') : local.get(BASE + 'player') || '';
      if (c) local.set(BASE + 'player', pid);
      for (const key of KEYS) {
        const spare = parse(local.get(PREFIX + key)); let far = null;
        if (c) { try { far = parse(c.get(BASE + key)); } catch (e) { console.warn('[save] read failed', e); } }
        if (!far || !far.data) far = null;
        const mine = spare && spare.data && (spare.pid === pid || (!spare.pid && !far)) ? spare : null; // no pid: played before the portal first answered
        const best = far && mine ? (far.dev === device && mine.t > far.t ? mine : far) : far || mine;
        seen[key] = Math.max(spare && spare.t || 0, far && far.t || 0); cache[key] = best ? best.data : null;
      }
      addEventListener('storage', (e) => { if (e.key && KEYS.some((k) => e.key === PREFIX + k && outdated(k))) stop(); });
      document.addEventListener('visibilitychange', () => { if (document.hidden) setTimeout(push, 0); }); // after the game's own save
      addEventListener('pagehide', () => { push(); });
      if (!c) return;
      SDK.pkb.on('userAuthorized', () => {
        const id = String(SDK.pkb.player.id || ''); if (id === pid) return;
        // another account: the portal reloads the game if it already has progress there, so write nothing for a moment
        holdUntil = Date.now() + 6000; pid = id; local.set(BASE + 'player', pid);
      });
      SDK.pkb.on('storageSaveError', (why) => { console.warn('[save] cloud:', why); if (why === 'REVISION_CONFLICT') stop(); });
    },
    
    load(key) { return cache[key] || null; },
    save(key, data) {
      if (stopped) return false;
      const s = JSON.stringify(data); if (last[key] === s) return true;
      if (outdated(key)) { stop(); return false; }
      last[key] = s; const t = seen[key] = Math.max(Date.now(), (seen[key] || 0) + 1);
      if (cloud()) { wait[key] = { dev: device, t, data: JSON.parse(s) }; plan(); }
      if (Date.now() < holdUntil) return true;                 // the account is changing: the old copy in the browser stays as it was
      return local.set(PREFIX + key, JSON.stringify({ pid, tab: TAB, t, data: JSON.parse(s) }));
    },
    /** send to the cloud now (a purchase, a finished room, a restart of the page); never waits for more than 3 seconds */
    flush() { return Promise.race([push(), pause(3000).then(() => false)]); },
    async remove(key) {
      cache[key] = wait[key] = null; last[key] = ''; local.del(PREFIX + key);
      const c = cloud(); if (c) { try { c.remove(BASE + key); await Promise.race([c.flush(), pause(3000)]); } catch (e) { console.warn('[save]', e); } }
    },
  };

  function note() {
    const ru = SDK.lang() === 'ru', o = document.createElement('div'); o.className = 'reload-note';
    o.innerHTML = '<div class="panel narrow"><p></p><button class="btn big green"></button></div>';
    o.querySelector('p').textContent = ru ? 'Игра открыта в другой вкладке или на другом устройстве. Обнови её, чтобы продолжить с последнего места.' : 'The game is open in another tab or on another device. Refresh to continue from the latest progress.';
    const b = o.querySelector('button'); b.textContent = ru ? 'Обновить' : 'Refresh'; b.onclick = () => location.reload();
    dispatchEvent(new Event('blur')); document.body.appendChild(o);
  }
})();
