/* The robot on the menu picture: live eyes. They follow the pointer, blink, smile, wink and react to a tap. */
(function () {
  'use strict';
  var cv = document.getElementById('robo'), menu = document.getElementById('menu'), c = cv.getContext('2d'), IW = 1536, IH = 1024;
  var FX = 1185, FY = 768, S = 1, X = 0, Y = 0, D = 1, look = { x: 0, y: 0 }, to = { x: 0, y: 0 }, mood = 'open', until = 2, blink = 1.5, idle = 0, t = 0, last = 0, taps = 0, open = 1, jump = 0;
  var B = { w: 320, h: 270 }; // the canvas around the face, in picture pixels
  // every robot is a painted picture (467 x 375, the screen centre at 262, 190); the picture of the room has none
  var skin = null, pics = {}, TAU = Math.PI * 2, W = 268.5, H = 215.6;
  function pic(id) { var p = pics[id]; if (!p) { p = pics[id] = new Image(); p.src = 'assets/img/rm_' + id + '.webp'; } return p; }
  function ready(p) { return p.complete && p.naturalWidth > 0; }
  function shadow(q) { q.save(); q.translate(-6, 34); q.scale(1, 0.62); var g = q.createRadialGradient(0, 0, 50, 0, 0, 122); g.addColorStop(0, 'rgba(70,28,8,.62)'); g.addColorStop(0.7, 'rgba(70,28,8,.3)'); g.addColorStop(1, 'rgba(70,28,8,0)'); q.fillStyle = g; q.beginPath(); q.arc(0, 0, 122, 0, TAU); q.fill(); q.restore(); }
  function robot(q, id, live) {
    var p = pic(id), f; if (!ready(p)) return false;
    if (id === 'rocket' && live) { f = pic('flame'); if (ready(f)) for (var i = 0; i < 2; i++) { var s = 1.1 + Math.sin(t * (21 + i * 8) + i * 2) * 0.09; q.save(); q.globalAlpha = 0.8; q.translate(-92, -46); q.scale(s, s); q.drawImage(f, 92 - 262 * W / 467, 46 - 190 * H / 375, W, H); q.restore(); } }
    q.drawImage(p, -262 * W / 467, -190 * H / 375, W, H); return true;
  }
  function dress() {
    var sk = window.Meta && Meta.skin && Meta.skin(); if (!sk || (skin && skin.id === sk.id)) return;
    if (skin) { mood = 'love'; until = 3; jump = 1; } skin = sk;
  }
  // a still portrait for the shop card
  window.Lobby = { portrait: function (el, id, m) {
    var p = pic(id); function go() { var q = el.getContext('2d'), c0 = c, m0 = mood, o0 = open, k = el.width / 284; q.setTransform(k, 0, 0, k, 153 * k, 122 * k); q.clearRect(-200, -200, 500, 500); shadow(q); robot(q, id); c = q; mood = m; open = 1; q.rotate(-0.075); face(k); c = c0; mood = m0; open = o0; }
    if (ready(p)) go(); else p.addEventListener('load', go);
  } };
  function place() { // the same maths as the CSS background: cover, or 118% of the height on a tall screen
    var w = innerWidth, h = innerHeight, tall = w / h <= 0.95; D = Math.min(2, devicePixelRatio || 1);
    S = tall ? h * 1.18 / IH : Math.max(w / IW, h / IH); X = (w - IW * S) * (tall ? 0.855 : 0.82) + FX * S; Y = h - IH * S + FY * S;
    cv.width = Math.round(B.w * S * D); cv.height = Math.round(B.h * S * D); cv.style.cssText = 'left:' + (X - B.w * S / 2) + 'px;top:' + (Y - B.h * S / 2) + 'px;width:' + B.w * S + 'px;height:' + B.h * S + 'px';
  }
  function aim(e) { var dx = e.clientX - X, dy = e.clientY - Y, l = Math.hypot(dx, dy) || 1, k = Math.min(1, l / (160 * S)); to.x = dx / l * k; to.y = dy / l * k; idle = 0; }
  addEventListener('pointermove', aim); addEventListener('resize', place);
  menu.addEventListener('pointerdown', function (e) { aim(e); if (e.target === menu && Math.hypot(e.clientX - X, e.clientY - Y) < 95 * S) { taps++; mood = ['love', 'wow', 'dizzy', 'wink'][taps % 4]; until = 1.6; if (window.Sfx) { Sfx.init(); Sfx.coin(); } } });
  function heart(x, y, r) { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.9, y - r * 0.3, x - r * 0.8, y - r * 1.5, x, y - r * 0.4); c.bezierCurveTo(x + r * 0.8, y - r * 1.5, x + r * 1.9, y - r * 0.3, x, y + r); c.fill(); }
  function eye(x, y, side) {
    var m = mood === 'wink' ? (side < 0 ? 'happy' : 'open') : mood, k = Math.max(0.08, open);
    c.beginPath();
    if (m === 'happy') { c.arc(x, y + 4, 9, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
    else if (m === 'love') { c.fillStyle = '#ff8fb8'; c.shadowColor = '#ff4d8d'; heart(x, y, 8 + Math.sin(t * 12) * 1.2); }
    else if (m === 'dizzy') { for (var i = 0; i < 22; i++) { var a = i * 0.55 + t * 9 * side, r = i * 0.45; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.lineWidth = 2.4; c.stroke(); }
    else { var big = m === 'wow' ? 1.35 : 1; c.ellipse(x, y, 6.6 * big, 9.6 * big * k, 0, 0, 7); c.fill(); if (k > 0.5) { c.shadowBlur = 0; c.fillStyle = '#0d6f92'; c.beginPath(); c.arc(x + look.x * 2.4, y + look.y * 3.2, 3 * big, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + look.x * 2.4 - 1.3, y + look.y * 3.2 - 1.6, 1.2, 0, 7); c.fill(); } }
  }
  function frame(now) {
    requestAnimationFrame(frame); var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!document.body.classList.contains('in-menu') || !cv.width) return;
    t += dt; idle += dt; until -= dt; blink -= dt;
    if (until <= 0) { if (mood === 'open') { mood = Math.random() < 0.7 ? 'happy' : 'wink'; until = 1.1 + Math.random(); } else { mood = 'open'; until = 2.5 + Math.random() * 2.5; } }
    if (idle > 2.5) { idle = 1.2; to.x = Math.random() * 2 - 1; to.y = Math.random() * 1.4 - 0.7; } // nobody moves the pointer: look around
    if (blink < -0.16) blink = 1.6 + Math.random() * 2.6; open = blink < 0 ? Math.abs(blink + 0.08) / 0.08 : 1;
    look.x += (to.x - look.x) * Math.min(1, dt * 9); look.y += (to.y - look.y) * Math.min(1, dt * 9);
    var k = S * D; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(k, 0, 0, k, cv.width / 2, cv.height / 2);
    dress(); if (!skin) return; jump = Math.max(0, jump - dt * 1.6); var hop = Math.sin(jump * Math.PI) * 14, sq = 1 + Math.sin(t * 2.2) * 0.006 - (jump > 0 && jump < 0.25 ? 0.05 : 0);
    c.shadowBlur = 0; shadow(c); c.translate(0, -hop); c.scale(2 - sq, sq); if (!robot(c, skin.id, true)) return;
    c.rotate(-0.075); c.translate(look.x * 7, look.y * 5 + Math.sin(t * 2.2) * 0.8); face(k);
  }
  function face(k) {
    function neon() { c.shadowColor = '#17d3ff'; c.shadowBlur = 9 * k; c.fillStyle = c.strokeStyle = '#c9fbff'; c.lineWidth = 4.6; c.lineCap = 'round'; }
    neon(); eye(-21, -4, -1); neon(); eye(21, -4, 1); neon(); c.lineWidth = 3.6; c.beginPath();
    if (mood === 'wow') c.ellipse(0, 14, 3.6, 4.8, 0, 0, 7); else if (mood === 'dizzy') { c.moveTo(-8, 14); c.quadraticCurveTo(-4, 9, 0, 14); c.quadraticCurveTo(4, 19, 8, 14); } else c.arc(0, 8, mood === 'open' ? 7 : 9, 0.45, Math.PI - 0.45);
    c.stroke();
  }
  place(); requestAnimationFrame(frame);
})();
