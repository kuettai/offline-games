// RPG UI: the loot screen after a won fight, a chest or a job: fixed items (with gear icons), gold, EXP bars and
// level-ups (stat gains and techs learned). o: { title, note, loot: { items, gold }, exp, ups, then, src } where then is a
// screen name, { scr, arg } or a function, and src says where the loot came from ({ kind, bg, title, sub }, see
// engine/loot-look.js; a caller with none gets a chest, or a job when it goes back to a town place).
// The strip on top (rules.lootStage, on unless false) shows that place: the fight's own stage art, a banner with the
// place name, a chest for the kind of fight, the front heroes from behind and leftovers from the drops.
// Moments (rules.lootMoves, on unless false; ui/loot-fx.js): only gear, level ups and the boss chest move. Potions, junk,
// gold and key items are plain lines that show at once. EXP bars fill (a level up cues its moment). A tap shows it all at
// once; reduced motion and Effects off do too, with one still frame of each moment.
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI, doc = root.document;
  var LBL = { hp: 'HP', atk: 'ATK', def: 'DEF', aim: 'AIM', dodge: 'DODGE', will: 'WILL', en: 'EN' };
  var cur = null, timers = [], raf = 0, done = true, look = null;
  var CHEST_W = { pouch: 58, crate: 70, chest: 74, boss: 90, parcel: 70 };   // px at 390 (css/loot.css --cw)
  ui.loot = function (o) { cur = o; ui.save(); ui.show('loot'); };

  function clear() { timers.forEach(clearTimeout); timers = []; if (raf) root.cancelAnimationFrame(raf); raf = 0; }
  function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
  // A count-up from a to b over ms, calling fn(value).
  function count(a, b, ms, fn) {
    var t0 = null;
    function step(t) {
      if (done) return;
      if (t0 == null) t0 = t;
      var k = Math.min(1, (t - t0) / ms);
      fn(Math.round(a + (b - a) * (1 - Math.pow(1 - k, 2))));
      if (k < 1 && !done) raf = root.requestAnimationFrame(step);
    }
    raf = root.requestAnimationFrame(step);
  }
  function gains(D, u) {
    var g = RPG.levelGains(D, u.hero, u.from, u.to);
    return RPG.keys(g).map(function (k) { return LBL[k] + ' +' + g[k]; }).join(' · ');
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  // Where the loot came from, for a caller that did not say: a job (its title is a job's name, or it goes back to a town
  // place), else a chest.
  function srcOf(o) {
    if (o.src) return o.src;
    var J = ui.D.jobs || {}, job = RPG.keys(J).some(function (j) { return J[j].name === o.title; });
    return { kind: job || (o.then && o.then.scr === 'place') ? 'job' : 'chest' };
  }
  // The strip: the old sky and chest, or the place (stage art, banner, chest kind, heroes, leftovers).
  function strip(L) {
    var A = ui.art, LA = root.RPGLootArt;
    if (!L.stage || !LA) return '<div class="lt-art">' + ui.art.place.chest().replace(/^/, '<svg viewBox="0 0 60 60" class="lt-chest" aria-hidden="true">' + root.RPGArt.defs()) + '</svg></div>';
    var bgArt = L.town ? function () { return LA.town(A.tileSets && A.tileSets[L.town]); } : (L.bg && A.bg['fight' + cap(L.bg)]) || A.bg.fightSand;
    var half = CHEST_W[L.chest] / 2, XS = [-1.55, 1.5, -1.05, 1.15, 0.2];   // leftovers beside the chest, on the ground
    var bits = L.left.map(function (b, i) { return LA.bit[b] ? '<span class="lt-bit" style="left:calc(50% + ' + Math.round(XS[i] * half + (i > 2 ? 14 : 0) - 8) + 'px);bottom:' + (10 + (i % 2) * 7) + 'px">' + LA.bit[b]() + '</span>' : ''; }).join('');
    var heroes = L.party.map(function (h, i) { return A.hero[h] ? '<span class="lt-hero ' + (i ? 'r' : 'l') + '" data-lt-hero="' + h + '">' + A.hero[h]() + '</span>' : ''; }).join('');
    var bn = L.title ? '<div class="lt-bn lt-bn-' + L.banner + '">' + (L.banner === 'crown' ? LA.crown() : '') + ui.esc(L.title) + (L.sub ? '<span class="lt-sr">, </span><small>' + ui.esc(L.sub) + '</small>' : '') + '</div>' : '';
    return '<div class="lt-stage" data-bg="' + ui.esc(L.town ? 'town:' + L.town : L.bg || 'sand') + '" data-chest="' + L.chest + '" data-banner="' + L.banner + '"><div class="lt-bg">' + (bgArt ? bgArt() : '') + '</div>' + bits +
      '<span class="lt-box" data-lt="chest" data-kind="' + L.chest + '">' + LA.chest[L.chest]() + '</span>' + heroes + bn + '</div>';
  }
  function tag(D, id, t) {
    if (t === 'key') return '<span class="rp-tag lt-tag">Key</span>';
    if (t !== 'gear' && t !== 'rare') return '';
    var who = (D.gear[id].who || []).map(ui.name).join(', ') || 'anyone';
    return '<span class="rp-tag lt-tag ' + t + '">' + (t === 'rare' ? 'Rare' : 'New gear') + ' · ' + ui.esc(who) + '</span>';
  }
  // Everything at its final value (the end of the play, a tap, or reduced motion).
  function finish(el, o) {
    if (done) return;
    done = true; clear();
    Array.prototype.forEach.call(el.querySelectorAll('.lt-it'), function (x) { x.classList.add('in'); });
    var g = el.querySelector('#lt-gold'); if (g) g.textContent = o.loot.gold + ' gold';
    Array.prototype.forEach.call(el.querySelectorAll('.lt-xp'), function (x) {
      var D = ui.D, S = ui.S, h = x.getAttribute('data-xp'), H = S.heroes[h], need = RPG.need(D, H.lv);
      x.querySelector('.lt-lv').textContent = 'Lv ' + H.lv;
      x.querySelector('.rp-bar i').style.width = Math.round(Math.min(100, H.exp * 100 / need)) + '%';
      x.querySelector('.lt-n').textContent = H.exp + ' / ' + need;
      var up = x.querySelector('.lt-up'); if (up) up.classList.add('in');
    });
    if (ui.lootFx) { if (ui.calm()) ui.lootFx.still(el.querySelector('.lt-wrap'), look.moments); else ui.lootFx.stop(); }
    el.setAttribute('data-done', '1');
  }
  function leave() { if (ui.lootFx) ui.lootFx.stop(); }
  ui.screens.loot = { show: function () {
    var D = ui.D, S = ui.S, o = cur, el = doc.querySelector('[data-scr="loot"]'), cnt = {};
    clear(); done = false;
    look = RPG.lootLook(D, S, srcOf(o), o.loot, o.ups);
    var moves = RPG.lootOn(D, 'lootMoves');
    ui.lootOpenChest = function () { return root.RPGLootArt.chest[look.chest](true); };
    (o.loot.items || []).forEach(function (i) { cnt[i] = (cnt[i] || 0) + 1; });
    var rows = RPG.keys(cnt).map(function (id) {
      var t = RPG.lootTier(D, id);
      return '<div class="rp-card rp-line lt-it lt-' + t + '" data-lt-item="' + id + '" data-tier="' + t + '">' + ui.icon(id) + '<div><b>' + ui.esc(ui.name(id)) + (cnt[id] > 1 ? ' x' + cnt[id] : '') + tag(D, id, t) + '</b><small>' + ui.esc(ui.itemText(id)) + '</small></div></div>';
    });
    if (o.loot.gold) rows.push('<div class="rp-card rp-line lt-it" data-tier="plain"><div><b id="lt-gold">' + (moves ? o.loot.gold : 0) + ' gold</b></div></div>');
    var ups = {};
    (o.ups || []).forEach(function (u) { ups[u.hero] = u; });
    var heroes = o.exp != null ? S.party.filter(function (h) { return !RPG.isGuest(S, h); }) : [];
    var bars = heroes.map(function (h) {
      var u = ups[h], b0 = RPG.expBefore(D, S, h, o.exp);
      return '<div class="rp-card lt-xp" data-xp="' + h + '"><b>' + ui.esc(ui.name(h)) + ' · <span class="lt-lv">Lv ' + b0.lv + '</span></b>' +
        ui.bar(b0.exp, RPG.need(D, b0.lv), 'xp') + '<small>+' + o.exp + ' EXP · <span class="lt-n">' + b0.exp + ' / ' + RPG.need(D, b0.lv) + '</span></small>' +
        (u ? '<div class="lt-up"><span class="rp-tag up">Level up!</span><small>' + ui.esc(gains(D, u)) + (u.learned.length ? '<br>Learned ' + ui.esc(u.learned.map(ui.name).join(', ')) : '') + '</small></div>' : '') + '</div>';
    }).join('');
    el.innerHTML = ui.top(o.title || 'Loot', 'Fixed loot · the same every time', ui.gold()) +
      '<div class="lt-wrap"' + (moves ? ' data-moves="1"' : '') + '>' + strip(look) +
      '<div class="rp-pad">' + (o.note ? '<div class="rp-card rp-msg">' + ui.esc(o.note) + '</div>' : '') + (rows.join('') || '<p class="rp-note">Nothing here.</p>') + bars + '</div></div>' +
      '<div class="rp-row rp-foot"><button class="rp-btn" id="lt-gear" type="button">Gear</button><button class="rp-btn go" id="lt-ok" type="button">OK</button></div>';
    el.setAttribute('data-done', '0');
    var lvs = (o.ups || []).map(function (u) { return ui.name(u.hero) + ' is Lv ' + u.to; }).join('. ');
    ui.say('Got ' + (RPG.keys(cnt).map(ui.name).join(', ') || 'nothing') + (o.loot.gold ? ', ' + o.loot.gold + ' gold' : '') + (o.exp ? ', ' + o.exp + ' EXP' : '') + '.' + (lvs ? ' ' + lvs + '.' : ''));
    el.onclick = function (e) { if (!done && !e.target.closest('button')) finish(el, o); };   // a tap shows it all
    ui.$('lt-ok').onclick = function () {
      finish(el, o); leave();
      var t = o.then;
      if (typeof t === 'function') return t();
      if (t && t.scr) return ui.show(t.scr, t.arg);
      ui.show(t || 'route');
    };
    ui.$('lt-gear').onclick = function () { finish(el, o); leave(); ui.show('gear', { back: 'loot' }); };
    if (ui.calm()) return finish(el, o);
    var wrap = el.querySelector('.lt-wrap'), items = el.querySelectorAll('.lt-it');
    if (moves) {
      // plain lines show at once; the moments play one at a time (a level up waits for its bar)
      Array.prototype.forEach.call(items, function (x) { x.classList.add('in'); });
      if (ui.lootFx) later(250, function () { if (!done) ui.lootFx.start(wrap, look.moments); });
    } else {
      // the old play: drops one by one, then the gold counts up
      Array.prototype.forEach.call(items, function (x, i) { later(120 * i, function () { x.classList.add('in'); }); });
      if (o.loot.gold) later(200, function () { count(0, o.loot.gold, 700, function (v) { var g = ui.$('lt-gold'); if (g) g.textContent = v + ' gold'; }); });
    }
    Array.prototype.forEach.call(el.querySelectorAll('.lt-xp'), function (x, i) { later(600 + i * 80, function () { fill(x); }); });
    (function end() { later(2500, function () { if (ui.lootFx && ui.lootFx.busy()) return end(); finish(el, o); }); })();
    function fill(x) {
      var h = x.getAttribute('data-xp'), H = S.heroes[h], b0 = RPG.expBefore(D, S, h, o.exp), lv = b0.lv, e0 = b0.exp;
      var bar = x.querySelector('.rp-bar i'), n = x.querySelector('.lt-n'), lvEl = x.querySelector('.lt-lv');
      (function seg() {
        if (done) return;
        var need = RPG.need(D, lv), end = lv < H.lv ? need : H.exp, ms = 1300 * Math.max(0.25, (end - e0) / need) / (H.lv - b0.lv + 1);
        count(e0, end, ms, function (v) { if (done) return; bar.style.width = Math.round(Math.min(100, v * 100 / need)) + '%'; n.textContent = v + ' / ' + need; });
        if (lv < H.lv) later(ms + 30, function () {
          lv++; e0 = 0; lvEl.textContent = 'Lv ' + lv; bar.style.width = '0%';
          var up = x.querySelector('.lt-up'); if (up && !up.classList.contains('in')) { up.classList.add('in'); if (moves && ui.lootFx) ui.lootFx.cue('up', h); }
          seg();
        });
      })();
    }
  } };
})(typeof window !== 'undefined' ? window : globalThis);
