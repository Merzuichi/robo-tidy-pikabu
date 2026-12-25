/* Meta-game: daily rewards, lucky wheel, daily quests, robot skins, boosts, offline earnings. */
window.Meta = (function () {
  'use strict';
  var G = null; // api from game.js
  var TAU = Math.PI * 2;

  var TXT = {
    ru: {
      daily: 'Ежедневная награда', day: 'День', claim: 'Забрать', claim2: 'Забрать x2', claimed: 'Получено', come_back: 'Возвращайся завтра за новой наградой!',
      wheel: 'Колесо удачи', spin_free: 'Крутить бесплатно', spin_ad: 'Крутить ещё', spins_left: 'Осталось вращений', come_tomorrow: 'Бесплатное вращение — завтра',
      quests: 'Задания дня', quest_done: 'Готово!', new_quests: 'Новые задания каждый день',
      skins: 'Роботы', equip: 'Надеть', equipped: 'Надет', watch: 'Смотреть', ads_prog: 'реклам',
      boosts: 'Помощь перед стартом', start: 'Начать уборку!', free_ad: 'Бесплатно', owned: 'есть',
      b_bin: 'Большой мешок', b_time: '+20 секунд', b_catnip: 'Кошачья мята', b_bin_d: 'Мешок x1.5', b_time_d: 'Больше времени', b_catnip_d: 'Коты спят 15 сек',
      offline: 'Пока тебя не было', offline_t: 'Робот нашёл под диваном монеты!', jackpot: 'ДЖЕКПОТ!', you_got: 'Ты получил',
      best: 'Рекорд',
      q_clean: 'Убери {n} пылинок', q_scare: 'Сбей котов: {n}', q_sock: 'Собери {n} носков', q_puddle: 'Вытри {n} луж', q_stars3: 'Пройди {n} комнаты на 3 звезды',
      q_coin: 'Найди {n} монет в комнатах', q_power: 'Подбери {n} бонусов', q_room: 'Убери {n} комнаты', q_combo: 'Сделай комбо x4 {n} раза',
      s_classic: 'Пылик', s_mint: 'Мятный', s_sunny: 'Солнышко', s_ladybug: 'Божья коровка', s_panda: 'Панда', s_kitty: 'Котобот', s_ninja: 'Ниндзя', s_space: 'Космос', s_rocket: 'Ракета', s_royal: 'Король'
    },
    en: {
      daily: 'Daily reward', day: 'Day', claim: 'Claim', claim2: 'Claim x2', claimed: 'Claimed', come_back: 'Come back tomorrow for a new reward!',
      wheel: 'Lucky wheel', spin_free: 'Free spin', spin_ad: 'Spin again', spins_left: 'Spins left today', come_tomorrow: 'Free spin returns tomorrow',
      quests: 'Daily quests', quest_done: 'Done!', new_quests: 'New quests every day',
      skins: 'Robots', equip: 'Equip', equipped: 'Equipped', watch: 'Watch', ads_prog: 'ads',
      boosts: 'Pre-game boosts', start: 'Start cleaning!', free_ad: 'Free', owned: 'owned',
      b_bin: 'Big bag', b_time: '+20 seconds', b_catnip: 'Catnip', b_bin_d: 'Bag x1.5', b_time_d: 'More time', b_catnip_d: 'Cats sleep 15 s',
      offline: 'While you were away', offline_t: 'Your robot found coins under the sofa!', jackpot: 'JACKPOT!', you_got: 'You got',
      best: 'Best',
      q_clean: 'Clean {n} dust specks', q_scare: 'Knock down {n} cats', q_sock: 'Collect {n} socks', q_puddle: 'Dry {n} puddles', q_stars3: 'Get 3 stars in {n} rooms',
      q_coin: 'Find {n} coins in rooms', q_power: 'Pick up {n} power-ups', q_room: 'Clean {n} rooms', q_combo: 'Reach combo x4 {n} times',
      s_classic: 'Dusty', s_mint: 'Minty', s_sunny: 'Sunny', s_ladybug: 'Ladybug', s_panda: 'Panda', s_kitty: 'Kittybot', s_ninja: 'Ninja', s_space: 'Cosmo', s_rocket: 'Rocket', s_royal: 'King'
    }
  };
  var M;

  var BOOSTS = {
    bin: { icon: 'i_bin', cost: 60 },
    time: { icon: 'pw_clock', cost: 50 },
    catnip: { icon: 'pw_catnip', cost: 70 }
  };
  var BOOST_KEYS = ['bin', 'time', 'catnip'];
  var DAILY = [{ c: 50 }, { c: 80 }, { b: 'time', n: 2 }, { c: 120 }, { b: 'catnip', n: 2 }, { c: 200 }, { c: 400, b: 'bin', n: 3 }];
  var SKINS = [
    { id: 'classic', price: 0 },
    { id: 'mint', price: 150 },
    { id: 'sunny', price: 300 },
    { id: 'panda', price: 450 },
    { id: 'ladybug', price: 600 },
    { id: 'kitty', price: 900 },
    { id: 'space', price: 1100 },
    { id: 'ninja', price: 1400 },
    { id: 'rocket', price: 2000 },
    { id: 'royal', price: 3000 }
  ];
  var QUEST_POOL = [
    { id: 'clean', n: 5000, r: 60 }, { id: 'scare', n: 8, r: 50 }, { id: 'sock', n: 12, r: 50 }, { id: 'puddle', n: 8, r: 50 },
    { id: 'stars3', n: 2, r: 90 }, { id: 'coin', n: 25, r: 50 }, { id: 'power', n: 5, r: 60 }, { id: 'room', n: 4, r: 70 }, { id: 'combo', n: 3, r: 70 }
  ];
  var WHEEL = [
    { c: 30, w: 20, col: '#6cc4ff' }, { b: 'time', w: 12, col: '#ffbe5c' }, { c: 80, w: 14, col: '#6ee08f' }, { b: 'catnip', w: 10, col: '#c49bff' },
    { c: 150, w: 8, col: '#ff8fab' }, { b: 'bin', w: 12, col: '#ffd23f' }, { c: 50, w: 18, col: '#7fe3d9' }, { c: 500, w: 3, col: '#ff5d5d', jackpot: true }
  ];
  var WHEEL_AD_SPINS = 5;

  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function yesterday() { var d = new Date(Date.now() - 864e5); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function $(id) { return document.getElementById(id); }
  function coinHTML(n) { return ic('coin') + ' ' + n; }
  function pic(n) { return '<img class="ic" src="assets/img/' + n + '.webp" alt="">'; }
  function S() { return G.save; }

  function ensureSave() {
    var s = S();
    s.skin = s.skin || 'classic';
    s.skins = Array.isArray(s.skins) ? s.skins : ['classic'];
    s.skinAds = s.skinAds || {};
    s.boosts = Object.assign({ bin: 0, time: 0, catnip: 0 }, s.boosts || {});
    s.daily = s.daily || { last: '', streak: 0 };
    s.wheel = s.wheel || { day: '', free: false, ads: 0 };
    s.quests = s.quests || { day: '', list: [] };
    s.best = s.best || [];
    if (s.wheel.day !== today()) s.wheel = { day: today(), free: true, ads: WHEEL_AD_SPINS };
    if (s.quests.day !== today()) {
      var pool = QUEST_POOL.slice(), list = [];
      while (list.length < 3) { var q = pool.splice((Math.random() * pool.length) | 0, 1)[0]; list.push({ id: q.id, n: q.n, r: q.r, p: 0, claimed: false }); }
      s.quests = { day: today(), list: list };
    }
  }

  /* ---------- DOM ---------- */
  function build() {
    function win(id, title, cls, body) { return '<div id="' + id + '" class="screen hidden"><div class="panel ' + cls + '"><button class="x" id="' + id + 'X">' + ic('close') + '</button>' + (title ? '<h2 class="plq">' + title + '</h2>' : '') + body + '</div></div>'; }
    var html = win('daily', M.daily, 'wide', '<div id="dailyGrid" class="daily-grid"></div><p class="sub" id="dailyNote"></p><div class="row main"><button class="btn purple" id="dClaim2"></button><button class="btn green" id="dClaim"></button></div>') +
      win('wheel', M.wheel, '', '<div class="wheel-wrap"><canvas id="wheelCv" width="560" height="560"></canvas><div class="wheel-pin"></div></div><p class="sub" id="wheelNote"></p><button class="btn big green" id="wSpin"></button>') +
      win('quests', M.quests, '', '<div id="questList"></div><p class="sub">' + M.new_quests + '</p>') +
      win('skins', M.skins, 'wide', '<div class="cap inl">' + ic('coin') + '<span class="coinsVal">0</span></div><div id="skinGrid" class="skin-grid"></div>') +
      win('prelevel', '', '', '<h2 class="plq" id="plName"></h2><div class="pl-room" id="plRoom"></div><div class="pl-stars" id="plStars"></div><p class="sub pl-best" id="plBest"></p><h3 class="pl-h">' + M.boosts + '</h3><div id="plBoosts" class="boost-grid"></div><button class="btn big green" id="plGo">' + M.start + '</button>') +
      win('reward', '', 'narrow', '<div class="reward-burst"><div class="reward-ico" id="rwIco"></div></div><h2 id="rwTitle"></h2><p class="sub" id="rwText"></p><div id="rwAmount"></div><div class="row main"><button class="btn purple hidden" id="rwX2"></button><button class="btn green" id="rwOk">OK</button></div>');
    var wrap = document.createElement('div'); wrap.innerHTML = html;
    while (wrap.firstChild) document.body.insertBefore(wrap.firstChild, document.getElementById('boot'));
    function on(id, fn) { $(id).addEventListener('click', function () { Sfx.click(); fn(); }); }
    on('dailyX', back); on('wheelX', function () { if (!spinning) back(); }); on('questsX', back); on('skinsX', back); on('rewardX', function () { $('rwOk').click(); });
    on('prelevelX', function () { plUndo(); G.showScreen(plFrom || 'menu'); });
    on('wSpin', spin);
  }
  function back() { G.refreshCoins(); updateBadges(); G.showScreen('menu'); }

  /* ---------- generic reward popup ---------- */
  var rwDone = null;
  function rewardPopup(ico, title, text, reward, allowX2, done) {
    $('rwIco').innerHTML = pic(ico); $('rwTitle').textContent = title; $('rwText').textContent = text || '';
    $('rwAmount').innerHTML = rewardHTML(reward);
    var x2 = $('rwX2');
    x2.classList.toggle('hidden', !allowX2 || !Ads.canReward);
    x2.disabled = false; x2.innerHTML = ic('video') + '<span>' + M.claim2 + '</span>';
    var given = false;
    function give(mult) {
      if (given) return; given = true;
      grant(reward, mult); Sfx.claim(); G.confetti();
      G.showScreen(null);
      if (done) done(); else back();
    }
    x2.onclick = function () { Sfx.click(); Ads.rewarded('reward_x2').then(function (ok) { if (ok) give(2); else G.adFailed(); }); };
    $('rwOk').onclick = function () { Sfx.click(); give(1); };
    G.showScreen('reward');
  }
  function rewardHTML(r) {
    var parts = [];
    if (r.c) parts.push('<span>' + coinHTML('+' + r.c) + '</span>');
    if (r.b) parts.push('<span>' + pic(BOOSTS[r.b].icon) + ' x' + (r.n || 1) + '</span>');
    return parts.join('');
  }
  function grant(r, mult) {
    mult = mult || 1;
    if (r.c) S().coins += r.c * mult;
    if (r.b) S().boosts[r.b] += (r.n || 1) * mult;
    G.persist(); G.refreshCoins(); updateBadges();
  }

  /* ---------- daily ---------- */
  function dailyAvailable() { return S().daily.last !== today(); }
  function dailyIndex() {
    var d = S().daily;
    if (d.last === today()) return (d.streak - 1 + 7) % 7;
    if (d.last !== yesterday()) return 0;
    return d.streak % 7;
  }
  function openDaily() {
    var idx = dailyIndex(), avail = dailyAvailable(), grid = $('dailyGrid');
    grid.innerHTML = '';
    DAILY.forEach(function (r, i) {
      var el = document.createElement('div');
      var state = i < idx || (i === idx && !avail) ? 'got' : i === idx ? 'now' : '';
      el.className = 'daily-card ' + state + (i === 6 ? ' big' : '');
      el.innerHTML = '<div class="dd">' + M.day + ' ' + (i + 1) + '</div><div class="dr">' + rewardHTML(r) + '</div>' + (state === 'got' ? '<div class="dc">✔</div>' : '');
      grid.appendChild(el);
    });
    $('dailyNote').textContent = avail ? '' : M.come_back;
    $('dClaim').classList.toggle('hidden', !avail); $('dClaim2').classList.toggle('hidden', !avail || !Ads.canReward);
    $('dClaim').textContent = M.claim; $('dClaim2').innerHTML = ic('video') + '<span>' + M.claim2 + '</span>';
    function claim(mult) {
      if (!dailyAvailable()) return;
      var d = S().daily;
      d.streak = (d.last === yesterday() ? d.streak : 0) + 1; d.last = today();
      grant(DAILY[idx], mult); Sfx.claim(); G.confetti();
      openDaily();
    }
    $('dClaim').onclick = function () { Sfx.click(); claim(1); };
    $('dClaim2').onclick = function () { Sfx.click(); Ads.rewarded('daily_x2').then(function (ok) { if (ok) claim(2); else G.adFailed(); }); };
    G.showScreen('daily');
  }

  /* ---------- wheel ---------- */
  var binImg = new Image(); binImg.src = 'assets/img/i_bin.webp';
  var wheelRot = 0, spinning = false;
  function drawWheel() {
    var cv = $('wheelCv'), c = cv.getContext('2d'), R = 270, n = WHEEL.length;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 560, 560);
    c.translate(280, 280);
    c.beginPath(); c.arc(0, 0, R + 8, 0, TAU); c.fillStyle = '#6e37bb'; c.fill();
    for (var i = 0; i < 24; i++) { var a = i / 24 * TAU; Art.circle(c, Math.cos(a) * (R + 1), Math.sin(a) * (R + 1), 4, i % 2 ? '#ffd23f' : '#fff'); }
    c.rotate(wheelRot);
    WHEEL.forEach(function (s, i) {
      var a0 = i / n * TAU, a1 = (i + 1) / n * TAU;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R - 8, a0, a1); c.closePath();
      c.fillStyle = s.col; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 3; c.stroke();
      c.save(); c.rotate((a0 + a1) / 2);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.translate(R * 0.64, 0); c.rotate(Math.PI / 2);
      if (s.c) {
        Art.spr(c, 'coin', 0, -20, 58);
        c.font = '900 34px Nunito, sans-serif'; c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,0.35)';
        c.strokeText(s.c, 0, 30); c.fillStyle = '#fff'; c.fillText(s.c, 0, 30);
      } else Art.spr(c, s.b === 'bin' ? binImg : BOOSTS[s.b].icon, 0, 0, 78);
      c.restore();
    });
    c.beginPath(); c.arc(0, 0, 42, 0, TAU); c.fillStyle = '#fff'; c.fill();
    c.rotate(-wheelRot);
    c.save(); c.scale(2.3, 2.3); Art.drawRobot(c, 0, 0, 0, { t: performance.now() / 1000, brushR: 20, face: 'happy', battery: 1, id: currentSkin().id }); c.restore();
  }
  function openWheel() {
    updateWheelUI(); drawWheel();
    G.showScreen('wheel');
  }
  function updateWheelUI() {
    var w = S().wheel, b = $('wSpin');
    if (w.free) { b.textContent = M.spin_free; b.className = 'btn big green'; b.disabled = false; $('wheelNote').textContent = ''; }
    else if (w.ads > 0 && Ads.canReward) { b.innerHTML = ic('video') + '<span>' + M.spin_ad + '</span>'; b.className = 'btn big purple'; b.disabled = false; $('wheelNote').textContent = M.spins_left + ': ' + w.ads; }
    else { b.textContent = M.come_tomorrow; b.className = 'btn big'; b.disabled = true; $('wheelNote').textContent = ''; }
  }
  function spin() {
    if (spinning) return;
    var w = S().wheel;
    if (w.free) { w.free = false; G.persist(); doSpin(); }
    else if (w.ads > 0) Ads.rewarded('wheel').then(function (ok) { if (ok) { w.ads--; G.persist(); doSpin(); } else G.adFailed(); });
  }
  function doSpin() {
    spinning = true; $('wSpin').disabled = true;
    var tot = 0; WHEEL.forEach(function (s) { tot += s.w; });
    var r = Math.random() * tot, idx = 0;
    for (var i = 0; i < WHEEL.length; i++) { r -= WHEEL[i].w; if (r <= 0) { idx = i; break; } }
    var n = WHEEL.length, seg = TAU / n;
    // pointer at top (-PI/2); segment centre angle = (idx+0.5)*seg + rot
    var target = -Math.PI / 2 - (idx + 0.5) * seg + (Math.random() - 0.5) * seg * 0.6;
    var start = wheelRot, base = start - (start % TAU);
    var end = base + TAU * 6 + ((target % TAU) + TAU) % TAU;
    var t0 = performance.now(), dur = 4200, lastSeg = -1;
    function step(now) {
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
      wheelRot = start + (end - start) * e;
      var cs = Math.floor(((wheelRot % TAU) + TAU) % TAU / seg);
      if (cs !== lastSeg) { lastSeg = cs; Sfx.spinTick(); }
      drawWheel();
      if (k < 1) requestAnimationFrame(step);
      else {
        spinning = false;
        var prize = WHEEL[idx], rw = prize.c ? { c: prize.c } : { b: prize.b, n: 1 };
        if (prize.jackpot) Sfx.fanfare();
        rewardPopup(prize.jackpot ? 'i_star' : prize.c ? 'i_coin' : BOOSTS[prize.b].icon, prize.jackpot ? M.jackpot : M.you_got, '', rw, true, function () { openWheel(); });
      }
    }
    requestAnimationFrame(step);
  }

  /* ---------- quests ---------- */
  function event(type, n) {
    if (!G) return;
    var changed = false;
    S().quests.list.forEach(function (q) {
      if (q.id === type && !q.claimed && q.p < q.n) { q.p = Math.min(q.n, q.p + (n || 1)); if (q.p >= q.n) changed = true; }
    });
    if (changed) { Sfx.claim(); G.toast(M.quest_done, true); updateBadges(); }
  }
  function openQuests() {
    var box = $('questList'); box.innerHTML = '';
    S().quests.list.forEach(function (q) {
      var el = document.createElement('div'); el.className = 'quest' + (q.claimed ? ' claimed' : '');
      var done = q.p >= q.n;
      el.innerHTML = '<div class="qt">' + M['q_' + q.id].replace('{n}', q.n) + '</div><div class="qbar"><i style="width:' + (q.p / q.n * 100) + '%"></i><span>' + q.p + ' / ' + q.n + '</span></div>';
      var b = document.createElement('button');
      b.className = 'btn small ' + (done && !q.claimed ? 'green' : '');
      b.innerHTML = q.claimed ? '✔' : coinHTML(q.r);
      b.disabled = !done || q.claimed;
      b.onclick = function () { if (!done || q.claimed) return; q.claimed = true; grant({ c: q.r }); Sfx.claim(); G.confetti(); openQuests(); };
      el.appendChild(b);
      box.appendChild(el);
    });
    G.showScreen('quests');
  }

  /* ---------- skins ---------- */
  function currentSkin() { var id = S().skin; for (var i = 0; i < SKINS.length; i++) if (SKINS[i].id === id) return SKINS[i]; return SKINS[0]; }
  function openSkins() {
    G.refreshCoins();
    var grid = $('skinGrid'); grid.innerHTML = '';
    SKINS.forEach(function (sk) {
      var owned = S().skins.indexOf(sk.id) >= 0, eq = S().skin === sk.id;
      var el = document.createElement('div'); el.className = 'card skin' + (eq ? ' eq' : '');
      var cv = document.createElement('canvas'); cv.width = 320; cv.height = 260; cv.className = 'skin-cv'; Lobby.portrait(cv, sk.id, eq ? 'happy' : 'open');
      el.appendChild(cv);
      var nm = document.createElement('div'); nm.className = 'cn'; nm.textContent = M['s_' + sk.id]; el.appendChild(nm);
      var b = document.createElement('button');
      if (eq) { b.className = 'btn small'; b.textContent = M.equipped; b.disabled = true; }
      else if (owned) { b.className = 'btn small blue'; b.textContent = M.equip; b.onclick = function () { S().skin = sk.id; G.persist(); Sfx.buy(); openSkins(); }; }
      else {
        b.className = 'btn small ' + (S().coins >= G.price(sk.price) ? 'green' : ''); b.innerHTML = coinHTML(G.price(sk.price));
        b.onclick = function () {
          if (S().coins < G.price(sk.price)) { Sfx.deny(); return; }
          S().coins -= G.price(sk.price); S().skins.push(sk.id); S().skin = sk.id; G.persist(); Sfx.fanfare(); G.confetti(); openSkins();
        };
      }
      el.appendChild(b);
      grid.appendChild(el);
    });
    G.showScreen('skins');
  }

  /* ---------- pre-level boosts ---------- */
  var plFrom = 'menu', plUndo = function () {};
  function openPrelevel(idx, from, onStart) {
    plFrom = from || 'menu';
    var def = LEVELS[idx], sel = {};
    $('plRoom').textContent = G.L.room + ' ' + (idx + 1) + ' / ' + LEVELS.length + '';
    $('plName').textContent = (def.name[G.LANG] || def.name.en).replace('🌙 ', '');
    var st = S().stars[idx] || 0, h = '';
    for (var i = 0; i < 3; i++) h += '<img class="' + (i < st ? 'on' : '') + '" src="assets/img/i_star.webp" alt="">';
    $('plStars').innerHTML = h;
    $('plBest').textContent = S().best[idx] ? M.best + ': ' + S().best[idx] + '%' : '';
    function render() {
      var box = $('plBoosts'); box.innerHTML = '';
      BOOST_KEYS.forEach(function (k) {
        if (k === 'catnip' && !(def.cats > 0)) return;
        var have = S().boosts[k], on = !!sel[k];
        var el = document.createElement('div'); el.className = 'boost' + (on ? ' on' : '');
        el.innerHTML = '<div class="bi">' + pic(BOOSTS[k].icon) + '</div><div class="bn">' + M['b_' + k] + '</div><div class="bd">' + M['b_' + k + '_d'] + '</div>';
        var row = document.createElement('div'); row.className = 'brow';
        if (on) {
          var b0 = document.createElement('button'); b0.className = 'btn small green'; b0.textContent = '✔';
          b0.onclick = function () { Sfx.click(); if (sel[k] === 'own') S().boosts[k]++; else if (sel[k] === 'coin') S().coins += BOOSTS[k].cost; sel[k] = false; G.persist(); render(); };
          row.appendChild(b0);
        } else if (have > 0) {
          var b1 = document.createElement('button'); b1.className = 'btn small blue'; b1.textContent = 'x' + have;
          b1.onclick = function () { Sfx.click(); S().boosts[k]--; sel[k] = 'own'; G.persist(); render(); };
          row.appendChild(b1);
        } else {
          var b2 = document.createElement('button'); b2.className = 'btn small purple'; b2.innerHTML = ic('video'); b2.setAttribute('aria-label', M.free_ad);
          b2.onclick = function () { Sfx.click(); Ads.rewarded('boost').then(function (ok) { if (ok) { sel[k] = 'ad'; Sfx.claim(); render(); } else G.adFailed(); }); };
          var b3 = document.createElement('button'); b3.className = 'btn small ' + (S().coins >= BOOSTS[k].cost ? 'orange' : ''); b3.innerHTML = coinHTML(BOOSTS[k].cost);
          b3.onclick = function () { if (S().coins < BOOSTS[k].cost) { Sfx.deny(); return; } Sfx.buy(); S().coins -= BOOSTS[k].cost; sel[k] = 'coin'; G.persist(); G.refreshCoins(); render(); };
          if (Ads.canReward) row.appendChild(b2); row.appendChild(b3);
        }
        el.appendChild(row);
        box.appendChild(el);
      });
    }
    // closed without starting: everything chosen goes back, a boost earned by a video is kept for later
    plUndo = function () { BOOST_KEYS.forEach(function (k) { if (sel[k] === 'coin') S().coins += BOOSTS[k].cost; else if (sel[k]) S().boosts[k]++; sel[k] = false; }); G.persist(); G.refreshCoins(); };
    render();
    $('plGo').onclick = function () {
      Sfx.click();
      var boosts = {}; BOOST_KEYS.forEach(function (k) { if (sel[k]) boosts[k] = true; });
      G.persist();
      onStart(boosts);
    };
    G.showScreen('prelevel');
  }

  /* ---------- offline earnings & boot flow ---------- */
  function bootFlow() {
    var s = S(), now = Date.now(), steps = [];
    if (s.done > 0 && s.lastSeen && now - s.lastSeen > 30 * 60 * 1000 && s.unlocked > 1) {
      var hours = Math.min(8, (now - s.lastSeen) / 3600000);
      var c = Math.max(10, Math.round(hours * 15 * (1 + s.unlocked / 10)));
      steps.push(function (next) { rewardPopup('sofa2', M.offline, M.offline_t, { c: c }, true, next); });
    }
    if (dailyAvailable() && s.done > 0) steps.push(function () { openDaily(); });
    s.lastSeen = now; G.persist();
    setInterval(function () { S().lastSeen = Date.now(); G.persist(); }, 30000);
    (function run() { var f = steps.shift(); if (f) f(function () { G.showScreen('menu'); run(); }); })();
  }

  function updateBadges() {
    if (!G) return;
    var s = S();
    var qReady = s.quests.list.some(function (q) { return q.p >= q.n && !q.claimed; });
    toggleBadge('mDaily', dailyAvailable());
    toggleBadge('mWheel', s.wheel.free);
    toggleBadge('mQuests', qReady);
    toggleBadge('mSkins', SKINS.some(function (k) { return k.price && s.skins.indexOf(k.id) < 0 && s.coins >= k.price; }));
  }
  function toggleBadge(id, on) { var el = $(id); if (el) el.classList.toggle('badge', !!on); }

  return {
    init: function (api) {
      G = api; M = TXT[G.LANG] || TXT.en;
      ensureSave(); build(); updateBadges();
    },
    
    bootFlow: bootFlow,
    event: event,
    openDaily: openDaily, openWheel: openWheel, openQuests: openQuests, openSkins: openSkins, openPrelevel: openPrelevel,
    skin: currentSkin, updateBadges: updateBadges, newDayCheck: ensureSave
  };
})();
