/* Purchases for real money through the portal (sdk.store). The products are created in the Studio with the same ids.
 * A paid pack is never lost and never given twice: its number goes into the save together with the coins, and only then the pack is consumed.
 * Whatever was paid for but not received (closed tab, lost network) is given at the next start. */
(function () {
  'use strict';
  const GOODS = [
    { id: 'coins_1000', coins: 1000 },
    { id: 'coins_5000', coins: 5000 },
    { id: 'no_ads', noAds: true },
  ];
  const good = (id) => GOODS.find((g) => g.id === id);
  let G = null, list = [], busy = false;
  const api = () => (SDK.pkb && SDK.pkb.store) || null;

  /** returns true when something new was given */
  async function receive(p) {
    const g = good(p.productId), s = G.save; if (!g || Save.stopped) return false;
    if (g.noAds) { const fresh = !s.noAds; s.noAds = true; Ads.noAds = true; G.persist(); return fresh; }
    s.paid = Array.isArray(s.paid) ? s.paid : [];
    const fresh = s.paid.indexOf(p.purchaseId) < 0;
    if (fresh) { s.paid.push(p.purchaseId); if (s.paid.length > 40) s.paid.shift(); s.coins += g.coins; G.persist(); }
    if (await Save.flush()) { try { await api().consumePurchase(p.purchaseId); } catch (e) { console.warn('[store]', e); } } // not saved yet: consumed at the next start
    return fresh;
  }

  window.Store = {
    get ready() { return list.length > 0; },
    get goods() { return list; },
    good,
    async init(game) {
      G = game; Ads.noAds = !!G.save.noAds;
      
      const a = api(); if (!a) return;
      try {
        const all = await a.getProducts(); list = GOODS.map((g) => all.find((p) => p.id === g.id)).filter(Boolean);
        const own = await a.getPurchases(); let fresh = false;
        for (const p of own) if (await receive(p)) fresh = true;
        if (fresh) G.refreshCoins();
      } catch (e) { console.warn('[store] not available', e); }
    },
    /** 'ok' | 'cancel' | 'fail' */
    async buy(id) {
      if (busy || Save.stopped) return 'cancel'; busy = true; document.body.classList.add('ad-wait'); Sfx.hold('pay', true);
      try {
        
        const r = await api().purchase({ productId: id });
        if (r && r.success) { await receive(r.purchase); return 'ok'; }
        const why = r && r.reason; console.info('[store]', why);
        if (why === 'NON_CONSUMABLE_ALREADY_OWNED') { await receive({ productId: id }); return 'ok'; }
        return why === 'USER_CANCELLED' || why === 'USER_UNAUTHORIZED' ? 'cancel' : 'fail';
      } catch (e) { console.warn('[store]', e); return 'fail'; }
      finally { busy = false; document.body.classList.remove('ad-wait'); Sfx.hold('pay', false); window.focus(); }
    },
  };
})();
