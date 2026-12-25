/* Everything in a room that lives: loose things that fall and break, furniture that answers a hit,
   water, steam and light, and the signs of a full bag. The game calls the hooks at the bottom. */
window.Live = (function () {
  'use strict';
  var G, lv, T = 40, CELL = 8, TAU = Math.PI * 2, RR = 18, spr = Art.spr, t = 0;
  var props = [], shards = [], bits = [], full = { on: false, t: 0, beep: 0, path: [], look: 0 }, icon = new Image(); icon.src = 'assets/img/i_bin.webp';
  function hypot(a, b) { return Math.sqrt(a * a + b * b); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- what a loose thing is: w = width in the world, brk = pieces, r = size for pushing ---------- */
  var KIND = {
    p_vase1: { w: 28, brk: 9, wet: 1, big: 1 }, p_vase2: { w: 30, brk: 9, wet: 1, big: 1 }, p_vase3: { w: 27, brk: 9, wet: 1, big: 1 }, p_flowers: { w: 21, brk: 6, wet: 1 },
    p_coffee: { w: 17, brk: 5, wet: 'coffee' }, p_tea: { w: 16, brk: 5, wet: 'tea' }, p_teapot: { w: 25, brk: 7, wet: 'tea', big: 1 }, p_cookies: { w: 24, brk: 7 }, p_plate: { w: 19, brk: 6 },
    p_photo: { w: 20, r: 9, slow: 7 }, p_apple: { w: 14, r: 7, slow: 1.1, roll: 1 }, p_roll: { w: 17, r: 8, slow: 1.2, roll: 1 }, p_soap: { w: 17, r: 7, slow: 1.8 }, p_paint: { w: 20, r: 9, slow: 4 },
    p_book1: { w: 19, r: 8, slow: 6 }, p_book2: { w: 19, r: 8, slow: 6 }, p_book3: { w: 19, r: 8, slow: 6 }, p_duck: { w: 17, r: 8, slow: 1.6, toy: 1 }, p_star: { w: 15, r: 7, slow: 2.5 }, p_cube: { w: 15, r: 7, slow: 4 }
  };
  function high(id, w) { var s = Art.img[id]; return s ? w * s.height / s.width : w; }

  /* furniture axes: the same turn the painter uses */
  function turn(f) { return f.c === 'T' || f.c === 'G' ? (f.h > f.w ? Math.PI / 2 : 0) : f.c === 'P' ? 0 : f.dir * Math.PI / 2; }
  function size(f) { var a = turn(f); return Math.abs(Math.sin(a)) > 0.5 ? [f.h, f.w] : [f.w, f.h]; }
  function world(f, x, y) { var a = turn(f), c = Math.cos(a), s = Math.sin(a); return [f.x + f.w / 2 + x * c - y * s, f.y + f.h / 2 + x * s + y * c]; }

  function put(id, x, y, on, w) { var k = KIND[id], p = { id: id, x: x, y: y, on: on || null, w: w || k.w, st: on ? 'on' : 'stand', rot: 0, vx: 0, vy: 0, z: 0, t: 0, cd: 0 }; props.push(p); if (on) on.loose.push(p); return p; }
  function setup(level) {
    lv = level; props = []; shards = []; bits = []; pops = []; full.on = full.was = full.dom = false; full.path = [];
    var rng = Art.mulberry32(lv.idx * 517 + 3), pick = function (a) { return a[(rng() * a.length) | 0]; };
    lv.solidFurn = lv.furn.filter(function (f) { return f.solid; });
    lv.furn.forEach(function (f, n) {
      f.n = n; f.wob = 0; f.cool = 0; f.wave = 0; f.loose = []; f.hits = 0; f.gave = 0; f.ph = rng() * 6; f.inside = false;
      var d = size(f), w = d[0], h = d[1], k = w / h, i, p;
      function on(id, u, v, pw) { p = world(f, u, v); put(id, p[0], p[1], f, pw); }
      if (f.c === 'T') {
        if (k >= 2.5) return; // laid for dinner, it only shakes
        if (k >= 1.8) { on('p_flowers', -0.279 * w, -0.054 * h, 0.254 * w); on('p_photo', 0.035 * w, -0.016 * h, 0.29 * w); on('p_coffee', 0.327 * w, -0.057 * h, 0.21 * w); }
        else if (k >= 1.2) on('p_teapot', 0.005 * w, -0.028 * h, 0.325 * w);
        else { on('p_cookies', -0.144 * w, 0.097 * h, 0.48 * w); on('p_tea', 0.246 * w, -0.17 * h, 0.34 * w); }
      } else if (f.c === 'K') for (i = 2; i < Math.round(w / 40); i += 4) on(pick(['p_teapot', 'p_vase2', 'p_cookies', 'p_flowers', 'p_apple']), -w / 2 + 20 + i * 40, -4, 26);
      else if (f.c === 'W') { if (rng() < 0.7) on(pick(['p_vase1', 'p_vase3', 'p_vase2']), (rng() - 0.5) * w * 0.4, h * 0.05, 26); }
      else if (f.c === 'O') on('p_soap', w * 0.43, h * 0.36, 16);
      else if (f.c === 'N') on('p_soap', w * 0.36, h * 0.34, 13);
    });
    // vases on the floor: by a wall, away from the station
    var want = lv.idx < 1 ? 1 : 2 + lv.idx % 3, tries = 0;
    while (want && tries++ < 260) {
      var c = lv.walkTiles0[(rng() * lv.walkTiles0.length) | 0], x = c[0] * T + 20, y = c[1] * T + 21;
      if (!lv.isWall(c[0], c[1] - 1) || lv.isWall(c[0], c[1] + 1) || hypot(x - lv.dock.x, y - lv.dock.y) < 110 || !free(x, y)) continue;
      if (lv.furn.some(function (f) { return x > f.x - 14 && x < f.x + f.w + 14 && y > f.y - 14 && y < f.y + f.h + 14; })) continue;
      if (props.some(function (q) { return hypot(q.x - x, q.y - y) < 80; }) || lv.cables.some(function (q) { return hypot(q.x - x, q.y - y) < 60; })) continue;
      var v = put(lv.def.theme === 'concrete' ? 'p_paint' : pick(['p_vase1', 'p_vase2', 'p_vase3']), x, y); if (v.id === 'p_paint') { v.st = 'rest'; } else v.coin = rng() < 0.5; want--;
    }
    field(); wax();
  }
  function cell(x, y) { return ((y / CELL) | 0) * lv.CW + ((x / CELL) | 0); }
  function free(x, y) { return x > 0 && y > 0 && x < lv.worldW && y < lv.worldH && !!lv.reach[cell(x, y)]; }

  /* ---------- the way home: steps from the station over every place the robot can reach ---------- */
  function field() {
    var N = lv.reach.length, CW = lv.CW, d = new Int32Array(N).fill(-1), q = [cell(lv.dock.x, lv.dock.y)], i = 0, nb = [1, -1, CW, -CW]; d[q[0]] = 0;
    while (i < q.length) { var k = q[i++]; for (var a = 0; a < 4; a++) { var j = k + nb[a]; if (j >= 0 && j < N && lv.reach[j] && d[j] < 0) { d[j] = d[k] + 1; q.push(j); } } }
    lv.home = d;
  }
  function route(x, y) {
    var d = lv.home, CW = lv.CW, k = cell(x, y), out = [[x, y]], a, b, best, j;
    if (d[k] < 0) { best = 1e9; for (a = -4; a <= 4; a++) for (b = -4; b <= 4; b++) { j = k + a + b * CW; if (d[j] >= 0 && a * a + b * b < best) { best = a * a + b * b; i0 = j; } } if (best === 1e9) return []; k = i0; } var i0;
    for (var n = 0; n < 900 && d[k] > 0; n++) {
      best = -1; for (a = -1; a < 2; a++) for (b = -1; b < 2; b++) { j = k + a + b * CW; if ((a || b) && d[j] >= 0 && d[j] < d[best === -1 ? k : best] && (!a || !b || (d[k + a] >= 0 && d[k + b * CW] >= 0))) best = j; }
      if (best < 0) break; k = best; out.push([(k % CW) * CELL + 4, ((k / CW) | 0) * CELL + 4]);
    }
    for (var s = 0; s < 3; s++) out = out.map(function (p, i) { if (!i || i === out.length - 1) return p; var q = out[i - 1], r = out[i + 1]; return [(q[0] + p[0] * 2 + r[0]) / 4, (q[1] + p[1] * 2 + r[1]) / 4]; });
    return out;
  }

  /* ---------- falling and breaking ---------- */
  function hidden(x, y) { return lv.furn.some(function (f) { return !f.solid && x > f.x - 10 && x < f.x + f.w + 10 && y > f.y - 12 && y < f.y + f.h + 10; }); } // under a table nobody would see it break
  function landing(x, y) {
    var r = G.robot, best = null, bs = 1e9;
    for (var i = 0; i < 46; i++) {
      var a = Math.random() * TAU, d = rnd(30, 96), px = r.x + Math.cos(a) * d, py = r.y + Math.sin(a) * d; if (!free(px, py) || hypot(px - lv.dock.x, py - lv.dock.y) < 40 || (i < 40 && hidden(px, py))) continue;
      var s = Math.abs(hypot(px - x, py - y) - 58); if (s < bs) { bs = s; best = [px, py]; }
    }
    return best || [r.x, r.y];
  }
  function fall(p, to) {
    if (p.on) p.on.loose = p.on.loose.filter(function (q) { return q !== p; });
    to = to || landing(p.x, p.y); p.on = null; p.st = 'fly'; p.t = 0; p.dur = p.stood ? 0.3 : 0.52; p.x0 = p.x; p.y0 = p.y; p.x1 = to[0]; p.y1 = to[1]; p.spin = (to[0] < p.x ? -1 : 1) * rnd(3.5, 6.5) * (p.stood ? 1.2 : 1); p.up = p.stood ? 7 : 24;
  }
  /* pieces are painted, not cut out of the whole thing: assets/img/b_*.webp, places in BROKEN (tools/cut_broken.py) */
  var stains = {};
  function stain(kind) { // coffee and tea are the same painted puddle in another colour
    if (kind === 1) return Art.img.puddle; if (stains[kind]) return stains[kind]; var s = Art.img.puddle, a = Art.mk(s.width, s.height), c = a.getContext('2d'); c.drawImage(s, 0, 0);
    c.globalCompositeOperation = 'color'; c.fillStyle = kind === 'tea' ? '#d98a1c' : '#8a4a1e'; c.fillRect(0, 0, a.width, a.height); c.globalCompositeOperation = 'multiply'; c.fillStyle = kind === 'tea' ? '#ffcf7a' : '#b27a4a'; c.fillRect(0, 0, a.width, a.height); c.globalCompositeOperation = 'destination-in'; c.drawImage(s, 0, 0); return (stains[kind] = a);
  }
  function smash(p) {
    var k = KIND[p.id], grp = { left: 0, x: p.x, y: p.y, coin: p.coin }, set = BROKEN[p.id], im = Art.img['b_' + p.id.slice(2)], K = p.w * (k.big ? 2.85 : 3) / 215; p.st = 'gone';
    set.forEach(function (q) { // every piece hops from the middle to its own place in the painted ring
      var a = Math.atan2(q[5], q[4]) + rnd(-0.25, 0.25), d = hypot(q[4], q[5]) * K * rnd(0.78, 0.98) + 3, dur = rnd(0.34, 0.5), tx = p.x + Math.cos(a) * d, ty = p.y + Math.sin(a) * d; if (!free(tx, ty)) { tx = p.x + Math.cos(a) * 6; ty = p.y + Math.sin(a) * 6; }
      shards.push({ im: im, q: q, w: q[2] * K, h: q[3] * K, s: Math.max(q[2], q[3]) * K, x: p.x, y: p.y, x0: p.x, y0: p.y, x1: tx, y1: ty, dur: dur, rot: 0, turn: rnd(-0.5, 0.5), from: rnd(-2.4, 2.4), up: rnd(14, 26), z: 0, grp: grp, age: 0 }); grp.left++;
    });
    if (k.wet) { shards.push({ wet: k.wet, x: p.x, y: p.y, s: k.big ? 40 : 27, grow: 0, rot: rnd(0, 6), grp: grp, age: 0 }); grp.left++; G.puff(p.x, p.y, k.big ? 7 : 4, k.wet === 'tea' ? 'rgba(240,170,60,.9)' : k.wet === 'coffee' ? 'rgba(150,90,45,.9)' : 'rgba(140,215,255,.9)', 80, 2.6); }
    pops.push({ x: p.x, y: p.y, w: p.w, t: 0, a: rnd(0, 6) });
    if (k.big) Sfx.smash1(); else Sfx.smash2();
    G.shake(k.big ? 3 : 2); G.buzz(25); var w = G.L.smash; G.floater(p.x, p.y - 26, w[(Math.random() * w.length) | 0], '#fff1b8', 21);
  }
  var pops = [];
  function cloud(c, o) { // a soft cartoon puff hides the moment when the thing turns into pieces
    var u = o.t / 0.42, r = o.w * (0.3 + 0.42 * Math.sqrt(u)), al = u < 0.3 ? 1 : 1 - (u - 0.3) / 0.7, i, l, k; c.save(); c.translate(o.x, o.y); c.rotate(o.a); c.globalAlpha = al;
    for (l = 0; l < 2; l++) { c.fillStyle = l ? '#fffaf0' : '#cdbbe0'; c.beginPath(); for (i = 0; i < 7; i++) { var a = i / 7 * TAU, q = o.w * (i % 2 ? 0.34 : 0.42) * (1 - u * 0.45), x = Math.cos(a) * r, y = Math.sin(a) * r + (l ? -1 : 1.4); c.moveTo(x + q, y); c.arc(x, y, q, 0, TAU); } c.moveTo(r, 0); c.arc(0, l ? -1 : 1.4, r, 0, TAU); c.fill(); }
    c.restore();
  }
  function step(p, dt) {
    var k = KIND[p.id], r = G.robot;
    if (p.st === 'fly') {
      p.t += dt; var u = Math.min(1, p.t / p.dur); p.x = p.x0 + (p.x1 - p.x0) * u; p.y = p.y0 + (p.y1 - p.y0) * u; p.z = Math.sin(u * Math.PI) * p.up + (p.stood ? 0 : (1 - u) * 14); p.rot += p.spin * dt;
      if (u >= 1) { p.z = 0; if (k.brk) smash(p); else { p.st = 'rest'; p.rot = clamp(p.rot % TAU, -0.7, 0.7); p.vx = (p.x1 - p.x0) * 0.9; p.vy = (p.y1 - p.y0) * 0.9; if (k.toy) Sfx.squeak(); else Sfx.thud(); G.puff(p.x, p.y, 5, 'rgba(255,255,255,.7)', 50, 2.4); } }
      return;
    }
    if (r.dead) return; var dx = p.x - r.x, dy = p.y - r.y, d = hypot(dx, dy) || 1, sp = hypot(r.vx, r.vy);
    if (p.st === 'stand') {
      if (d < RR + 9 && sp > 25 && G.playing) { p.stood = true; var a = Math.atan2(dy, dx), tx = p.x + Math.cos(a) * 24, ty = p.y + Math.sin(a) * 24; Sfx.bump(); fall(p, free(tx, ty) ? [tx, ty] : [p.x, p.y]); }
      return;
    }
    if (p.st !== 'rest') return; p.cd -= dt;
    if (d < RR + k.r && !r.docked) {
      var nx = dx / d, ny = dy / d, vn = r.vx * nx + r.vy * ny, pv = p.vx * nx + p.vy * ny;
      if (vn > pv) { p.vx += nx * (vn * 1.25 - pv); p.vy += ny * (vn * 1.25 - pv); if (p.cd <= 0 && vn > 50) { p.cd = 0.35; if (k.toy) Sfx.squeak(); else Sfx.thud(); } }
      p.x = r.x + nx * (RR + k.r); p.y = r.y + ny * (RR + k.r);
    }
    var v = hypot(p.vx, p.vy); if (v < 1 && d > 60) return; if (v > 330) { p.vx *= 330 / v; p.vy *= 330 / v; }
    var ox = p.x, oy = p.y; p.x += p.vx * dt; p.y += p.vy * dt;
    if (G.resolve(p, k.r)) { if (Math.abs(p.x - ox - p.vx * dt) > 0.4) p.vx *= -0.5; if (Math.abs(p.y - oy - p.vy * dt) > 0.4) p.vy *= -0.5; }
    if (!isFinite(p.x) || !isFinite(p.y)) { p.x = ox; p.y = oy; p.vx = p.vy = 0; }
    var f = Math.exp(-(k.slow || 3) * dt); p.vx *= f; p.vy *= f; p.rot += p.vx * dt / (k.roll ? k.r : 60);
  }

  /* ---------- furniture answers a hit ---------- */
  function bit(kind, x, y, n, spd) { for (var i = 0; i < n; i++) { var a = Math.random() * TAU, v = spd * rnd(0.4, 1.1); bits.push({ k: kind, x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: Math.random() * TAU, va: rnd(-5, 5), t: 0, max: rnd(1, 1.9), s: rnd(0.8, 1.3), z: rnd(8, 18) }); } if (bits.length > 160) bits.splice(0, bits.length - 160); }
  function spawn(f, id, x, y) { fall(put(id, x, y)); f.gave++; }
  function react(f, x, y) {
    f.wob = 1; if (f.cool > 0) return; f.cool = 0.6; f.hits++; var c = f.c, first = f.hits === 1;
    if (f.loose.length && (first || Math.random() < 0.7)) { var p = f.loose.slice().sort(function (a, b) { return hypot(a.x - x, a.y - y) - hypot(b.x - x, b.y - y); })[0]; fall(p); }
    if (c === 'S' || c === 'A' || c === 'B') { bit('feather', x, y, first ? 9 : 4, 60); if (first && f.ph > 3.4) G.coin(x, y); }
    else if (c === 'P') bit('leaf', f.x + 20, f.y + 20, 7, 62);
    else if (c === 'H') { if (f.gave < 3) spawn(f, 'p_book' + (1 + (f.gave + f.n) % 3), x, y); }
    else if (c === 'D') { bit('paper', x, y, 5, 75); if (!f.gave) spawn(f, 'p_book2', x, y); }
    else if (c === 'K') { if (!f.loose.length && f.gave < 2 && !first) spawn(f, 'p_plate', x, y); }
    else if (c === 'X') { if (f.gave < 3) spawn(f, ['p_duck', 'p_star', 'p_cube'][f.gave], x, y); }
    else if (c === 'F') { if (f.gave < 2) spawn(f, 'p_apple', x, y); }
    else if (c === 'O') { f.wave = 1; Sfx.splash(); drops(x, y, 16); Sfx.squeak(); }
    else if (c === 'U') { f.wave = 1; Sfx.splash(); drops(x, y, 6); if (!f.gave) spawn(f, 'p_roll', x, y); }
    else if (c === 'N') { f.wave = 1; Sfx.splash(); drops(x, y, 7); }
    else if (c === 'M') { f.wave = 1; bit('bubble', x, y, 14, 55); Sfx.plop(); }
    else if (c === 'G') { f.wave = 2.4; Sfx.horn(); }
  }
  function drops(x, y, n) { G.puff(x, y, n, 'rgba(120,205,255,.95)', 130, 3); bit('bubble', x, y, Math.ceil(n / 2), 45); }
  function hit(blow) { // the robot has just run into something at speed
    var r = G.robot, bx = r.x + Math.cos(r.moveAng) * 6, by = r.y + Math.sin(r.moveAng) * 6, best = null, bd = RR + 5, px, py;
    lv.solids.forEach(function (s, i) { var nx = clamp(bx, s.x, s.x + s.w), ny = clamp(by, s.y, s.y + s.h), d = hypot(nx - bx, ny - by); if (d < bd) { bd = d; best = lv.solidFurn[i]; px = nx; py = ny; } });
    if (best) react(best, px, py);
  }

  function update(dt, play) {
    t += dt; var r = G.robot, i, s; G.playing = play;
    lv.furn.forEach(function (f) {
      f.wob = Math.max(0, f.wob - dt * 1.7); f.cool -= dt; f.wave = Math.max(0, f.wave - dt * 0.5);
      if (f.solid || !play) return;
      var ins = r.x > f.x - 5 && r.x < f.x + f.w + 5 && r.y > f.y - 5 && r.y < f.y + f.h + 5;
      if (ins && !f.inside && hypot(r.vx, r.vy) > 70 && f.cool <= 0) { if (f.c === 'T') Sfx.thud(); react(f, r.x, r.y); f.cool = 1.4; }
      f.inside = ins;
    });
    for (i = props.length - 1; i >= 0; i--) { step(props[i], dt); if (props[i].st === 'gone') props.splice(i, 1); }
    var br = G.brush();
    for (i = shards.length - 1; i >= 0; i--) {
      s = shards[i]; s.age += dt;
      if (s.wet) { s.grow = Math.min(1, s.grow + dt * 4); }
      else {
        var u = Math.min(1, s.age / s.dur), e = 1 - (1 - u) * (1 - u); s.x = s.x0 + (s.x1 - s.x0) * e; s.y = s.y0 + (s.y1 - s.y0) * e; s.rot = s.turn + s.from * (1 - e);
        var b2 = (s.age - s.dur) / 0.16; s.z = u < 1 ? Math.sin(u * Math.PI) * s.up : b2 < 1 ? Math.sin(b2 * Math.PI) * s.up * 0.2 : 0; // one hop and a small bounce, then it lies still
      }
      if (play && r.sucking && s.age > 0.55 && hypot(s.x - r.x, s.y - r.y) < br + (s.wet ? 0 : 4)) {
        shards.splice(i, 1); if (!s.wet) { G.suck(piece(s), s.s, s.x, s.y); Sfx.rattle(); }
        if (--s.grp.left === 0) { G.sparkle(s.x, s.y, 10); if (s.grp.coin) G.coin(s.x, s.y); else Sfx.dry(); }
      }
    }
    for (i = bits.length - 1; i >= 0; i--) { var b = bits[i]; b.t += dt; if (b.t > b.max) { bits.splice(i, 1); continue; } var q = Math.exp(-2.6 * dt); b.vx *= q; b.vy *= q; b.x += b.vx * dt + (b.k === 'feather' || b.k === 'leaf' ? Math.sin(t * 5 + b.a) * 14 * dt : 0); b.y += b.vy * dt - (b.k === 'bubble' ? 16 * dt : 0); b.z = Math.max(0, b.z - 12 * dt); b.a += b.va * dt * 0.6; }
    for (i = pops.length - 1; i >= 0; i--) if ((pops[i].t += dt) > 0.42) pops.splice(i, 1);
    bag(dt, play);
  }
  function piece(s) { var S = Math.max(s.q[2], s.q[3]), a = Art.mk(S, S); a.getContext('2d').drawImage(s.im, s.q[0], s.q[1], s.q[2], s.q[3], (S - s.q[2]) / 2, (S - s.q[3]) / 2, s.q[2], s.q[3]); return a; }
  function wave(R) { polishAll(R); var r = G.robot; shards = shards.filter(function (s) { return hypot(s.x - r.x, s.y - r.y) > R; }); }

  /* ---------- clean floor: dull before the robot has been there, rich and glossy for good after it ---------- */
  var gloss = null, glints = [], stamp = null, sheen = null;
  function wax() {
    var K = Art.DR, W = lv.worldW, H = lv.worldH, rng = Art.mulberry32(lv.idx * 91 + 4), P = Art.PAD, i, x;
    var a = Art.mk(W * K, H * K), c = a.getContext('2d'), s = lv.staticCv; c.scale(K, K); // the waxed floor: its own colours, deeper and brighter
    function self(op, al) { c.globalCompositeOperation = op; c.globalAlpha = al; c.drawImage(s, -P, -P, W + P * 2, H + P * 2); }
    self('source-over', 1); self('overlay', 0.5); self('soft-light', 0.45); c.globalCompositeOperation = 'screen'; c.globalAlpha = 1; c.fillStyle = 'rgba(120,190,255,.13)'; c.fillRect(0, 0, W, H);
    for (x = -H * 0.6; x < W; x += 58 + rng() * 74) { // long reflections of the windows
      var w = 13 + rng() * 30, al = 0.13 + rng() * 0.15; [[0, w], [w + 6, 5]].forEach(function (b) { c.fillStyle = 'rgba(255,255,255,' + al + ')'; c.beginPath(); c.moveTo(x + H * 0.6 + b[0], 0); c.lineTo(x + H * 0.6 + b[0] + b[1], 0); c.lineTo(x + b[0] + b[1], H); c.lineTo(x + b[0], H); c.closePath(); c.fill(); });
    }
    c.globalCompositeOperation = 'destination-in'; c.drawImage(lv.mask, 0, 0, W, H);
    var f = Art.mk(W * K, H * K), z = f.getContext('2d'); z.scale(K, K); z.fillStyle = 'rgba(98,78,72,.2)'; z.fillRect(0, 0, W, H); z.globalCompositeOperation = 'destination-in'; z.drawImage(lv.mask, 0, 0, W, H); z.globalCompositeOperation = 'source-over';
    var m = Art.mk(W / 2, H / 2), n = m.getContext('2d'); n.scale(0.5, 0.5);
    gloss = { K: K, tex: a, cv: f, c: z, m: m, mc: n, lx: -99, ly: -99, run: 0 }; glints = []; stamp = null; sheen = Art.mk(W / 2, H / 2); polish(lv.dock.x, lv.dock.y, 30);
  }
  function polish(x, y, rad) {
    var g = gloss, d = hypot(x - g.lx, y - g.ly); if (d < 4) return; g.lx = x; g.ly = y; g.run += Math.min(d, 20);
    var K = g.K, S = Math.ceil(rad * 2 * K); if (!stamp || stamp.width !== S) stamp = Art.mk(S, S);
    var c = stamp.getContext('2d'), h = S / 2, e = c.createRadialGradient(h, h, 0, h, h, h), X = Math.round(x * K - h), Y = Math.round(y * K - h);
    e.addColorStop(0, '#fff'); e.addColorStop(0.84, '#fff'); e.addColorStop(1, 'rgba(255,255,255,0)'); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, S, S); c.fillStyle = e; c.fillRect(0, 0, S, S); c.globalCompositeOperation = 'source-in'; c.drawImage(g.tex, -X, -Y);
    g.c.drawImage(stamp, X / K, Y / K, S / K, S / K); g.mc.fillStyle = '#fff'; g.mc.beginPath(); g.mc.arc(x, y, rad * 0.95, 0, TAU); g.mc.fill();
    if (g.run > 34) { g.run = 0; glint(x + rnd(-0.7, 0.7) * rad, y + rnd(-0.7, 0.7) * rad); }
  }
  function glint(x, y) { if (x < 0 || y < 0 || x >= lv.worldW || y >= lv.worldH || lv.blocked[cell(x, y)] || glints.some(function (q) { return hypot(q.x - x, q.y - y) < 24; })) return; glints.push({ x: x, y: y, p: Math.random() * 5, d: rnd(2.6, 5), s: rnd(5, 9.5) }); if (glints.length > 150) glints.shift(); }
  function polishAll(R) { // the last wave of a finished room
    var r = G.robot, c = gloss.c; c.save(); c.beginPath(); c.arc(r.x, r.y, R, 0, TAU); c.clip(); c.drawImage(gloss.tex, 0, 0, lv.worldW, lv.worldH); c.restore();
    c = gloss.mc; c.fillStyle = '#fff'; c.beginPath(); c.arc(r.x, r.y, R, 0, TAU); c.fill();
    for (var i = 0; i < 14; i++) { var a = Math.random() * TAU, d = Math.random() * R; glint(r.x + Math.cos(a) * d, r.y + Math.sin(a) * d); }
  }
  function floor(c) { c.drawImage(gloss.cv, 0, 0, lv.worldW, lv.worldH); }
  function gleam(c) { // light runs over the clean floor only, stars twinkle on it
    var W = lv.worldW, H = lv.worldH, u = (t % 4.2) / 2.1, w = 90;
    if (u < 1) {
      var z = sheen.getContext('2d'), x = -w * 2 + u * (W + H * 0.5 + w * 3); z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = 'source-over'; z.clearRect(0, 0, sheen.width, sheen.height); z.setTransform(0.5, 0, 0, 0.5, 0, 0);
      z.save(); z.transform(1, 0, -0.5, 1, 0, 0); var e = z.createLinearGradient(x, 0, x + w, 0); e.addColorStop(0, 'rgba(255,255,255,0)'); e.addColorStop(0.5, 'rgba(255,255,255,.42)'); e.addColorStop(0.62, 'rgba(210,245,255,.2)'); e.addColorStop(1, 'rgba(255,255,255,0)'); z.fillStyle = e; z.fillRect(x, 0, w, H); z.restore();
      z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = 'destination-in'; z.drawImage(gloss.m, 0, 0); z.setTransform(0.5, 0, 0, 0.5, 0, 0); z.drawImage(lv.mask, 0, 0, W, H); c.drawImage(sheen, 0, 0, W, H);
    }
    c.fillStyle = '#fff';
    glints.forEach(function (g) {
      var k = ((t + g.p) % g.d) / 0.9; if (k > 1 || lv.dirty[cell(g.x, g.y)]) return; var s = g.s * Math.sin(k * Math.PI), a = k * 0.7, i;
      c.save(); c.translate(g.x, g.y); c.rotate(a); c.globalAlpha = 0.3; c.beginPath(); c.arc(0, 0, s * 0.62, 0, TAU); c.fill(); c.globalAlpha = 1; c.beginPath(); for (i = 0; i < 8; i++) { var q = i % 2 ? s * 0.2 : s; c.lineTo(Math.cos(i * Math.PI / 4) * q, Math.sin(i * Math.PI / 4) * q); } c.closePath(); c.fill(); c.restore();
    });
  }

  /* ---------- full bag ---------- */
  function bag(dt, play) {
    var r = G.robot, on = play && r.bin >= r.cap * 0.999 && !r.dead, now = on && !r.docked;
    if (on && !full.on) { full.t = 0; full.beep = 4; Sfx.warn(); G.buzz(120); G.floater(r.x, r.y - 78, G.L.bag_full_big, '#ff8f7a', 27); G.ring(r.x, r.y, '#ff6b5a', 70); G.shake(3); }
    if (r.docked && r.bin <= 0 && full.was) { G.floater(r.x, r.y - 44, G.L.bag_empty, '#9dffb0', 26); G.sparkle(r.x, r.y, 16); G.ring(r.x, r.y, '#9dffb0', 60); full.was = false; }
    full.on = on; if (on) full.was = true; full.t += dt;
    if (now) { full.beep -= dt; if (full.beep <= 0) { full.beep = 5; Sfx.warn(); } full.look -= dt; if (full.look <= 0) { full.look = 0.12; full.path = route(r.x, r.y); } if (Math.random() < dt * 14) { var a = r.ang + Math.PI + rnd(-0.7, 0.7); G.dust(r.x + Math.cos(a) * 17, r.y + Math.sin(a) * 17, Math.cos(a) * 45, Math.sin(a) * 45); } }
    else full.path = [];
    var el = document.getElementById('bagWarn'), show = now && !G.tutor(); if (full.dom !== show) { full.dom = show; el.classList.toggle('hidden', !show); }
  }
  function swell() { return full.on ? 1.09 + Math.sin(t * 9) * 0.035 : 1; }
  function drawPath(c) {
    var p = full.path; if (p.length < 6) return; var gap = 26, off = (t * 46) % gap, len = 0, next = off + 24, i, a, b, seg;
    c.save(); c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (i = 0; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.strokeStyle = 'rgba(20,110,50,.26)'; c.lineWidth = 21; c.stroke(); c.strokeStyle = 'rgba(120,255,160,.3)'; c.lineWidth = 16; c.stroke();
    for (i = 1; i < p.length; i++) {
      a = p[i - 1]; b = p[i]; seg = hypot(b[0] - a[0], b[1] - a[1]);
      while (next <= len + seg && seg > 0) { var u = (next - len) / seg, e = p[Math.min(p.length - 1, i + 2)], s = p[Math.max(0, i - 3)]; c.save(); c.translate(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); c.rotate(Math.atan2(e[1] - s[1], e[0] - s[0]));
        c.beginPath(); c.moveTo(-4, -6.5); c.lineTo(3.5, 0); c.lineTo(-4, 6.5); c.strokeStyle = '#0f6a2e'; c.lineWidth = 7.5; c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.stroke(); c.restore(); next += gap; }
      len += seg;
    }
    c.restore();
  }
  function bubble(c, x, y, s, col, mark) { // the bag in a round frame with a pointer
    c.save(); c.translate(x, y); c.scale(s, s); c.shadowColor = 'rgba(40,15,60,.5)'; c.shadowBlur = 8; c.shadowOffsetY = 3; c.fillStyle = col; c.beginPath(); c.moveTo(-8, 13); c.lineTo(0, 27); c.lineTo(8, 13); c.closePath(); c.fill(); c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.fill(); c.shadowColor = 'transparent';
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 14.8, 0, TAU); c.fill(); if (icon.complete && icon.naturalWidth) c.drawImage(icon, -11, -11, 22, 22);
    if (mark) { c.fillStyle = '#e8372b'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(14, -13, 8.5, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = '900 13px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', 14, -12.5); }
    c.restore();
  }
  function drawBag(c) { // above everything in the room
    if (!full.on || !full.path.length) return; var r = G.robot, d = lv.dock, k = Math.min(1, full.t * 4), hop = Math.abs(Math.sin(t * 4.5)) * 11;
    for (var i = 0; i < 2; i++) { var q = (t * 0.8 + i * 0.5) % 1; c.strokeStyle = 'rgba(90,255,140,' + (0.9 * (1 - q)) + ')'; c.lineWidth = 5 * (1 - q) + 1; c.beginPath(); c.arc(d.x, d.y, 18 + q * 42, 0, TAU); c.stroke(); }
    bubble(c, d.x, d.y - 48 - hop, 1.15, '#2f8a12', false);
    if (hypot(r.x - d.x, r.y - d.y) > 80) bubble(c, r.x + Math.sin(t * 30) * (full.t < 0.8 ? 3 : 0), r.y - 47, k * (1 + Math.sin(t * 9) * 0.06), '#e8372b', true);
  }

  /* ---------- drawing ---------- */
  function shake(c, f) { var s = Math.sin(t * 36) * f.wob * f.wob, x = f.x + f.w / 2, y = f.y + f.h / 2; c.translate(x, y); c.rotate(s * 0.022); c.scale(1 + Math.abs(s) * 0.035, 1 + Math.abs(s) * 0.035); c.translate(-x, -y); }
  function local(c, f) { c.translate(f.x + f.w / 2, f.y + f.h / 2); c.rotate(turn(f)); }
  function thing(c, p, a) {
    var h = high(p.id, p.w), stand = p.st === 'stand', up = p.z || 0;
    if (p.st !== 'on') { c.fillStyle = 'rgba(50,20,8,' + (0.34 - Math.min(0.2, up * 0.006)) + ')'; c.beginPath(); c.ellipse(p.x + 2, p.y + (stand ? h * 0.3 : h * 0.34), p.w * (stand ? 0.42 : 0.46), p.w * 0.2, 0, 0, TAU); c.fill(); }
    else { c.fillStyle = 'rgba(60,25,8,.28)'; c.beginPath(); c.ellipse(p.x + 1, p.y + h * 0.36, p.w * 0.42, p.w * 0.17, 0, 0, TAU); c.fill(); }
    spr(c, p.id, p.x, p.y - up - (stand ? h * 0.16 : 0), p.w, h, p.rot + (a || 0));
  }
  function loose(c, f) { f.loose.forEach(function (p) { thing(c, p, Math.sin(t * 36 + p.x) * f.wob * 0.2); if ((p.id === 'p_coffee' || p.id === 'p_tea' || p.id === 'p_teapot') && c.globalAlpha > 0.9) steam(c, p.x - 1, p.y - high(p.id, p.w) * 0.35, 0.8, p.x); }); }
  function steam(c, x, y, s, ph) { var g = c.globalAlpha; for (var i = 0; i < 3; i++) { var u = (t * 0.45 + i / 3 + ph * 0.13) % 1; c.globalAlpha = g * 0.38 * Math.sin(u * Math.PI); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + Math.sin(u * 6 + i * 2 + ph) * 3 * s, y - u * 20 * s, (2 + u * 4.5) * s, 0, TAU); c.fill(); } c.globalAlpha = g; }

  function water(c, f, big, w, h) { // the painted bath: its rows slide against each other, light runs over it, the duck swims
    var s = Art.img[big ? 'tub5' : 'tub2'], kx = (w + 1) / s.width, ky = (h + 1) / s.height, x0 = big ? 40 : 34, x1 = big ? 468 : 250, y0 = 48, y1 = 170, amp = 2.2 + f.wave * 7, i;
    c.save(); c.scale(kx, ky); c.translate(-s.width / 2, -s.height / 2); Art.rr(c, x0, y0, x1 - x0, y1 - y0, 22); c.clip();
    for (var y = y0; y < y1; y += 6) { var o = Math.sin(t * (2.1 + f.wave * 3) + y * 0.09 + f.ph) * amp; c.drawImage(s, x0 + amp + 1, y, x1 - x0 - amp * 2 - 2, 6.6, x0 + o - amp, y + Math.sin(t * 1.7 + y * 0.13) * 1.2, x1 - x0 + amp * 2, 6.8); }
    c.lineCap = 'round'; for (i = 0; i < (big ? 6 : 4); i++) { var u = (t * 0.16 + i * 0.37 + f.ph) % 1, lx = x0 + 40 + ((i * 97 + f.n * 31) % (x1 - x0 - 110)), ly = y0 + 18 + (i * 41) % (y1 - y0 - 34); c.strokeStyle = 'rgba(255,255,255,' + 0.6 * Math.sin(u * Math.PI) + ')'; c.lineWidth = 3.4; c.beginPath(); for (var q = 0; q <= 8; q++) c.lineTo(lx + q * 5 + u * 24, ly + Math.sin(q * 0.8 + t * 3) * 2.6); c.stroke(); }
    var cx = (x0 + x1) / 2 + (big ? 14 : 6), dx = cx + Math.sin(t * 0.42 + f.ph) * (big ? 92 : 34), dy = 104 + Math.sin(t * 0.71 + f.ph) * (big ? 17 : 11), dir = Math.cos(t * 0.42 + f.ph) > 0 ? -1 : 1; // the painted duck looks left
    f.face = f.face == null ? dir : f.face + (dir - f.face) * 0.06;
    for (i = 0; i < 3; i++) { var g = (t * 0.55 + i / 3) % 1; c.strokeStyle = 'rgba(255,255,255,' + 0.5 * (1 - g) + ')'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(dx, dy + 18, 24 + g * 34, 10 + g * 15, 0, 0, TAU); c.stroke(); }
    c.restore();
    var a = turn(f), p = world(f, (dx - s.width / 2) * kx, (dy - s.height / 2) * ky), dw = 72 * kx * 1.12, hop = Math.abs(Math.sin(t * 9)) * f.wave * 16; c.save(); c.rotate(-a); c.translate(p[0] - f.x - f.w / 2, p[1] - f.y - f.h / 2 - hop + Math.sin(t * 2.4) * 0.6); c.rotate(Math.sin(t * 1.9 + f.ph) * 0.11 + f.wave * Math.sin(t * 14) * 0.3); c.scale(Math.abs(f.face) < 0.15 ? 0.15 : f.face, 1); spr(c, 'p_duck', 0, 0, dw); c.restore();
  }
  function under(c) { // on the floor and on solid furniture; the robot is drawn after this
    lv.furn.forEach(function (f) {
      if (!f.solid) return; var d = size(f), w = d[0], h = d[1], wob = f.wob > 0.02, i, x;
      c.save();
      if (f.c === 'P' || wob) { if (!f.live) f.live = Art.renderTop(f, lv.pal, lv.idx * 131 + f.n); if (wob) shake(c, f); if (f.c === 'P') { c.translate(f.x + 20, f.y + 20); c.rotate(Math.sin(t * 1.3 + f.ph) * 0.045 + Math.sin(t * 17) * f.wob * 0.16); c.translate(-f.x - 20, -f.y - 20); } c.drawImage(f.live.cv, f.x - f.live.pad, f.y - f.live.pad, f.w + f.live.pad * 2, f.h + f.live.pad * 2); }
      c.save(); local(c, f);
      if (f.c === 'O') water(c, f, w / h > 2.2, w, h);
      else if (f.c === 'M') { // the drum turns: water and washing behind the glass
        var s = Math.min(w, h), my = (140 / 170 - 0.5) * h, R = 0.185 * w; c.save(); c.translate(0.005 * w, my - 0.02 * h); c.beginPath(); c.ellipse(0, 0, R, R * 0.92 * (h / w) / (170 / 130), 0, 0, TAU); c.clip(); c.rotate(t * (3 + f.wave * 6)); ['#ff8fb0', '#ffe07a', '#ffffff', '#7fd0ff'].forEach(function (q, n) { var a = n * TAU / 4; c.fillStyle = q; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(Math.cos(a) * R * 0.52, Math.sin(a) * R * 0.52, R * 0.4, R * 0.24, a + 1, 0, TAU); c.fill(); }); c.globalAlpha = 0.5; c.fillStyle = '#3f9fe0'; c.fillRect(-R, 0, R * 2, R); c.restore();
      } else if (f.c === 'K') for (i = 0; i < Math.round(w / 40); i++) {
        x = -w / 2 + 20 + i * 40;
        if (i % 4 === 1) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.16 + Math.sin(t * 3 + i) * 0.1; c.fillStyle = '#ff6a1e'; [[-7.5, -10], [7.5, -10], [-7.5, 3.5], [7.5, 3.5]].forEach(function (q) { c.beginPath(); c.arc(x + q[0], q[1], 5.5, 0, TAU); c.fill(); }); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
        else if (i % 4 === 3) drip(c, x, -4, f.ph + i);
      } else if (f.c === 'N') drip(c, 0, 0.02 * h, f.ph);
      else if (f.c === 'U') { var tw = f.wave; c.strokeStyle = 'rgba(255,255,255,' + (0.55 + tw * 0.4) + ')'; c.lineWidth = 1.2; for (i = 0; i < 2; i++) { c.beginPath(); c.arc(0, 8.6, 2.6 + i * 2, t * (1.5 + tw * 12) + i * 3, t * (1.5 + tw * 12) + i * 3 + 2.4); c.stroke(); } }
      else if (f.c === 'G' && f.wave > 0 && Math.sin(t * 13) > 0) { c.globalCompositeOperation = 'lighter'; [-0.3, 0.3].forEach(function (q) { var g = c.createRadialGradient(w * 0.47, q * h, 2, w * 0.47, q * h, 34); g.addColorStop(0, 'rgba(255,225,120,.95)'); g.addColorStop(1, 'rgba(255,190,60,0)'); c.fillStyle = g; c.beginPath(); c.arc(w * 0.47, q * h, 34, 0, TAU); c.fill(); }); c.globalCompositeOperation = 'source-over'; }
      c.restore(); loose(c, f);
      if (f.c === 'K') for (i = 1; i < Math.round(w / 40); i += 4) { var p = world(f, -w / 2 + 20 + i * 40, -6); steam(c, p[0], p[1], 1, i + f.ph); }
      c.restore();
    });
    shards.forEach(function (s) { if (!s.wet) return; var g = s.grow * (2 - s.grow), im = stain(s.wet), w = s.s * (0.35 + 0.65 * g); c.save(); c.translate(s.x, s.y); c.rotate(s.rot); c.globalAlpha = 0.86 * g; c.drawImage(im, -w / 2, -w / 2 * im.height / im.width, w, w * im.height / im.width); c.restore(); });
    c.fillStyle = 'rgba(60,28,20,.3)'; shards.forEach(function (s) { if (s.wet) return; c.beginPath(); c.ellipse(s.x + 0.5, s.y + 1.6 + s.z * 0.12, s.w * 0.46, s.h * 0.44, s.rot, 0, TAU); c.fill(); });
    shards.forEach(function (s) { if (s.wet) return; var k = 1 + s.z * 0.008; c.save(); c.translate(s.x, s.y - s.z); c.rotate(s.rot); c.scale(k, k); c.drawImage(s.im, s.q[0], s.q[1], s.q[2], s.q[3], -s.w / 2, -s.h / 2, s.w, s.h); c.restore(); });
    pops.forEach(function (o) { cloud(c, o); });
    var r = G.robot; props.forEach(function (p) { if (p.st === 'rest' || (p.st === 'stand' && p.y <= r.y)) thing(c, p); });
    drawPath(c);
  }
  function drip(c, x, y, ph) { var u = (t * 0.55 + ph) % 1, k = Math.min(1, u / 0.3); if (u < 0.3) { c.fillStyle = '#8fdcff'; c.beginPath(); c.ellipse(x, y - 7 + k * 8, 1.4, 2, 0, 0, TAU); c.fill(); } else { var q = (u - 0.3) / 0.7; c.strokeStyle = 'rgba(255,255,255,' + 0.85 * (1 - q) + ')'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y + 1, 1 + q * 8, 0.7 + q * 5, 0, 0, TAU); c.stroke(); } }
  function top(c, f) { loose(c, f); }
  function over(c) { // in the air: after the furniture tops and the cats
    var r = G.robot; props.forEach(function (p) { if (p.st === 'fly' || (p.st === 'stand' && p.y > r.y)) thing(c, p); });
    bits.forEach(function (b) {
      var k = b.t / b.max, s = b.s; c.save(); c.globalAlpha = Math.min(1, (1 - k) * 2.5); c.translate(b.x, b.y - b.z); c.rotate(b.a);
      if (b.k === 'feather') { c.fillStyle = '#d9cfe6'; c.beginPath(); c.ellipse(0.6, 0.9, 6 * s, 2.3 * s, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 0, 6 * s, 2 * s, 0, 0, TAU); c.fill(); c.strokeStyle = '#cfc4de'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-6 * s, 0); c.lineTo(5 * s, 0); c.stroke(); }
      else if (b.k === 'leaf') { var g = c.createLinearGradient(0, -3, 0, 3); g.addColorStop(0, '#a6e05a'); g.addColorStop(1, '#3f9a22'); c.fillStyle = g; c.beginPath(); c.moveTo(-6 * s, 0); c.quadraticCurveTo(0, -5 * s, 6 * s, 0); c.quadraticCurveTo(0, 5 * s, -6 * s, 0); c.fill(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-5 * s, 0); c.lineTo(5 * s, 0); c.stroke(); }
      else if (b.k === 'paper') { c.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(t * 5 + b.va))); c.fillStyle = 'rgba(60,25,10,.25)'; c.fillRect(-5, -5.5, 11, 14); c.fillStyle = '#fffdf6'; c.fillRect(-5.5, -7, 11, 14); c.fillStyle = '#9fb4d8'; for (var i = 0; i < 4; i++) c.fillRect(-3.8, -4.6 + i * 2.8, i === 3 ? 4 : 7.4, 1); }
      else { c.strokeStyle = 'rgba(255,255,255,.95)'; c.fillStyle = 'rgba(190,235,255,.4)'; c.lineWidth = 0.9; c.beginPath(); c.arc(0, 0, 4.2 * s, 0, TAU); c.fill(); c.stroke(); c.rotate(-b.a); c.fillStyle = '#fff'; c.beginPath(); c.arc(-1.5 * s, -1.6 * s, 1.1 * s, 0, TAU); c.fill(); }
      c.restore();
    });
  }
  function air(c) { // dust in the sun by day, fireflies at night: drawn over the darkness
    var n = lv.def.night, N = n ? 16 : 20, W = lv.worldW, H = n ? lv.worldH : Math.min(lv.worldH, 210), i, x, y, a;
    c.save(); if (n) c.globalCompositeOperation = 'lighter';
    for (i = 0; i < N; i++) {
      x = (i * 0.618 % 1) * W + Math.sin(t * 0.33 + i * 1.7) * 34; y = 20 + (i * 0.381 % 1) * (H - 30) + Math.sin(t * 0.27 + i * 2.3) * 22;
      if (n) { a = Math.max(0, Math.sin(t * 1.4 + i * 1.9)); if (a < 0.05) continue; c.globalAlpha = a * 0.35; c.fillStyle = '#b6ff5a'; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); c.globalAlpha = a; c.fillStyle = '#f2ffb0'; c.beginPath(); c.arc(x, y, 1.9, 0, TAU); c.fill(); }
      else { a = 0.25 + 0.3 * Math.sin(t * 0.9 + i); if (a < 0.05) continue; c.globalAlpha = a; c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(x, y, 1 + (i % 3) * 0.45, 0, TAU); c.fill(); }
    }
    c.restore();
    var p = lv.garden && lv.garden.filter(function (g) { return g.n === 'pond'; })[0]; if (!p) return; // the pond in the garden
    c.save(); for (i = 0; i < 3; i++) { var g = (t * 0.3 + i / 3) % 1; c.strokeStyle = 'rgba(255,255,255,' + 0.45 * (1 - g) + ')'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(p.x + (i - 1) * 16, p.y + (i % 2 ? 12 : -8), 5 + g * 20, 3 + g * 11, 0, 0, TAU); c.stroke(); }
    c.restore();
  }

  return { init: function (api) { G = api; }, setup: setup, update: update, hit: hit, wave: wave, floor: floor, gleam: gleam, polish: polish, under: under, top: top, shakeTop: shake, over: over, air: air, bag: drawBag, swell: swell,
    get full() { return full.on; }, get path() { return full.path; }, get props() { return props; }, get shards() { return shards; }, react: react };
})();
