// Pip Climb screens, part 2: showing a screen, and the cover.
(function () {
  'use strict';
  var priv = window.DiceUI, ui = priv.st;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var $ = priv.$, ARMS_HINT = priv.ARMS_HINT, D = priv.D, DS = priv.DS, Mt = priv.Mt, R = priv.R, REC = priv.REC,
      applyMeta = priv.applyMeta, clsOpen = priv.clsOpen, clsPick = priv.clsPick, clsWhy = priv.clsWhy,
      codeLabel = priv.codeLabel, cur = priv.cur, dd = priv.dd, esc = priv.esc, ic = priv.ic, live = priv.live,
      lvOpen = priv.lvOpen, lvPick = priv.lvPick, lvRead = priv.lvRead, metaRead = priv.metaRead,
      recHook = priv.recHook, save = priv.save, shortOn = priv.shortOn, toast = priv.toast, toffTag = priv.toffTag,
      tutDone = priv.tutDone, wH = priv.wH, wpOpen = priv.wpOpen, wpPick = priv.wpPick, wpWhy = priv.wpWhy;
  function closeLib() { return priv.closeLib.apply(this, arguments); }   // in a later part
  function closeStats() { return priv.closeStats.apply(this, arguments); }   // in a later part
  function fitFight() { return priv.fitFight.apply(this, arguments); }   // in a later part
  function fitSet() { return priv.fitSet.apply(this, arguments); }   // in a later part
  function kitWords() { return priv.kitWords.apply(this, arguments); }   // in a later part
  function renderEvent() { return priv.renderEvent.apply(this, arguments); }   // in a later part
  function renderFight() { return priv.renderFight.apply(this, arguments); }   // in a later part
  function renderGearSheet() { return priv.renderGearSheet.apply(this, arguments); }   // in a later part
  function renderGift() { return priv.renderGift.apply(this, arguments); }   // in a later part
  function renderLib() { return priv.renderLib.apply(this, arguments); }   // in a later part
  function renderMap() { return priv.renderMap.apply(this, arguments); }   // in a later part
  function renderOver() { return priv.renderOver.apply(this, arguments); }   // in a later part
  function renderPauseExtras() { return priv.renderPauseExtras.apply(this, arguments); }   // in a later part
  function renderPerksBtn() { return priv.renderPerksBtn.apply(this, arguments); }   // in a later part
  function renderPick() { return priv.renderPick.apply(this, arguments); }   // in a later part
  function renderRec() { return priv.renderRec.apply(this, arguments); }   // in a later part
  function renderRestart() { return priv.renderRestart.apply(this, arguments); }   // in a later part
  function renderStair() { return priv.renderStair.apply(this, arguments); }   // in a later part
  function renderStats() { return priv.renderStats.apply(this, arguments); }   // in a later part
  function startTutorial() { return priv.startTutorial.apply(this, arguments); }   // in a later part
  priv.render = render; priv.renderCover = renderCover; priv.renderHowto = renderHowto;
  priv.renderLevels = renderLevels; priv.renderStatus = renderStatus; priv.show = show; priv.startRun = startRun;
  priv.toCover = toCover;
  // ---- screens ----
  // How to play per class (v1.23.0): shared basics always; a section[data-class] shows only for
  // the class picked on the cover, or the run's class in a run. The link opens the others.
  // A new class only needs its own <section data-class="id">.
  ui.howtoAll = false; var howtoCls = '';
  function renderHowto(screen) {
    if ($('howto-arms')) $('howto-arms').hidden = !Mt.armsCheck(metaRead());   // v1.94.0 the secret Armsmaster
    var s = cur(), k = screen === 'cover' || !s ? clsPick() : ui.T ? 'warrior' : s.cls || 'warrior';
    if (k !== howtoCls) { howtoCls = k; ui.howtoAll = false; }
    var kh = $('howto-hands');   // v1.70.0 the Magician's hands (D.handRules: the numbers stay the game's)
    if (kh && !kh.firstChild) kh.innerHTML = D.handRules().map(function (r) { return '<tr><th>' + esc(r[0]) + ' ' + DiceLib.exHtml(r[2]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('');   // v1.82.0 an example in d10s
    var secs = document.querySelectorAll('#howto section[data-class]'), others = [];
    Array.prototype.forEach.call(secs, function (sec) {
      var mine = sec.dataset.class === k;
      sec.hidden = !mine && !ui.howtoAll;
      if (!mine) others.push(D.cls(sec.dataset.class));
    });
    var b = $('howto-other');
    b.hidden = !others.length;
    if (!others.length) return;
    var name = others.length === 1 ? 'the ' + others[0].name : 'the other classes';
    var locked = others.filter(function (x) { return !clsOpen(x); }).map(function (x) { return 'the ' + x.name + ' opens after ' + (x.open === 0 ? 'a ' + (x.openCls ? D.cls(x.openCls).name + ' ' : '') + 'win' : 'a level ' + x.open + ' win'); });
    b.textContent = ui.howtoAll ? 'Hide ' + name : 'Show ' + name + ' too' + (locked.length ? ' (' + locked.join('; ') + ')' : '');
    b.setAttribute('aria-expanded', String(ui.howtoAll));
  }
  // v1.153.0 keep keyboard focus where it was (review bug 7): renders rebuild buttons with innerHTML, so a focused die or card
  // is gone and focus falls to <body>. After each DOM change, a keyboard user's focus goes back to the same control (its id,
  // or the same data-* inside the same box), else the next die / the first button in that box, else the screen's heading.
  var fk = { kbd: false, last: null };
  function fkOf(a) {
    var box = a.parentElement; while (box && !box.id) box = box.parentElement;
    var data = [].filter.call(a.attributes, function (x) { return /^data-/.test(x.name); }).map(function (x) { return '[' + x.name + '="' + String(x.value).replace(/"/g, '\\"') + '"]'; }).join('');
    return { el: a, id: a.id, tag: a.tagName.toLowerCase(), data: data, box: box ? box.id : '', die: a.classList.contains('die') };
  }
  function fkSeen(e) { return !!(e && e.isConnected && e.getClientRects().length && !e.disabled && !e.closest('[hidden]')); }
  function fkBack() {
    var a = document.activeElement, k = fk.last;
    if (!fk.kbd || !k || (a && a !== document.body)) return;
    if (fkSeen(k.el)) { k.el.focus(); return; }
    var box = k.box && $(k.box), e = k.id && $(k.id);
    if (!fkSeen(e) && box && k.data) e = box.querySelector(k.tag + k.data);
    if (!fkSeen(e) && k.die) e = $('tray').querySelector('button.die') || $('end');
    if (!fkSeen(e) && box && fkSeen(box)) e = box.querySelector('button:not([disabled]), [href], [tabindex="0"]');
    if (!fkSeen(e)) { var sc = document.querySelector('.screen.on'); e = sc && sc.querySelector('h2, h3'); if (e && !e.hasAttribute('tabindex')) e.setAttribute('tabindex', '-1'); }
    if (e && e.isConnected) { e.focus(); fk.last = fkOf(e); }
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ' || /^\d$/.test(e.key) || e.key === 'Escape') fk.kbd = true; }, true);
  document.addEventListener('pointerdown', function () { fk.kbd = false; }, true);
  document.addEventListener('focusin', function (e) { if (e.target && e.target !== document.body && e.target.attributes) fk.last = fkOf(e.target); });
  if (window.MutationObserver) new MutationObserver(fkBack).observe(dd, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  function show(id) {
    if (id !== 'fight') ui.rr = null;
    if (id !== 'tree') { $('tsheet').hidden = true; $('tsh-back').hidden = true; ui.treeOpenId = null; }   // v1.34.0
    if (id !== 'map' && id !== 'fight') { $('asheet').hidden = true; $('ash-back').hidden = true; }
    if (id !== 'cover' && !(ui.S && ui.S.paused)) { $('psheet').hidden = true; $('psh-back').hidden = true; }   // v1.74.0
    dd.classList.toggle('short', shortOn());
    renderHowto(id);
    Array.prototype.forEach.call(document.querySelectorAll('.screen'), function (s) { s.classList.toggle('on', s.id === id); });
    dd.dataset.screen = id;
    dd.classList.toggle('fighting', id === 'fight');
    document.body.classList.toggle('pc-fight', id === 'fight' && !ui.T);   // v1.168.2 no page header in a fight: Exit is in Pause
    // v1.169.1 the sub-screens (Stats / Your progress, Library, Hero tree, Pip shop): the header's Exit is Back, as are Esc
    // and the phone's back (js/app.js OGBack). Back = the screen's own Back / Done. Every other screen: Exit.
    var bk = { stats: closeStats, lib: closeLib, tree: toCover, shop: toCover }[id];
    if (window.OGBack) { if (bk) OGBack.set(bk); else OGBack.clear(); }
    if (id !== 'fight') fitSet(0);
    dd.classList.toggle('over', id === 'over');
    $('status').hidden = !(id === 'map' || id === 'fight' || id === 'pick' || id === 'gearsheet' || id === 'gift' || id === 'event');
    var paused = !!(ui.S && ui.S.paused && !ui.T && id !== 'cover' && id !== 'over' && id !== 'stats' && id !== 'tree' && id !== 'shop' && id !== 'lib');   // v1.35.0: the Hero tree from the cover with a paused run
    dd.classList.toggle('paused', paused);
    $('pause-ov').hidden = !paused;
    if (paused) {
      $('pz-code').textContent = ui.S.code;
      $('pz-floor').textContent = ui.S.floor === D.DEEP ? '4 (secret)' : ui.S.floor + ' of ' + D.FLOORS;
      $('pz-time').textContent = D.mmss(ui.S.elapsed);
      renderRestart();
      $('pz-resign').hidden = !!D.cantResign(ui.S);
      $('pz-rask').hidden = true;
      renderPauseExtras();
    }
    if (id === 'fight') fitFight();
  }

  // v1.87.0 a signature box task done in this run (dice.js s.sigNew): one pop at the top, then gone. The box opens when the run ends.
  function sigPop(s) {
    if (!s || ui.T || !s.sigNew || !s.sigNew.length) return;
    var ids = s.sigNew, el = $('sigpop'); s.sigNew = null; save();
    el.innerHTML = ids.map(function (id) { var n = Mt.node(id); return '<b>Task done!</b> ' + esc(n.name) + ' (' + esc(D.cls(n.tree).name) + ' tree) opens when this run ends.'; }).join('<br>');
    clearTimeout(sigPop.t);
    sigPop.t = setTimeout(function () { el.textContent = ''; }, 4200);
  }
  // v1.153.0 a floor's boss is behind you: say the run is saved, a good place to stop (review rank 12)
  var flSeen = { code: '', floor: 0 };
  function floorCheck() {
    if (!ui.S || ui.T) return;
    if (flSeen.code === ui.S.code && ui.S.floor > flSeen.floor && ui.S.phase !== 'over') {
      var n = flSeen.floor;
      if (window.PF) PF.banner('Floor ' + n + ' cleared', 0);
      toast('Floor ' + n + ' cleared. Saved: you can stop now and carry on later.');
    }
    flSeen = { code: ui.S.code, floor: ui.S.floor };
  }
  function render() {
    var s = cur();
    floorCheck();
    sigPop(s);
    // v1.77.0: a save's Shift Step / Sudden Grove card moved to the belt (D.beltFix): say so once.
    if (s && s.beltConv && !ui.T) { delete s.beltConv; save(); toast((s.belt || []).map(function (b) { return D.card(b, s).name; }).join(' and ') + ': a belt item now. Tap it in a fight, once a fight. Its card slot is free.'); }
    renderRec();
    if (ui.libOpen && !ui.T) { renderLib(); show('lib'); return; }   // v1.80.0
    ui.libOpen = false;
    if (ui.statsOpen && !ui.T && !(ui.S && ui.S.phase === 'fight')) { renderStats(); show('stats'); return; }
    ui.statsOpen = false;
    if (!s) { renderCover(); show('cover'); return; }
    if (s.phase === 'tutdone') { show('tutdone'); $('tut-go').textContent = ui.tutThen ? 'Start my run' : 'Done'; return; }
    renderStatus(s);
    if (ui.gearOpen && s === ui.S && !D.cantMoveGear(s)) { renderGearSheet(); show('gearsheet'); return; }
    ui.gearOpen = false;
    if (s.phase === 'map') { renderMap(); show('map'); }
    else if (s.phase === 'fight') { renderFight(); show('fight'); }
    else if (s.phase === 'over') { renderOver(); show('over'); }
    else if (s.phase === 'gift') { renderGift(); show('gift'); }   // v1.63.0 Trail Gifts
    else if (s.phase === 'event') { renderEvent(); show('event'); }   // v1.47.0 event rooms
    else if (s.phase === 'stair') { renderStair(); show('event'); }   // foe dice round 2: the secret floor's stair
    else { renderPick(); show('pick'); }
  }
  function toCover() { ui.T = null; ui.sel = -1; renderCover(); show('cover'); window.scrollTo(0, 0); }

  function renderStatus(s) {
    var lbl = $('st-lbl');
    $('pause').hidden = !!ui.T;
    $('skip').hidden = !ui.T;
    $('st-short').hidden = !!ui.T;   // v1.69.0: the Short text switch by Pause
    $('st-short').setAttribute('aria-pressed', String(shortOn()));
    $('st-short').title = 'Short text: ' + (shortOn() ? 'on' : 'off');
    if (ui.T) {
      // A Daily waiting behind the practice fight keeps its tag.
      $('daily-tag').hidden = !(ui.tutThen && D.parseCode(ui.tutThen).daily);
      $('toff-tag').hidden = true;
      lbl.textContent = 'Learn to play';
      $('st-code').textContent = 'Practice';
      $('st-k').textContent = 'Turn';
      $('st-v').textContent = ui.T.fight ? ui.T.fight.turn : '';
      return;
    }
    $('daily-tag').hidden = !s.daily;
    toffTag($('toff-tag'), s);
    var room = s.path[s.floor - 1].length;
    $('st-code').textContent = codeLabel(s);
    if (s.phase === 'map') {
      lbl.textContent = 'Run';
      $('st-k').textContent = 'Floor';
      $('st-v').textContent = s.floor === D.DEEP ? '4' : s.floor + '/' + D.FLOORS;
    } else {
      lbl.textContent = 'Floor ' + s.floor + (s.floor === D.DEEP ? ' \u00b7 Secret' : '') + ' \u00b7 Room ' + room;
      $('st-k').textContent = s.phase === 'fight' ? 'Turn' : 'Floor';
      $('st-v').textContent = s.phase === 'fight' ? s.fight.turn : s.floor === D.DEEP ? '4' : s.floor + '/' + D.FLOORS;
    }
  }

  // ---- cover ----
  function renderLevels() {
    var pick = lvPick(), wv = Mt.wonOf(metaRead(), 'w', wpPick()).lv;   // v1.88.0: levels won with the picked class + weapon
    $('levels').innerHTML = D.LEVELS.map(function (l) {
      var open = lvOpen(l.n), k = l.zen ? 'z' : String(l.n), won = open && wv.hasOwnProperty(k), pts = won && l.n === D.TOP ? wv[k] : 0;
      return '<button type="button" role="radio" data-lv="' + l.n + '" aria-checked="' + (l.n === pick) + '"' + (open ? '' : ' disabled') + (won ? ' data-won="' + k + '"' : '') +
        ' aria-label="' + esc(l.name + (open ? '' : ', locked: win level ' + (l.n - 1) + ' first') + (won ? ', won' + (pts ? ' with ' + pts + ' threat points' : '') : '')) + '">' + (open ? (l.zen ? 'Zen' : l.n) : ic('lock')) +
        (won ? '<span class="won-tk" aria-hidden="true">' + ic('tick') + '</span>' : '') + (pts ? '<span class="won-thr" aria-hidden="true">' + ic('fire') + pts + '</span>' : '') + '</button>';
    }).join('');
    var l = D.lvl(pick);
    $('level-rule').innerHTML = '<b>' + (l.zen ? 'Zen' : l.n ? 'Level ' + l.n : 'Level 0: Normal') + '.</b> ' + esc(l.rule) + (l.mult && l.mult !== 1 ? ' Points \u00d7' + l.mult + '.' : '') +
      (l.n >= 2 && !l.zen ? ' <span class="muted">In all: ' + esc(D.levelSum(l.n).join(', ')) + '.</span>' : '');   // v1.25.0: the levels add up
    var tp = pick === D.TOP && Mt.threatsOpen(lvRead()) ? Mt.threatPts(metaRead().threats) : 0;
    $('new-sub').textContent = l.n ? l.name + (tp ? '+' + tp : '') + ' \u00b7 3 floors' : '3 floors \u00b7 about 20 min';
    renderThreats(pick);
  }
  // v1.29.0 foe threats: level 3 only (v1.89.0; was 5), after a level 3 win. Each row: name, what it does, rank, minus and plus.
  function renderThreats(pick) {
    var box = $('threats'), on = pick === D.TOP && Mt.threatsOpen(lvRead());
    box.hidden = !on;
    if (!on) return;
    var t = metaRead().threats, pts = Mt.threatPts(t);
    box.innerHTML = '<p class="thr-h"><b>Threats</b> <span class="code" id="thr-lbl">L' + D.TOP + '+' + pts + '</span> <span class="muted">Pips +' + (pts * Mt.THREAT_PCT) + '%</span></p>' +
      Mt.THREATS.map(function (x) {
        var r = t[x.id] || 0;
        return '<div class="thr-row' + (r ? ' on' : '') + '"><span class="thr-t"><b>' + esc(x.name) + '</b> <small>' + x.pts + (x.pts === 1 ? ' pt' : ' pts') + (x.ranks > 1 ? ' a rank' : '') + '</small><span>' + esc(x.text) + '</span></span>' +
          '<span class="thr-step"><button type="button" class="btn" data-thr="' + x.id + '" data-d="-1"' + (r ? '' : ' disabled') + ' aria-label="' + esc(x.name) + ' down">\u2212</button>' +
          '<b aria-label="' + esc(x.name) + ' rank ' + r + ' of ' + x.ranks + '">' + r + '/' + x.ranks + '</b>' +
          '<button type="button" class="btn" data-thr="' + x.id + '" data-d="1"' + (r < x.ranks ? '' : ' disabled') + ' aria-label="' + esc(x.name) + ' up">+</button></span></div>';
      }).join('') + '<p class="note">Threats make foes harder. Same code, same map, foes and dice. Your pick is kept.</p>';
  }
  // v1.88.0 won before (Mt.wonOf): a tick and the best level won ('L3'; 'Zen' when only Zen; no level when not known).
  function wonLbl(wo) { return wo.best >= 0 ? 'L' + wo.best : wo.zen ? 'Zen' : ''; }
  function wonAttr(wo) { return wo && wo.any ? ' data-won="' + (wonLbl(wo) || '?') + '"' : ''; }
  function wonWords(wo) { return !wo || !wo.any ? '' : wo.best >= 0 ? ', won at level ' + wo.best : wo.zen ? ', won at Zen' : ', won before'; }
  function wonMark(wo) { return wo && wo.any ? '<span class="won-mk" aria-hidden="true">' + ic('tick') + esc(wonLbl(wo)) + '</span>' : ''; }
  function renderClasses() {
    var pick = clsPick(), mst = metaRead();
    $('classes').innerHTML = D.CLASSES.map(function (k) {
      var open = clsOpen(k), wo = open ? Mt.wonOf(mst, 'c', k.id) : null;
      return '<button type="button" role="radio" data-cls="' + k.id + '" aria-checked="' + (k.id === pick) + '"' + (open ? '' : ' disabled') + wonAttr(wo) +
        ' aria-label="' + esc(k.name + (open ? '' : ', locked: ' + clsWhy(k) + ' first') + wonWords(wo)) + '">' + ic(open ? 'cls-' + k.id : 'lock', open ? k.id : '') + '<span>' + esc(k.name) + '</span>' + wonMark(wo) + '</button>';
    }).join('');
    var k = D.cls(pick);
    $('class-rule').innerHTML = '<b>' + esc(k.name) + (k.tag ? ', ' + esc(k.tag) : '') + '.</b> ' + esc(k.rule) +
      D.CLASSES.filter(function (x) { return !clsOpen(x); }).map(function (x) { return ' ' + esc(x.name) + ': ' + clsWhy(x) + ' to open.'; }).join('');
  }
  function renderWeapons() {
    var pick = wpPick();
    $('weapons').setAttribute('aria-label', { archer: 'Bow', mage: 'Well', guardian: 'Shield or mace', druid: 'Beast', magician: 'Subclass' }[clsPick()] || 'Starting weapon');
    var mst = metaRead();
    $('weapons').innerHTML = D.cls(clsPick()).weapons.map(function (w) {
      var open = wpOpen(w), why = wpWhy(w) + ' first', wo = open ? Mt.wonOf(mst, 'w', w.id) : null;
      if (w.secret && !open) {   // v1.94.0: a locked secret card: ? art, the hint and won n/16; a tap lists the weapons still to win
        var nw = Mt.ARMS_NEED.length - Mt.armsMissing(mst).length;
        return '<button type="button" role="radio" class="secret" data-wp="' + w.id + '" data-secret="1" aria-checked="false" aria-disabled="true" aria-label="' + esc('A secret subclass, locked. ' + ARMS_HINT + '. Won ' + nw + ' of 16. Tap to see the weapons still to win.') + '">' +
          '<span class="qmark" aria-hidden="true">?</span><span>Secret</span><small class="won-n">won ' + nw + '/16</small></button>';
      }
      return '<button type="button" role="radio" data-wp="' + w.id + '" aria-checked="' + (w.id === pick) + '"' + (open ? '' : ' disabled') + wonAttr(wo) +
        ' aria-label="' + esc(w.name + (open ? '' : ', locked: ' + why) + wonWords(wo)) + '">' + ic(open ? D.CARDS[w.id].icon : 'lock', open ? w.cls : '') + '<span>' + esc(w.name) + '</span>' + wonMark(wo) + '</button>';
    }).join('');
    var w = D.weapon(pick);
    $('weapon-rule').innerHTML = '<b>' + esc(w.name) + '.</b> ' + (wH(w.rule) || esc(w.rule)) +   // v1.137.0 Icon text
      D.cls(clsPick()).weapons.filter(function (x) { return !wpOpen(x); }).map(function (x) { return x.secret ? ' A secret subclass: ' + esc(ARMS_HINT.toLowerCase()) + '.' : ' ' + esc(x.name) + ': ' + wpWhy(x) + ' to open.'; }).join('');
  }
  var COVER_LINE = { warrior: 'Roll your dice. Put them on your gear. Beat one foe a room.', archer: 'Aim true. Keep a die for next turn.',
    mage: 'Fill your wells. Cast your spells.', guardian: 'Raise your shield. Hit back.', druid: 'Fill the Grove. Become the beast.',
    magician: 'Roll ten d10. Make two hands of five.' };
  function renderCover() {
    renderRec();
    // v1.79.0: the sketch and the line under it follow the picked class and weapon (a locked pick falls back already).
    // v1.81.0: the die shows the picked level.
    if (window.DiceArt) DiceArt.cover($('art-cover'), wpPick(), true, lvPick());
    $('cover-intro').textContent = COVER_LINE[clsPick()] || COVER_LINE.warrior;
    renderLevels();
    renderClasses();
    renderWeapons();
    renderPerksBtn();
    renderHowto('cover');
    var today = D.dailyCode(undefined, lvPick(), wpPick(), D.RULES_NOW), dt = D.codeDate(today);
    $('daily-day').textContent = D.dayLabel(dt);
    $('daily-code').textContent = today;
    var mst = metaRead(), mopen = Mt.treeOpen(lvRead());
    $('tree-sub').textContent = mst.pips + ' Pips' + (mopen ? '' : ' \u00b7 win a run to open');
    var pw = 0; D.CLASSES.forEach(function (k) { k.weapons.forEach(function (w) { if (Mt.wonOf(mst, 'w', w.id).any) pw++; }); });   // v1.154.0
    $('prog-sub').textContent = (mst.own || []).length + ' of ' + Mt.NODES.length + ' boxes \u00b7 ' + pw + ' weapons won';
    $('prog-open').hidden = !REC;
    $('shop-sub').textContent = !mopen ? 'win a run to open' : Mt.kitN(mst) ? kitWords(mst) : 'one-run items \u00b7 ' + mst.pips + ' Pips';
    var c = $('continue');
    c.hidden = !live();
    if (live()) $('continue-sub').textContent = ui.S.code + ' \u00b7 floor ' + ui.S.floor;
    $('new').classList.toggle('primary', !live());
    $('old-note').textContent = ui.oldNote;
    var mine = R.results('dice', today).filter(function (r) { return r.who === 'You'; });
    var best = mine.length ? R.sortRows(mine)[0] : null;
    var sum = window.Stats ? Stats.summary('dice') : { played: 0, won: 0, best: {} };
    var bs = sum.best && sum.best.all && sum.best.all.score;
    $('myruns').innerHTML =
      '<li><span>Today <span class="tag">Daily</span> <span class="code">' + today + '</span></span><span' + (best ? '' : ' class="muted"') + '>' +
        (best ? (best.won ? 'won' : 'floor ' + best.reached) + ' \u00b7 <b>' + D.num(best.score) + '</b>' : 'not played') + '</span></li>' +
      '<li><span>Best</span><span>' + (bs ? '<b>' + D.num(bs) + '</b>' : '<span class="muted">none yet</span>') + '</span></li>' +
      '<li><span>Runs won</span><span>' + sum.won + ' of ' + sum.played + '</span></li>' +
      '<li><span>Best level won</span><span>' + (lvRead().won >= 0 ? 'Level ' + lvRead().won : '<span class="muted">none yet</span>') + '</span></li>';
  }

  function startRun(code) {
    var c = D.parseCode(code);
    if (!c) return false;
    if (c.weapon === 'arms' && !Mt.armsCheck(metaRead())) { toast('That code is for a secret subclass you have not opened yet.'); return false; }   // v1.94.0
    if (live() && ui.S.code !== c.code && !window.confirm('Start run ' + c.code + '? Your run ' + ui.S.code + ' will be lost.')) return false;
    if (live() && ui.S.code === c.code) { ui.S.paused = false; save(); render(); return true; }
    if (!tutDone() && c.cls === 'warrior') { startTutorial(c.code); return true; }   // the practice fight is the Warrior's
    if (live()) recHook(function () { return DS.quit(REC, ui.S); });   // the run left behind counts as quit
    ui.S = D.newRun(c.code, Date.now());
    applyMeta(ui.S);   // v1.29.0: the hero tree and threats are the player's, never in the code
    ui.mapSel = 0;
    save();
    ui.lastTick = Date.now();
    render();
    window.scrollTo(0, 0);
    return true;
  }

})();
