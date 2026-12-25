/* All advertising goes through three calls. The game does not know which portal is behind them.
 *   Ads.rewarded(placement)     → Promise<boolean>  true only after a full view
 *   Ads.interstitial(placement) → Promise<boolean>  call only at natural breaks
 *   Ads.loading()               → Promise<boolean>  once per page load, before the first screen
 * If an ad is unavailable, blocked or hangs, the promise resolves false and the game goes on.
 * Pikabu: loading = preloader (phones only, before gameStarted), interstitial = fullscreen, rewarded = rewarded.
 */
(function () {
  'use strict';
  const CONFIG = {
    loadingAd: true,          // the portal allows it on phones; elsewhere the portal says "not supported"
    graceSeconds: 240,        // no interstitials during the first 4 minutes of play (all sessions summed)...
    graceLevels: 4,           // ...nor before this many finished rooms
    gapSeconds: 125,          // the portal allows one in 120 s; also counted from a rewarded or a start ad
    startTimeout: 8000,       // ms: the portal did not answer → continue without the ad
    loadingTimeout: 3000,     // ms: same for the start ad, so loading never waits long
    tapEscape: 8000,          // ms after show(): a tap reaching the game means that no ad covers it → continue
    maxLength: 120000,        // ms: opened ad never reported closing → continue
    loadingLength: 30000,     // ms: same for the start ad
    retrySeconds: 60,         // rewarded buttons stay hidden for this long after the portal had no ad
    stub: false,               // test screens when the game is opened directly; tools/build.py turns them off
    stubSeconds: { interstitial: 2, rewarded: 3 },
  };
  const KIND = { loading: 'preloader', interstitial: 'fullscreen', rewarded: 'rewarded' };
  let busy = false, noAds = false, offUntil = 0, loadingShown = false, lastAd = -1e9;
  const stats = { loading: 0, interstitial: 0, rewarded: 0, granted: 0, failed: 0 };
  const L = { pause: [], resume: [], mute: [], unmute: [] };
  const emit = (e) => L[e].forEach((f) => { try { f(); } catch (x) { console.warn('[ads]', x); } });
  const now = () => performance.now() / 1000;
  const unit = (kind) => (SDK.pkb && SDK.pkb.ads ? SDK.pkb.ads[KIND[kind]] : null);

  let test = '';
  

  /** ctl.live turns false when run() gave up waiting: a late answer must not open an ad over the running game */
  async function request(kind, opened, ctl) {
    
    const ad = unit(kind);
    if (!ad || !ad.isSupported || !(await ad.canShow()) || !ctl.live) return false;
    opened();
    const r = await ad.show();
    if (!r || !r.rendered) { console.info('[ads]', kind, 'not shown:', r && r.reason); return false; }
    return kind === 'rewarded' ? r.reward === true : true;
  }

  async function run(kind) {
    if (busy) return false;
    busy = true;
    document.body.classList.add('ad-wait');       // buttons are locked
    emit('pause');                                // the game stands still at once, sound only when the ad opens
    const ctl = { live: true };
    let isOpen = false, ok = false, timer = 0, tap = null;
    try {
      ok = await new Promise((res, rej) => {
        timer = setTimeout(() => res(false), kind === 'loading' ? CONFIG.loadingTimeout : CONFIG.startTimeout);
        const opened = () => {
          isOpen = true; emit('mute');
          const t0 = performance.now();
          tap = () => { if (performance.now() - t0 > CONFIG.tapEscape) res(false); };
          if (SDK.pkb) window.addEventListener('pointerdown', tap, true);
          clearTimeout(timer); timer = setTimeout(() => res(false), kind === 'loading' ? CONFIG.loadingLength : CONFIG.maxLength);
        };
        request(kind, opened, ctl).then(res, rej);
      });
    } catch (e) { console.warn('[ads]', kind, e); ok = false; }
    ctl.live = false;
    clearTimeout(timer);
    if (tap) window.removeEventListener('pointerdown', tap, true);
    if (kind === 'rewarded' && !ok && !isOpen && SDK.pkb) offUntil = now() + CONFIG.retrySeconds;
    if (ok) lastAd = now();
    busy = false;
    document.body.classList.remove('ad-wait');
    if (isOpen) emit('unmute');
    emit('resume');
    stats[ok ? kind : 'failed']++;
    return ok;
  }

  window.Ads = {
    config: CONFIG, stats,
    get busy() { return busy; },
    /** the player bought "no ads": rewarded videos stay, they are a choice */
    get noAds() { return noAds; }, set noAds(v) { noAds = !!v; },
    /** false → hide every "watch a video" button */
    get canReward() {
      if (SDK.platform === 'stub') return CONFIG.stub && test !== 'off';
      const ad = unit('rewarded'); return !!(ad && ad.isSupported) && now() >= offUntil;
    },
    on(e, f) { L[e].push(f); },
    async rewarded() { const ok = await run('rewarded'); if (ok) stats.granted++; return ok; },
    interstitial(placement, playedSeconds, levelsDone) {
      if (noAds || playedSeconds < CONFIG.graceSeconds || levelsDone < CONFIG.graceLevels || now() - lastAd < CONFIG.gapSeconds) return Promise.resolve(false);
      if (!SDK.pkb && SDK.platform !== 'stub') return Promise.resolve(false);
      return run('interstitial');
    },
    loading() {
      if (noAds || !CONFIG.loadingAd || loadingShown || !SDK.pkb) return Promise.resolve(false);
      loadingShown = true;
      return run('loading');
    },
  };
})();
