/* Recorded sounds only: assets/sound/*.mp3 (see CREDITS.md). Nothing is synthesized at run time. */
window.Sfx = (function () {
  'use strict';
  var DIR = 'assets/sound/', HUM = [0.2, 4.2], MUS = { day: [0.2, 124.6444444], night: [0.2, 38.6] }; // loop points: the files repeat themselves exactly
  var GAIN = { hum: 0.5, purr: 0.6, mew1: 0.7, mew2: 0.7, suck1: 0.3, suck2: 0.3, suck3: 0.3, suck4: 0.3, rattle: 0.3, mop: 0.35, bump: 0.7, coin: 0.4, star: 0.7, click: 0.6, tick: 0.5, hiss: 0.35,
    crash: 0.6, smash1: 0.55, smash2: 0.5, splash: 0.5, thud: 0.7, squeak: 0.4, horn: 0.25, zap: 0.4, empty: 0.4, sock: 0.8, meow1: 0.65, meow2: 0.65, meow3: 0.65, meow4: 0.65, meow5: 0.65, meow6: 0.6, meow7: 0.65, combo1: 0.5, combo2: 0.5, combo3: 0.5, combo4: 0.55, combo5: 0.6 };
  var NAMES = ('smash1 smash2 splash thud squeak horn click coin suck1 suck2 suck3 suck4 hum bump dock charged empty sock mop dry rattle meow1 meow2 meow3 meow4 meow5 meow6 meow7 mew1 mew2 purr hiss crash plop star win lose buy deny tick zap warn power ' +
    'combo1 combo2 combo3 combo4 combo5 fanfare claim').split(' ');
  var ac = null, master, sfxBus, musBus, buf = {}, last = {}, humSrc = null, humGain = null;
  var soundOn = true, musicOn = true, muted = false, holds = {};
  var MUSIC_VOL = 0.34;

  function init() {
    if (ac) { if (ac.state === 'suspended' && !held()) ac.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch (e) { ac = null; return; }
    master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.connect(master); musBus = ac.createGain(); musBus.connect(master);
    apply(); if (held()) ac.suspend();
    NAMES.reduce(function (p, n) { return p.then(function () { return loadOne(n); }); }, Promise.resolve()).then(function () { ready = true; tune(); });
  }
  function loadOne(n) {
    return fetch(DIR + n + '.mp3').then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (a) { return new Promise(function (ok, no) { ac.decodeAudioData(a, ok, no); }); })
      .then(function (b) { buf[n] = b; if (n === 'hum') { humGain = ac.createGain(); humGain.gain.value = 0; humGain.connect(sfxBus); humSrc = loop('hum', HUM, humGain); } })
      .catch(function (e) { console.warn('[sound]', n, e); });
  }
  function loop(n, pts, out) { var s = ac.createBufferSource(); s.buffer = buf[n]; s.loop = true; s.loopStart = pts[0]; s.loopEnd = pts[1]; s.connect(out); s.start(0, pts[0]); return s; }
  /* two tunes: day rooms and menu, night rooms. The night one is loaded when it is first needed */
  var ready = false, want = 'day', tunes = {};
  function tune() {
    if (!ac || !ready) return; var n = want, t = ac.currentTime;
    if (!tunes[n]) { tunes[n] = { g: null }; loadOne(n).then(function () { if (!buf[n]) { delete tunes[n]; return; } var g = ac.createGain(); g.gain.value = 0; g.connect(musBus); tunes[n].g = g; tunes[n].s = loop(n, MUS[n], g); tune(); }); return; }
    for (var k in tunes) if (tunes[k].g) tunes[k].g.gain.setTargetAtTime(k === want ? 1 : 0, t, 0.5);
  }
  function apply() { if (!ac) return; sfxBus.gain.value = soundOn && !muted ? 1 : 0; musBus.gain.value = musicOn ? MUSIC_VOL : 0; }
  function held() { for (var k in holds) if (holds[k]) return true; return false; }
  /* several reasons can silence the game at once (ad, hidden tab, portal): sound returns when all are gone */
  function hold(why, on) { holds[why] = on; if (!ac) return; if (held()) { if (ac.state === 'running') ac.suspend(); } else if (ac.state === 'suspended') ac.resume(); }
  function play(n, rate, vol, gap) {
    if (!ac || !buf[n] || !soundOn || muted || held()) return;
    var t = ac.currentTime; if (last[n] && t - last[n] < (gap || 0.04)) return; last[n] = t;
    var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate || 1; g.gain.value = (GAIN[n] || 0.55) * (vol || 1);
    s.connect(g); g.connect(sfxBus); s.start();
  }
  function P(n) { return function () { play(n); }; }
  var lastSuck = 0, sn = 0, cat = 0, catT = -9;
  var api = {
    init: init, hold: hold,
    setSound: function (on) { soundOn = on; apply(); }, setMusic: function (on) { musicOn = on; apply(); }, mute: function (m) { muted = m; apply(); },
    hum: function (moving, sucking, on) {
      if (!humSrc) return; var t = ac.currentTime;
      humGain.gain.setTargetAtTime(on ? (0.10 + moving * 0.10 + (sucking ? 0.05 : 0)) : 0, t, 0.09);
      humSrc.playbackRate.setTargetAtTime(on ? 0.85 + moving * 0.3 + (sucking ? 0.06 : 0) : 0.7, t, 0.12);
    },
    /* pitch climbs while the clean streak lasts; crumbs rattle */
    suck: function (k, type) {
      if (!ac) return; var t = ac.currentTime; if (t - lastSuck < 0.055) return; lastSuck = t; sn = (sn + 1) % 4;
      play('suck' + (sn + 1), 0.8 + (k || 0) * 0.9 + Math.random() * 0.12, 0.8 + (k || 0) * 0.3);
      if (type === 1) play('rattle', 0.9 + Math.random() * 0.3, 0.8, 0.16);
    },
    /* a marimba note that climbs a pentatonic scale while the streak lasts */
    note: function (i) { i = Math.min(i, 14); play('tick', 0.62 * Math.pow(2, [0, 2, 4, 7, 9][i % 5] / 12 + Math.floor(i / 5)), 1, 0.03); },
    rattle: function () { play('rattle', 0.7 + Math.random() * 0.2, 0.7); },
    /* a real kitten: never the same voice twice in a row, never two at once */
    meow: function () { cat = (cat + 1 + (Math.random() * 6 | 0)) % 7; if (ac && ac.currentTime - catT > 0.55) { catT = ac.currentTime; play('meow' + (cat + 1), 0.96 + Math.random() * 0.1); } },
    mew: function () { if (ac && ac.currentTime - catT > 0.55) { catT = ac.currentTime; play(Math.random() < 0.5 ? 'mew1' : 'mew2', 0.97 + Math.random() * 0.1); } },
    purr: function () { play('purr', 1, 1, 1.9); },
    scene: function (night) { want = night ? 'night' : 'day'; tune(); },
    star: function (i) { play('star', [1, 1.19, 1.5][i] || 1.5); },
    combo: function (m) { play('combo' + Math.max(1, Math.min(5, m - 1))); },
    spinTick: function () { play('tick', 1.3, 0.8, 0.02); },
    coin: function () { play('coin', 0.97 + Math.random() * 0.1); }
  };
  'smash1 smash2 splash thud squeak horn bump sock mop dry hiss crash plop dock charged empty click buy deny tick zap warn power fanfare claim win lose'.split(' ').forEach(function (n) { api[n] = P(n); });
  return api;
})();
