window.startGame = function () {
  'use strict';
  var T = 40, CELL = 8, CPT = 5, RR = 17, TAU = Math.PI * 2;
  var LANG = SDK.lang(), L = I18N[LANG] || I18N.en;
  document.documentElement.lang = LANG;
  document.title = L.title;
  var $ = function (id) { return document.getElementById(id); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var hypot = Math.hypot;
  function angLerp(a, b, t) { var d = ((b - a + Math.PI * 3) % TAU) - Math.PI; return a + d * t; }

  /* ---------------- save ---------------- */
  var DEF_SAVE = { unlocked: 1, stars: [], coins: 0, upg: { bin: 0, brush: 0, speed: 0, battery: 0 }, sound: true, music: true, played: 0, done: 0 };
  var save = Object.assign({}, DEF_SAVE, Save.load('save_v1') || {});
  save.upg = Object.assign({}, DEF_SAVE.upg, save.upg || {});
  if (!Array.isArray(save.stars)) save.stars = [];
  function persist() { Save.save('save_v1', save); }

  var UPG = {
    bin: { vals: [450, 600, 780, 980, 1200, 1500] },
    brush: { vals: [25, 29, 33, 37, 41, 46] },
    speed: { vals: [188, 206, 224, 244, 264, 286] },
    battery: { vals: [60, 72, 86, 102, 120, 140] }
  };
  var UPG_ICON = { bin: 'bin', brush: 'brush', speed: 'robot', battery: 'battery' };
  var UPG_KEYS = ['bin', 'brush', 'speed', 'battery'];
  var COST = [15, 30, 55, 85, 125];
  var DIRT = 1.55, TIME = 0.72, FIN = 0.9, STAR = [0.6, 0.75, FIN]; // the room is finished at 90%
  var PAW_W = 4, PUDDLE_W = 25, STUCK_T = 4.5;
  // extra cats by room (rooms 16-30 repeat 1-15) and dirt mix: 0 dust, 1 crumbs, 2 soil, 3 fur, 4 jam, 5 confetti
  var ANGRY = { 5: 1, 7: 1, 10: 1, 12: 1, 13: 1, 14: 1 }, RIDER = { 8: 1, 9: 1, 11: 1, 12: 1, 14: 1 };
  var MIX = [[7, 0, 0, 0, 0, 3], [3, 4, 0, 0, 3], [5, 2, 0, 4], [6, 0, 0, 4], [6, 0, 0, 3, 0, 1], [3, 0, 0, 0, 2, 5], [6, 2, 0, 0, 0, 2], [3, 4, 0, 0, 3], [5, 0, 0, 5], [5, 0, 3, 2], [3, 0, 4, 3], [6, 0, 4], [4, 2, 0, 2, 2], [5, 0, 0, 0, 2, 3], [3, 1, 1, 2, 2, 2]];
  var PAWS = [0, 0, 1, 1, 2, 1, 1, 1, 1, 2, 2, 2, 2, 1, 2];
  // main balance numbers, 1 = as designed
  var CFG = { speed: 1, brush: 1, bag: 1, battery: 1, time: 1, dust: 1, cats: 1, mess: 1, power: 1, coins: 1, price: 1, hit: 1 };
  function price(n) { return Math.max(1, Math.round(n * CFG.price)); }
  
  function stat(k) { return Math.round(UPG[k].vals[save.upg[k]] * CFG[k === 'bin' ? 'bag' : k]); }

  var PAL_DEF = { wall: '#7b6d8d', rug: '#ef7b6a', rug2: '#ffd2a6', sofa: '#3fa7a0', bed: '#8fb3e8', tileA: '#f6efe2', tileB: '#e9dcc6', wood: 'light' };
  var FURN = { S: 1, A: 1, K: 1, F: 1, W: 1, H: 1, D: 1, P: 1, X: 1, O: 1, U: 1, N: 1, M: 1, G: 1, T: 0, B: 0 };
  var SINGLE = { P: 1, U: 1, M: 1 };
  var SOCK_COLORS = [['#8fbdf5', 1], ['#ffcf3a', 2], ['#a874f0', 3]];
  var TIPS = { 0: 'tip_0', 1: 'tip_1', 2: 'tip_2', 3: 'tip_3', 4: 'tip_4', 5: 'tip_angry', 6: 'tip_6', 8: 'tip_rider', 9: 'tip_9', 10: 'tip_10', 15: 'tip_15' };
  var TIP_PIC = { 1: 'puddle', 2: 'catsit', 3: 'sock1', 4: 'pw_turbo', 5: '@3', 6: 'i_shop', 8: '@4', 9: 'coin', 10: 'catr0', 15: 'i_moon' };
  var POWERS = [
    { id: 'turbo', col: '#ffd23f', w: 3 }, { id: 'mega', col: '#7df9ff', w: 3 }, { id: 'magnet', col: '#ff6b6b', w: 2 },
    { id: 'catnip', col: '#6ee08f', w: 2, cats: true }, { id: 'battery', col: '#8fd7ff', w: 2 }, { id: 'clock', col: '#ffbe5c', w: 2 }
  ];
  var PW_NAME = {
    ru: { turbo: 'Турбо!', mega: 'Мега-щётки!', magnet: 'Магнит!', catnip: 'Коты уснули!', battery: '+50% заряда', clock: '+10 сек' },
    en: { turbo: 'Turbo!', mega: 'Mega brush!', magnet: 'Magnet!', catnip: 'Cats asleep!', battery: '+50% battery', clock: '+10 sec' }
  }[LANG];
  var COMBO_AT = [0, 90, 240, 480, 800], COMBO_HOLD = 1.3;
  var SUCK_COL = [['#a89b8e', '#c9beb2', '#7d7065'], ['#e0a94f', '#c98b3a', '#f2cf8a'], ['#5e3f28', '#7a5236', '#4cb85c'], ['#f2994a', '#ffb877', '#fff2e6'], ['#e2386b', '#ff7fa3', '#ffd0dc'], ['#ff5d8f', '#ffd23f', '#4fc3f7', '#6ee08f', '#b98cff']];
  var lastBuzz = 0;
  function buzz(ms) { if (isTouch && navigator.vibrate && animT - lastBuzz > 0.08) { lastBuzz = animT; try { navigator.vibrate(ms); } catch (e) { /* ignore */ } } }
  var COMBO_COL = ['#ffffff', '#7df9ff', '#6effb4', '#ffd23f', '#ff7a2e', '#ff4dd2'];
  var DUST = Art.makeDust();
  // the control scheme follows the device, not the window width; a hybrid switches when it is actually touched
  var isTouch = window.matchMedia('(pointer: coarse)').matches || !window.matchMedia('(any-pointer: fine)').matches;
  document.body.classList.toggle('touch', isTouch);

  /* ---------------- canvas ---------------- */
  var cv = $('c'), ctx = cv.getContext('2d');
  var VW = 0, VH = 0, DPR = 1, rem = 16, cam = { x: 0, y: 0, s: 1, init: false };
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    VW = window.innerWidth; VH = window.innerHeight;
    cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
    cv.style.width = VW + 'px'; cv.style.height = VH + 'px'; rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  }
  window.addEventListener('resize', function () { resize(); cam.init = false; fitPanel(); }); resize();

  /* ---------------- level building ---------------- */
  function overlapsAt(lv, px, py, r) {
    var x0 = Math.floor((px - r) / T), x1 = Math.floor((px + r) / T), y0 = Math.floor((py - r) / T), y1 = Math.floor((py + r) / T);
    for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) {
      if (!lv.isWall(tx, ty)) continue;
      var nx = clamp(px, tx * T, tx * T + T), ny = clamp(py, ty * T, ty * T + T);
      if ((px - nx) * (px - nx) + (py - ny) * (py - ny) < r * r) return true;
    }
    for (var i = 0; i < lv.solids.length; i++) {
      var s = lv.solids[i];
      nx = clamp(px, s.x, s.x + s.w); ny = clamp(py, s.y, s.y + s.h);
      if ((px - nx) * (px - nx) + (py - ny) * (py - ny) < r * r) return true;
    }
    return false;
  }

  function buildLevel(idx) {
    var def = LEVELS[idx];
    var pal = Object.assign({}, PAL_DEF, def.pal || {});
    var theme = def.theme || 'wood';
    var rows = def.map.split('\n').map(function (r) { return r.replace(/\s+$/, ''); }).filter(function (r) { return r.length; });
    var H = rows.length, W = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    var g = rows.map(function (r) { while (r.length < W) r += '#'; return r; });
    var ch = function (x, y) { return (x < 0 || y < 0 || x >= W || y >= H) ? '#' : g[y][x]; };
    var rng = Art.mulberry32(idx * 9973 + 7);
    var lv = { idx: idx, def: def, pal: pal, W: W, H: H, worldW: W * T, worldH: H * T, furn: [], rugs: [], cables: [], items: [], plants: [] };
    lv.wall = new Uint8Array(W * H);
    var x, y, i;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (ch(x, y) === '#') lv.wall[y * W + x] = 1;
    lv.isWall = function (x, y) { return x < 0 || y < 0 || x >= W || y >= H || lv.wall[y * W + x] === 1; };
    lv.floor = new Array(W * H);
    for (i = 0; i < W * H; i++) lv.floor[i] = theme;
    var seen = new Uint8Array(W * H);
    function nearTile(cells, letter) {
      var tile = 0, other = 0;
      cells.forEach(function (p) {
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          var c2 = ch(p[0] + d[0], p[1] + d[1]);
          if (c2 === ',') tile++; else if (c2 !== '#' && c2 !== letter) other++;
        });
      });
      return tile > other;
    }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var c = ch(x, y); i = y * W + x;
      if (c === ',') lv.floor[i] = 'tile';
      if (seen[i]) continue;
      if (c in FURN || c === ':') {
        var cells = [[x, y]]; seen[i] = 1;
        if (!SINGLE[c]) {
          var st = [[x, y]];
          while (st.length) {
            var p = st.pop();
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
              var nx = p[0] + d[0], ny = p[1] + d[1];
              if (ch(nx, ny) === c && !seen[ny * W + nx]) { seen[ny * W + nx] = 1; st.push([nx, ny]); cells.push([nx, ny]); }
            });
          }
        }
        var mnx = 1e9, mny = 1e9, mxx = -1, mxy = -1;
        cells.forEach(function (p) { mnx = Math.min(mnx, p[0]); mny = Math.min(mny, p[1]); mxx = Math.max(mxx, p[0]); mxy = Math.max(mxy, p[1]); });
        var comp = { c: c, tx: mnx, ty: mny, tw: mxx - mnx + 1, th: mxy - mny + 1 };
        comp.x = comp.tx * T; comp.y = comp.ty * T; comp.w = comp.tw * T; comp.h = comp.th * T;
        if (c !== ':' && theme !== 'tile' && nearTile(cells, c)) cells.forEach(function (p) { lv.floor[p[1] * W + p[0]] = 'tile'; });
        if (c === ':') lv.rugs.push(comp);
        else {
          comp.solid = FURN[c] === 1;
          comp.dir = orient(lv, comp);
          comp.alpha = 1;
          lv.furn.push(comp);
          if (c === 'P') lv.plants.push(comp);
        }
      } else if (c === 'C' || c === '~') {
        if (theme !== 'tile' && nearTile([[x, y]], c)) lv.floor[i] = 'tile';
        if (c === 'C') {
          lv.dock = { x: x * T + T / 2, y: y * T + T / 2, a: 0 };
          if (lv.isWall(x - 1, y)) lv.dock.a = 0; else if (lv.isWall(x + 1, y)) lv.dock.a = Math.PI;
          else if (lv.isWall(x, y + 1)) lv.dock.a = -Math.PI / 2; else if (lv.isWall(x, y - 1)) lv.dock.a = Math.PI / 2;
        } else lv.cables.push({ x: x * T + T / 2, y: y * T + T / 2, a: rng() * Math.PI, ph: rng() * 6 });
      }
    }
    if (!lv.dock) lv.dock = { x: T * 1.5, y: T * 1.5, a: 0 };
    lv.solids = lv.furn.filter(function (f) { return f.solid; }).map(function (f) {
      var ins = f.c === 'P' ? 7 : f.c === 'U' ? 5 : 2;
      return { x: f.x + ins, y: f.y + ins, w: f.w - ins * 2, h: f.h - ins * 2 };
    });
    lv.cables.forEach(function (cb) { cb.x1 = cb.x - Math.cos(cb.a) * 30; cb.y1 = cb.y - Math.sin(cb.a) * 30; cb.x2 = cb.x + Math.cos(cb.a) * 30; cb.y2 = cb.y + Math.sin(cb.a) * 30; });

    /* cell grids */
    var CW = W * CPT, CH = H * CPT, N = CW * CH;
    lv.CW = CW; lv.CH = CH;
    var blocked = new Uint8Array(N), can = new Uint8Array(N);
    for (var cy = 0; cy < CH; cy++) for (var cx = 0; cx < CW; cx++) {
      var px = cx * CELL + 4, py = cy * CELL + 4, k = cy * CW + cx;
      var b = lv.isWall((px / T) | 0, (py / T) | 0);
      if (!b) for (var s = 0; s < lv.furn.length; s++) { var f = lv.furn[s]; if (f.solid && px > f.x && px < f.x + f.w && py > f.y && py < f.y + f.h) { b = true; break; } }
      blocked[k] = b ? 1 : 0;
      can[k] = (!b && !overlapsAt(lv, px, py, RR)) ? 1 : 0;
    }
    var reach = new Uint8Array(N);
    var dc = ((lv.dock.y / CELL) | 0) * CW + ((lv.dock.x / CELL) | 0);
    var q = [dc]; reach[dc] = 1;
    while (q.length) {
      var cur = q.pop(), qx = cur % CW, qy = (cur / CW) | 0;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = qx + d[0], ny = qy + d[1];
        if (nx < 0 || ny < 0 || nx >= CW || ny >= CH) return;
        var j = ny * CW + nx;
        if (can[j] && !reach[j]) { reach[j] = 1; q.push(j); }
      });
    }
    var offs = [];
    for (var oy = -3; oy <= 3; oy++) for (var ox = -3; ox <= 3; ox++) if ((ox * ox + oy * oy) * 64 <= 18 * 18) offs.push([ox, oy]);
    var cleanable = new Uint8Array(N);
    for (k = 0; k < N; k++) {
      if (!reach[k]) continue;
      var kx = k % CW, ky = (k / CW) | 0;
      for (var o = 0; o < offs.length; o++) {
        var ax = kx + offs[o][0], ay = ky + offs[o][1];
        if (ax < 0 || ay < 0 || ax >= CW || ay >= CH) continue;
        var j2 = ay * CW + ax;
        if (!blocked[j2]) cleanable[j2] = 1;
      }
    }
    lv.blocked = blocked; lv.reach = reach; lv.cleanable = cleanable;

    /* dust */
    lv.dirty = new Uint8Array(N); lv.dtype = new Uint8Array(N); lv.pile = new Int16Array(N); lv.piles = [null];
    var mix = MIX[idx % 15], mixSum = mix.reduce(function (a, b) { return a + b; }, 0);
    function pickDirt() { var q = rng() * mixSum; for (var a = 0; a < mix.length; a++) { q -= mix[a]; if (q < 0) return a; } return 0; }
    var cleanList = [];
    for (k = 0; k < N; k++) if (cleanable[k]) cleanList.push(k);
    var target = Math.floor(cleanList.length * Math.min(0.56, def.density * DIRT)), count = 0;
    function setD(j, t, p) { if (!lv.dirty[j] && cleanable[j]) { lv.dirty[j] = 1; lv.dtype[j] = t; lv.pile[j] = p || 0; count++; } }
    cleanList.forEach(function (j) {
      var jx = j % CW, jy = (j / CW) | 0, edge = false;
      for (var dy = -1; dy <= 1 && !edge; dy++) for (var dx = -1; dx <= 1; dx++) {
        var ex = jx + dx, ey = jy + dy;
        if (ex < 0 || ey < 0 || ex >= CW || ey >= CH || blocked[ey * CW + ex]) { edge = true; break; }
      }
      if (edge && rng() < 0.4) setD(j, 0);
    });
    lv.furn.forEach(function (f) {
      if (f.solid) return;
      for (var yy = f.y / CELL; yy < (f.y + f.h) / CELL; yy++) for (var xx = f.x / CELL; xx < (f.x + f.w) / CELL; xx++) if (rng() < 0.55) setD(yy * CW + xx, 0);
    });
    var guard = 0;
    while (count < target && guard++ < 800) {
      var ci = cleanList[(rng() * cleanList.length) | 0], bx = ci % CW, by = (ci / CW) | 0;
      var t = pickDirt(), r = t === 4 ? 2.6 + rng() * 2.6 : 3 + rng() * 4.4, rc = Math.ceil(r); lv.piles.push({ n: 0, left: 0, x: bx * CELL + 4, y: by * CELL + 4 });
      for (var dy = -rc; dy <= rc; dy++) for (var dx = -rc; dx <= rc; dx++) {
        var ex = bx + dx, ey = by + dy;
        if (ex < 0 || ey < 0 || ex >= CW || ey >= CH) continue;
        if (Math.sqrt(dx * dx + dy * dy) < r * (t === 4 ? 0.92 : 0.6 + 0.4 * rng()) && rng() < (t === 5 ? 0.6 : t === 4 ? 1 : 0.9)) setD(ey * CW + ex, t, lv.piles.length - 1);
      }
    }
    // keep the dock clean
    for (k = 0; k < N; k++) if (lv.dirty[k]) {
      if (hypot((k % CW) * CELL + 4 - lv.dock.x, ((k / CW) | 0) * CELL + 4 - lv.dock.y) < 30) lv.dirty[k] = 0;
    }
    lv.dustCount = 0;
    for (k = 0; k < N; k++) if (lv.dirty[k]) { lv.dustCount++; if (lv.pile[k]) { lv.piles[lv.pile[k]].n++; lv.piles[lv.pile[k]].left++; } }

    /* items */
    var reachList = [];
    for (k = 0; k < N; k++) if (reach[k]) reachList.push(k);
    var placed = [];
    function spot(minDock, minOther, filter) {
      for (var tries = 0; tries < 80; tries++) {
        var j = reachList[(rng() * reachList.length) | 0];
        var sx = (j % CW) * CELL + 4, sy = ((j / CW) | 0) * CELL + 4;
        if (filter && !filter(sx, sy)) continue;
        if (hypot(sx - lv.dock.x, sy - lv.dock.y) < minDock) continue;
        var ok = true;
        for (var m = 0; m < placed.length; m++) if (hypot(placed[m][0] - sx, placed[m][1] - sy) < minOther) { ok = false; break; }
        if (!ok) continue;
        placed.push([sx, sy]);
        return [sx, sy];
      }
      return null;
    }
    for (i = 0; i < (def.puddles || 0); i++) {
      var sp = spot(90, 70); if (!sp) continue;
      var pr = 16 + rng() * 12, blobs = [];
      for (var bb = 0; bb < 4; bb++) blobs.push([(rng() - 0.5) * pr * 0.8, (rng() - 0.5) * pr * 0.8, pr * (0.5 + rng() * 0.4), rng() * 3]);
      lv.items.push({ type: 'puddle', x: sp[0], y: sp[1], r: pr, hp: 1, blobs: blobs, ph: rng(), oil: theme === 'concrete' });
    }
    // socks and undies lie on clean floor only, so they can always be avoided
    lv.clearSpot = function (sx, sy, rad) {
      var a = Math.floor((sx - rad) / CELL), b = Math.floor((sx + rad) / CELL), c = Math.floor((sy - rad) / CELL), d = Math.floor((sy + rad) / CELL);
      for (var yy = c; yy <= d; yy++) for (var xx = a; xx <= b; xx++) if (xx < 0 || yy < 0 || xx >= CW || yy >= CH || lv.dirty[yy * CW + xx]) return false;
      return !lv.items.some(function (it) { return it.type === 'puddle' && !it.dead && hypot(it.x - sx, it.y - sy) < it.r + rad; });
    };
    for (i = 0; i < Math.min(6, def.socks || 0); i++) {
      sp = spot(80, 60, function (sx, sy) { return lv.clearSpot(sx, sy, 16); }); if (!sp) continue;
      lv.items.push(makeSock(sp[0], sp[1], rng, i % 3 === 1));
    }
    for (i = 0; i < PAWS[idx % 15]; i++) {
      sp = spot(90, 40); if (!sp) continue;
      var pa = rng() * TAU, ppx = sp[0], ppy = sp[1];
      for (var ps = 0; ps < 14; ps++) {
        for (var tq = 0; tq < 8; tq++) { var nxp = ppx + Math.cos(pa) * 20, nyp = ppy + Math.sin(pa) * 20; if (reach[((nyp / CELL) | 0) * CW + ((nxp / CELL) | 0)]) break; pa += 0.8; }
        if (tq === 8) break; ppx = nxp; ppy = nyp; var side = ps % 2 ? 5 : -5;
        lv.items.push({ type: 'paw', x: ppx - Math.sin(pa) * side, y: ppy + Math.cos(pa) * side, a: pa }); pa += (rng() - 0.5) * 0.7;
      }
    }
    var under = lv.furn.filter(function (f) { return !f.solid; });
    for (i = 0; i < (def.coins || 0); i++) {
      var hidden = i % 2 === 0 && under.length;
      sp = spot(60, 30, hidden ? function (sx, sy) { return under.some(function (f) { return sx > f.x + 6 && sx < f.x + f.w - 6 && sy > f.y + 6 && sy < f.y + f.h - 6; }); } : null);
      if (!sp) sp = spot(60, 30);
      if (sp) lv.items.push({ type: 'coin', x: sp[0], y: sp[1], ph: rng() * 6 });
    }

    lv.walkTiles0 = []; for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (!lv.wall[y * W + x]) lv.walkTiles0.push([x, y]);
    /* layers */
    lv.staticCv = Art.renderStatic(lv);
    lv.furn.forEach(function (f, n) { if (!f.solid) f.top = Art.renderTop(f, pal, idx * 131 + n); });
    lv.dust = Art.mk(lv.worldW * DR, lv.worldH * DR);
    lv.dctx = lv.dust.getContext('2d'); lv.dctx.scale(DR, DR);
    lv.mask = makeMask(lv);
    redrawRegion(lv, 0, 0, lv.worldW, lv.worldH);
    return lv;
  }

  function orient(lv, f) {
    var s = [0, 0, 0, 0], x, y;
    for (x = f.tx; x < f.tx + f.tw; x++) { if (lv.isWall(x, f.ty - 1)) s[0]++; if (lv.isWall(x, f.ty + f.th)) s[2]++; }
    for (y = f.ty; y < f.ty + f.th; y++) { if (lv.isWall(f.tx + f.tw, y)) s[1]++; if (lv.isWall(f.tx - 1, y)) s[3]++; }
    s[0] /= f.tw; s[2] /= f.tw; s[1] /= f.th; s[3] /= f.th;
    var best = 0;
    for (var i = 1; i < 4; i++) if (s[i] > s[best]) best = i;
    if (s[best] < 0.5) return f.tw >= f.th ? 0 : 3;
    return best;
  }
  function makeSock(x, y, rng, undies) {
    var c = SOCK_COLORS[(rng() * SOCK_COLORS.length) | 0];
    return { type: 'sock', x: x, y: y, a: undies ? (rng() - 0.5) * 0.8 : rng() * TAU, color: undies ? '#f7f3ff' : c[0], kind: c[1], undies: !!undies, scale: 1, ph: rng() * 6 };
  }
  function hash(k) { k = Math.imul(k ^ 0x9e3779b9, 0x85ebca6b); k ^= k >>> 13; k = Math.imul(k, 0xc2b2ae35); return (k ^ (k >>> 16)) >>> 0; }
  var DSZ = Art.DS, DH = DSZ / 2, DR = Art.DR;
  /* a pile is painted in layers: dark rim, body, fluffy tops, then details, so neighbouring cells melt into one soft heap */
  var PILE = [{ rim: '#8d7f8c', body: '#c3b8c2', r: 8.6, n: 13 }, { rim: '#c98a2b', body: '#ffd674', r: 5.2, n: 7 }, { rim: '#4d2a14', body: '#80502c', r: 8.2, n: 13 }, { rim: '#b0581a', body: '#f3a052', r: 7.6, n: 11 }, { rim: '#8a1036', body: '#e2386b', r: 7.6, n: 8 }, { r: 0 }];
  var CONF = SUCK_COL[5];
  var PUFF = Art.makePuffs(['#efe8ee', '#ffefb8', '#a87244', '#ffd29a']);
  function drawDust(lv, cx0, cy0, cx1, cy1) {
    var c = lv.dctx, CW = lv.CW, by = [[], [], [], [], [], []], cx, cy, i, t;
    for (cy = cy0; cy <= cy1; cy++) for (cx = cx0; cx <= cx1; cx++) {
      var k = cy * CW + cx; if (!lv.dirty[k]) continue; var h = hash(k);
      by[PILE[lv.dtype[k]] ? lv.dtype[k] : 0].push({ x: cx * CELL + 4 + ((h >>> 8) % 7) - 3, y: cy * CELL + 4 + ((h >>> 12) % 7) - 3, h: h, r: 0.82 + ((h >>> 16) % 40) / 100 });
    }
    function blobs(q, col, dy, dr) { c.fillStyle = col; c.beginPath(); for (var a = 0; a < q.length; a++) { var r = PILE[t].r * q[a].r + dr; c.moveTo(q[a].x + r, q[a].y + dy); c.arc(q[a].x, q[a].y + dy, r, 0, TAU); } c.fill(); }
    for (t = 0; t < 5; t++) if (by[t].length) blobs(by[t], 'rgba(70,30,10,0.22)', 3.4, 1.2);
    for (t = 0; t < 5; t++) if (by[t].length) blobs(by[t], PILE[t].rim, 1.5, 0.3);
    for (t = 0; t < 5; t++) if (by[t].length) blobs(by[t], PILE[t].body, -0.3, -0.7);
    for (t = 0; t < 4; t++) for (i = 0; i < by[t].length; i++) { var d = by[t][i]; if ((d.h >>> 3) % 5 < 2) { var w = PILE[t].r * (1.5 + (d.h >>> 20) % 8 / 10); c.drawImage(PUFF[t], d.x - w * 0.55, d.y - w * 0.68, w, w); } }
    for (t = 0; t < 4; t++) for (i = 0; i < by[t].length; i++) { var e = by[t][i], set = DUST[t]; if (e.h % PILE[t].n === 0) c.drawImage(set[(e.h >>> 5) % set.length], e.x - DH, e.y - DH, DSZ, DSZ); }
    for (i = 0; i < by[4].length; i++) { var j = by[4][i]; if (j.h % 5 === 0) { c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(j.x - 2, j.y - 3, 3.6, 1.5, -0.5, 0, TAU); c.fill(); } else if (j.h % 5 === 1) { c.fillStyle = '#ff6f98'; c.beginPath(); c.arc(j.x, j.y, 3.4, 0, TAU); c.fill(); } else if (j.h % 11 === 3) { c.fillStyle = '#ffd98a'; c.beginPath(); c.ellipse(j.x, j.y, 1.5, 0.9, j.h % 7, 0, TAU); c.fill(); } }
    for (i = 0; i < by[5].length; i++) for (var q = 0; q < 2; q++) {
      var f = by[5][i], hh = hash(f.h + q * 97), fx = f.x + (hh >>> 4) % 9 - 4, fy = f.y + (hh >>> 9) % 9 - 4, w2 = 4 + (hh >>> 14) % 4, h2 = 3 + (hh >>> 17) % 3;
      c.save(); c.translate(fx, fy); c.rotate((hh >>> 20) % 63 / 10); c.fillStyle = 'rgba(60,25,10,0.3)'; c.fillRect(-w2 / 2 + 0.6, -h2 / 2 + 1.4, w2, h2); c.fillStyle = CONF[hh % 5];
      if (hh % 7 === 0) { c.beginPath(); c.arc(0, 0, 3, 0, TAU); c.fill(); } else { c.fillRect(-w2 / 2, -h2 / 2, w2, h2); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(-w2 / 2, -h2 / 2, w2, 1.2); } c.restore();
    }
  }
  function makeMask(lv) {
    var m = Art.mk(lv.worldW, lv.worldH), c = m.getContext('2d');
    c.fillStyle = '#fff';
    for (var k = 0; k < lv.blocked.length; k++) if (!lv.blocked[k]) c.fillRect((k % lv.CW) * CELL, ((k / lv.CW) | 0) * CELL, CELL, CELL);
    return m;
  }
  /* redraw dirt in a world rectangle so overlapping soft sprites stay consistent */
  function redrawRegion(lv, x0, y0, x1, y1) {
    var c = lv.dctx, CW = lv.CW;
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(lv.worldW, Math.ceil(x1)); y1 = Math.min(lv.worldH, Math.ceil(y1));
    if (x1 <= x0 || y1 <= y0) return;
    c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
    c.clearRect(x0, y0, x1 - x0, y1 - y0);
    var cx0 = Math.max(0, Math.floor((x0 - DH - 4) / CELL)), cx1 = Math.min(CW - 1, Math.floor((x1 + DH + 4) / CELL));
    var cy0 = Math.max(0, Math.floor((y0 - DH - 4) / CELL)), cy1 = Math.min(lv.CH - 1, Math.floor((y1 + DH + 4) / CELL));
    drawDust(lv, cx0, cy0, cx1, cy1);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(lv.mask, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
    c.restore();
  }

  /* ---------------- state ---------------- */
  var state = 'menu', lv = null, robot = null, cats = [], particles = [], floaters = [], tracks = [];
  var timeLeft = 0, coinsPicked = 0, animT = 0, shake = 0, lowWarned = false;
  var keys = {}, joy = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
  var shine = [];
  var combo = { cells: 0, idle: 9, mult: 1, acc: 0, x4: false, pop: 0 }, nightCv = null, coinSfxT = 0;
  var lastPct = 0, resultData = null, shopReturn = 'menu', introTimer = 0, toastTimer = 0, mopT = 0, tickT = 0;

  function currentDirt() {
    var d = lv.dustCount;
    for (var i = 0; i < lv.items.length; i++) {
      var it = lv.items[i];
      if (it.dead) continue;
      if (it.type === 'paw') d += PAW_W;
      else if (it.type === 'puddle') d += Math.max(0, it.hp) * PUDDLE_W;
    }
    return d;
  }
  function cleanPct() { return clamp(1 - currentDirt() / lv.initialDirt, 0, 1); }

  function startLevel(idx, boosts) {
    boosts = boosts || {};
    Sfx.init();
    lv = buildLevel(idx); Live.setup(lv); Sfx.scene(lv.def.night);
    robot = {
      x: lv.dock.x, y: lv.dock.y, vx: 0, vy: 0, ang: lv.dock.a, bin: 0,
      cap: stat('bin'), brushR: stat('brush'), speed: stat('speed'), batMax: stat('battery'),
      stunned: 0, wet: 0, docked: true, bump: 0, bumpCd: 0, cableCd: 0, dead: false, sucking: false, trackD: 0, chargedShown: true,
      hitT: 9, kick: 0, hurt: 0, gulp: 0, slow: 0, stuck: null, rider: null
    };
    robot.bat = robot.batMax;
    robot.turbo = 0; robot.mega = 0; robot.magnet = 0; robot.moveAng = robot.ang; robot.shineD = 0;
    shine = [];
    if (boosts.bin) robot.cap = Math.round(robot.cap * 1.5);
    lv.reachList = [];
    for (var rk = 0; rk < lv.reach.length; rk++) if (lv.reach[rk]) lv.reachList.push(rk);
    lv.power = null; lv.powerT = rand(7, 11) / CFG.power;
    combo = { cells: 0, idle: 9, mult: 1, acc: 0, x4: false, pop: 0, note: 0, nAcc: 0 };
    cats = [];
    var walkTiles = [];
    for (var y = 0; y < lv.H; y++) for (var x = 0; x < lv.W; x++) if (!lv.wall[y * lv.W + x]) walkTiles.push([x, y]);
    lv.walkTiles = walkTiles;
    var foe = function (t) { return Math.round((t[idx % 15] || 0) * CFG.cats); }, na = foe(ANGRY), nr = foe(RIDER);
    if (idx > 15 && !na && !nr) na = Math.round(CFG.cats);
    var calm = Math.round(Math.min(lv.def.cats || 0, na + nr ? 2 : 3) * CFG.cats);
    for (var i = 0; i < calm + na + nr; i++) addCat(i < calm ? '' : i < calm + na ? 'angry' : 'rider', i);
    if (boosts.catnip) cats.forEach(function (c) { c.state = 'sleep'; c.t = 15; });
    lv.initialDirt = currentDirt() || 1;
    timeLeft = Math.round(lv.def.time * TIME / 5) * 5 * CFG.time + (boosts.time ? 20 : 0); coinsPicked = 0; particles = []; floaters = []; tracks = [];
    lowWarned = false; lv.usedJump = false; lv.usedTime = false; lv.cleanAcc = 0;
    cam.init = false; joy.active = false;
    state = 'play';
    showScreen(null);
    $('hud').classList.remove('hidden');
    showIntro(idx); $('toast').classList.add('hidden');
    $('bagWarn').classList.add('hidden'); hideTutor(); if (idx === 0 && !save.tut) { tut = { n: 0, t: 0, d: 0 }; tutStep(0); }
    SDK.gameplayStart();
  }

  function addCat(mode, i) {
    var tile = null, w = lv.walkTiles;
    for (var tr = 0; tr < 50; tr++) {
      var tt = w[(Math.random() * w.length) | 0];
      if (hypot(tt[0] * T + 20 - lv.dock.x, tt[1] * T + 20 - lv.dock.y) > (mode ? 300 : 220)) { tile = tt; break; }
    }
    tile = tile || w[w.length - 1];
    var c = { x: tile[0] * T + 20, y: tile[1] * T + 20, ang: Math.random() * TAU, state: 'sit', t: 1 + i, path: [], messT: rand(4, 7) + i * 2,
      scared: 0, seed: Math.random() * 10, kind: mode === 'angry' ? 3 : mode === 'rider' ? 4 : i % 3, mode: mode, cd: mode ? 5 : 0, moving: false, z: 0, spin: 0 };
    cats.push(c); return c;
  }

  function showIntro(idx) {
    $('introRoom').textContent = L.room + ' ' + (idx + 1) + ' / ' + LEVELS.length;
    $('introName').textContent = (LEVELS[idx].name[LANG] || LEVELS[idx].name.en).replace('🌙 ', '');
    var tip = idx && TIPS[idx] ? L[TIPS[idx]] : '';
    $('introTip').innerHTML = tip ? '<img src="' + (TIP_PIC[idx][0] === '@' ? Art.catPic(+TIP_PIC[idx][1]) : 'assets/img/' + TIP_PIC[idx] + '.webp') + '">' + '<span>' + tip + '</span>' : '';
    var el = $('intro');
    el.classList.remove('hidden', 'out');
    void el.offsetWidth;
    clearTimeout(introTimer);
    introTimer = setTimeout(function () { el.classList.add('out'); introTimer = setTimeout(function () { el.classList.add('hidden'); }, 500); }, tip ? 5200 : 2200);
  }
  /* first room: learning by doing, one picture and one line at a time */
  var tut = null;
  function hideTutor() { tut = null; $('tutor').classList.add('hidden'); }
  function tutStep(n) {
    tut.n = n; tut.t = 0; var pic = [isTouch ? '<div class="g-hand"><i></i><b></b></div>' : '<div class="g-keys"><b>W</b><br><b>A</b><b>S</b><b>D</b></div>', '<img src="assets/img/dust0.webp"><em></em>' + ic('robot'), '<img src="assets/img/dock.webp" class="t-dock"><em class="back"></em>' + ic('bin'), ic('star') + ic('star') + ic('star')][n];
    $('tutPic').innerHTML = pic; $('tutText').textContent = L[['tut_move', 'tut_dust', 'tut_dock', 'tut_star'][n]] + (n === 0 ? ' ' + (isTouch ? L.tut_touch : L.tut_keys) : '');
    var el = $('tutor'); el.classList.remove('hidden'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  }
  function updateTutor(dt, moved) {
    if (!tut) return; tut.t += dt; tut.d += moved; var r = robot;
    if (tut.n === 0 && tut.d > 110) tutStep(1);
    else if (tut.n === 1 && (r.bin > r.cap * 0.55 || r.bat < r.batMax * 0.5)) tutStep(2);
    else if (tut.n === 2 && r.docked && r.bin < 5 && tut.t > 0.5) tutStep(3);
    else if (tut.n === 3 && tut.t > 7) { save.tut = 1; persist(); hideTutor(); }
  }
  function hideIntro() { clearTimeout(introTimer); $('intro').classList.add('hidden'); }

  function toast(text, good) {
    var el = $('toast');
    el.textContent = text; el.className = good ? 'good' : '';
    void el.offsetWidth;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add('hidden'); }, 1700);
  }

  /* ---------------- effects ---------------- */
  function puff(x, y, n, col, spd, size) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, s = (spd || 60) * (0.4 + Math.random());
      particles.push({ kind: 'dot', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: 0.4 + Math.random() * 0.4, size: (size || 3) * (0.6 + Math.random() * 0.6), col: col });
    }
  }
  function sparkle(x, y, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, s = 40 + Math.random() * 80;
      particles.push({ kind: 'spark', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: 0.5 + Math.random() * 0.5, size: 3 + Math.random() * 3, col: ['#fff6a6', '#ffffff', '#9ff5ff'][i % 3] });
    }
  }
  function ring(x, y, col, max) { particles.push({ kind: 'ring', x: x, y: y, vx: 0, vy: 0, life: 0, max: 0.5, size: max || 40, col: col }); }
  function floater(x, y, text, col, size) { floaters.push({ x: x, y: y, text: text, col: col || '#fff', size: size || 16, life: 0, max: 1.2 }); }

  /* ---------------- physics ---------------- */
  function pushOut(p, r, rx, ry, rw, rh) {
    var nx = clamp(p.x, rx, rx + rw), ny = clamp(p.y, ry, ry + rh);
    var dx = p.x - nx, dy = p.y - ny, d2 = dx * dx + dy * dy;
    if (d2 >= r * r) return false;
    if (d2 < 1e-6) {
      var l = p.x - rx, rt = rx + rw - p.x, t = p.y - ry, b = ry + rh - p.y, m = Math.min(l, rt, t, b);
      if (m === l) p.x = rx - r; else if (m === rt) p.x = rx + rw + r; else if (m === t) p.y = ry - r; else p.y = ry + rh + r;
      return true;
    }
    var d = Math.sqrt(d2);
    p.x = nx + dx / d * r; p.y = ny + dy / d * r;
    return true;
  }
  function resolve(p, r) {
    var hit = false;
    for (var it = 0; it < 4; it++) {
      var moved = false;
      var x0 = Math.floor((p.x - r) / T), x1 = Math.floor((p.x + r) / T), y0 = Math.floor((p.y - r) / T), y1 = Math.floor((p.y + r) / T);
      for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) if (lv.isWall(tx, ty) && pushOut(p, r, tx * T, ty * T, T, T)) moved = true;
      for (var i = 0; i < lv.solids.length; i++) { var s = lv.solids[i]; if (pushOut(p, r, s.x, s.y, s.w, s.h)) moved = true; }
      if (!moved) break;
      hit = true;
    }
    return hit;
  }
  function segDist(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1, t = clamp(((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy), 0, 1);
    return hypot(px - (x1 + dx * t), py - (y1 + dy * t));
  }

  /* ---------------- update ---------------- */
  var mouse = { on: false, x: 0, y: 0 };
  function getInput() {
    var ix = 0, iy = 0;
    if (keys.ArrowLeft || keys.KeyA) ix -= 1;
    if (keys.ArrowRight || keys.KeyD) ix += 1;
    if (keys.ArrowUp || keys.KeyW) iy -= 1;
    if (keys.ArrowDown || keys.KeyS) iy += 1;
    var l = hypot(ix, iy); if (l > 0) { ix /= l; iy /= l; }
    if (joy.active) {
      var dx = joy.x - joy.ox, dy = joy.y - joy.oy, jl = hypot(dx, dy);
      if (jl > 5) { var k = Math.min(1, 0.35 + jl / 34); ix = dx / jl * k; iy = dy / jl * k; }
    }
    if (mouse.on && !ix && !iy && robot) {
      var mx = (mouse.x - cam.x) / cam.s - robot.x, my = (mouse.y - cam.y) / cam.s - robot.y, ml = hypot(mx, my);
      if (ml > 7) { var mk2 = Math.min(1, 0.25 + ml / 34); ix = mx / ml * mk2; iy = my / ml * mk2; }
    }
    return [ix, iy];
  }

  function update(dt) {
    var r = robot, inp = getInput(), ix = inp[0], iy = inp[1];
    
    timeLeft -= dt;
    if (timeLeft <= 10 && timeLeft > 0) { tickT -= dt; if (tickT <= 0) { tickT = 1; Sfx.tick(); } }

    /* robot movement */
    var tvx = 0, tvy = 0;
    var drag = Math.max(0.45, (r.rider ? 0.55 : 1) * (r.stuck ? 0.65 : 1) * (r.slow > 0 ? 0.78 : 1));
    var spdNow = stat('speed') * (r.turbo > 0 ? 1.5 : 1) * drag * (1 + (combo.mult - 1) * 0.025);
    var mag = Math.min(1, hypot(ix, iy));
    if (!r.dead && r.stunned <= 0 && mag > 0.05) { var ml0 = hypot(ix, iy); r.moveAng = Math.atan2(iy, ix); tvx = ix / ml0 * mag * spdNow; tvy = iy / ml0 * mag * spdNow; }
    if (r.turbo > 0 && Math.random() < 0.5) particles.push({ kind: 'dot', x: r.x - Math.cos(r.ang) * RR, y: r.y - Math.sin(r.ang) * RR, vx: rand(-20, 20), vy: rand(-20, 20), life: 0, max: 0.35, size: 3.5, col: '#ffd23f' });
    var acc = r.stunned > 0 ? 2.5 : r.kick > 0 ? 3 : mag > 0.05 ? 26 : 15, f = 1 - Math.exp(-acc * dt); // answers at once, stops with a short glide
    r.kick -= dt; r.hurt -= dt; r.slow -= dt; r.hitT += dt; r.gulp = Math.max(0, r.gulp - dt * 5);
    r.vx = lerp(r.vx, tvx, f); r.vy = lerp(r.vy, tvy, f);
    if (r.stunned > 0) { r.stunned -= dt; r.ang += dt * 14; }
    if (r.wet > 0) r.wet -= dt;
    r.bump = Math.max(0, r.bump - dt); r.bumpCd -= dt; r.cableCd -= dt;
    var sp = hypot(r.vx, r.vy);
    if (r.stunned <= 0 && sp > 15) r.ang = angLerp(r.ang, Math.atan2(r.vy, r.vx), 1 - Math.exp(-24 * dt));
    var ox = r.x, oy = r.y;
    r.x += r.vx * dt; r.y += r.vy * dt;
    if (resolve(r, RR)) {
      var nvx = (r.x - ox) / dt, nvy = (r.y - oy) / dt, blow = hypot(r.vx - nvx, r.vy - nvy);
      r.press = r.rider && mag > 0.3 && hypot(nvx, nvy) < spdNow * 0.5 ? (r.press || 0) + dt : 0; // no room for a run-up: leaning on the wall shakes the cat off too
      if ((blow > 60 || r.press > 0.5) && r.rider) { dropRider(nvx - r.vx, nvy - r.vy); blow = Math.max(blow, 130); }
      if (blow > 110 && r.hitT > 0.2 && r.bumpCd <= 0) {
        r.bumpCd = 0.35; r.bump = 0.2; Sfx.bump(); buzz(12); shake = Math.max(shake, 1.6);
        puff(r.x + Math.cos(r.ang) * RR, r.y + Math.sin(r.ang) * RR, 5, 'rgba(255,255,255,0.8)', 70, 2.5); Live.hit(blow);
      }
      r.hitT = 0; r.vx = nvx; r.vy = nvy;
      // slip round a corner instead of sticking to it
      if (mag > 0.3 && r.stunned <= 0 && hypot(nvx, nvy) < spdNow * 0.35) {
        var ca = Math.cos(r.moveAng), sa = Math.sin(r.moveAng);
        for (var o1 = 4; o1 <= 18 && ca * ca + sa * sa; o1 += 4) {
          var sd = !overlapsAt(lv, r.x + ca * 5 - sa * o1, r.y + sa * 5 + ca * o1, RR) ? 1 : !overlapsAt(lv, r.x + ca * 5 + sa * o1, r.y + sa * 5 - ca * o1, RR) ? -1 : 0;
          if (sd) { r.x += -sa * sd * spdNow * 0.8 * dt; r.y += ca * sd * spdNow * 0.8 * dt; resolve(r, RR); break; }
        }
      }
    }
    var moved = hypot(r.x - ox, r.y - oy), moveK = Math.min(1, moved / dt / spdNow);

    updateTutor(dt, moved);

    /* wet tracks */
    if (r.wet > 0 && moved > 0) {
      r.trackD += moved;
      if (r.trackD > 9) { r.trackD = 0; tracks.push({ x: r.x, y: r.y, a: r.ang, life: 0, max: 4 + r.wet }); }
    }

    /* dock */
    var dd = hypot(r.x - lv.dock.x, r.y - lv.dock.y), was = r.docked;
    r.docked = dd < 16 && !r.dead;
    if (r.docked && !was) {
      Sfx.dock(); ring(lv.dock.x, lv.dock.y, 'rgba(110,255,180,0.9)', 36);
      if (r.bin > 0) Sfx.empty();
      r.chargedShown = false;
    }
    if (r.docked) {
      if (!ix && !iy) { r.x = lerp(r.x, lv.dock.x, 1 - Math.exp(-5 * dt)); r.y = lerp(r.y, lv.dock.y, 1 - Math.exp(-5 * dt)); }
      if (r.bin > 0) {
        r.bin = Math.max(0, r.bin - r.cap * 0.9 * dt);
        if (Math.random() < 0.5) particles.push({ kind: 'dot', x: r.x + rand(-8, 8), y: r.y + rand(-8, 8), vx: Math.cos(lv.dock.a + Math.PI) * 90 + rand(-20, 20), vy: Math.sin(lv.dock.a + Math.PI) * 90 + rand(-20, 20), life: 0, max: 0.35, size: 3, col: 'rgba(150,135,120,0.8)' });
      }
      r.bat = Math.min(r.batMax, r.bat + r.batMax * 0.4 * dt);
      if (Math.random() < 0.15) sparkle(lv.dock.x + rand(-12, 12), lv.dock.y + rand(-12, 12), 1);
      if (!r.chargedShown && r.bin <= 0 && r.bat >= r.batMax) { r.chargedShown = true; Sfx.charged(); floater(r.x, r.y - 26, L.charged, '#6effb4', 18); }
      if (r.bat > r.batMax * 0.5) lowWarned = false;
    } else if (!r.dead) {
      r.bat -= dt * (0.4 + 0.6 * moveK) * (r.wet > 0 ? 1.2 : 1);
      if (r.bat <= r.batMax * 0.25 && !lowWarned) { lowWarned = true; Sfx.warn(); toast(L.battery_low); }
      if (r.bat <= 0) { r.bat = 0; batteryDead(); return; }
    }

    /* suction */
    r.sucking = !r.dead && r.stunned <= 0 && r.bin < r.cap;
    if (r.sucking) cleanAt(r.x, r.y, effBrush(), dt);
    if (r.sucking && moved > 0) Live.polish(r.x, r.y, effBrush() + 17);
    if (r.sucking && moved > 0) { r.shineD += moved; if (r.shineD > 6) { r.shineD = 0; shine.push({ x: r.x, y: r.y, r: effBrush() * 0.9, life: 0 }); if (shine.length > 260) shine.shift(); } }
    for (var si = shine.length - 1; si >= 0; si--) { shine[si].life += dt; if (shine[si].life > 2) shine.splice(si, 1); }
    combo.idle += dt; combo.pop = Math.max(0, combo.pop - dt);
    if (combo.idle > COMBO_HOLD && combo.cells > 0) { combo.cells = 0; combo.note = 0; combo.nAcc = 0; combo.mult = 1; combo.x4 = false; }

    /* cables */
    for (var c = 0; c < lv.cables.length; c++) {
      var cb = lv.cables[c];
      if (r.cableCd <= 0 && !r.dead && segDist(r.x, r.y, cb.x1, cb.y1, cb.x2, cb.y2) < RR + 4) {
        r.cableCd = 2; r.stunned = 1.1; r.bat = Math.max(0.5, r.bat - 3);
        var ax = r.x - cb.x, ay = r.y - cb.y, al = hypot(ax, ay) || 1;
        r.vx = ax / al * 160; r.vy = ay / al * 160;
        Sfx.zap(); shake = 6; floater(r.x, r.y - 26, L.tangled, '#ffd23f', 18); sparkle(r.x, r.y, 10);
      }
    }

    updatePower(dt);

    /* items */
    for (var i = lv.items.length - 1; i >= 0; i--) {
      var it = lv.items[i];
      if (it.dead) { lv.items.splice(i, 1); continue; }
      var d = hypot(it.x - r.x, it.y - r.y);
      if (it.type === 'sock') {
        it.cd = (it.cd || 0) - dt;
        if (it.fly > 0) { it.fly -= dt; it.x += it.vx * dt; it.y += it.vy * dt; resolve(it, 10); it.a += dt * 12; it.z = Math.sin(Math.max(0, it.fly) / 0.35 * Math.PI) * 18; if (it.fly <= 0) { it.z = 0; Sfx.plop(); puff(it.x, it.y, 5, 'rgba(255,255,255,0.7)', 40, 2.5); } }
        else if (!r.stuck && it.cd <= 0 && d < RR + 11 && r.sucking && !r.docked) {
          r.stuck = { it: it, t: STUCK_T }; it.dead = true; Sfx.sock(); buzz(30); r.gulp = 1;
          if (!it.seen) { it.seen = true; Meta.event('sock'); }
          floater(r.x, r.y - 30, it.undies ? L.stuck_undies : L.stuck_sock, '#ffd9a0', 19); puff(it.x, it.y, 8, it.color, 70, 3);
        }
      } else if (it.type === 'paw') {
        if (d < effBrush() + 4 && r.sucking) {
          it.dead = true; combo.idle = 0; combo.cells += 6; Sfx.note(combo.note++); r.gulp = Math.min(1, r.gulp + 0.4);
          puff(it.x, it.y, 4, '#8a5a34', 45, 2.4); sparkle(it.x, it.y, 2);
        }
      } else if (it.type === 'puddle') {
        if (!r.dead && r.stunned <= 0 && d < it.r * Math.sqrt(Math.max(0.05, it.hp)) + RR * 0.6) {
          it.hp -= dt * 0.45 * Math.sqrt(r.brushR / 20) * (0.4 + 0.6 * moveK);
          r.wet = 2.5;
          mopT -= dt; if (mopT <= 0) { mopT = 0.22; Sfx.mop(); puff(r.x, r.y, 2, 'rgba(140,200,255,0.8)', 50, 2.5); }
          if (it.hp <= 0) { it.dead = true; Sfx.dry(); Meta.event('puddle'); sparkle(it.x, it.y, 14); floater(it.x, it.y - 16, L.puddle_done, '#9ff5ff', 18); }
        }
      } else if (it.type === 'coin') {
        if (d < RR + 10 && !r.dead) {
          it.dead = true; coinsPicked++; Sfx.coin(); buzz(12); Meta.event('coin'); floater(it.x, it.y - 16, '+1', '#ffd23f', 20); sparkle(it.x, it.y, 8);
        }
      }
    }

    Live.update(dt, true);
    updateStuck(dt);

    /* cats */
    for (c = 0; c < cats.length; c++) updateCat(cats[c], dt);

    /* tracks */
    for (i = tracks.length - 1; i >= 0; i--) { tracks[i].life += dt; if (tracks[i].life > tracks[i].max) tracks.splice(i, 1); }

    /* end checks */
    var pct = cleanPct();
    lastPct = pct;
    if (pct >= FIN) { finish('perfect'); return; }
    if (timeLeft <= 0) { timeLeft = 0; timeUp(); return; }

    Sfx.hum(moveK, r.sucking, !r.dead);
  }

  /* a sock or undies in the brushes: slow, then it pops out by itself on a clean spot */
  function updateStuck(dt) {
    var r = robot, s = r.stuck; if (!s) return; s.t -= dt;
    s.tick = (s.tick || 0) - dt; if (s.tick <= 0) { s.tick = 0.4; Sfx.rattle(); puff(r.x, r.y, 1, s.it.undies ? '#a6d66a' : '#d8cfc6', 40, 2.5); }
    if (r.docked) { r.stuck = null; coinsPicked += 3; Sfx.coin(); floater(r.x, r.y - 30, '+3', '#ffd23f', 22); sparkle(r.x, r.y, 10); return; }
    if (s.t > 0) return;
    var it = s.it, a = r.ang + Math.PI, ex = r.x + Math.cos(a) * 46, ey = r.y + Math.sin(a) * 46;
    if (s.t > -3 && !lv.clearSpot(ex, ey, 9)) return;
    r.stuck = null; it.dead = false; it.x = r.x + Math.cos(a) * RR; it.y = r.y + Math.sin(a) * RR; it.vx = Math.cos(a) * 85; it.vy = Math.sin(a) * 85; it.fly = 0.35; it.cd = 3; lv.items.push(it);
    Sfx.plop(); r.gulp = 1; floater(r.x, r.y - 30, L.stuck_out, '#9dffb0', 20); puff(it.x, it.y, 8, '#ffffff', 80, 3);
  }

  var WOWN = 0;
  function pileDone(p) {
    if (p.n < 40) return;
    var w = L.wow[WOWN++ % L.wow.length]; floater(p.x, p.y - 8, w, '#fff6a6', 26); Sfx.dry(); buzz(25);
    ring(p.x, p.y, '#ffffff', 74); ring(p.x, p.y, '#fff3a0', 48); sparkle(p.x, p.y, 18); robot.gulp = 1; barPop();
  }
  function barPop() { var e = document.querySelector('.goal'); if (e.animate) e.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 260 }); }

  function cleanAt(x, y, rad, dt) {
    var CW = lv.CW, r = robot;
    var cx0 = Math.max(0, Math.floor((x - rad) / CELL)), cx1 = Math.min(CW - 1, Math.floor((x + rad) / CELL));
    var cy0 = Math.max(0, Math.floor((y - rad) / CELL)), cy1 = Math.min(lv.CH - 1, Math.floor((y + rad) / CELL));
    var r2 = rad * rad, n = 0, sType = 0, sticky = 0, done = [], fluffy = 0;
    outer:
    for (var cy = cy0; cy <= cy1; cy++) for (var cx = cx0; cx <= cx1; cx++) {
      var k = cy * CW + cx;
      if (!lv.dirty[k]) continue;
      var px = cx * CELL + 4, py = cy * CELL + 4, dx = px - x, dy = py - y;
      if (dx * dx + dy * dy > r2) continue;
      if (r.bin >= r.cap) break outer;
      var t = lv.dtype[k];
      // jam has to be scrubbed, soil is heavy, the rest flies in at once
      if (t === 4) { sticky++; if (Math.random() > dt * 7) continue; } else if (t === 2 && Math.random() > dt * 16) continue;
      lv.dirty[k] = 0; lv.dustCount--; r.bin += CFG.dust; n++; if (t === 1 || t === 5) sType = 1;
      if (lv.pile[k]) { var pl = lv.piles[lv.pile[k]]; lv.pile[k] = 0; if (--pl.left === 0) done.push(pl); }
      if (t < 4 && fluffy < 5 && Math.random() < 0.3 && particles.length < 420) {
        fluffy++; particles.push({ kind: 'fluff', x: px, y: py, vx: 0, vy: 0, life: 0, max: 0.3 + Math.random() * 0.16, size: 15 + Math.random() * 11, cv: t === 0 ? PUFF[0] : DUST[t][(Math.random() * DUST[t].length) | 0], d: Math.sqrt(dx * dx + dy * dy) + 5, a: Math.atan2(dy, dx) });
      } else if (Math.random() < (t > 3 ? 0.8 : 0.4) && particles.length < 500) {
        particles.push({ kind: 'suck', x: px, y: py, vx: 0, vy: 0, life: 0, max: 0.32 + Math.random() * 0.15, size: (t > 3 ? 2.6 : 1.8) + Math.random() * 1.8,
          d: Math.sqrt(dx * dx + dy * dy), a: Math.atan2(dy, dx), col: SUCK_COL[t][(Math.random() * SUCK_COL[t].length) | 0] });
      }
    }
    if (sticky > 4) { r.slow = 0.12; combo.idle = Math.min(combo.idle, 0.4); mopT -= dt; if (mopT <= 0) { mopT = 0.2; Sfx.mop(); } if (Math.random() < 0.4) { var fa = Math.random() * TAU; particles.push({ kind: 'dot', x: x + Math.cos(fa) * rad * 0.8, y: y + Math.sin(fa) * rad * 0.8, vx: rand(-20, 20), vy: rand(-30, -5), life: 0, max: 0.6, size: 2 + Math.random() * 3, col: 'rgba(255,255,255,0.85)' }); } }
    if (n) {
      r.gulp = Math.min(1, r.gulp + n * 0.035);
      combo.nAcc += n; if (combo.nAcc > 24) { combo.nAcc = 0; Sfx.note(combo.note++); }
      redrawRegion(lv, x - rad - DH, y - rad - DH, x + rad + DH, y + rad + DH);
      Sfx.suck(Math.min(1, combo.cells / 600), sType);
      lv.cleanAcc += n;
      Meta.event('clean', n);
      combo.cells += n; combo.idle = 0;
      var m = 1; for (var ci = 1; ci < COMBO_AT.length; ci++) if (combo.cells >= COMBO_AT[ci]) m = ci + 1;
      if (m > combo.mult) {
        combo.mult = m; combo.pop = 0.5;
        Sfx.combo(m); buzz(20 + m * 8); sparkle(x, y, 8 + m * 2); ring(x, y, COMBO_COL[m], 50);
        if (m >= 4 && !combo.x4) { combo.x4 = true; Meta.event('combo'); }
      }
      if (combo.mult > 1) {
        combo.acc += n * (combo.mult - 1) / 70;
        while (combo.acc >= 1) {
          combo.acc -= 1; coinsPicked++;
          particles.push({ kind: 'coin', x: x, y: y - 10, vx: rand(-40, 40), vy: -90, life: 0, max: 0.8, size: 0.7, col: '' });
          if (animT - coinSfxT > 0.12) { coinSfxT = animT; Sfx.coin(); }
        }
      }
      done.forEach(pileDone);
      if (lv.cleanAcc > 70) { lv.cleanAcc = 0; sparkle(x + rand(-10, 10), y + rand(-10, 10), 3); }
    }
  }

  /* ---------------- cat AI ---------------- */
  function tileOf(x, y) { return [clamp(Math.floor(x / T), 0, lv.W - 1), clamp(Math.floor(y / T), 0, lv.H - 1)]; }
  function bfs(from, to) {
    var W = lv.W, H = lv.H, prev = new Int32Array(W * H).fill(-1), s = from[1] * W + from[0], g = to[1] * W + to[0];
    if (lv.wall[s]) return [];
    prev[s] = s; var q = [s], qi = 0;
    while (qi < q.length) {
      var cur = q[qi++]; if (cur === g) break;
      var cx = cur % W, cy = (cur / W) | 0;
      var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var i = 0; i < 4; i++) {
        var nx = cx + nb[i][0], ny = cy + nb[i][1];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        var j = ny * W + nx;
        if (lv.wall[j] || prev[j] !== -1) continue;
        prev[j] = cur; q.push(j);
      }
    }
    if (prev[g] === -1) return [];
    var path = [], c = g;
    while (c !== s) { path.push([(c % W) * T + 20 + rand(-8, 8), ((c / W) | 0) * T + 20 + rand(-8, 8)]); c = prev[c]; }
    return path.reverse();
  }
  function catGo(cat, flee) {
    var best = null, bd = -1;
    for (var i = 0; i < (flee ? 16 : 1); i++) {
      var t = lv.walkTiles[(Math.random() * lv.walkTiles.length) | 0];
      var d = hypot(t[0] * T + 20 - robot.x, t[1] * T + 20 - robot.y);
      if (d > bd) { bd = d; best = t; }
    }
    if (!flee && lv.plants.length && Math.random() < 0.3) {
      var p = lv.plants[(Math.random() * lv.plants.length) | 0];
      var pt = tileOf(p.x + 20, p.y + 20);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (d) { if (!lv.isWall(pt[0] + d[0], pt[1] + d[1])) { best = [pt[0] + d[0], pt[1] + d[1]]; return true; } });
    }
    cat.path = bfs(tileOf(cat.x, cat.y), best);
    cat.state = flee ? 'flee' : 'walk';
  }
  /* a hit cat flies off, sees stars, then runs away */
  function knock(cat, a, pay) {
    cat.state = 'fly'; cat.t = 0.5; cat.vx = Math.cos(a) * 190; cat.vy = Math.sin(a) * 190; cat.path = []; cat.moving = false;
    Sfx.bump(); Sfx.meow(); buzz(35); shake = Math.max(shake, 4); ring(cat.x, cat.y, '#ffffff', 46); puff(cat.x, cat.y, 12, '#ffffff', 110, 3.4); sparkle(cat.x, cat.y, 8);
    if (pay) { Meta.event('scare'); coinsPicked += 2; Sfx.coin(); floater(cat.x, cat.y - 26, L.bam + ' +2', '#ffd23f', 24); combo.idle = 0; }
  }
  function dropRider(nx, ny) {
    var c = robot && robot.rider; if (!c) return; robot.rider = null; c.cd = 9;
    knock(c, nx || ny ? Math.atan2(ny, nx) : Math.random() * TAU, !!(nx || ny));
  }
  function catHit(cat) {
    var r = robot, p = Math.round(12 * CFG.hit); r.hurt = 2.2; r.kick = 0.22; r.bump = 0.3;
    r.vx = Math.cos(cat.ang) * 280; r.vy = Math.sin(cat.ang) * 280; r.bat = Math.max(0, r.bat - r.batMax * p / 100);
    combo.cells = 0; combo.mult = 1; combo.idle = 9; flash = 0.35; shake = 6; Sfx.crash(); buzz(60); floater(r.x, r.y - 30, L.hit.replace('{n}', p), '#ff8f7a', 22); puff(r.x, r.y, 10, '#ffd23f', 110, 3);
  }
  var flash = 0;
  function updateCat(cat, dt) {
    cat.scared -= dt; cat.cd -= dt;
    var r = robot, dx0 = r.x - cat.x, dy0 = r.y - cat.y, d = hypot(dx0, dy0), st0 = cat.state, safe = false;
    
    if (st0 === 'fly') {
      cat.t -= dt; cat.z = Math.sin(Math.max(0, cat.t) / 0.5 * Math.PI) * 26; cat.spin += dt * 13; cat.x += cat.vx * dt; cat.y += cat.vy * dt; resolve(cat, 11);
      if (cat.t <= 0) { cat.state = 'down'; cat.t = 2.4; cat.z = 0; Sfx.plop(); puff(cat.x, cat.y, 8, '#e9dfd2', 60, 3); }
      return;
    }
    if (st0 === 'down') { cat.t -= dt; if (cat.t <= 0) { cat.cd = Math.max(cat.cd, cat.mode ? 5 : 3); cat.spin = 0; catGo(cat, true); } return; }
    if (st0 === 'ride') { cat.x = r.x; cat.y = r.y; cat.ang = r.ang; if (safe) dropRider(1, 0); else { Sfx.purr(); if (Math.random() < dt * 0.4) { Sfx.mew(); floater(r.x, r.y - 46, L.ride_yee, '#ffd9ff', 18); } } return; }
    // ram it at speed: works on every cat that is not already striking
    var sp = hypot(r.vx, r.vy), aim = sp > 1 && d > 1 ? -(r.vx * dx0 + r.vy * dy0) / sp / d : 0;
    if (state === 'play' && d < RR + 17 && sp > 85 && aim > 0.3 && !r.dead && r.stunned <= 0 && r.kick <= 0 && st0 !== 'swipe' && st0 !== 'jump') { knock(cat, Math.atan2(-dy0, -dx0), true); return; }
    if (st0 === 'wind') {
      cat.moving = false; cat.ang = angLerp(cat.ang, Math.atan2(dy0, dx0), 1 - Math.exp(-12 * dt)); cat.t -= dt;
      if (cat.t <= 0) { cat.jx = cat.x; cat.jy = cat.y; cat.hitOnce = false; cat.state = cat.mode === 'angry' ? 'swipe' : 'jump'; cat.t = cat.mode === 'angry' ? 0.26 : 0.42; if (cat.mode === 'angry') Sfx.hiss(); else Sfx.meow(); }
      return;
    }
    if (st0 === 'swipe') {
      cat.moving = true; cat.t -= dt; cat.x += Math.cos(cat.ang) * 250 * dt; cat.y += Math.sin(cat.ang) * 250 * dt; resolve(cat, 11);
      if (!cat.hitOnce && d < RR + 19 && !r.dead && !r.docked && r.hurt <= 0 && !safe) { cat.hitOnce = true; catHit(cat); }
      if (cat.t <= 0) { cat.cd = 3.5; catGo(cat, true); } return;
    }
    if (st0 === 'jump') {
      cat.moving = true; cat.t -= dt; var jk = 1 - Math.max(0, cat.t) / 0.42; cat.z = Math.sin(jk * Math.PI) * 34;
      if (jk < 0.55) { cat.tx = r.x; cat.ty = r.y; } cat.x = lerp(cat.jx, cat.tx, jk); cat.y = lerp(cat.jy, cat.ty, jk); // the target locks in mid-air, so a quick turn dodges it
      if (cat.t <= 0) {
        cat.z = 0;
        if (hypot(r.x - cat.x, r.y - cat.y) < 30 && !r.rider && !r.docked && !r.dead && !safe) { r.rider = cat; cat.state = 'ride'; r.bump = 0.3; shake = 4; Sfx.crash(); buzz(40); floater(r.x, r.y - 46, L.ride_yee, '#ffd9ff', 22); toast(L.ride_help); }
        else { cat.cd = 4; cat.state = 'sit'; cat.t = 1.2; resolve(cat, 11); Sfx.plop(); puff(cat.x, cat.y, 8, '#e9dfd2', 60, 3); }
      }
      return;
    }
    if (cat.mode && st0 !== 'sleep' && st0 !== 'flee' && state === 'play') {
      var want = cat.cd <= 0 && !r.docked && !r.dead && !r.rider && r.hurt <= 0 && d < (st0 === 'hunt' ? 400 : 290);
      if (want) {
        if (st0 !== 'hunt') { cat.state = 'hunt'; cat.repath = 0; floater(cat.x, cat.y - 28, '!', cat.mode === 'angry' ? '#ff6b5a' : '#d9a6ff', 28); }
        cat.repath -= dt; if (cat.repath <= 0) { cat.repath = 0.4; cat.path = bfs(tileOf(cat.x, cat.y), tileOf(r.x, r.y)); }
        if (d < (cat.mode === 'angry' ? 66 : 96)) { cat.state = 'wind'; cat.t = cat.mode === 'angry' ? 0.45 : 0.55; Sfx.hiss(); return; }
      } else if (st0 === 'hunt') { cat.state = 'walk'; cat.path = []; }
    }
    if (!cat.mode && d < 74 && st0 !== 'flee' && st0 !== 'sleep' && !r.dead && Math.random() < dt * 1.6) {
      if (Math.random() < 0.5) { Sfx.hiss(); floater(cat.x, cat.y - 22, L.hiss, '#ffb3c1', 16); }
      else { Sfx.meow(); floater(cat.x, cat.y - 22, L.meow, '#ffb3c1', 16); }
      cat.scared = 4; catGo(cat, true); puff(cat.x, cat.y, 6, 'rgba(255,255,255,0.7)', 60, 2.5);
    }
    cat.moving = false;
    if (cat.state === 'walk' || cat.state === 'flee' || cat.state === 'hunt') {
      if (cat.path.length) {
        var p = cat.path[0], dx = p[0] - cat.x, dy = p[1] - cat.y, l = hypot(dx, dy), spd = cat.state === 'flee' ? 165 : cat.state === 'hunt' ? 122 : 75;
        if (l < 4) cat.path.shift();
        else {
          var st = Math.min(l, spd * dt);
          cat.x += dx / l * st; cat.y += dy / l * st;
          cat.ang = angLerp(cat.ang, Math.atan2(dy, dx), 1 - Math.exp(-10 * dt));
          cat.moving = true;
        }
      } else if (cat.state === 'flee') { cat.state = 'sit'; cat.t = rand(0.6, 1.4); }
      else if (cat.state === 'hunt') { cat.repath = Math.min(cat.repath, 0.1); }
      else {
        var rr = Math.random();
        if (rr < 0.2) { cat.state = 'sleep'; cat.t = rand(3, 6); }
        else if (rr < 0.45) { cat.state = 'sit'; cat.t = rand(0.8, 2); }
        else catGo(cat, false);
      }
      if (cat.state === 'walk' && cat.scared <= 0 && !cat.mode) {
        cat.messT -= dt;
        if (cat.messT <= 0) { mischief(cat); cat.messT = rand(5, 9) / Math.max(0.05, CFG.mess) * (1 - Math.min(0.4, lv.idx * 0.025)); }
      }
    } else {
      cat.t -= dt;
      if (cat.t <= 0) catGo(cat, false);
    }
    if (cat.state === 'sleep' && Math.random() < dt * 1.2) particles.push({ kind: 'z', x: cat.x + 6, y: cat.y - 10, vx: 8, vy: -18, life: 0, max: 1.4, size: 10, col: '#ffffff' });
  }
  function spill(x, y, rad, type) {
    var CW = lv.CW, n = 0;
    var cx0 = Math.max(0, Math.floor((x - rad) / CELL)), cx1 = Math.min(CW - 1, Math.floor((x + rad) / CELL));
    var cy0 = Math.max(0, Math.floor((y - rad) / CELL)), cy1 = Math.min(lv.CH - 1, Math.floor((y + rad) / CELL));
    for (var cy = cy0; cy <= cy1; cy++) for (var cx = cx0; cx <= cx1; cx++) {
      var k = cy * CW + cx;
      if (lv.dirty[k] || !lv.cleanable[k]) continue;
      var d = hypot(cx * CELL + 4 - x, cy * CELL + 4 - y);
      if (d > rad * (0.7 + Math.random() * 0.3) || Math.random() > 0.8) continue;
      lv.dirty[k] = 1; lv.dtype[k] = type; lv.pile[k] = 0; lv.dustCount++; n++;
    }
    if (n) redrawRegion(lv, x - rad - DH, y - rad - DH, x + rad + DH, y + rad + DH);
    return n;
  }
  function mischief(cat) {
    var near = null;
    for (var i = 0; i < lv.plants.length; i++) {
      var p = lv.plants[i];
      if (hypot(p.x + 20 - cat.x, p.y + 20 - cat.y) < 62) { near = p; break; }
    }
    if (near && Math.random() < 0.75) {
      var sx = (cat.x + near.x + 20) / 2, sy = (cat.y + near.y + 20) / 2;
      spill(sx, sy, 34, 2); Sfx.crash(); shake = Math.max(shake, 4);
      puff(sx, sy, 14, '#6b4a30', 90, 3.5); floater(sx, sy - 20, L.oops, '#ffd9a0', 20);
      return;
    }
    var cell = ((cat.y / CELL) | 0) * lv.CW + ((cat.x / CELL) | 0);
    if ((lv.def.socks || 0) > 0 && Math.random() < 0.3 && lv.reach[cell] && lv.clearSpot(cat.x, cat.y, 14)) {
      var ns = makeSock(cat.x, cat.y, Math.random, Math.random() < 0.4); ns.cd = 1; lv.items.push(ns); Sfx.plop(); floater(cat.x, cat.y - 22, L.sock_drop, '#fff', 17);
      return;
    }
    var n = spill(cat.x, cat.y, 22, Math.random() < 0.55 ? 3 : 1);
    if (n > 0) { Sfx.meow(); floater(cat.x, cat.y - 22, L.mess, '#ffd9a0', 17); puff(cat.x, cat.y, 8, '#c8b8a0', 50, 3); }
  }

  /* ---------------- end of level ---------------- */
  function offered() { lv.offered = true; return true; }
  function failOnce() { if (!lv.usedJump && !lv.usedTime && !lv.counted) { lv.counted = true; save.failStreak = (save.failStreak || 0) + 1; } }
  function batteryDead() {
    failOnce(); robot.dead = true; robot.sucking = false; dropRider(0, 0); robot.stuck = null;
    Sfx.hum(0, false, false); Sfx.lose();
    if (!Ads.canReward || lv.usedJump) { finish('dead'); return; } // an empty battery always offers one revival
    state = 'modal';
    openModal('battery', L.battery_dead, L.dead_text,
      offered() && { text: L.jumpstart, fn: function () {
        Ads.rewarded('revive').then(function (ok) {
          if (!ok) { adFailed(); return; }
          lv.usedJump = lv.usedTime = true; robot.dead = false; robot.bat = robot.batMax; robot.hurt = 3; lowWarned = false;
          showScreen(null); state = 'play'; sparkle(robot.x, robot.y, 16); Sfx.charged();
        });
      } },
      { text: L.restart, fn: function () { startLevel(lv.idx); } }, function () { finish('dead'); });
  }
  function timeUp() {
    Sfx.hum(0, false, false);
    if (lastPct < STAR[0]) failOnce();
    if (lastPct < STAR[0] && canRevive()) {
      state = 'modal';
      openModal('time', L.time_up, L.time_text,
        offered() && { text: L.add_time, fn: function () {
          Ads.rewarded('time').then(function (ok) {
            if (!ok) { adFailed(); return; }
            lv.usedJump = lv.usedTime = true; timeLeft = 30; showScreen(null); state = 'play';
          });
        } },
        { text: L.finish, fn: function () { finish('time'); } });
    } else finish('time');
  }
  /* a short scene before the window: a sparkle wave after a win, cats take over after a defeat */
  var outro = null;
  function finish(reason) {
    if (!lv || state === 'outro' || state === 'result') return;
    dropRider(0, 0); robot.stuck = null; var pct = reason === 'perfect' ? 1 : cleanPct(); outro = { t: 0, reason: reason, pct: pct, win: reason !== 'dead' && pct >= STAR[0] - 1e-9, beat: 0, wave: 0 };
    outro.dur = outro.win ? 1.5 : 2.2; state = 'outro'; robot.sucking = false; robot.vx = robot.vy = 0; showScreen(null); hideIntro(); hideTutor(); SDK.gameplayStop(); Sfx.hum(0, false, false);
    if (outro.win) { robot.dead = false; Sfx.charged(); ring(robot.x, robot.y, '#ffffff', 420); }
    else {
      robot.dead = true; Sfx.meow();
      cats.forEach(function (c) { catGo(c, true); });
      outro.cat = { x: robot.x - 90, y: robot.y - 60, ang: 0.5, state: 'flee', moving: true, kind: 0, seed: 2 }; cats.push(outro.cat);
    }
  }
  function updateOutro(dt) {
    var o = outro, r = robot, i; o.t += dt; o.beat -= dt; Live.update(dt, false);
    if (o.win) {
      r.ang += dt * 9 * (1 - o.t / o.dur * 0.6); r.happy = true;
      if (o.reason === 'perfect' && (o.wave -= dt) <= 0) { // the wave takes the last dirt with it
        o.wave = 0.08; var R2 = Math.pow(o.t * lv.worldW * 1.1, 2), ch = 0;
        for (var wk = 0; wk < lv.dirty.length; wk++) if (lv.dirty[wk]) { var wx = (wk % lv.CW) * CELL + 4 - r.x, wy = ((wk / lv.CW) | 0) * CELL + 4 - r.y; if (wx * wx + wy * wy < R2) { lv.dirty[wk] = 0; lv.dustCount--; ch++; } }
        lv.items = lv.items.filter(function (it) { return it.type === 'coin' || hypot(it.x - r.x, it.y - r.y) > o.t * lv.worldW * 1.1; });
        if (ch) redrawRegion(lv, 0, 0, lv.worldW, lv.worldH); Live.wave(o.t * lv.worldW * 1.1);
      }
      if (o.beat <= 0) { o.beat = 0.035; var a = Math.random() * TAU, q = o.t * 420; sparkle(r.x + Math.cos(a) * q, r.y + Math.sin(a) * q, 2); }
    } else {
      var k = Math.min(1, o.t / 0.7), c = o.cat; c.x = lerp(r.x - 90, r.x, k); c.y = lerp(r.y - 60, r.y - 9, k) - Math.sin(k * Math.PI) * 34;
      if (k >= 1 && c.moving) { c.moving = false; c.state = 'sit'; shake = 7; Sfx.crash(); puff(r.x, r.y, 16, '#cbbfb2', 120, 4); r.bump = 0.3; }
      if (o.beat <= 0) { o.beat = 0.13; var t = lv.walkTiles[(Math.random() * lv.walkTiles.length) | 0], x = t[0] * T + 20, y = t[1] * T + 20; spill(x, y, 26, [0, 1, 3][(Math.random() * 3) | 0]); puff(x, y, 7, '#cbbfb2', 70, 3); Sfx.plop(); }
      if (k >= 1 && !o.mew) { o.mew = true; Sfx.meow(); floater(r.x, r.y - 44, L.cats_win, '#ffd9a0', 22); }
      for (i = 0; i < cats.length - 1; i++) updateCat(cats[i], dt);
    }
    if (o.t >= o.dur) endLevel(o.reason, o.pct);
  }
  function endLevel(reason, fixedPct) {
    state = 'result';
    SDK.gameplayStop();
    Sfx.hum(0, false, false);
    hideIntro();
    var pct = fixedPct == null ? cleanPct() : fixedPct, stars = 0;
    for (var i = 0; i < 3; i++) if (reason !== 'dead' && pct >= STAR[i] - 1e-9) stars = i + 1;
    var idx = lv.idx;
    var base = stars ? stars * 10 + idx * 2 : 0;
    var timeBonus = stars ? Math.floor(Math.max(0, timeLeft) / 4) : 0;
    var earned = Math.round((base + timeBonus + coinsPicked) * CFG.coins);
    save.coins += earned;
    save.best[idx] = Math.max(save.best[idx] || 0, Math.floor(pct * 100));
    if (stars > 0) { Meta.event('room'); save.done = (save.done || 0) + 1; save.failStreak = 0; }
    if (stars === 3) Meta.event('stars3');
    if (stars > 0) {
      save.stars[idx] = Math.max(save.stars[idx] || 0, stars);
      if (idx + 2 > save.unlocked) save.unlocked = Math.min(LEVELS.length, idx + 2);
    }
    persist(); Save.flush();
    resultData = { idx: idx, stars: stars, pct: pct, base: base, timeBonus: timeBonus, earned: earned, doubled: false, offered: !!lv.offered };
    $('rTitle').textContent = stars === 0 ? (reason === 'dead' ? L.battery_dead : L.fail_title) : (reason === 'perfect' || stars === 3) ? L.perfect : L.win_title;
    $('rPct').textContent = Math.floor(pct * 100) + '%';
    var spans = $('rStars').children;
    for (i = 0; i < 3; i++) { spans[i].className = ''; }
    var lines = stars ? '<span>' + ic('star') + '+' + base + '</span><span>' + ic('time') + '+' + timeBonus + '</span>' : '<p class="sub">' + (reason === 'dead' ? L.dead_text : L.fail_text) + '</p>';
    lines += '<span>' + ic('coin') + '+' + coinsPicked + '</span>';
    $('rLines').innerHTML = lines;
    $('rTotal').textContent = earned;
    $('rX2').classList.toggle('hidden', base + timeBonus <= 0 || !Ads.canReward);
    $('rX2').disabled = false; $('rX2').innerHTML = ic('video') + '<span>' + L.x2 + '</span>'; $('rWin').classList.toggle('lost', !stars);
    $('rNext').classList.toggle('hidden', stars === 0 || idx >= LEVELS.length - 1); $('rRetry').className = stars ? 'mbtn' : 'btn big green';
    $('hud').classList.add('hidden');
    showScreen('result');
    if (stars) { Sfx.win(); setTimeout(confetti, 300); } else Sfx.lose();
    Meta.updateBadges();
    for (i = 0; i < stars; i++) (function (k) {
      setTimeout(function () { spans[k].className = 'on'; Sfx.star(k); }, 350 + k * 320);
    })(i);
  }

  /* ---------------- power-ups ---------------- */
  function effBrush() { return robot.brushR * (robot.mega > 0 ? 1.6 : 1); }
  function updatePower(dt) {
    var r = robot;
    if (r.turbo > 0) r.turbo -= dt;
    if (r.mega > 0) r.mega -= dt;
    if (r.magnet > 0) {
      r.magnet -= dt;
      lv.items.forEach(function (it) {
        if (it.type === 'coin' && hypot(it.x - r.x, it.y - r.y) < 190) {
          it.x = lerp(it.x, r.x, 1 - Math.exp(-3 * dt)); it.y = lerp(it.y, r.y, 1 - Math.exp(-3 * dt));
        }
      });
    }
    if (!lv.power) {
      lv.powerT -= dt;
      if (lv.powerT <= 0) spawnPower();
      return;
    }
    var p = lv.power;
    p.life -= dt;
    if (p.life <= 0) { lv.power = null; lv.powerT = rand(6, 10) / CFG.power; return; }
    if (!r.dead && hypot(p.x - r.x, p.y - r.y) < RR + 16) { applyPower(p); lv.power = null; lv.powerT = rand(10, 16) / CFG.power; }
  }
  function spawnPower() {
    var list = POWERS.filter(function (p) { return !p.cats || cats.length; }), tot = 0;
    list.forEach(function (p) { tot += p.w; });
    var rr = Math.random() * tot, pick = list[0];
    for (var i = 0; i < list.length; i++) { rr -= list[i].w; if (rr <= 0) { pick = list[i]; break; } }
    for (var tr = 0; tr < 40; tr++) {
      var k = lv.reachList[(Math.random() * lv.reachList.length) | 0];
      var x = (k % lv.CW) * CELL + 4, y = ((k / lv.CW) | 0) * CELL + 4;
      if (hypot(x - robot.x, y - robot.y) < 150 || hypot(x - lv.dock.x, y - lv.dock.y) < 60) continue;
      lv.power = { x: x, y: y, id: pick.id, col: pick.col, life: 14, max: 14 };
      ring(x, y, pick.col, 40);
      return;
    }
    lv.powerT = 2;
  }
  function applyPower(p) {
    var r = robot;
    Sfx.power(); buzz(40); ring(p.x, p.y, p.col, 60); sparkle(p.x, p.y, 16); shake = Math.max(shake, 3);
    floater(r.x, r.y - 30, PW_NAME[p.id], p.col, 20);
    Meta.event('power');
    if (p.id === 'turbo') r.turbo = 8;
    else if (p.id === 'mega') r.mega = 8;
    else if (p.id === 'magnet') r.magnet = 10;
    else if (p.id === 'catnip') { dropRider(0, 0); cats.forEach(function (c) { c.state = 'sleep'; c.t = 10; c.path = []; c.z = 0; c.spin = 0; }); }
    else if (p.id === 'battery') r.bat = Math.min(r.batMax, r.bat + r.batMax * 0.5);
    else if (p.id === 'clock') timeLeft += 10;
  }
  function drawPower(p) {
    if (p.life < 3 && Math.floor(p.life * 8) % 2) return;
    var bob = Math.sin(animT * 4) * 3, pul = 1 + Math.sin(animT * 6) * 0.08;
    ctx.save(); ctx.translate(p.x, p.y + bob);
    var g = ctx.createRadialGradient(0, 0, 4, 0, 0, 40);
    g.addColorStop(0, p.col); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.6; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 40, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    ctx.scale(pul, pul); Art.drawPower(ctx, p.id, 0, 0, 36);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 21, -Math.PI / 2, -Math.PI / 2 + TAU * p.life / p.max); ctx.stroke();
    ctx.restore();
  }
  function drawEffects(r) {
    var fx = [];
    if (r.turbo > 0) fx.push(['turbo', r.turbo / 8, '#ffd23f']);
    if (r.mega > 0) fx.push(['mega', r.mega / 8, '#7df9ff']);
    if (r.magnet > 0) fx.push(['magnet', r.magnet / 10, '#ff6b6b']);
    if (r.mega > 0) { ctx.strokeStyle = 'rgba(125,249,255,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r.x, r.y, effBrush(), animT * 4, animT * 4 + 4); ctx.stroke(); }
    if (r.magnet > 0) { ctx.strokeStyle = 'rgba(255,107,107,' + (0.25 + Math.sin(animT * 10) * 0.1) + ')'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(r.x, r.y, 60 + (animT * 60) % 40, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
    fx.forEach(function (f, i) {
      var x = r.x + (i - (fx.length - 1) / 2) * 22, y = r.y - 36;
      ctx.fillStyle = 'rgba(30,25,50,0.7)'; ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.fill();
      ctx.strokeStyle = f[2]; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 11.5, -Math.PI / 2, -Math.PI / 2 + TAU * f[1]); ctx.stroke();
      Art.drawPower(ctx, f[0], x, y, 17);
    });
  }
  function drawCombo() {
    var m = combo.mult, k = 1 - Math.min(1, combo.idle / COMBO_HOLD), pop = 1 + combo.pop * 0.8;
    var hu = rem; ctx.save(); ctx.translate(VW / 2, hu * (VH > VW * 1.05 ? 9 : 6)); ctx.scale(pop, pop);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 30px Nunito, sans-serif';
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(30,25,50,0.85)';
    var txt = L.combo + ' x' + m;
    ctx.strokeText(txt, 0, 0); ctx.fillStyle = COMBO_COL[m] || '#fff'; ctx.fillText(txt, 0, 0);
    ctx.fillStyle = 'rgba(30,25,50,0.6)'; Art.rr(ctx, -60, 20, 120, 8, 4); ctx.fill();
    ctx.fillStyle = COMBO_COL[m] || '#fff'; Art.rr(ctx, -60, 20, 120 * k, 8, 4); ctx.fill();
    ctx.restore();
  }
  function drawNight() {
    var W = Math.ceil(lv.worldW / 2), H = Math.ceil(lv.worldH / 2);
    if (!nightCv || nightCv.width !== W || nightCv.height !== H) nightCv = Art.mk(W, H);
    var c = nightCv.getContext('2d');
    c.setTransform(0.5, 0, 0, 0.5, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, lv.worldW, lv.worldH);
    c.fillStyle = 'rgba(8,10,38,0.8)'; c.fillRect(0, 0, lv.worldW, lv.worldH);
    c.globalCompositeOperation = 'destination-out';
    function hole(x, y, r, a) {
      var g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(0.6, 'rgba(0,0,0,' + a * 0.7 + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
    if (robot) {
      hole(robot.x, robot.y, 95, 1);
      var a = robot.ang, L2 = 270;
      var g = c.createRadialGradient(robot.x, robot.y, 10, robot.x, robot.y, L2);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.7, 'rgba(0,0,0,0.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(robot.x, robot.y); c.arc(robot.x, robot.y, L2, a - 0.5, a + 0.5); c.closePath(); c.fill();
    }
    hole(lv.dock.x, lv.dock.y, 75, 0.9);
    if (lv.power) hole(lv.power.x, lv.power.y, 55, 0.9);
    lv.items.forEach(function (it) { if (it.type === 'coin') hole(it.x, it.y, 22, 0.6); });
    if (!lv.moon) {
      var rng = Art.mulberry32(lv.idx * 31 + 5); lv.moon = [];
      for (var i = 0; i < 3; i++) lv.moon.push([rng() * lv.worldW, rng() * lv.worldH, 70 + rng() * 60]);
    }
    lv.moon.forEach(function (m) { hole(m[0], m[1], m[2], 0.35); });
    c.globalCompositeOperation = 'source-over';
    ctx.save(); Art.rr(ctx, 0, 0, lv.worldW, lv.worldH, 14); ctx.clip(); ctx.drawImage(nightCv, 0, 0, lv.worldW, lv.worldH); ctx.restore();
    // headlight tint
    if (robot) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var hg = ctx.createRadialGradient(robot.x, robot.y, 10, robot.x, robot.y, 200);
      hg.addColorStop(0, 'rgba(255,240,180,0.12)'); hg.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.moveTo(robot.x, robot.y); ctx.arc(robot.x, robot.y, 200, robot.ang - 0.45, robot.ang + 0.45); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  /* ---------------- render ---------------- */
  function updateCamera(dt) {
    var u = rem, tall = VH > VW * 1.05, hudH = u * (tall ? 7 : 3.9), vw = VW, vh = VH - hudH;
    var fit = Math.min((vw - 8) / (lv.worldW + 16), (vh - 8) / (lv.worldH + 16)), minS = Math.min(VW, VH) < 600 ? 0.86 : 0.95;
    if (tall) minS = Math.max(minS, Math.min((vh - 8) / lv.worldH, 1.15)); // portrait: fill the height and follow the robot
    var s = Math.min(2.3, Math.max(fit, minS));
    var tx, ty;
    if (lv.worldW * s <= vw) tx = (vw - lv.worldW * s) / 2;
    else tx = clamp(vw / 2 - (robot ? robot.x : lv.worldW / 2) * s, vw - lv.worldW * s - 14, 14);
    if (lv.worldH * s <= vh) ty = hudH + (vh - lv.worldH * s) / 2;
    else ty = hudH + clamp(vh / 2 - (robot ? robot.y : lv.worldH / 2) * s, vh - lv.worldH * s - 14, 8);
    if (!cam.init) { cam.x = tx; cam.y = ty; cam.init = true; }
    var k = 1 - Math.exp(-10 * dt);
    cam.x = lerp(cam.x, tx, k); cam.y = lerp(cam.y, ty, k); cam.s = s;
  }

  /* lawn and house, painted once at the exact screen scale and then only copied */
  var back = null;
  function drawBack(sx, sy) {
    var s = cam.s, w = lv.worldW * s, h = lv.worldH * s, key = [lv.idx, s.toFixed(4), VW, VH, DPR].join();
    if (!back || back.lv !== lv || back.key !== key) {
      var hud = rem * (VH > VW * 1.05 ? 7 : 3.9), vh = VH - hud, L0 = Math.max((VW - w) / 2, 14) + 12, T0 = hud + Math.max((vh - h) / 2, 8) + 12, B0 = Math.max((vh - h) / 2, 14) + 12;
      var c0 = Art.mk((w + L0 * 2) * DPR, (h + T0 + B0) * DPR), c = c0.getContext('2d'); c.scale(DPR * s, DPR * s); c.translate(L0 / s, T0 / s);
      Art.drawGarden(c, lv, -L0 / s, -T0 / s, lv.worldW + L0 / s, lv.worldH + B0 / s);
      if (lv.def.night) { c.fillStyle = 'rgba(10,14,60,0.62)'; c.fillRect(-L0 / s, -T0 / s, (w + L0 * 2) / s, (h + T0 + B0) / s); }
      c.imageSmoothingQuality = 'high'; c.drawImage(lv.staticCv, -Art.PAD, -Art.PAD, lv.worldW + Art.PAD * 2, lv.worldH + Art.PAD * 2);
      back = { lv: lv, key: key, cv: c0, l: L0, t: T0 };
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(back.cv, Math.round((cam.x + sx - back.l) * DPR), Math.round((cam.y + sy - back.t) * DPR));
  }
  function render(dt) {
    if (!lv) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    updateCamera(dt);
    var sx = 0, sy = 0;
    if (shake > 0) { sx = rand(-shake, shake); sy = rand(-shake, shake); shake = Math.max(0, shake - dt * 25); }
    drawBack(sx, sy);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.save();
    ctx.translate(Math.round((cam.x + sx) * DPR) / DPR, Math.round((cam.y + sy) * DPR) / DPR); ctx.scale(cam.s, cam.s);
    Live.floor(ctx); ctx.drawImage(lv.dust, 0, 0, lv.worldW, lv.worldH);
    drawShine(); Live.gleam(ctx); Live.under(ctx);
    // wet tracks
    for (var i = 0; i < tracks.length; i++) {
      var tr = tracks[i], a = (1 - tr.life / tr.max) * 0.35;
      ctx.fillStyle = 'rgba(70,140,220,' + a + ')';
      var px = -Math.sin(tr.a) * 11, py = Math.cos(tr.a) * 11;
      ctx.beginPath(); ctx.ellipse(tr.x + px, tr.y + py, 3.5, 2, tr.a, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(tr.x - px, tr.y - py, 3.5, 2, tr.a, 0, TAU); ctx.fill();
    }
    var items = lv.items;
    for (i = 0; i < items.length; i++) if (items[i].type === 'paw') Art.drawPaw(ctx, items[i]);
    for (i = 0; i < items.length; i++) if (items[i].type === 'puddle') Art.drawPuddle(ctx, items[i], animT);
    for (i = 0; i < items.length; i++) if (items[i].type === 'coin') Art.drawCoin(ctx, items[i].x, items[i].y, animT + items[i].ph);
    for (i = 0; i < items.length; i++) if (items[i].type === 'sock') Art.drawSock(ctx, items[i], animT);
    if (lv.power) drawPower(lv.power);
    Art.drawDock(ctx, lv.dock, animT, robot && robot.docked);
    if (robot) {
      var r = robot, low = r.bat / r.batMax < 0.25, full = r.bin >= r.cap;
      var face = r.stunned > 0 ? 'dizzy' : r.dead ? 'sleep' : full ? 'full' : r.docked || r.happy || combo.mult > 1 ? 'happy' : 'normal';
      var sk = Meta.skin();
      if (r.stuck) { var sj = Math.sin(animT * 38) * 2; Art.drawSock(ctx, { x: r.x + Math.cos(r.ang) * 24 + sj, y: r.y + Math.sin(r.ang) * 24, a: r.ang + 1.57 + sj * 0.06, kind: r.stuck.it.kind, undies: r.stuck.it.undies, color: r.stuck.it.color, scale: 0.95, ph: 0 }, animT); }
      ctx.save(); var gs = Live.swell() + (r.gulp > 0.01 ? Math.sin(r.gulp * Math.PI) * 0.09 : 0); if (gs !== 1) { ctx.translate(r.x, r.y); ctx.scale(gs, gs); ctx.translate(-r.x, -r.y); } if (r.hurt > 0 && !r.dead && Math.floor(r.hurt * 12) % 2) ctx.globalAlpha = 0.55;
      Art.drawRobot(ctx, r.x, r.y, r.ang, { t: animT, brushR: effBrush(), sucking: r.sucking && state === 'play', bump: r.bump, battery: r.bat / r.batMax, face: face,
        ledColor: full ? '#ff6b6b' : low ? '#ffc53d' : '#7df9ff', id: sk.id });
      ctx.restore(); drawEffects(r);
    }
    // drive-under furniture tops
    lv.furn.forEach(function (f) {
      if (f.solid || !f.top) return;
      var under = robot && robot.x > f.x - 6 && robot.x < f.x + f.w + 6 && robot.y > f.y - 6 && robot.y < f.y + f.h + 6;
      f.alpha = lerp(f.alpha, under ? 0.28 : 1, 1 - Math.exp(-10 * dt));
      ctx.globalAlpha = f.alpha;
      var pad = f.top.pad;
      ctx.save(); if (f.wob > 0.02) Live.shakeTop(ctx, f); ctx.drawImage(f.top.cv, f.x - pad, f.y - pad, f.w + pad * 2, f.h + pad * 2); Live.top(ctx, f); ctx.restore();
      ctx.globalAlpha = 1;
    });
    for (i = 0; i < cats.length; i++) Art.drawCat(ctx, cats[i], animT);
    Live.over(ctx);
    if (lv.def.night) { drawNight(); cats.forEach(function (c) { if (c.mode && c.state !== 'down' && c.state !== 'sleep') { ctx.fillStyle = c.mode === 'angry' ? '#ff5a4d' : '#d9a6ff'; [-4, 4].forEach(function (q) { ctx.beginPath(); ctx.arc(c.x + Math.cos(c.ang) * 9 - Math.sin(c.ang) * q, c.y - (c.z || 0) + Math.sin(c.ang) * 9 + Math.cos(c.ang) * q, 2, 0, TAU); ctx.fill(); }); } }); }
    Live.air(ctx); drawParticles(dt); Live.bag(ctx);
    // home arrow
    if (robot && state === 'play' && !robot.docked && ((tut && tut.n === 2) || robot.bat / robot.batMax < 0.25)) {
      var ang = Math.atan2(lv.dock.y - robot.y, lv.dock.x - robot.x), pulse = 1 + Math.sin(animT * 8) * 0.12;
      ctx.save(); ctx.translate(robot.x + Math.cos(ang) * 34, robot.y + Math.sin(ang) * 34); ctx.rotate(ang); ctx.scale(pulse, pulse);
      ctx.fillStyle = '#6effb4'; ctx.strokeStyle = '#1f7d3e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -9); ctx.lineTo(-2, 0); ctx.lineTo(-6, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(110,255,180,' + (0.5 + Math.sin(animT * 6) * 0.3) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(lv.dock.x, lv.dock.y, 26 + Math.sin(animT * 6) * 4, 0, TAU); ctx.stroke();
    }
    // floaters
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (i = floaters.length - 1; i >= 0; i--) {
      var fl = floaters[i]; fl.life += dt;
      if (fl.life > fl.max) { floaters.splice(i, 1); continue; }
      var k = fl.life / fl.max, sc = k < 0.15 ? k / 0.15 : 1;
      ctx.globalAlpha = 1 - Math.max(0, k - 0.6) / 0.4;
      ctx.font = '900 ' + (fl.size * (0.6 + 0.4 * sc)) + 'px Nunito, sans-serif';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(30,25,50,0.8)';
      ctx.strokeText(fl.text, fl.x, fl.y - k * 26); ctx.fillStyle = fl.col; ctx.fillText(fl.text, fl.x, fl.y - k * 26);
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // vignette
    var g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.45, VW / 2, VH / 2, Math.max(VW, VH) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    if (flash > 0) { flash -= dt; ctx.fillStyle = 'rgba(230,40,30,' + Math.max(0, flash) * 0.9 + ')'; ctx.fillRect(0, 0, VW, VH); }

    if (combo.mult > 1 && state === 'play' && !Live.full) drawCombo();
    // joystick
    if (joy.active && state === 'play') {
      var jx = joy.x - joy.ox, jy = joy.y - joy.oy, jl = hypot(jx, jy);
      if (jl > 55) { jx = jx / jl * 55; jy = jy / jl * 55; }
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 58, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(joy.ox + jx, joy.oy + jy, 24, 0, TAU); ctx.fill();
    }
  }

  function drawShine() {
    if (shine.length < 2) return;
    ctx.save(); ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
    for (var b = 0; b < 4; b++) {
      ctx.beginPath(); var open = false;
      for (var i = 1; i < shine.length; i++) {
        var p = shine[i], q = shine[i - 1], band = Math.min(3, Math.floor(p.life / 2 * 4));
        if (band !== b || hypot(p.x - q.x, p.y - q.y) > 30) { open = false; continue; }
        if (!open) { ctx.moveTo(q.x, q.y); open = true; }
        ctx.lineTo(p.x, p.y);
      }
      ctx.lineWidth = (shine[shine.length - 1].r) * 2;
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.34 * (1 - b / 4)) + ')';
      ctx.stroke();
    }
    // glints
    for (var j = 0; j < shine.length; j += 5) {
      var s = shine[j], k = s.life / 2, g = hash(j * 7 + ((s.x * 13) | 0));
      if (g % 3) continue;
      var gx = s.x + ((g >>> 4) % 21 - 10) * s.r / 12, gy = s.y + ((g >>> 9) % 21 - 10) * s.r / 12, sz = 3.5 * Math.sin(k * Math.PI);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.85 * (1 - k)) + ')';
      ctx.beginPath(); ctx.moveTo(gx, gy - sz); ctx.lineTo(gx + sz * 0.3, gy); ctx.lineTo(gx, gy + sz); ctx.lineTo(gx - sz * 0.3, gy); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(gx - sz, gy); ctx.lineTo(gx, gy + sz * 0.3); ctx.lineTo(gx + sz, gy); ctx.lineTo(gx, gy - sz * 0.3); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  function drawParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life += dt;
      if (p.life > p.max) { particles.splice(i, 1); continue; }
      var k = p.life / p.max;
      if ((p.kind === 'suck' || p.kind === 'fluff') && robot) {
        p.d = (p.d || 0) * Math.exp(-9 * dt); p.a = (p.a || 0) + dt * 7;
        p.x = robot.x + Math.cos(p.a) * p.d; p.y = robot.y + Math.sin(p.a) * p.d;
      } else { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; }
      ctx.globalAlpha = 1 - k;
      if (p.kind === 'coin') { p.vy += 200 * dt; Art.drawCoin(ctx, p.x, p.y, animT * 3, p.size); ctx.globalAlpha = 1; continue; }
      if (p.kind === 'fluff') { var fs = p.size * (1 - k * 0.65); ctx.globalAlpha = Math.min(1, (1 - k) * 2); ctx.drawImage(p.cv, p.x - fs / 2, p.y - fs / 2, fs, fs); ctx.globalAlpha = 1; continue; }
      if (p.kind === 'spark') {
        ctx.fillStyle = p.col; var s = p.size * (1 - k * 0.5);
        ctx.beginPath(); ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x + s * 0.3, p.y - s * 0.3); ctx.lineTo(p.x + s, p.y); ctx.lineTo(p.x + s * 0.3, p.y + s * 0.3);
        ctx.lineTo(p.x, p.y + s); ctx.lineTo(p.x - s * 0.3, p.y + s * 0.3); ctx.lineTo(p.x - s, p.y); ctx.lineTo(p.x - s * 0.3, p.y - s * 0.3); ctx.closePath(); ctx.fill();
      } else if (p.kind === 'ring') {
        ctx.strokeStyle = p.col; ctx.lineWidth = 3 * (1 - k);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * k, 0, TAU); ctx.stroke();
      } else if (p.kind === 'z') {
        ctx.fillStyle = p.col; ctx.font = '900 ' + (p.size + k * 6) + 'px sans-serif'; ctx.fillText('z', p.x, p.y);
      } else {
        ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (p.kind === 'suck' ? 1 - k * 0.6 : 1), 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  /* ---------------- HUD ---------------- */
  var hudCache = {};
  function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
  function setW(id, v) { v = Math.round(v * 1000) / 10; if (hudCache[id] !== v) { hudCache[id] = v; $(id).style.width = v + '%'; } }
  function gauge(id, v, warn) { v = Math.round(clamp(v, 0, 1) * 100); if (hudCache[id] === v) return; hudCache[id] = v; var e = $(id); e.style.setProperty('--v', v); e.lastElementChild.textContent = warn && id === 'gBin' ? L.full : v + '%'; e.classList.toggle('warn', warn); if (id === 'gBin') e.classList.toggle('near', !warn && v >= 80); }
  function updateHUD() {
    if (!robot) return;
    setW('bClean', Math.min(1, lastPct / FIN)); setText('tClean', Math.floor(lastPct * 100) + '%');
    gauge('gBin', robot.bin / robot.cap, robot.bin >= robot.cap); gauge('gBat', robot.bat / robot.batMax, robot.bat / robot.batMax < 0.25);
    var t = Math.ceil(Math.max(0, timeLeft));
    setText('tTime', Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2));
    $('hTime').classList.toggle('warn', t <= 10);
    setText('tCoins', String(coinsPicked));
    var can = lastPct >= STAR[0]; if (hudCache.can !== can) { hudCache.can = can; $('btnDone').classList.toggle('hidden', !can); document.body.classList.toggle('can-done', can); }
    for (var q = 0; q < 3; q++) { var on = lastPct >= STAR[q], e = $('hs' + q); if (e.on !== on) { e.on = on; e.classList.toggle('on', on); if (on && state === 'play' && lastPct < 0.999) Sfx.star(q); } }
  }

  /* ---------------- screens ---------------- */
  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(function (el) { el.classList.toggle('hidden', el.id !== id); });
    var inMenu = !!id && state === 'menu';
    document.body.classList.toggle('in-menu', inMenu); document.body.classList.toggle('page', inMenu && !!document.querySelector('.nv[data-p=' + id + ']'));
    document.querySelectorAll('.nv').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-p') === id); });
    if (id === 'menu') lobby(); fitPanel();
  }
  /* last safety net: a window whose content is taller than the room for it shrinks as a whole */
  function fitPanel() {
    var p = document.querySelector('.screen:not(.hidden):not(#menu) .panel'); if (!p) return; p.style.zoom = '';
    var s = getComputedStyle(p.parentNode), room = p.parentNode.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom), need = Math.max(p.offsetHeight, p.scrollHeight);
    if (need > room + 1) p.style.zoom = Math.max(0.5, room / need).toFixed(3);
  }
  function starSum(a, b) { var n = 0; for (var i = a; i < b; i++) n += save.stars[i] || 0; return n; }
  function lobby() {
    var i = Math.min(save.unlocked - 1, LEVELS.length - 1);
    $('mRoom').textContent = (i + 1) + ' · ' + (LEVELS[i].name[LANG] || LEVELS[i].name.en);
    $('tStars').textContent = starSum(0, LEVELS.length) + '/' + LEVELS.length * 3;
    $('mFree').classList.toggle('hidden', !Ads.canReward || !save.done); storeButtons(); // no offers before the first room
  }
  var adHold = false;
  function canRevive() { return Ads.canReward && !lv.usedJump && !lv.usedTime && save.failStreak % 2 === 1; }
  function adFailed() { toast(L.ad_failed); }
  function openPre(i, from) { if (i < 2 && !save.stars[i]) { startLevel(i, {}); return; } Meta.openPrelevel(i, from, function (b) { startLevel(i, b); }); }
  function confetti() {
    var box = document.createElement('div'); box.className = 'confetti';
    var cols = ['#ff5d8f', '#ffd23f', '#6ee08f', '#6cc4ff', '#c49bff', '#ff9f1c'];
    for (var i = 0; i < 80; i++) {
      var d = document.createElement('i');
      d.style.left = Math.random() * 100 + '%'; d.style.background = cols[i % cols.length];
      d.style.animationDelay = (Math.random() * 0.6) + 's'; d.style.animationDuration = (1.6 + Math.random() * 1.4) + 's';
      d.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg'); d.style.setProperty('--x', (Math.random() * 160 - 80) + 'px');
      box.appendChild(d);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 3600);
  }
  function refreshCoins() { document.querySelectorAll('.coinsVal').forEach(function (e) { e.textContent = save.coins; }); }
  function soundLabels() {
    function tg(id, on, a, b, t) { var e = $(id); e.innerHTML = ic(on ? a : b) + '<span>' + t + '</span><i class="sw"></i>'; e.classList.toggle('on', !!on); e.setAttribute('aria-pressed', !!on); }
    $('mLang').innerHTML = ic('globe') + '<span>' + L.language + '</span><b class="lg">' + L.lang_name + '</b>'; 
    ['mSound', 'pSound'].forEach(function (id) { tg(id, save.sound, 'sound', 'mute', L.sound); });
    ['mMusic', 'pMusic'].forEach(function (id) { tg(id, save.music, 'music', 'nomusic', L.music); });
    $('btnSound').innerHTML = ic(save.sound || save.music ? 'sound' : 'mute');
  }
  function goMenu() {
    state = 'menu'; particles = []; floaters = [];
    SDK.gameplayStop(); Sfx.hum(0, false, false); hideIntro();
    $('hud').classList.add('hidden');
    lv = null; robot = null; cats = []; Sfx.scene(false);
    refreshCoins(); soundLabels(); Meta.newDayCheck(); Meta.updateBadges();
    showScreen('menu');
  }
  var chapter = -1;
  function openLevels() {
    if (chapter < 0) chapter = save.unlocked > 15 ? 1 : 0;
    var grid = $('levelGrid'); grid.innerHTML = '';
    $('tabDay').classList.toggle('on', chapter === 0); $('tabNight').classList.toggle('on', chapter === 1);
    $('dayStars').innerHTML = ic('star') + starSum(0, 15) + '/45'; $('nightStars').innerHTML = ic('star') + starSum(15, 30) + '/45';
    LEVELS.forEach(function (def, i) {
      if ((i >= 15) !== (chapter === 1)) return;
      var b = document.createElement('button'), st = save.stars[i] || 0, locked = i >= save.unlocked, stars = '';
      b.className = 'lvl' + (locked ? ' locked' : st ? ' done' : ' now') + (def.night ? ' night' : '');
      for (var k = 0; k < 3; k++) stars += '<img class="' + (k < st ? 'on' : '') + '" src="assets/img/i_star.webp" alt="">';
      b.innerHTML = '<div class="n">' + (locked ? ic('lock') : i + 1) + '</div><div class="nm">' + (def.name[LANG] || def.name.en).replace('🌙 ', '') + '</div><div class="st">' + stars + '</div>';
      b.onclick = function () { if (locked) { Sfx.deny(); return; } Sfx.click(); openPre(i, 'levels'); };
      grid.appendChild(b);
    });
    showScreen('levels');
  }
  function openShop(from) {
    shopReturn = from || 'menu';
    renderShop();
    showScreen('shop');
  }
  function renderShop() {
    refreshCoins(); $('sFree').classList.toggle('hidden', !Ads.canReward); storeButtons();
    var grid = $('shopGrid'); grid.innerHTML = '';
    UPG_KEYS.forEach(function (k) {
      var lvl = save.upg[k], maxed = lvl >= COST.length, cost = price(COST[lvl] || 0);
      var card = document.createElement('div'); card.className = 'card';
      var pips = ''; for (var i = 0; i < COST.length; i++) pips += '<i class="' + (i < lvl ? 'on' : '') + '"></i>';
      card.innerHTML = '<div class="ci">' + ic(UPG_ICON[k]) + '</div><div class="cn">' + L['up_' + k] + '</div><div class="cd">' + L['d_' + k] + '</div><div class="pips">' + pips + '</div>';
      var b = document.createElement('button');
      b.className = 'btn ' + (maxed ? '' : save.coins >= cost ? 'green' : '');
      b.innerHTML = maxed ? L.max : '<i class="coin"></i> ' + cost;
      if (maxed) b.disabled = true;
      b.onclick = function () {
        if (maxed) return;
        if (save.coins < cost) { Sfx.deny(); b.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 200 }); return; }
        save.coins -= cost; save.upg[k]++; persist(); Sfx.buy(); renderShop();
      };
      card.appendChild(b);
      grid.appendChild(card);
    });
  }
  var modalClose = null;
  function openModal(ico, title, text, a, b, close) {
    modalClose = close || b.fn; $('toast').classList.add('hidden'); hideIntro();
    $('moIco').innerHTML = ic(ico); $('moTitle').textContent = title; $('moText').textContent = text;
    var A = $('moA'), B = $('moB');
    A.classList.toggle('hidden', !a);
    if (a) { A.innerHTML = ic('video') + '<span>' + a.text + '</span>'; A.onclick = function () { Sfx.click(); a.fn(); }; }
    B.textContent = b.text; B.onclick = function () { Sfx.click(); b.fn(); };
    showScreen('modal');
  }
  function pauseGame() {
    if (state !== 'play') return;
    state = 'pause'; Sfx.hum(0, false, false); joy.active = false; keys = {};
    soundLabels(); showScreen('pause');
  }
  function resumeGame() { if (state !== 'pause') return; state = 'play'; showScreen(null); }
  function withInterstitial(fn) {
    // natural break only: never on the screen that has just offered to continue for a video
    if (resultData && !resultData.offered) Ads.interstitial('level_end', save.played, save.done).then(fn); else fn();
  }

  /* ---------------- UI wiring ---------------- */
  document.querySelectorAll('[data-t]').forEach(function (e) { var k = e.getAttribute('data-t'); if (L[k]) e.textContent = L[k]; });
  document.querySelectorAll('[data-ic]').forEach(function (e) { e.insertAdjacentHTML('afterbegin', ic(e.getAttribute('data-ic'))); });
  document.querySelectorAll('.adbtn').forEach(function (e) { e.classList.toggle('hidden', !Ads.canReward); });
  function on(id, fn) { $(id).addEventListener('click', function (e) { Sfx.init(); Sfx.click(); fn(e); }); }
  on('mPlay', function () { openPre(Math.min(save.unlocked - 1, LEVELS.length - 1), 'menu'); });
  on('mDaily', function () { Meta.openDaily(); });
  on('mWheel', function () { Meta.openWheel(); });
  on('mQuests', function () { Meta.openQuests(); });
  on('mSkins', function () { Meta.openSkins(); });
  on('mLevels', openLevels);
  on('mShop', function () { openShop('menu'); });
  on('mHome', function () { refreshCoins(); showScreen('menu'); });
  on('mSet', function () { showScreen('settings'); }); on('settingsX', function () { showScreen('menu'); });
  var storeFrom = 'menu';
  function storeButtons() { $('mStore').classList.toggle('hidden', !Store.ready || !save.done); $('sStore').classList.toggle('hidden', !Store.ready); }
  function openStore(from) {
    storeFrom = from; refreshCoins(); var grid = $('storeGrid'); grid.innerHTML = '';
    Store.goods.forEach(function (p) {
      var g = Store.good(p.id), own = g.noAds && save.noAds, card = document.createElement('div'), coin = '<img src="assets/img/coin.webp" alt="">'; card.className = 'card';
      card.innerHTML = '<div class="ci pile' + (g.coins > 1000 ? ' many' : '') + '">' + (g.noAds ? ic('video') + '<img class="no" src="assets/img/i_close.webp" alt="">' : g.coins > 1000 ? coin + coin + coin + coin + coin : coin) + '</div><div class="cn">' + (g.noAds ? L.no_ads : L.coins_n.replace('{n}', g.coins)) + '</div>' + (g.noAds ? '<div class="cd">' + L.no_ads_d + '</div>' : '');
      var b = document.createElement('button'); b.className = 'btn ' + (own ? '' : 'green'); b.textContent = own ? L.bought : p.formattedPrice; b.disabled = !!own;
      b.onclick = function () { Sfx.click(); Store.buy(p.id).then(function (r) { if (r === 'ok') { Sfx.fanfare(); confetti(); toast(L.thanks, true); openStore(storeFrom); } else if (r === 'fail') toast(L.pay_failed); }); };
      card.appendChild(b); grid.appendChild(card);
    });
    showScreen('store');
  }
  on('mStore', function () { openStore('menu'); }); on('sStore', function () { openStore('shop'); }); on('storeX', function () { if (storeFrom === 'shop') openShop(shopReturn); else showScreen('menu'); });
  function freeCoins() { Ads.rewarded('shop').then(function (ok) { if (!ok) { adFailed(); return; } save.coins += 30; persist(); Sfx.claim(); confetti(); renderShop(); }); }
  on('sFree', freeCoins); on('mFree', freeCoins);
  function toggleSound() { save.sound = !save.sound; Sfx.setSound(save.sound); persist(); soundLabels(); }
  function toggleMusic() { save.music = !save.music; Sfx.setMusic(save.music); persist(); soundLabels(); }
  on('mLang', function () { // the whole interface is built once, so the game starts again in the other language
    save.lang = LANG === 'ru' ? 'en' : 'ru'; persist(); Save.flush().then(function () { var u = new URL(location.href); u.searchParams.delete('lang'); if (u.href === location.href) location.reload(); else location.replace(u.href); });
  });
  on('mSound', toggleSound); on('pSound', toggleSound);
  on('mMusic', toggleMusic); on('pMusic', toggleMusic);
  on('btnPause', pauseGame);
  on('btnSound', function () { var v = !(save.sound || save.music); save.sound = save.music = v; Sfx.setSound(v); Sfx.setMusic(v); persist(); soundLabels(); });
  on('tabDay', function () { chapter = 0; openLevels(); }); on('tabNight', function () { chapter = 1; openLevels(); });
  on('tutSkip', function () { save.tut = 1; persist(); hideTutor(); });
  on('levelsX', function () { showScreen('menu'); }); on('shopX', function () { refreshCoins(); showScreen(shopReturn === 'result' ? 'result' : 'menu'); }); on('pauseX', resumeGame); on('resultX', goMenu); on('modalX', function () { modalClose(); });
  on('btnDone', function () { if (state === 'play' && lastPct >= STAR[0]) finish('done'); });
  on('pResume', resumeGame);
  on('pRestart', function () { startLevel(lv.idx); });
  on('pMenu', goMenu);
  on('rMenu', goMenu);
  on('rShop', function () { openShop('result'); });
  on('rRetry', function () { var i = resultData.idx; withInterstitial(function () { openPre(i, 'result'); }); });
  on('rNext', function () { var i = Math.min(resultData.idx + 1, LEVELS.length - 1); withInterstitial(function () { openPre(i, 'result'); }); });
  on('rX2', function () {
    if (!resultData || resultData.doubled) return;
    Ads.rewarded('double').then(function (ok) {
      if (!ok) { adFailed(); return; }
      resultData.doubled = true;
      var extra = resultData.base + resultData.timeBonus;
      save.coins += extra; persist();
      resultData.earned += extra;
      $('rTotal').textContent = resultData.earned;
      $('rX2').disabled = true; $('rX2').innerHTML = '<span>' + L.doubled + '</span>';
      Sfx.claim(); confetti();
    });
  });

  window.addEventListener('keydown', function (e) {
    if (/^Arrow|Space/.test(e.code)) e.preventDefault();
    if (Ads.busy) return;
    keys[e.code] = true;
    if (/^(Arrow|Key[WASD])/.test(e.code)) setTouch(false);
    Sfx.init();
    if (e.code === 'KeyP' && !e.repeat && !Ads.busy) { if (state === 'play') pauseGame(); else if (state === 'pause') resumeGame(); }
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });
  window.addEventListener('blur', function () { keys = {}; mouse.on = false; pauseGame(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { pauseGame(); persist(); } Sfx.hold('hidden', document.hidden); });
  window.addEventListener('pagehide', persist);

  cv.addEventListener('pointerdown', function (e) {
    Sfx.init();
    if (state !== 'play') return;
    if (e.pointerType === 'mouse') { mouse.on = true; mouse.x = e.clientX; mouse.y = e.clientY; setTouch(false); return; }
    setTouch(true); joy.active = true; joy.id = e.pointerId; joy.ox = joy.x = e.clientX; joy.oy = joy.y = e.clientY;
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  cv.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; if (joy.active && e.pointerId === joy.id) { joy.x = e.clientX; joy.y = e.clientY; var jl = hypot(joy.x - joy.ox, joy.y - joy.oy); if (jl > 58) { joy.ox += (joy.x - joy.ox) * (1 - 58 / jl); joy.oy += (joy.y - joy.oy) * (1 - 58 / jl); } } });
  window.addEventListener('pointerup', function () { mouse.on = false; });
  function setTouch(v) { if (isTouch === v) return; isTouch = v; document.body.classList.toggle('touch', v); if (tut && tut.n === 0) tutStep(0); }
  function endJoy(e) { if (e.pointerId === joy.id) joy.active = false; }
  cv.addEventListener('pointerup', endJoy);
  cv.addEventListener('pointercancel', endJoy);
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  Ads.on('mute', function () { Sfx.hold('ad', true); });
  Ads.on('unmute', function () { Sfx.hold('ad', false); });
  Ads.on('pause', function () { adHold = true; keys = {}; joy.active = false; });
  Ads.on('resume', function () { adHold = false; last = performance.now(); if (state === 'play') SDK.gameplayStart(); });
  SDK.onPortal(function (p) { if (p) pauseGame(); }, function (on) { Sfx.hold('portal', !on); });
  Sfx.setSound(save.sound); Sfx.setMusic(save.music);

  /* ---------------- loop ---------------- */
  var last = performance.now();
  function frame(now) {
    var dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; // a frame stamp may be older than the start time
    
    animT += dt;
    if (adHold || !dt) { /* the game stands still during an ad */ }
    else if (state === 'play') { save.played += dt; update(dt); updateHUD(); }
    else if (state === 'outro') updateOutro(dt);
    if (state !== 'menu') render(adHold ? 0 : dt);
    requestAnimationFrame(frame);
  }

  

  Live.init({ get robot() { return robot; }, L: L, playing: true, puff: puff, sparkle: sparkle, ring: ring, floater: floater, buzz: buzz, resolve: resolve, brush: effBrush, tutor: function () { return !!tut; },
    shake: function (n) { shake = Math.max(shake, n); }, coin: function (x, y) { coinsPicked++; Sfx.coin(); floater(x, y - 14, '+1', '#ffd23f', 20); particles.push({ kind: 'coin', x: x, y: y - 8, vx: 0, vy: -90, life: 0, max: 0.8, size: 0.8, col: '' }); },
    dust: function (x, y, vx, vy) { particles.push({ kind: 'dot', x: x, y: y, vx: vx, vy: vy, life: 0, max: 0.6, size: 3.4, col: 'rgba(170,155,165,0.9)' }); },
    suck: function (cv, s, x, y) { robot.gulp = Math.min(1, robot.gulp + 0.3); particles.push({ kind: 'fluff', x: x, y: y, vx: 0, vy: 0, life: 0, max: 0.36, size: s, cv: cv, d: hypot(x - robot.x, y - robot.y), a: Math.atan2(y - robot.y, x - robot.x) }); } });
  Meta.init({ save: save, persist: persist, L: L, LANG: LANG, showScreen: showScreen, refreshCoins: refreshCoins, toast: toast, confetti: confetti, adFailed: adFailed, price: price });
  goMenu();
  Store.init({ save: save, persist: persist, refreshCoins: refreshCoins }).then(storeButtons);
  requestAnimationFrame(frame);
  SDK.gameReady();
  Meta.bootFlow();
};
