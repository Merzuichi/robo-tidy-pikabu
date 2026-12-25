/* Platform layer for Pikabu Games: SDK start, language, lifecycle signals.
 * Docs: https://games.pikabu.ru/sdk/docs
 * Ads live in ads.js, saves in save.js, purchases in store.js; the game never talks to the portal directly.
 * platform: 'pikabu' = the portal answered, 'none' = inside a page but without the portal, 'stub' = opened directly. */
(function () {
  'use strict';
  const URL_SDK = 'https://games.pikabu.ru/sdk/sdk.js', WAIT = 8000; // ms for the portal script and its answer together
  let name = 'stub', pkb = null, started = false;
  const quiet = (f) => { try { return f(); } catch (e) { console.warn('[SDK]', e); } };
  const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  const script = () => new Promise((ok, no) => {
    if (window.PkbSDK) return ok();
    const s = document.createElement('script'); s.src = URL_SDK; s.async = true;
    s.onload = () => ok(); s.onerror = () => no(new Error('portal script blocked')); document.head.appendChild(s);
  });

  window.SDK = {
    get platform() { return name; },
    get pkb() { return pkb; },

    async init() {
      if (window.parent === window) return;                    // opened directly: the portal never answers here
      name = 'none';
      try { pkb = await limit(script().then(() => window.PkbSDK.init()), WAIT); name = 'pikabu'; }
      catch (e) { console.warn('[SDK] playing without the portal:', e && e.message); }
    },

    /** Portal rule: Russian by default, English only when the player picks it in the settings. */
    lang() {
      let l = (Save.load('save_v1') || {}).lang;
      
      return l === 'en' ? 'en' : 'ru';
    },

    gameReady() { if (pkb && !started) { started = true; quiet(() => pkb.gameStarted()); } }, // after this call the start ad is not allowed
    gameplayStart() {}, gameplayStop() {},                     // the portal has no such signals

    /** The portal has no event for its own windows (sign-in, payment): they take the focus away from the game. */
    onPortal(pause, audio) {
      if (!pkb) return;
      let held = false, timer = 0;
      const free = () => { clearTimeout(timer); if (!held || document.hidden) return; held = false; pause(false); audio(true); };
      window.addEventListener('blur', () => {
        clearTimeout(timer);
        timer = setTimeout(() => { if (document.hidden || document.hasFocus() || Ads.busy || held) return; held = true; pause(true); audio(false); }, 250);
      });
      // an ad is closed with a click on the portal page, so the focus stays there: take it back, the game must not wait for a tap
      Ads.on('resume', () => { clearTimeout(timer); if (held) { held = false; audio(true); } if (!document.hidden) window.focus(); });
      window.addEventListener('focus', free);
      window.addEventListener('pointerdown', free, true);
      document.addEventListener('visibilitychange', free);
    },
  };
})();
