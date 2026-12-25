/* All drawing. Painted sprites come from assets/img (list in index.js); floors, walls, rugs and effects are composed here. */
window.Art = (function () {
  'use strict';
  var T = 40, TAU = Math.PI * 2, PAD = 36, DR = 2, RS = window.devicePixelRatio > 1.25 ? 3 : 2; // sharp enough for the largest zoom
  var img = {}, cache = {};

  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function rgb(hex) { var n = parseInt(hex.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  function hexOf(a) { return '#' + a.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function mix(a, b, k) { a = rgb(a); b = rgb(b); return hexOf([0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * k; })); }
  function shade(hex, p) { return mix(hex, p < 0 ? '#000000' : '#ffffff', Math.abs(p)); }
  function rrc(c, x, y, w, h, a, b, d, e) { // radii: top-left, top-right, bottom-right, bottom-left
    c.moveTo(x + a, y); c.lineTo(x + w - b, y); c.quadraticCurveTo(x + w, y, x + w, y + b); c.lineTo(x + w, y + h - d); c.quadraticCurveTo(x + w, y + h, x + w - d, y + h);
    c.lineTo(x + e, y + h); c.quadraticCurveTo(x, y + h, x, y + h - e); c.lineTo(x, y + a); c.quadraticCurveTo(x, y, x + a, y); c.closePath();
  }
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); rrc(c, x, y, w, h, r, r, r, r); }
  function fillRR(c, x, y, w, h, r, col) { rr(c, x, y, w, h, r); c.fillStyle = col; c.fill(); }
  function circle(c, x, y, r, col) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col; c.fill(); }
  function mk(w, h) { var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; }

  /* ---------- sprites ---------- */
  function load(onStep) {
    var names = Object.keys(window.IMG_LIST).filter(function (n) { return n.indexOf('i_') !== 0 || n === 'i_coin'; }), done = 0;
    return Promise.all(names.map(function (n) {
      return new Promise(function (res) {
        var im = new Image();
        var left = 4, src = 'assets/img/' + n + '.webp';
        function end() { done++; if (onStep) onStep(done / names.length); res(); }
        im.onload = function () { img[n] = im; end(); };
        im.onerror = function () { if (left-- > 0) setTimeout(function () { im.src = src + '?r=' + left; }, 250 * (4 - left)); else { console.warn('[img]', n); end(); } }; // a lost request must not leave invisible furniture
        im.src = src;
      });
    }));
  }
  function spr(c, name, x, y, w, h, a) { // centred
    var s = typeof name === 'string' ? img[name] : name; if (!s) return;
    if (h == null) h = w * s.height / s.width;
    if (a) { c.save(); c.translate(x, y); c.rotate(a); c.drawImage(s, -w / 2, -h / 2, w, h); c.restore(); } else c.drawImage(s, x - w / 2, y - h / 2, w, h);
  }
  function pixels(name, key, fn) {
    key = name + '|' + key; if (cache[key]) return cache[key];
    var s = img[name]; if (!s) return null;
    var cv = mk(s.width, s.height), c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(s, 0, 0);
    var d = c.getImageData(0, 0, cv.width, cv.height), p = d.data, o = [0, 0, 0];
    for (var i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; o[0] = p[i]; o[1] = p[i + 1]; o[2] = p[i + 2]; fn(o); p[i] = o[0]; p[i + 1] = o[1]; p[i + 2] = o[2]; }
    c.putImageData(d, 0, 0); return (cache[key] = cv);
  }
  /* repaint one material: hue window [h0,h1], brightness follows the painting, highlights stay light */
  function dye(name, col, h0, h1, ref) {
    var t = rgb(col);
    return pixels(name, col, function (o) {
      var r = o[0], g = o[1], b = o[2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 36 || d / mx < 0.2) return;
      var h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h > 330) h -= 360;
      if (h < h0 || h > h1) return;
      var v = mx / ref, k = Math.min(1, v), w = Math.max(0, 1 - d / mx / 0.62) * 0.55 * k;
      for (var i = 0; i < 3; i++) { var q = t[i] * k; o[i] = Math.min(255, q + (255 - q) * w); }
    });
  }
  function sofaSpr(n, pal) { return dye(n, pal.sofa, -30, 16, 255) || img[n]; }
  function bedSpr(n, pal) { return dye(n, pal.bed, 195, 232, 255) || img[n]; }
  function fur(n, kind) {
    if (!kind) return img[n];
    return pixels(n, 'fur' + kind, function (o) {
      if (o[0] > 190 && o[1] < 150 && o[2] > 95) return;                                  // pink ears
      var l = 0.45 * o[0] + 0.45 * o[1] + 0.1 * o[2], cream = o[2] > 150;
      if (kind === 3) { o[0] = cream ? 235 : 70 + l * 0.72; o[1] = cream ? 170 : l * 0.2; o[2] = cream ? 150 : l * 0.2; }
      else if (kind === 4) { o[0] = cream ? 235 : 30 + l * 0.5; o[1] = cream ? 215 : l * 0.36; o[2] = cream ? 250 : 60 + l * 0.8; }
      else if (kind === 1) { var g = cream ? 245 : 40 + l * 0.86; o[0] = g * 0.95; o[1] = g; o[2] = Math.min(255, g * 1.09); }
      else { var q = cream ? l : 8 + l * 0.42; o[0] = q; o[1] = cream ? q : q * 0.97; o[2] = cream ? q * 0.96 : Math.min(255, q * 1.2); }
    });
  }

  /* ---------- floors ---------- */
  function pattern(c, name, world, scale) { var p = c.createPattern(img[name], 'repeat'), k = world / img[name].width; if (p.setTransform) p.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0])); return p; }
  function tiles(c, W, H, A, B, rng) {
    for (var y = 0; y < H; y += 40) for (var x = 0; x < W; x += 40) {
      var col = mix((x / 40 + y / 40) % 2 ? A : B, '#ffffff', rng() * 0.12);
      c.fillStyle = shade(B, -0.22); c.fillRect(x, y, 40, 40);
      fillRR(c, x + 0.8, y + 0.8, 38.4, 38.4, 4, shade(col, 0.55)); fillRR(c, x + 1.8, y + 1.9, 37.4, 37.3, 3.5, shade(col, -0.1));
      var g = c.createLinearGradient(x, y, x + 40, y + 40); g.addColorStop(0, shade(col, 0.28)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.05));
      rr(c, x + 1.8, y + 1.9, 36.2, 36, 3.5); c.fillStyle = g; c.fill();
      if (rng() < 0.3) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.moveTo(x + 6, y + 14); c.lineTo(x + 14, y + 6); c.lineTo(x + 18, y + 6); c.lineTo(x + 6, y + 18); c.closePath(); c.fill(); }
    }
  }
  function drawRug(c, r, pal, rng) {
    var x = r.x + 7, y = r.y + 7, w = r.w - 14, h = r.h - 14, i, a = pal.rug, b = pal.rug2;
    c.save(); c.shadowColor = 'rgba(70,30,10,0.45)'; c.shadowBlur = 7 * RS; c.shadowOffsetY = 2.5 * RS; fillRR(c, x, y, w, h, 12, b); c.restore();
    c.lineWidth = 1.3; c.lineCap = 'round';                                               // plush fringe
    function tuft(px, py, ang) { for (var q = 0; q < 2; q++) { var L = 4 + rng() * 4, an = ang + (rng() - 0.5) * 0.9; c.strokeStyle = shade(b, rng() * 0.6 - 0.22); c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(an) * L, py + Math.sin(an) * L); c.stroke(); } }
    for (i = 5; i < w - 4; i += 1.4) { tuft(x + i, y + 2, -Math.PI / 2); tuft(x + i, y + h - 2, Math.PI / 2); }
    for (i = 5; i < h - 4; i += 1.4) { tuft(x + 2, y + i, Math.PI); tuft(x + w - 2, y + i, 0); }
    [[8, 8, -2.36], [w - 8, 8, -0.78], [8, h - 8, 2.36], [w - 8, h - 8, 0.78]].forEach(function (p) { for (var q = 0; q < 16; q++) tuft(x + p[0] + Math.cos(p[2]) * 7, y + p[1] + Math.sin(p[2]) * 7, p[2] + (rng() - 0.5) * 1.4); });
    fillRR(c, x + 6, y + 6, w - 12, h - 12, 9, shade(a, -0.2)); fillRR(c, x + 7, y + 7.5, w - 14, h - 15, 8, a);
    c.save(); rr(c, x + 7, y + 7.5, w - 14, h - 15, 8); c.clip();
    for (i = 0; i < w * h / 14; i++) { c.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,30,0.07)'; c.fillRect(x + rng() * w, y + rng() * h, 1.4, 1.4); }
    var row = 0;
    for (var yy = y + 30; yy < y + h - 16; yy += 24, row++) for (var xx = x + 30 + (row % 2) * 16; xx < x + w - 16; xx += 32) {
      for (i = 0; i < 34; i++) { var u = (rng() - 0.5) * 2, v = (rng() - 0.5) * 2; if (Math.abs(u) + Math.abs(v) > 1) continue; circle(c, xx + u * 8, yy + v * 8, 1.5, shade(mix(a, b, 0.55), rng() * 0.3 - 0.08)); }
    }
    c.restore();
    c.strokeStyle = mix(a, b, 0.6); c.lineWidth = 2; rr(c, x + 14, y + 14, w - 28, h - 28, 6); c.stroke();
  }

  /* ---------- furniture: local space, wall side up ---------- */
  function fit(c, s, w, h, over) { over = over == null ? 3 : over; spr(c, s, 0, 0, w + over, h + over); }
  var F = {
    S: function (c, w, h, pal) { var k = w / h; fit(c, sofaSpr(k >= 3.5 ? 'sofa4' : k >= 2.5 ? 'sofa3' : 'sofa2', pal), w, h); },
    A: function (c, w, h, pal) { fit(c, sofaSpr(w / h >= 1.5 ? 'chair2' : 'chair', pal), w, h, 0); },
    B: function (c, w, h, pal) { var k = w / h; fit(c, bedSpr(k >= 2 ? 'bed52' : k >= 1.2 ? 'bed43' : k >= 0.85 ? 'bed11' : 'bed34', pal), w, h, 2); },
    T: function (c, w, h) { if (h > w) { c.rotate(Math.PI / 2); var t = w; w = h; h = t; } var k = w / h; fit(c, k >= 2.5 ? 'tableB' : k >= 1.8 ? 'tableA' : k >= 1.2 ? 'tableC' : 'tableD', w, h, 0); },
    K: function (c, w, h, pal, rng) {
      fillRR(c, -w / 2, -h / 2, w, h, 5, '#a8622c'); fillRR(c, -w / 2, -h / 2, w, h - 5, 5, '#d9c8b4'); fillRR(c, -w / 2 + 1, -h / 2 + 1, w - 2, h - 8, 5, '#fff6ea');
      var g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#f1e3d2'); g.addColorStop(1, '#fbf1e4'); rr(c, -w / 2 + 2, -h / 2 + 2, w - 4, h - 11, 4); c.fillStyle = g; c.fill();
      var n = Math.round(w / 40), rest = ['k_board', 'k_fruit', 'k_coffee', 'k_toast', 'k_plates', 'k_pan'], o = (rng() * 6) | 0;
      for (var i = 0; i < n; i++) { if (i % 4 === 2) continue; var s = i % 4 === 1 ? 'k_hob' : i % 4 === 3 ? 'k_sink' : rest[o++ % 6], big = i % 4 % 2; soft(c, s, -w / 2 + 20 + i * 40, -3, big ? 34 : s === 'k_coffee' ? 22 : 28, big ? 31 : null, 1.5); }
    },
    F: function (c, w, h) { fit(c, w / h > 1.4 ? 'fridge2' : 'fridge1', w, h, 1); },
    W: function (c, w, h) { fit(c, w / h > 1.25 ? 'ward32' : 'ward11', w, h, 0); },
    H: function (c, w, h) { if (w / h < 1.4) return fit(c, 'shelf1', w, h, 1); var s = w / h >= 3 ? 'shelf4' : 'shelf2', n = Math.max(1, Math.round(w / h / (s === 'shelf4' ? 3.7 : 2))), p = w / n; for (var i = 0; i < n; i++) spr(c, s, -w / 2 + p * (i + 0.5), 0, p, h); },
    D: function (c, w, h) { fit(c, 'desk', w, h, 1); },
    P: function (c, w, h, pal, rng) { spr(c, 'plant' + (1 + ((rng() * 8) | 0)), 0, 0, 47, 47); },
    X: function (c, w, h) { fit(c, w / h > 1.4 ? 'crate2' : 'crate1', w, h, 0); },
    O: function (c, w, h) { fit(c, w / h > 2.2 ? 'tub5' : 'tub2', w, h, 1); },
    U: function (c) { spr(c, 'toilet', 0, 0, 27, 41); },
    N: function (c, w, h) { fit(c, w / h > 1.4 ? 'basin2' : 'basin1', w, h, 0); },
    M: function (c, w, h) { fit(c, 'washer', w, h, 0); },
    G: function (c, w, h) { if (h > w) { c.rotate(Math.PI / 2); var t = w; w = h; h = t; } fit(c, 'car', w, h, 0); }
  };
  function soft(c, s, x, y, w, h, d) { c.save(); c.shadowColor = 'rgba(60,25,10,0.4)'; c.shadowBlur = d * 2 * RS; c.shadowOffsetY = d * RS; spr(c, s, x, y, w, h); c.restore(); }
  var FREE = { P: 1, G: 1, T: 1 };
  function drawFurniture(c, f, pal, rng, drop) {
    c.save();
    if (drop) { c.shadowColor = 'rgba(60,24,8,0.55)'; c.shadowBlur = drop * 2 * RS; c.shadowOffsetX = drop * 0.35 * RS; c.shadowOffsetY = drop * RS; }
    c.translate(f.x + f.w / 2, f.y + f.h / 2); var w = f.w, h = f.h;
    if (!FREE[f.c]) { c.rotate(f.dir * Math.PI / 2); if (f.dir % 2) { w = f.h; h = f.w; } }
    if (f.c === 'K' && drop) { fillRR(c, -w / 2, -h / 2, w, h, 5, '#a8622c'); c.shadowColor = 'transparent'; }
    F[f.c](c, w, h, pal, rng); c.restore();
  }

  /* ---------- static layer (with a margin of PAD world px for the outer shadow) ---------- */
  function wallShape(lv, dy) {
    var cv = mk((lv.worldW + PAD * 2) * RS, (lv.worldH + PAD * 2) * RS), c = cv.getContext('2d'); c.scale(RS, RS); c.translate(PAD, PAD + (dy || 0)); c.fillStyle = '#000'; c.beginPath();
    var W = lv.W, H = lv.H, out = function (x, y) { return x < 0 || y < 0 || x >= W || y >= H; }, w = function (x, y) { return !out(x, y) && lv.isWall(x, y); };
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      if (!w(x, y)) continue; var u = w(x, y - 1), d = w(x, y + 1), l = w(x - 1, y), r = w(x + 1, y), R = 8;
      var big = function (a, b) { return (a === 0 || a === W - 1) && (b === 0 || b === H - 1) ? 14 : R; }, q = big(x, y);
      rrc(c, x * T - (l ? 0.4 : 0), y * T - (u ? 0.4 : 0), T + (l ? 0.4 : 0) + (r ? 0.4 : 0), T + (u ? 0.4 : 0) + (d ? 0.4 : 0), u || l ? 0 : q, u || r ? 0 : q, d || r ? 0 : q, d || l ? 0 : q);
    }
    c.fill(); return cv;
  }
  function tint(src, col) { var cv = mk(src.width, src.height), c = cv.getContext('2d'); c.drawImage(src, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, cv.width, cv.height); return cv; }

  function renderStatic(lv) {
    var cv = mk((lv.worldW + PAD * 2) * RS, (lv.worldH + PAD * 2) * RS), c = cv.getContext('2d');
    c.scale(RS, RS); c.translate(PAD, PAD);
    var rng = mulberry32(lv.idx * 7919 + 13), pal = lv.pal, W = lv.W, H = lv.H, x, y;
    var types = { wood: [], tile: [], concrete: [], marble: [] };
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (!lv.wall[y * W + x]) types[lv.floor[y * W + x]].push([x, y]);
    // floor also runs a little under the rounded wall corners
    c.fillStyle = shade(pal.wall, -0.4); c.fillRect(8, 8, lv.worldW - 16, lv.worldH - 16);
    Object.keys(types).forEach(function (k) {
      if (!types[k].length) return;
      c.save(); c.beginPath(); types[k].forEach(function (p) { c.rect(p[0] * T - 9, p[1] * T - 9, T + 18, T + 18); }); c.clip();
      if (k === 'tile') tiles(c, lv.worldW, lv.worldH, pal.tileA, pal.tileB, rng);
      else { c.fillStyle = pattern(c, k === 'wood' ? (pal.wood === 'dark' ? 'wood2' : 'wood') : k, k === 'wood' ? 230 : k === 'marble' ? 320 : 420); c.fillRect(0, 0, lv.worldW, lv.worldH); }
      c.restore();
    });
    lv.rugs.forEach(function (r) { drawRug(c, r, pal, rng); });
    if (!lv.def.night) sun(c, lv, rng);
    var shape = wallShape(lv);
    // ambient shadow of the walls on the floor
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.shadowColor = 'rgba(70,28,8,0.6)'; c.shadowBlur = 13 * RS; c.shadowOffsetX = 2 * RS; c.shadowOffsetY = 5 * RS; c.drawImage(shape, 0, 0); c.restore();
    lv.cables.forEach(function (cb) { drawCable(c, cb); });
    lv.furn.forEach(function (f) {
      if (f.solid) return;
      c.save(); c.shadowColor = 'rgba(50,20,8,0.5)'; c.shadowBlur = 12 * RS; c.shadowOffsetX = 5000 * RS; c.fillStyle = '#000'; rr(c, f.x + 5 - 5000, f.y + 8, f.w - 10, f.h - 10, 10); c.fill(); c.restore();
      [[7, 7], [f.w - 13, 7], [7, f.h - 13], [f.w - 13, f.h - 13]].forEach(function (p) { fillRR(c, f.x + p[0], f.y + p[1], 7, 7, 3, '#8a4a1c'); });
    });
    lv.furn.forEach(function (f, n) { if (f.solid && f.c !== 'P') drawFurniture(c, f, pal, mulberry32(lv.idx * 131 + n), 5); });

    // walls: lit cream top, coloured inner face towards the viewer
    var top = mix('#fbe7d0', pal.wall, 0.2), face = mix(pal.wall, '#b98058', 0.35), k = RS, w = cv.width, h = cv.height;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    c.save(); c.shadowColor = 'rgba(20,40,10,0.5)'; c.shadowBlur = 16 * k; c.shadowOffsetY = 8 * k; c.globalCompositeOperation = 'destination-over'; c.drawImage(shape, 0, 0); c.restore();
    c.drawImage(tint(shape, face), 0, 0);
    var t = mk(w, h), q = t.getContext('2d'), m = mk(w, h), n = m.getContext('2d');
    n.drawImage(shape, 0, 0); n.globalCompositeOperation = 'destination-in'; n.drawImage(shape, 0, -9 * k);           // top face = shape without its lower 9 px
    q.drawImage(tint(m, shade(top, -0.17)), 0, 0); q.globalCompositeOperation = 'source-atop';
    q.drawImage(tint(m, shade(top, 0.75)), -1.2 * k, -2 * k);
    var inn = mk(w, h), z = inn.getContext('2d'); z.drawImage(m, 1.4 * k, 1.7 * k); z.globalCompositeOperation = 'destination-in'; z.drawImage(m, -1.6 * k, -2.4 * k);
    q.drawImage(tint(inn, top), 0, 0);
    c.drawImage(t, 0, 0); c.restore();
    return cv;
  }
  function sun(c, lv, rng) {
    c.save(); c.globalCompositeOperation = 'soft-light';
    for (var i = 0, x = 2 + rng() * 2; x < lv.W - 3; x += 5 + rng() * 4, i++) {
      var tx = Math.floor(x); if (lv.isWall(tx, 1) || lv.isWall(tx + 1, 1)) continue;
      c.save(); c.beginPath(); for (var a = 0; a < lv.W; a++) for (var y = 1; y < 6; y++) { if (lv.isWall(a, y)) continue; c.rect(a * T, y * T, T, T); } c.clip();
      for (var p = 0; p < 2; p++) {
        var X = tx * T + 26 + p * 34, L = 150, g = c.createLinearGradient(0, T, 0, T + L); g.addColorStop(0, 'rgba(255,238,150,0.95)'); g.addColorStop(1, 'rgba(255,238,150,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(X, T); c.lineTo(X + 27, T); c.lineTo(X + 27 - 70, T + L); c.lineTo(X - 80, T + L); c.closePath(); c.fill(); c.fill();
      }
      c.restore();
    }
    c.restore();
  }
  function renderTop(f, pal, seed) {
    var pad = 12, cv = mk((f.w + pad * 2) * RS, (f.h + pad * 2) * RS), c = cv.getContext('2d');
    c.scale(RS, RS); c.translate(pad - f.x, pad - f.y); drawFurniture(c, f, pal, mulberry32(seed), 4);
    return { cv: cv, pad: pad };
  }
  function drawCable(c, cb) {
    c.save(); c.translate(cb.x, cb.y); c.rotate(cb.a); c.lineCap = 'round'; c.lineJoin = 'round';
    [['rgba(50,20,8,0.35)', 7, 3], ['#2a3145', 5.5, 0], ['#ffb21e', 4, -0.4], ['#ffe08a', 1.2, -1.4]].forEach(function (s) {
      c.strokeStyle = s[0]; c.lineWidth = s[1]; c.beginPath();
      for (var i = 0; i <= 26; i++) { var t = i / 26, x = -34 + t * 64, y = Math.sin(t * Math.PI * 2.6 + cb.ph) * 9 + s[2]; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
    });
    var ey = Math.sin(Math.PI * 2.6 + cb.ph) * 9;
    fillRR(c, 40, ey - 5, 7, 2.6, 1, '#c9ced8'); fillRR(c, 40, ey + 2, 7, 2.6, 1, '#c9ced8'); fillRR(c, 28, ey - 7, 14, 14, 4, '#2a3145'); fillRR(c, 29.5, ey - 6, 11, 5, 2.5, '#5a6688');
    c.restore();
  }

  /* ---------- garden around the house ---------- */
  function makeGarden(lv) {
    var rng = mulberry32(lv.idx * 401 + 77), out = [], W = lv.worldW, H = lv.worldH, list = [['bush1', 62], ['bush2', 58], ['bush3', 58], ['bush4', 66], ['tree', 150], ['tulips', 50], ['stone1', 34], ['stone3', 56], ['tree', 130], ['bush2', 50]];
    function add(n, x, y, s) { for (var i = 0; i < out.length; i++) if (Math.hypot(out[i].x - x, out[i].y - y) < (out[i].s + s) * 0.52) return; out.push({ n: n, x: x, y: y, s: s }); }
    add('pond', -190, H * (0.25 + rng() * 0.4), 170); add('bench', W + 130, H * (0.3 + rng() * 0.4), 100);
    for (var i = 0; i < 190; i++) {
      var p = list[(rng() * list.length) | 0], s = p[1] * (0.85 + rng() * 0.35), x = -900 + rng() * (W + 1800), y = -620 + rng() * (H + 1240), m = s * 0.5 + 20;
      if (x > -m && x < W + m && y > -m && y < H + m) continue; add(p[0], x, y, s);
    }
    out.sort(function (a, b) { return (a.n === 'tree') - (b.n === 'tree'); });
    return out;
  }
  function shadowed(name) {
    var key = 'sh|' + name; if (cache[key]) return cache[key]; var s = img[name], p = 26, cv = mk(s.width + p * 2, s.height + p * 2), c = cv.getContext('2d');
    c.shadowColor = 'rgba(15,50,5,0.5)'; c.shadowBlur = 16; c.shadowOffsetX = 5; c.shadowOffsetY = 11; c.drawImage(s, p, p); cv.k = cv.width / s.width; return (cache[key] = cv);
  }
  function drawGarden(c, lv, x0, y0, x1, y1) {
    var lawn = pattern(c, 'grass', 380); c.fillStyle = lawn; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (!lv.garden) lv.garden = makeGarden(lv);
    lv.garden.forEach(function (g) { if (g.x + g.s < x0 || g.x - g.s > x1 || g.y + g.s < y0 || g.y - g.s > y1) return; var s = shadowed(g.n); spr(c, s, g.x, g.y, g.s * s.k); });
  }

  /* ---------- dirt: 34 px stamps at DR resolution, drawn centred on dirty cells ---------- */
  var DS = 36;
  function makeDust() {
    var rnd = mulberry32(77);
    return [[0, 1, 2, 3, 4, 5, 6, 7], [8, 9, 10, 11], [12, 13], [14, 15]].map(function (ids, ty) {
      var out = [], big = ty ? [23, 27] : [17, 20, 23];
      (ty ? ids : [0, 2, 5]).forEach(function (id) {
        for (var v = 0; v < (ty ? 8 : 6); v++) {
          var cv = mk(DS * DR, DS * DR), c = cv.getContext('2d'); c.scale(DR, DR); c.translate(DS / 2, DS / 2);
          c.shadowColor = 'rgba(50,25,10,0.42)'; c.shadowBlur = 2 * DR; c.shadowOffsetY = 1.1 * DR;
          c.rotate(rnd() * TAU); if (rnd() < 0.5) c.scale(-1, 1); if (!ty) hair(c, rnd, v); else spr(c, 'dust' + id, 0, 0, big[v % big.length] + rnd() * 2); out.push(cv);
        }
      });
      return out;
    });
  }

  function hair(c, rnd, v) { // curls and lost threads on top of the fluff
    var a0 = rnd() * TAU, a1 = 2.2 + rnd() * 2.6, r0 = 3 + rnd() * 3; c.strokeStyle = ['#9a8c99', '#a597a4', '#d98a9b', '#8a7c89', '#7fa6d8', '#a597a4'][v % 6]; c.lineWidth = 0.9; c.lineCap = 'round'; c.shadowColor = 'transparent';
    c.beginPath(); for (var i = 0; i <= 14; i++) { var t = i / 14, q = r0 * (1 - t * 0.45); c.lineTo(Math.cos(a0 + a1 * t) * q, Math.sin(a0 + a1 * t) * q); } c.stroke();
    circle(c, 7 - rnd() * 14, 6 - rnd() * 12, 1.1, '#f6c66a'); circle(c, 7 - rnd() * 14, 6 - rnd() * 12, 0.8, '#6f6272');
  }
  function makePuffs(cols) {
    return cols.map(function (col) {
      var cv = mk(40, 40), c = cv.getContext('2d'), g = c.createRadialGradient(17, 14, 1, 20, 20, 19), q = rgb(col).join(',');
      g.addColorStop(0, 'rgba(' + q + ',1)'); g.addColorStop(0.45, 'rgba(' + q + ',0.75)'); g.addColorStop(1, 'rgba(' + q + ',0)'); c.fillStyle = g; c.fillRect(0, 0, 40, 40); return cv;
    });
  }

  /* ---------- robot ---------- */
  function drawRobot(c, x, y, ang, o) {
    var t = o.t || 0, R = 18.5, sq = o.bump > 0 ? 1 - o.bump * 0.28 : 1;
    c.save(); c.translate(x, y);
    var g = c.createRadialGradient(2, 5, R * 0.6, 2, 5, R * 1.35); g.addColorStop(0, 'rgba(45,18,6,0.55)'); g.addColorStop(1, 'rgba(45,18,6,0)'); c.fillStyle = g; c.beginPath(); c.arc(2, 5, R * 1.35, 0, TAU); c.fill();
    c.save(); c.rotate(ang); c.scale(sq, 2 - sq);
    var bl = 21 + (o.brushR - 20) * 1.35;
    [-0.95, 0.95].forEach(function (s, k) { spr(c, 'sbrush', Math.cos(s) * (R - 2), Math.sin(s) * (R - 2), bl, null, (k ? -1 : 1) * t * (o.sucking ? 20 : 3)); });
    if (!o.id || o.id === 'classic') spr(c, 'robot', 0, 0, R * 2 + 0.6);
    else { // painted skins share one crop: the shell is 304 of its 516 pixels
      if (o.id === 'rocket') for (var fl = 0; fl < 2; fl++) { var fk = 1.12 + Math.sin(t * (23 + fl * 9) + fl * 2) * 0.13 + (o.sucking ? 0.12 : 0); c.save(); c.translate(-20, 0); c.scale(fk, 0.96 + Math.sin(t * 31 + fl) * 0.07); c.globalAlpha = 0.75; spr(c, 'rt_flame', 20, 0, 63.8); c.restore(); }
      spr(c, 'rt_' + o.id, 0, 0, 63.8);
    }
    if (o.bump > 0) { c.strokeStyle = 'rgba(255,110,90,0.9)'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, R - 1.5, -0.95, 0.95); c.stroke(); }
    // charge arc on the ring
    var bat = o.battery == null ? 1 : o.battery; c.lineCap = 'round'; c.lineWidth = 1.7; c.strokeStyle = 'rgba(20,30,60,0.35)'; c.beginPath(); c.arc(0, 0, 9.8, 0, TAU); c.stroke();
    c.strokeStyle = bat < 0.25 ? '#ff5a4d' : bat < 0.5 ? '#ffc53d' : (o.ring || '#2ff0d8'); c.beginPath(); c.arc(0, 0, 9.8, Math.PI - Math.PI * bat, Math.PI + Math.PI * bat); c.stroke();
    c.restore();
    // the face stays upright and looks where the robot goes
    var ec = o.ledColor || '#7df9ff', fx = Math.cos(ang) * 1.9, fy = Math.sin(ang) * 1.6, f = o.face;
    c.save(); c.beginPath(); c.arc(0, 0, 8.8, 0, TAU); c.clip(); c.translate(fx, fy); c.scale(1.12, 1.12);
    c.shadowColor = ec; c.shadowBlur = 7; c.strokeStyle = c.fillStyle = ec; c.lineWidth = 1.5; c.lineCap = 'round';
    [-3.1, 3.1].forEach(function (ex) {
      c.beginPath();
      if (f === 'dizzy') { c.arc(ex, -1, 1.9, t * 10, t * 10 + 4.4); c.stroke(); }
      else if (f === 'full') { c.moveTo(ex - 1.6, -2.6); c.lineTo(ex + 1.6, 0.6); c.moveTo(ex + 1.6, -2.6); c.lineTo(ex - 1.6, 0.6); c.stroke(); }
      else if (f === 'sleep') { c.moveTo(ex - 1.7, -0.6); c.lineTo(ex + 1.7, -0.6); c.stroke(); }
      else if (f === 'happy') { c.arc(ex, -0.4, 1.9, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }
      else { c.ellipse(ex, -1, 1.35, (t % 3.2) < 0.12 ? 0.35 : 2, 0, 0, TAU); c.fill(); }
    });
    c.lineWidth = 1.2; c.beginPath();
    if (f === 'full') c.arc(0, 5, 1.8, Math.PI * 1.15, Math.PI * 1.85); else if (f === 'dizzy' || f === 'sleep') c.arc(0, 3, 0.9, 0, TAU); else c.arc(0, 1.5, f === 'happy' ? 2.3 : 1.7, 0.35, Math.PI - 0.35);
    c.stroke(); c.restore();
    c.restore();
  }
  function star5(c, x, y, r, col) { c.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = col; c.fill(); }

  /* ---------- cats ---------- */
  function drawCat(c, cat, t) {
    var kind = cat.kind || 0, k = 0.36, st = cat.state, z = cat.z || 0, out = st === 'fly' || st === 'down', run = st === 'flee' || st === 'hunt' || st === 'swipe' || st === 'jump', walking = !out && st !== 'ride' && st !== 'wind' && (cat.moving || run || st === 'walk');
    c.save(); c.translate(cat.x, cat.y);
    if (st !== 'ride') {
      var g = c.createRadialGradient(1, 4, 5, 1, 4, 21); g.addColorStop(0, 'rgba(45,18,6,0.45)'); g.addColorStop(1, 'rgba(45,18,6,0)'); c.save(); c.rotate(walking ? cat.ang : 0); c.scale(1.15, 0.85); c.fillStyle = g; c.beginPath(); c.arc(1, 4, 21, 0, TAU); c.fill(); c.restore();
      if (cat.mode && !out && st !== 'sleep') { c.strokeStyle = cat.mode === 'angry' ? 'rgba(232,40,30,0.75)' : 'rgba(150,80,230,0.75)'; c.lineWidth = 2; c.setLineDash([7, 5]); c.lineDashOffset = -t * 14; c.beginPath(); c.arc(0, 2, 23 + (st === 'wind' ? Math.sin(t * 40) * 2 : 0), 0, TAU); c.stroke(); c.setLineDash([]); }
    }
    c.save(); c.translate(0, st === 'ride' ? -13 + Math.sin(t * 13) * 2 : -z); var zs = 1 + z / 90; c.scale(zs, zs);
    var n, w, hx = 0, hy = -20;
    if (st === 'sleep' || out) { n = 'catsleep'; w = 1 + Math.sin(t * 2.4 + (cat.seed || 0)) * 0.035; c.rotate(cat.spin || 0); c.scale(w, st === 'down' ? -w : w); spr(c, fur(n, kind), 0, 0, img[n].width * k); }
    else if (!walking) { n = 'catsit'; if (Math.cos(cat.ang) < 0) c.scale(-1, 1); c.rotate(st === 'ride' ? Math.sin(t * 13) * 0.14 : st === 'wind' ? Math.sin(t * 45) * 0.05 : Math.sin(t * 3 + (cat.seed || 0)) * 0.07); c.scale(st === 'wind' ? 1.12 : 1, st === 'wind' ? 0.84 : 1 + Math.sin(t * 6) * 0.02); spr(c, fur(n, kind), 0, -3, img[n].width * k); }
    else {
      var ph = t * (run ? 9 : 7) + (cat.seed || 0), i = Math.floor(ph) % (run ? 2 : 4); n = run ? 'catr' + i : 'cat' + i;
      var hop = run ? Math.abs(Math.sin(ph * Math.PI / 2)) : 0; c.rotate(cat.ang + Math.sin(ph * Math.PI / 2) * (run ? 0.03 : 0.06)); c.scale(1 + hop * 0.08, 1 + hop * 0.08);
      // frames share the head position, so the body does not jitter
      var s = fur(n, kind), W = s.width * k, H = s.height * k; c.drawImage(s, 24 - W, -H / 2, W, H); hx = 13; hy = 0;
      if (st === 'swipe') { c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.lineCap = 'round'; for (i = -1; i < 2; i++) { c.beginPath(); c.arc(16, i * 6, 17, -0.9, 0.7); c.stroke(); } }
    }
    if (cat.mode === 'rider' && !out && st !== 'sleep') hat(c, hx, hy);
    c.restore();
    if (st === 'down') for (var q = 0; q < 3; q++) star5(c, Math.cos(t * 5 + q * 2.09) * 17, -14 + Math.sin(t * 5 + q * 2.09) * 6, 4.4, '#ffd23f');
    if (cat.mode === 'angry' && !out && st !== 'sleep') { c.save(); c.translate(14, -24 - Math.sin(t * 8) * 1.5); c.strokeStyle = '#fff'; c.lineCap = 'round'; for (q = 0; q < 2; q++) { c.lineWidth = q ? 2.6 : 5; if (q) c.strokeStyle = '#e8281e'; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (d) { c.beginPath(); c.moveTo(d[0] * 6.5, d[1] * 2); c.quadraticCurveTo(d[0] * 2, d[1] * 2, d[0] * 2, d[1] * 6.5); c.stroke(); }); } c.restore(); }
    if (st === 'wind') { c.font = '900 26px Nunito, sans-serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = '#7a120b'; c.strokeText('!', 0, -36); c.fillStyle = '#ffd23f'; c.fillText('!', 0, -36); }
    c.restore();
  }

  function hat(c, x, y) { // seen from above or in front, it reads as a cowboy hat
    c.save(); c.translate(x, y); c.rotate(-0.1); c.fillStyle = 'rgba(40,15,5,0.35)'; c.beginPath(); c.ellipse(0.5, 2, 12.5, 6.6, 0, 0, TAU); c.fill();
    c.fillStyle = '#6b3512'; c.beginPath(); c.ellipse(0, 0.6, 12.5, 6.4, 0, 0, TAU); c.fill(); c.fillStyle = '#a65a24'; c.beginPath(); c.ellipse(0, -0.5, 12, 5.8, 0, 0, TAU); c.fill();
    c.fillStyle = '#e8384a'; c.beginPath(); c.ellipse(0, -1.6, 7, 4.2, 0, 0, TAU); c.fill(); c.fillStyle = '#c9783a'; c.beginPath(); c.ellipse(0, -3.4, 6.4, 4, 0, 0, TAU); c.fill(); c.fillStyle = '#e09a58'; c.beginPath(); c.ellipse(-1.6, -4.6, 2.8, 1.4, -0.3, 0, TAU); c.fill(); c.restore();
  }
  function catPic(kind) { var cv = mk(110, 110), c = cv.getContext('2d'); c.translate(55, 66); c.scale(2.1, 2.1); drawCat(c, { x: 0, y: 0, ang: 0, state: 'sit', kind: kind, mode: kind === 3 ? 'angry' : 'rider', seed: 0 }, 0.3); return cv.toDataURL(); }
  function drawPaw(c, p) {
    c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = 'rgba(96,56,26,0.85)';
    c.beginPath(); c.ellipse(-1.5, 0, 4.4, 4.8, 0, 0, TAU); c.fill(); [[4, -4.6], [6.2, -1.6], [6.2, 1.6], [4, 4.6]].forEach(function (q) { c.beginPath(); c.ellipse(q[0], q[1], 2, 1.5, 0, 0, TAU); c.fill(); }); c.fillStyle = 'rgba(160,108,66,0.8)'; c.beginPath(); c.ellipse(-2, -0.8, 2, 2.4, 0, 0, TAU); c.fill(); c.restore();
  }
  function undies(c, s, t) {
    c.save(); c.translate(s.x, s.y - (s.z || 0)); c.rotate(s.a); c.scale(s.scale || 1, s.scale || 1); c.lineJoin = 'round';
    function shape() { c.beginPath(); c.moveTo(-14, -8); c.quadraticCurveTo(0, -5.5, 14, -8); c.lineTo(15, 0); c.quadraticCurveTo(7, 1, 4.5, 10); c.quadraticCurveTo(0, 12, -4.5, 10); c.quadraticCurveTo(-7, 1, -15, 0); c.closePath(); }
    c.save(); c.translate(1, 3); c.fillStyle = 'rgba(45,18,6,0.35)'; shape(); c.fill(); c.restore();
    var g = c.createLinearGradient(0, -9, 0, 12); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#cfc6e6'); shape(); c.fillStyle = g; c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#6d5a8e'; c.stroke();
    c.save(); shape(); c.clip(); c.fillStyle = '#ff5d7e'; c.fillRect(-16, -10, 32, 5); c.fillStyle = '#ffd0da'; c.fillRect(-16, -8.4, 32, 1.1); [[-8, -1], [0, 1.5], [8, -1], [0, 7.5]].forEach(function (h) { c.beginPath(); c.moveTo(h[0], h[1] + 2.4); c.bezierCurveTo(h[0] - 4, h[1] - 0.8, h[0] - 1.6, h[1] - 3, h[0], h[1] - 0.9); c.bezierCurveTo(h[0] + 1.6, h[1] - 3, h[0] + 4, h[1] - 0.8, h[0], h[1] + 2.4); c.fillStyle = '#ff5d7e'; c.fill(); }); c.fillStyle = 'rgba(176,150,60,0.4)'; c.beginPath(); c.ellipse(-3, 5, 3.4, 2.2, 0.3, 0, TAU); c.fill(); c.restore();
    c.rotate(-s.a); c.lineWidth = 2; c.lineCap = 'round'; for (var i = -1; i < 2; i++) { var u = ((t || 0) * 0.7 + i * 0.33 + (s.ph || 0) + 5) % 1; c.strokeStyle = 'rgba(120,176,50,' + Math.sin(u * Math.PI) * 0.85 + ')'; c.beginPath(); for (var j = 0; j <= 6; j++) c.lineTo(i * 9 + Math.sin(j * 1.3 + (t || 0) * 4) * 2, -11 - u * 12 - j * 1.6); c.stroke(); }
    c.restore();
  }

  /* ---------- items ---------- */
  function drawSock(c, s, t) { if (s.undies) { undies(c, s, t); return; } var k = s.scale == null ? 1 : s.scale; if (k <= 0.02) return; c.save(); c.translate(s.x, s.y - (s.z || 0)); c.save(); c.translate(1.5, 3 + (s.z || 0)); c.rotate(s.a); c.globalAlpha *= 0.3; spr(c, pixels('sock1', 'sil', function (o) { o[0] = 45; o[1] = 18; o[2] = 6; }), 0, 0, 25 * k); c.restore(); c.rotate(s.a); spr(c, 'sock' + (s.kind || 1), 0, 0, 25 * k); c.restore(); }
  function drawPuddle(c, p, t) {
    var k = Math.sqrt(Math.max(0, p.hp)); if (k <= 0.02) return;
    c.save(); c.translate(p.x, p.y); c.rotate(p.ph * 6 > 3 ? 0.3 : -0.2); c.scale(k * (1 + Math.sin(t * 2 + p.ph * 6) * 0.018), k * (1 + Math.cos(t * 2.3 + p.ph * 6) * 0.018)); c.globalAlpha = p.oil ? 0.92 : 0.84; spr(c, p.oil ? 'oil' : 'puddle', 0, 0, p.r * 2.5); c.globalAlpha = 1;
    var s = (t * 0.6 + p.ph) % 1; c.strokeStyle = 'rgba(255,255,255,' + 0.45 * (1 - s) + ')'; c.lineWidth = 1.3; c.beginPath(); c.ellipse(p.r * 0.1, p.r * 0.1, p.r * 0.8 * s, p.r * 0.6 * s, 0, 0, TAU); c.stroke(); c.restore();
  }
  function drawCoin(c, x, y, t, sc) {
    sc = sc || 1; var b = Math.sin(t * 4) * 2, w = 20 * sc * (0.55 + 0.45 * Math.abs(Math.cos(t * 2.2)));
    c.fillStyle = 'rgba(45,18,6,0.28)'; c.beginPath(); c.ellipse(x, y + 9 * sc, w * 0.42, 3 * sc, 0, 0, TAU); c.fill(); spr(c, 'coin', x, y - 3 * sc + b * sc, w, 20 * sc);
  }
  function drawPower(c, id, x, y, size) { spr(c, 'pw_' + id, x, y, size); }
  function drawDock(c, d, t, active) {
    c.save(); c.translate(d.x, d.y); c.rotate(d.a || 0);
    var gl = 0.55 + Math.sin(t * 3) * 0.2 + (active ? 0.3 : 0), g = c.createRadialGradient(0, 0, 6, 0, 0, 34);
    g.addColorStop(0, 'rgba(90,255,150,' + 0.5 * gl + ')'); g.addColorStop(1, 'rgba(90,255,150,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 34, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(190,255,205,' + (0.55 + 0.45 * gl) + ')'; c.lineWidth = 2.6; c.lineCap = 'round'; c.setLineDash([6, 6]); c.lineDashOffset = -t * 18; c.beginPath(); c.arc(0, 0, 21, 0, TAU); c.stroke(); c.setLineDash([]);
    c.fillStyle = 'rgba(45,18,6,0.3)'; rr(c, -24, -16, 18, 36, 8); c.fill(); spr(c, 'dock', -17, 0, 20, 37); c.restore();
  }

  return { T: T, RS: RS, PAD: PAD, DS: DS, DR: DR, mulberry32: mulberry32, shade: shade, mix: mix, rr: rr, mk: mk, circle: circle, spr: spr, img: img, load: load, star5: star5,
    renderStatic: renderStatic, renderTop: renderTop, makeDust: makeDust, makePuffs: makePuffs, drawGarden: drawGarden, drawRobot: drawRobot, drawCat: drawCat, drawPaw: drawPaw, catPic: catPic, drawSock: drawSock,
    drawPuddle: drawPuddle, drawCoin: drawCoin, drawDock: drawDock, drawPower: drawPower };
})();
