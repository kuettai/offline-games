// Dice Dungeon screens: cover, floor map, fight (drag or tap-tap dice onto gear), pick,
// run over (share, paste a result), the guided practice fight, pause and save.
// Rules live in dice.js (window.Dice); run codes and the results table in js/run.js.
(function () {
  'use strict';
  var D = window.Dice, R = window.Run;
  var KEY = 'og.dice.v1', TUT_KEY = 'og.dice.tut.v1';
  var $ = function (id) { return document.getElementById(id); };
  var dd = $('dd');

  var S = null;        // the run (saved)
  var T = null;        // the practice fight (never saved)
  var tutStep = 0, tutRolled = false, tutThen = null;  // tutThen: code to start after, or null
  var sel = -1;        // lifted die
  var mapSel = -1;     // picked room on the map
  var pickSel = -1, dropSel = -1;
  var lastTick = 0, clock = 0;

  // ---- storage ----
  function save() {
    if (!S) return;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try { S = D.restore(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = null; }
  }
  function tutDone() { try { return localStorage.getItem(TUT_KEY) === '1'; } catch (e) { return true; } }
  function setTutDone() { try { localStorage.setItem(TUT_KEY, '1'); } catch (e) { /* ignore */ } }
  function live() { return S && S.phase !== 'over'; }
  function cur() { return T || S; }

  // ---- clock: play time, not paused, page visible ----
  function tick() {
    var now = Date.now();
    if (S && live() && !T && !S.paused && !document.hidden && dd.dataset.screen !== 'cover') S.elapsed += Math.min(now - lastTick, 5000);
    lastTick = now;
  }
  function startClock() { lastTick = Date.now(); if (!clock) clock = setInterval(function () { tick(); }, 1000); }

  // ---- small helpers ----
  var PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function pips(v) {
    var on = PIPS[v] || [], h = '';
    for (var i = 0; i < 9; i++) h += '<i' + (on.indexOf(i) >= 0 ? ' class="p"' : '') + '></i>';
    return h;
  }
  function ic(name) { return '<svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(m) {
    var t = $('toast');
    t.textContent = m;
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { t.textContent = ''; }, 2600);
  }
  function say(text, cls) {
    var m = $('msg');
    m.className = 'msg ' + (cls || 'pencil');
    m.textContent = text;
  }
  function shake(el) {
    if (!el || (window.FX && FX.reduced && FX.reduced())) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
  }
  function foeName(id) { return D.FOES[id].name; }

  // ---- screens ----
  function show(id) {
    if (id !== 'fight' && window.FX && FX.dismiss) { FX.dismiss($('foe-art')); FX.dismiss($('me-row')); }
    Array.prototype.forEach.call(document.querySelectorAll('.screen'), function (s) { s.classList.toggle('on', s.id === id); });
    dd.dataset.screen = id;
    dd.classList.toggle('fighting', id === 'fight');
    dd.classList.toggle('over', id === 'over');
    $('status').hidden = !(id === 'map' || id === 'fight' || id === 'pick');
    var paused = !!(S && S.paused && !T && id !== 'cover' && id !== 'over');
    dd.classList.toggle('paused', paused);
    $('pause-ov').hidden = !paused;
    if (paused) {
      $('pz-code').textContent = S.code;
      $('pz-floor').textContent = S.floor + ' of ' + D.FLOORS;
      $('pz-time').textContent = D.mmss(S.elapsed);
    }
  }

  function render() {
    var s = cur();
    if (!s) { renderCover(); show('cover'); return; }
    if (s.phase === 'tutdone') { show('tutdone'); $('tut-go').textContent = tutThen ? 'Start my run' : 'Done'; return; }
    renderStatus(s);
    if (s.phase === 'map') { renderMap(); show('map'); }
    else if (s.phase === 'fight') { renderFight(); show('fight'); }
    else if (s.phase === 'over') { renderOver(); show('over'); }
    else { renderPick(); show('pick'); }
  }
  function toCover() { T = null; sel = -1; renderCover(); show('cover'); window.scrollTo(0, 0); }

  function renderStatus(s) {
    var lbl = $('st-lbl');
    $('pause').hidden = !!T;
    $('skip').hidden = !T;
    if (T) {
      // A Daily waiting behind the practice fight keeps its tag.
      $('daily-tag').hidden = !(tutThen && D.parseCode(tutThen).daily);
      lbl.textContent = 'Learn to play';
      $('st-code').textContent = 'Practice';
      $('st-k').textContent = 'Turn';
      $('st-v').textContent = T.fight ? T.fight.turn : '';
      return;
    }
    $('daily-tag').hidden = !s.daily;
    var room = s.path[s.floor - 1].length;
    $('st-code').textContent = s.code;
    if (s.phase === 'map') {
      lbl.textContent = 'Run';
      $('st-k').textContent = 'Floor';
      $('st-v').textContent = s.floor + '/' + D.FLOORS;
    } else {
      lbl.textContent = 'Floor ' + s.floor + ' \u00b7 Room ' + room;
      $('st-k').textContent = s.phase === 'fight' ? 'Turn' : 'Floor';
      $('st-v').textContent = s.phase === 'fight' ? s.fight.turn : s.floor + '/' + D.FLOORS;
    }
  }

  // ---- cover ----
  function renderCover() {
    if (window.DiceArt) DiceArt.cover($('art-cover'));
    var today = D.dailyCode(), dt = D.codeDate(today);
    $('daily-day').textContent = D.dayLabel(dt);
    $('daily-code').textContent = today;
    var c = $('continue');
    c.hidden = !live();
    if (live()) $('continue-sub').textContent = S.code + ' \u00b7 floor ' + S.floor;
    $('new').classList.toggle('primary', !live());
    var mine = R.results('dice', today).filter(function (r) { return r.who === 'You'; });
    var best = mine.length ? R.sortRows(mine)[0] : null;
    var sum = window.Stats ? Stats.summary('dice') : { played: 0, won: 0, best: {} };
    var bs = sum.best && sum.best.all && sum.best.all.score;
    $('myruns').innerHTML =
      '<li><span>Today <span class="tag">Daily</span> <span class="code">' + today + '</span></span><span' + (best ? '' : ' class="muted"') + '>' +
        (best ? (best.won ? 'won' : 'floor ' + best.reached) + ' \u00b7 <b>' + D.num(best.score) + '</b>' : 'not played') + '</span></li>' +
      '<li><span>Best</span><span>' + (bs ? '<b>' + D.num(bs) + '</b>' : '<span class="muted">none yet</span>') + '</span></li>' +
      '<li><span>Runs won</span><span>' + sum.won + ' of ' + sum.played + '</span></li>';
  }

  function startRun(code) {
    var c = D.parseCode(code);
    if (!c) return false;
    if (live() && S.code !== c.code && !window.confirm('Start run ' + c.code + '? Your run ' + S.code + ' will be lost.')) return false;
    if (live() && S.code === c.code) { S.paused = false; save(); render(); return true; }
    if (!tutDone()) { startTutorial(c.code); return true; }
    S = D.newRun(c.code, Date.now());
    mapSel = 0;
    save();
    lastTick = Date.now();
    render();
    window.scrollTo(0, 0);
    return true;
  }

  // ---- floor map ----
  var TYPE_IC = { fight: 'sword', chest: 'chest', rest: 'fire', boss: 'crown' };
  function renderMap() {
    var s = S, m = D.mapOf(s), path = s.path[s.floor - 1], ch = D.choices(s);
    if (ch.indexOf(mapSel) < 0) mapSel = ch.length === 1 ? ch[0] : -1;
    var h = '';
    D.EDGES.forEach(function (e) {
      var a = D.NODES[e[0]], b = D.NODES[e[1]], cls = 'edge';
      var ia = path.indexOf(e[0]);
      if (ia >= 0 && path[ia + 1] === e[1]) cls += ' done';
      else if (e[0] === s.at && ch.indexOf(e[1]) >= 0) cls += ' next';
      h += '<path class="' + cls + '" d="M' + a[0] + ' ' + a[1] + ' L' + b[0] + ' ' + b[1] + '"/>';
    });
    D.NODES.forEach(function (p, n) {
      var t = m.types[n], boss = n === D.BOSS_NODE, w = boss ? 48 : 40, cls = 'node';
      if (n === s.at) cls += ' here'; else if (path.indexOf(n) >= 0) cls += ' done';
      if (ch.indexOf(n) >= 0) cls += ' can';
      if (n === mapSel) cls += ' sel';
      if (boss) cls += ' boss';
      var label = roomLabel(m, n);
      h += '<g class="' + cls + '" data-n="' + n + '"' + (ch.indexOf(n) >= 0 ? ' role="button" tabindex="0" aria-pressed="' + (n === mapSel) + '"' : ' role="img"') +
        ' aria-label="' + esc(label + (n === s.at ? ', you are here' : path.indexOf(n) >= 0 ? ', done' : '')) + '">' +
        '<rect class="hit" x="' + (p[0] - 30) + '" y="' + (p[1] - 30) + '" width="60" height="60"/>' +
        '<rect x="' + (p[0] - w / 2) + '" y="' + (p[1] - w / 2) + '" width="' + w + '" height="' + w + '" rx="4"/>' +
        '<g class="g" transform="translate(' + (p[0] - 12) + ' ' + (p[1] - 12) + ')"><use href="#i-' + TYPE_IC[t] + '" width="24" height="24"/></g></g>';
    });
    h += '<text x="150" y="331">' + (s.at === 0 ? '' : 'Start') + '</text>';
    h += '<text x="150" y="68">Boss</text>';
    if (s.at >= 0) { var y = D.NODES[s.at]; h += '<text class="you" x="' + y[0] + '" y="' + (y[1] + (s.at === 0 ? 31 : 33)) + '">You</text>'; }
    $('fmap').innerHTML = h;
    $('fmap').setAttribute('aria-label', 'Floor ' + s.floor + ' map');
    $('map-msg').textContent = s.at < 0 ? (s.floor === 1 ? 'Floor 1. Your first room is a fight.' : 'Floor ' + s.floor + '. Health back: a third of what you lost.') : 'Pick the next room. Paths only go up.';
    renderMe('map');
    $('gearline').innerHTML = s.gear.map(function (g) { var c = D.card(g); return '<span class="chip">' + ic(c.icon) + esc(c.name) + '</span>'; }).join('');
    var go = $('go');
    go.disabled = mapSel < 0;
    go.innerHTML = mapSel < 0 ? 'Pick a room' : goLabel(m, mapSel);
  }
  function roomLabel(m, n) {
    var t = m.types[n];
    if (t === 'fight') return 'Fight: ' + foeName(m.foes[n]);
    if (t === 'boss') return 'Boss: ' + foeName(m.foes[n]);
    return t === 'chest' ? 'Chest' : 'Rest (heal)';
  }
  function goLabel(m, n) {
    var t = m.types[n];
    if (t === 'fight' || t === 'boss') return (t === 'boss' ? 'Boss: ' : 'Fight: ') + esc(foeName(m.foes[n])) + ' <span class="sub">' + D.FOES[m.foes[n]].hp + ' health</span>';
    return t === 'chest' ? 'Open the chest <span class="sub">pick one thing</span>' : 'Rest at the camp <span class="sub">heal or upgrade</span>';
  }
  function renderMe(where) {
    var s = cur(), pct = Math.round(100 * s.hp / s.maxHp) + '%';
    if (where === 'map') {
      $('map-hpbar').style.width = pct;
      $('map-hp').innerHTML = '<b>' + s.hp + '</b> / ' + s.maxHp;
      $('map-dice').innerHTML = ic('dice') + s.dice + ' dice';
    } else {
      $('me-hpbar').style.width = pct;
      $('me-hp').innerHTML = '<b>' + s.hp + '</b> / ' + s.maxHp;
      $('me-block-n').textContent = 'Block ' + s.fight.pBlock;
    }
  }
  function enterRoom(n) {
    if (!D.enter(S, n)) return;
    mapSel = -1;
    sel = -1;
    save();
    render();
    if (S.phase === 'fight') turnHello(true);
    window.scrollTo(0, 0);
  }

  // ---- fight ----
  var INTENT_IC = { hit: 'bite', guard: 'guard', rage: 'up', heal: 'heart', hex: 'hex' };
  function renderFight() {
    var s = cur(), f = s.fight, foe = D.FOES[f.foe];
    var art = $('foe-art');
    if (art.dataset.foe !== f.foe) { art.dataset.foe = f.foe; art.setAttribute('aria-label', foe.name); if (window.DiceArt) DiceArt.foe(art, f.foe); }
    $('foe-name').textContent = foe.name;
    $('foe-where').textContent = T ? 'Practice' : foe.boss ? 'Boss' : 'Floor ' + s.floor;
    $('foe-hpbar').style.width = (100 * f.hp / f.max) + '%';
    var cut = $('foe-cut'), dealt = f.turnHp - f.hp;
    cut.hidden = dealt <= 0;
    cut.style.left = (100 * f.hp / f.max) + '%';
    cut.style.width = (100 * Math.max(0, dealt) / f.max) + '%';
    $('foe-hp').innerHTML = '<b>' + f.hp + '</b> / ' + f.max + (dealt > 0 ? ' <span class="minus">\u2212' + dealt + '</span>' : '');
    $('foe-fx').innerHTML = (f.block ? '<span class="fx-chip guard">Guard ' + f.block + '</span>' : '') + (f.burn ? '<span class="fx-chip burn">Burn ' + f.burn + '</span>' : '');
    var it = D.intent(f), iel = $('intent');
    iel.classList.toggle('calm', !!it.stun || it.k === 'guard');
    $('intent-ic').setAttribute('href', '#i-' + (it.stun ? 'net' : INTENT_IC[it.k]));
    $('intent-t').textContent = 'Next: ' + D.intentText(f);
    renderMe('fight');
    renderGear();
    renderTray();
    renderStatus(s);
  }

  function renderGear() {
    var s = cur(), f = s.fight, h = '';
    var step = T ? TUT[tutStep] : null;
    s.gear.forEach(function (g, c) {
      var cd = D.card(g), uses = f.uses[c] || 0, spent = (cd.once && f.spent[c]) || uses >= cd.per;
      var on = null;
      f.dice.forEach(function (x) { if (x.on === c) on = x; });
      var cls = 'eq ' + cd.kind + (spent ? ' spent' : '');
      if (sel >= 0) cls += D.why(s, sel, c) ? ' nofit' : ' target';
      if (step && step.card === g.id && tutRolled) cls += ' tut-on';
      var slot;
      if (g.id === 'cleaver') {
        var kids = f.dice.filter(function (x) { return x.from != null && on && f.dice[x.from] === on; });
        slot = '<div class="slot two">' + (kids.length ? kids.map(function (x) { return '<span class="v">' + x.v + '</span>'; }).join('') : '<span>?</span><span>?</span>') + '</div>';
      } else slot = on ? '<div class="slot full"><span class="die" aria-hidden="true">' + pips(on.v) + '</span></div>' : '<div class="slot"></div>';
      var text = esc(cd.text).replace(/\{v\}/g, on ? '<b>' + on.v + '</b>' : 'X');
      var usesT = cd.once ? (f.spent[c] ? 'used this fight' : 'once a fight') : cd.per > 1 ? uses + ' of ' + cd.per + ' this turn' : '';
      h += '<button type="button" class="' + cls + '" data-c="' + c + '" aria-label="' + esc(cd.name + ', takes ' + D.needText(cd.need) + ': ' + cd.text.replace(/\{v\}/g, 'the die') + (spent ? ', used' : '')) + '">' +
        '<span class="eq-h">' + ic(cd.icon) + '<b>' + esc(cd.name) + '</b><span class="need">' + D.needText(cd.need) + '</span></span>' +
        slot + '<p>' + text + '</p>' + (usesT ? '<span class="uses">' + usesT + '</span>' : '') + '</button>';
    });
    $('gear').innerHTML = h;
  }

  function renderTray(rolled) {
    var s = cur(), f = s.fight, items = [], tray = $('tray');
    var step = T ? TUT[tutStep] : null, endBtn = $('end');
    if (T && !tutRolled) {
      for (var g = 0; g < f.dice.length; g++) items.push('<span class="die-gap"></span>');
      tray.innerHTML = items.join('');
      endBtn.textContent = 'Roll';
      endBtn.classList.add('tut-on');
      return;
    }
    endBtn.textContent = 'End turn';
    endBtn.classList.toggle('tut-on', !!(step && step.need === 'end'));
    var gaps = [];
    f.dice.forEach(function (x, d) {
      if (x.on >= 0) { if (x.from == null) gaps.push(items.length); items.push('gap'); return; }
      var tut = step && step.die === x.v && firstDie(f, step.die) === d;
      items.push('<button type="button" class="die' + (d === sel ? ' lift' : '') + (tut ? ' tut-on' : '') + '" data-d="' + d + '" aria-pressed="' + (d === sel) + '" aria-label="Die ' + x.v + '">' + pips(x.v) + '</button>');
    });
    // Keep a gap for each used rolled die while the row has room; drop the rest.
    var max = Math.max(4, s.dice), out = [];
    var extra = items.length - max;
    items.forEach(function (it) {
      if (it === 'gap') { if (extra > 0) { extra--; return; } out.push('<span class="die-gap" aria-hidden="true"></span>'); }
      else out.push(it);
    });
    tray.innerHTML = out.join('');
    tray.classList.toggle('rolled', !!rolled);
  }
  function firstDie(f, v) {
    for (var i = 0; i < f.dice.length; i++) if (f.dice[i].on < 0 && f.dice[i].v === v) return i;
    return -1;
  }

  function turnHello(first) {
    var s = cur(), f = s.fight;
    if (T) return;
    var n = f.dice.length;
    if (first) say((D.FOES[f.foe].boss ? 'The boss! ' : '') + foeName(f.foe) + ' waits. Put dice on your gear, then End turn.');
    else say('Your turn: ' + n + (n === 1 ? ' die.' : ' dice.'));
    renderTray(true);
  }

  // Lift / drop a die, or place the lifted die on a card.
  function tapDie(d) {
    if (T && !tutRolled) return;
    sel = sel === d ? -1 : d;
    if (sel >= 0 && !T) {
      var v = cur().fight.dice[d].v, fit = cur().gear.filter(function (g, c) { return !D.why(cur(), d, c); }).length;
      say(fit ? 'A ' + v + ': tap a card with a blue box.' : 'No card takes this ' + v + ' now.');
    }
    renderGear();
    renderTray();
  }
  function tapCard(c) {
    var s = cur();
    if (sel < 0) {
      var cd = D.card(s.gear[c]);
      say(cd.name + ' takes ' + D.needText(cd.need) + ': ' + cd.text.replace(/\{v\}/g, 'X') + '. Lift a die first.');
      return;
    }
    place(sel, c);
  }
  function place(d, c) {
    var s = cur(), cardEl = document.querySelector('.eq[data-c="' + c + '"]');
    if (T) {
      var st = TUT[tutStep];
      if (!st || st.need || s.gear[c].id !== st.card || s.fight.dice[d].v !== st.die) {
        say('Follow the hint: ' + (st ? st.msg : ''), 'tut');
        shake(cardEl);
        return;
      }
    }
    var r = D.place(s, d, c);
    if (!r.ok) { say(r.msg, 'spot'); shake(cardEl); return; }
    sel = -1;
    var words = [];
    r.ev.forEach(function (e) {
      if (e.k === 'dmg') { words.push(D.card(s.gear[c]).name + ' hits for ' + e.n + '.'); fxBadge($('foe-art'), '\u2212' + e.n); }
      else if (e.k === 'block') words.push('Block ' + s.fight.pBlock + '.');
      else if (e.k === 'split') words.push('Cut into a ' + e.a + ' and a ' + e.b + '.');
      else if (e.k === 'burn') words.push('The foe will burn 2 each turn.');
      else if (e.k === 'heal') words.push('You heal ' + e.n + '.');
      else if (e.k === 'reroll') words.push('Rolled again: a ' + e.n + '.');
      else if (e.k === 'grow') words.push('Now it is a ' + e.n + '.');
      else if (e.k === 'stun') words.push('Caught in the net: the foe skips its next move.');
    });
    if (r.ev.some(function (e) { return e.k === 'won'; })) { won(); return; }
    if (T) tutStep++;
    save();
    renderFight();
    if (T) tutHint(); else {
      var left = s.fight.dice.some(function (x, i) { return x.on < 0 && s.gear.some(function (g, k) { return !D.why(s, i, k); }); });
      say(words.join(' ') + (left ? '' : ' Nothing else fits: End turn.'));
    }
    var ne = document.querySelector('.eq[data-c="' + c + '"]');
    if (ne && window.FX) FX.pop(ne, 0.05);
  }
  function fxBadge(el, text) { if (window.FX && FX.badge) FX.badge(el, text, { place: 'over' }); }

  function endTurn() {
    var s = cur();
    if (T && !tutRolled) { tutRolled = true; tutStep++; renderFight(); renderTray(true); tutHint(); return; }
    if (T && !(TUT[tutStep] && TUT[tutStep].need === 'end')) { say('Follow the hint: ' + TUT[tutStep].msg, 'tut'); shake($('end')); return; }
    var foe = foeName(s.fight.foe), ev = D.endTurn(s), words = [];
    sel = -1;
    ev.forEach(function (e) {
      if (e.k === 'burned') words.push(foe + ' burns: \u2212' + e.n + '.');
      else if (e.k === 'hurt') {
        words.push(foe + ': ' + e.name + '. ' + (e.n ? (e.blocked ? 'You block ' + e.blocked + ', lose ' + e.n + '.' : 'You lose ' + e.n + '.') : 'You block it all.'));
        if (e.n) { fxBadge($('me-row'), '\u2212' + e.n); if (window.FX) FX.vibrate(15); }
      } else if (e.k === 'guard') words.push(foe + ' guards ' + e.n + '.');
      else if (e.k === 'rage') words.push(foe + ' gets angry: hits +' + e.n + '.');
      else if (e.k === 'fheal') words.push(foe + ' heals ' + e.n + '.');
      else if (e.k === 'hex') words.push('Hex! Next turn you roll one die less.');
      else if (e.k === 'stunned') words.push(foe + ' is stuck in the net.');
    });
    if (ev.some(function (e) { return e.k === 'won'; })) { won(words.join(' ')); return; }
    if (s.phase === 'over') { finish(); return; }
    if (T) tutStep++;
    save();
    renderFight();
    renderTray(true);
    if (T) tutHint(); else say(words.join(' ') + ' Your turn.');
  }

  // A fight is won (s.won holds the foe, turns and points).
  function won(prefix) {
    var s = cur();
    if (T) {
      T.phase = 'tutdone';
      setTutDone();
      if (window.FX) FX.confetti && FX.confetti();
      render();
      return;
    }
    pickSel = -1; dropSel = -1;
    save();
    if (s.phase === 'over') { finish(); return; }
    render();
    window.scrollTo(0, 0);
    if (window.FX) FX.pop($('pk-banner'), 0.06);
    void prefix;
  }

  // ---- pick (reward, chest, rest) ----
  function renderPick() {
    var s = S, b = $('pk-banner');
    if (s.phase === 'reward' && s.won) {
      b.innerHTML = esc(foeName(s.won.foe)) + ' beaten<small>' + s.won.turns + (s.won.turns === 1 ? ' turn' : ' turns') + ' \u00b7 +' + s.won.points + ' points</small>';
    } else if (s.phase === 'chest') b.innerHTML = 'A chest<small>Pick one thing from it</small>';
    else b.innerHTML = 'A quiet camp<small>Sleep, or work on your gear</small>';
    $('pk-h').textContent = 'Pick one';
    $('pk-sub').textContent = 'the rest are gone';
    $('picks').innerHTML = s.offer.map(function (o, i) {
      var t = D.offerText(o);
      return '<button type="button" class="pick" data-i="' + i + '" aria-pressed="' + (i === pickSel) + '"><span class="kind">' + esc(t.kind) + '</span>' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' + (o.t === 'up' ? D.CARDS[o.id].icon : t.icon) + '"/></svg>' +
        '<span><b>' + esc(t.name) + '</b><span>' + esc(t.text) + '</span></span></button>';
    }).join('');
    var needDrop = pickSel >= 0 && D.needsDrop(s, pickSel);
    $('drop').hidden = !needDrop;
    if (needDrop) {
      $('drop-list').innerHTML = s.gear.map(function (g, i) {
        var c = D.card(g);
        return '<button type="button" class="chip" data-drop="' + i + '" aria-pressed="' + (i === dropSel) + '">' + ic(c.icon) + esc(c.name) + '</button>';
      }).join('');
    }
    $('pk-note').textContent = 'You carry ' + s.gear.length + ' of ' + D.MAX_GEAR + ' cards.' + (s.gear.length >= D.MAX_GEAR ? ' New gear means you drop one.' : '');
    var take = $('take'), boss = s.at === D.BOSS_NODE;
    var where = boss ? 'on to floor ' + (s.floor + 1) : 'back to the map';
    if (pickSel < 0) { take.disabled = true; take.innerHTML = 'Pick one'; }
    else {
      take.disabled = needDrop && dropSel < 0;
      take.innerHTML = (needDrop && dropSel < 0 ? 'Pick a card to drop' : 'Take ' + esc(D.offerText(s.offer[pickSel]).name)) + ' <span class="sub">' + where + '</span>';
    }
    $('pass').textContent = 'Take nothing';
  }
  function take(i) {
    if (!S || !D.take(S, i, dropSel)) return;
    pickSel = -1; dropSel = -1; mapSel = -1;
    save();
    render();
    window.scrollTo(0, 0);
  }

  // ---- run over ----
  function finish() {
    var s = S;
    if (!s.recorded) {
      s.recorded = true;
      var o = s.over, today = D.dailyCode();
      if (window.Stats) {
        Stats.record('dice', { result: o.won ? 'win' : 'loss', score: o.score, timeMs: s.elapsed, level: 'all',
          daily: s.daily && s.code === today,
          extra: { rooms: s.rooms, foes: s.foes, bosses: s.floor - 1 + (o.won ? 1 : 0), daily: s.daily ? 1 : 0 } });
      }
      R.addResult('dice', s.code, { who: 'You', won: o.won, reached: o.won ? D.FLOORS : o.floor, score: o.score, time: D.mmss(s.elapsed) });
    }
    save();
    render();
    window.scrollTo(0, 0);
    if (window.FX) { if (s.over.won) FX.confetti && FX.confetti(); }
  }
  function renderOver() {
    var s = S, o = s.over, sc = D.score(s);
    $('ov-banner').innerHTML = o.won ? 'Run won<small>The ' + esc(foeName('king')) + ' is beaten</small>'
      : 'Run lost<small>' + (s.fight ? 'Beaten by the ' + esc(foeName(s.fight.foe)) + ' on floor ' + o.floor : 'On floor ' + o.floor) + '</small>';
    $('ov-tag').hidden = !s.daily;
    $('ov-code').textContent = s.code;
    var dt = s.daily && D.codeDate(s.code);
    $('ov-day').textContent = dt ? D.dayLabel(dt) : '';
    $('ov-score').textContent = D.num(sc.total);
    $('ov-rows').innerHTML = sc.rows.map(function (r) {
      return '<li><span>' + r.label + '</span><span>' + r.n + ' \u00d7 ' + r.each + ' = ' + D.num(r.pts) + '</span></li>';
    }).join('') + '<li><span>Time</span><span class="muted">' + D.mmss(s.elapsed) + '</span></li>';
    renderVersus();
    $('sharebox').textContent = D.shareText(s);
  }
  function renderVersus() {
    var rows = R.sortRows(R.results('dice', S.code));
    $('versus').innerHTML = rows.length ? rows.map(function (r) {
      return '<tr' + (r.who === 'You' ? ' class="me"' : '') + '><td>' + esc(r.who) + '</td><td>' + (r.won ? 'won' : r.reached) + '</td><td>' + D.num(r.score) + '</td><td>' + esc(r.time || '') + '</td></tr>';
    }).join('') : '<tr><td colspan="4" class="muted">No results yet.</td></tr>';
  }
  function share() {
    var text = D.shareText(S);
    if (navigator.share) { navigator.share({ text: text }).catch(function () { /* closed */ }); return; }
    copy(text);
  }
  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('Copied. Paste it in a message.'); }, function () { toast('Copy the text in the box.'); });
    } else toast('Copy the text in the box.');
  }
  function openPaste() {
    var box = $('pastebox'), inp = $('paste-in');
    box.hidden = false;
    $('paste-err').textContent = '';
    inp.value = '';
    inp.focus();
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then(function (t) { if (!inp.value && D.parseResult(t)) inp.value = t; }, function () { /* no permission */ });
    }
  }
  function addPasted(text) {
    var r = D.parseResult(text), err = $('paste-err');
    if (!r) { err.textContent = 'That does not look like a Dice Dungeon result. It needs the Code line and the points line.'; return false; }
    if (r.code !== S.code) { err.textContent = 'That result is for ' + r.code + ', not ' + S.code + '.'; return false; }
    var n = R.results('dice', S.code).filter(function (x) { return x.who !== 'You'; }).length + 1;
    var row = { who: 'Pasted ' + n, won: r.won, reached: r.won ? D.FLOORS : r.floor, score: r.score, time: r.time };
    if (R.hasResult('dice', S.code, row) || !R.addResult('dice', S.code, row)) { err.textContent = 'That result is in the table already.'; return false; }
    $('pastebox').hidden = true;
    renderVersus();
    toast('Added to the table.');
    return true;
  }

  // ---- the practice fight ----
  var TUT = [
    { need: 'roll', msg: 'Each turn you roll your dice. Tap Roll.' },
    { die: 5, card: 'sword', msg: 'Put the 5 on Sword to hit for 5. Drag it there, or tap the 5 and then Sword.' },
    { die: 3, card: 'shield', msg: 'The red box is the foe\u2019s next move: Swing 3. Put the 3 on Shield to block it.' },
    { die: 6, card: 'torch', msg: 'Torch takes only a 6. Put the 6 on Torch: the foe burns 2 every turn.' },
    { need: 'end', msg: 'The 2 fits nowhere. That is fine. Tap End turn: the foe swings, and your Shield blocks it.' },
    { die: 4, card: 'cleaver', msg: 'New turn, new dice. Cleaver cuts a die in two. Put the 4 on Cleaver.' },
    { die: 2, card: 'shield', msg: 'Now you have two 2s. The foe swings for 2: put a 2 on Shield.' },
    { die: 5, card: 'sword', msg: 'Put the 5 on Sword to win.' }
  ];
  function startTutorial(then) {
    T = D.tutorial();
    tutStep = 0; tutRolled = false; tutThen = then || null; sel = -1;
    render();
    $('foe-art').dataset.foe = '';
    renderFight();
    tutHint();
    window.scrollTo(0, 0);
  }
  function tutHint() { if (T && TUT[tutStep]) say(TUT[tutStep].msg, 'tut'); }
  function endTutorial() {
    setTutDone();
    var then = tutThen;
    T = null; tutThen = null;
    if (then) startRun(then); else toCover();
  }

  // ---- pause ----
  function pause() {
    if (!S || T || !live() || S.paused) return;
    tick();
    S.paused = true;
    save();
    if (dd.dataset.screen && dd.dataset.screen !== 'cover') { show(dd.dataset.screen); $('resume').focus(); }
  }
  function resume() {
    if (!S || !S.paused) return;
    S.paused = false;
    lastTick = Date.now();
    save();
    render();
  }

  // ---- drag a die (pointer) ----
  var drag = null, swallow = false;
  function overCard(x, y) {
    var el = document.elementFromPoint(x, y);
    var eq = el && el.closest && el.closest('.eq');
    return eq ? +eq.dataset.c : -1;
  }
  $('tray').addEventListener('pointerdown', function (e) {
    var b = e.target.closest('.die[data-d]');
    if (!b || e.button) return;
    drag = { d: +b.dataset.d, x: e.clientX, y: e.clientY, el: b, on: false, id: e.pointerId };
    try { b.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
  });
  $('tray').addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on && dx * dx + dy * dy < 64) return;
    var g = $('ghost');
    if (!drag.on) {
      drag.on = true;
      sel = drag.d;
      renderGear();
      g.innerHTML = '<span class="die">' + pips(cur().fight.dice[drag.d].v) + '</span>';
      g.hidden = false;
      drag.el.classList.add('drag');
      drag.el.classList.remove('lift');
    }
    g.style.transform = 'translate(' + (e.clientX - 26) + 'px,' + (e.clientY - 60) + 'px)';
    var c = overCard(e.clientX, e.clientY - 34);
    Array.prototype.forEach.call(document.querySelectorAll('.eq'), function (q) { q.classList.toggle('hover', +q.dataset.c === c); });
    e.preventDefault();
  });
  function endDrag(e, cancel) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    if (!d.on) return;
    swallow = true;
    setTimeout(function () { swallow = false; }, 0);
    $('ghost').hidden = true;
    var c = cancel ? -1 : overCard(e.clientX, e.clientY - 34);
    if (c >= 0) place(d.d, c);
    else { sel = -1; renderGear(); renderTray(); }
  }
  $('tray').addEventListener('pointerup', function (e) { endDrag(e, false); });
  $('tray').addEventListener('pointercancel', function (e) { endDrag(e, true); });

  // ---- taps ----
  $('tray').addEventListener('click', function (e) {
    if (swallow) { swallow = false; return; }
    var b = e.target.closest('.die[data-d]');
    if (b) tapDie(+b.dataset.d);
  });
  $('gear').addEventListener('click', function (e) {
    var b = e.target.closest('.eq');
    if (b) tapCard(+b.dataset.c);
  });
  $('end').addEventListener('click', endTurn);
  $('fmap').addEventListener('click', function (e) {
    var g = e.target.closest('.node.can');
    if (!g) return;
    var n = +g.dataset.n;
    if (n === mapSel) { enterRoom(n); return; }
    mapSel = n;
    renderMap();
  });
  $('fmap').addEventListener('keydown', function (e) {
    var g = e.target.closest && e.target.closest('.node.can');
    if (!g || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    var n = +g.dataset.n;
    if (n === mapSel) enterRoom(n);
    else { mapSel = n; renderMap(); var ng = document.querySelector('.node[data-n="' + n + '"]'); if (ng) ng.focus(); }
  });
  $('go').addEventListener('click', function () { if (mapSel >= 0) enterRoom(mapSel); });
  $('picks').addEventListener('click', function (e) {
    var b = e.target.closest('.pick');
    if (!b) return;
    pickSel = +b.dataset.i;
    dropSel = -1;
    renderPick();
  });
  $('drop-list').addEventListener('click', function (e) {
    var b = e.target.closest('[data-drop]');
    if (!b) return;
    dropSel = +b.dataset.drop;
    renderPick();
  });
  $('take').addEventListener('click', function () { if (pickSel >= 0) take(pickSel); });
  $('pass').addEventListener('click', function () { take(-1); });

  $('new').addEventListener('click', function () { startRun(D.randomCode()); });
  $('daily').addEventListener('click', function () { startRun(D.dailyCode()); });
  $('continue').addEventListener('click', function () { if (live()) { S.paused = false; lastTick = Date.now(); save(); render(); } });
  $('codeform').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = D.parseCode($('code-in').value);
    $('code-err').textContent = c ? '' : 'That is not a run code. A code looks like R-48213.';
    if (c) startRun(c.code);
  });
  $('practice').addEventListener('click', function () { $('howto').open = false; startTutorial(null); });
  $('skip').addEventListener('click', endTutorial);
  $('tut-go').addEventListener('click', endTutorial);
  $('pause').addEventListener('click', pause);
  $('resume').addEventListener('click', resume);
  $('pz-cover').addEventListener('click', toCover);
  $('share').addEventListener('click', share);
  $('paste').addEventListener('click', openPaste);
  $('paste-x').addEventListener('click', function () { $('pastebox').hidden = true; });
  $('pastebox').addEventListener('submit', function (e) { e.preventDefault(); addPasted($('paste-in').value); });
  $('again').addEventListener('click', function () { var c = S.code; S = null; startRun(c); });
  $('tocover').addEventListener('click', toCover);

  document.addEventListener('keydown', function (e) {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'p' || e.key === 'P') { if (S && S.paused) resume(); else pause(); return; }
    var s = cur();
    if (!s || s.phase !== 'fight' || (S && S.paused && !T)) return;
    if (e.key === 'Escape' && sel >= 0) { sel = -1; renderGear(); renderTray(); return; }
    if (/^[1-9]$/.test(e.key)) {
      var free = [];
      s.fight.dice.forEach(function (x, i) { if (x.on < 0) free.push(i); });
      var d = free[+e.key - 1];
      if (d != null) tapDie(d);
    }
  });

  // Hidden page, Exit, leaving: save and pause, as every game does.
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); else lastTick = Date.now(); });
  window.addEventListener('pagehide', function () { pause(); save(); });
  document.addEventListener('og:exit', function () { pause(); save(); });

  // ---- start ----
  load();
  startClock();
  if (live()) {
    render();
    if (S.phase === 'fight') turnHello(false);
  } else toCover();
  if (window.FX) FX.bind();
  // Tests: a peek at the run (no effect on play).
  window.__dice = { get: function () { return S; }, tut: function () { return T; }, step: function () { return tutStep; } };
})();
