/* Start-up order: portal and pictures → saves → start ad → game. */
(function () {
  'use strict';
  window.ic = function (n) { return '<img class="ic" src="assets/img/i_' + n + '.webp" alt="" draggable="false">'; };
  var bar = document.getElementById('bootBar'), root = document.documentElement;
  // every size in the interface is in rem and follows the short side of the window
  function scale() { var w = innerWidth, h = innerHeight, s = Math.min(w, h); root.style.fontSize = Math.max(13.5, Math.min(24, 8.6 + s * 0.0112, w / 26)).toFixed(2) + 'px'; }
  addEventListener('resize', scale); scale();
  var pics = Art.load(function (k) { bar.style.width = Math.round(k * 100) + '%'; }); // together with the portal, not after it
  SDK.init().then(function () { return Save.init(); }).then(function () {
    var font = document.fonts ? Promise.race([document.fonts.load('900 20px Nunito', 'AЯ'), new Promise(function (r) { setTimeout(r, 2500); })]) : 0;
    return Promise.all([pics, font]);
  }).then(function () { Ads.noAds = !!(Save.load('save_v1') || {}).noAds; return Ads.loading(); }).then(function () { startGame(); document.getElementById('boot').remove(); });
})();
