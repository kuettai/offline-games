// Pip Knights24 screens (K6): the fight screen, battle-ui-v2 layout A (K24UI.screens.fight5). Layout + DOM + input
// + the round replay. Drawing is fight5-art.js, effects fight5-fx.js, menus fight5-menu.js. Rules are K1's:
// RPG.k24StartFight / k24PlayRound / k24Reach / k24Spells / k24UniteState / k24FinishFight. Orders are collected per
// hero (b.picks is kept current, so k24UniteState can say what a Unite cancels), then sent in one k24PlayRound;
// the screen replays the returned events. fight5-demo.js steps in ONLY when the engine returns no events.
// args: { group, boss, back: { screen, args } | name }. No group: a preview group of 3 + 3 Clasp foes.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var RPG = root.RPG, P = K24UI.fight5Plan, M = K24UI.fight5Menu, E = P && P.esc;
  // shortcut: the preview group (no group arg); built here, never in D. ids from RPG.k24Ids.foes ch1-ch3.
  var PREVIEW = [{ id: 'claspfoot', row: 'front' }, { id: 'reedrat', row: 'front' }, { id: 'claspspear', row: 'front' },
    { id: 'claspbow', row: 'back' }, { id: 'claspmage', row: 'back' }, { id: 'fogwisp', row: 'back' }];
  var REACH = { S: 'Short', M: 'Mid', L: 'Long' };
  var F = null;   // the open fight: { D, st, b, args, root, u, A, fx, vis, busy }

  function q(k) { return F.root.querySelector('[data-k="' + k + '"]'); }
  function calm() { return K24UI.calm(); }
  function wait(ms) { return new Promise(function (r) { root.setTimeout(r, calm() ? Math.min(ms, 60) : ms); }); }
  function hname(id) { return K24UI.name('heroes', id); }
  function fname(id) { return K24UI.name('foes', id); }   // K24UI.name reads D.text (K3) first
  function uname(id) { return K24UI.name('unites', id); }
  function iname(id) { var D = F.D, T = D.items[id] || (D.mats || {})[id] || (D.armor || {})[id] || (D.accs || {})[id] || (D.runes || {})[id]; return (T && T.name) || K24UI.name('items', id); }

  // ---------- start ----------
  function addFoes(b, list, boss) {
    list.forEach(function (x) {
      var Fd = K24UI.foeData(F.D, x.id), hp = (Fd.hp || 20) * (Fd.demo && boss ? 6 : 1);
      b.foes.push({ uid: ++b.uid, id: x.id, hp: hp, max: hp, row: x.row || Fd.row || 'front', st: {}, down: false });
    });
  }
  function start(D, st, args) {
    var boss = args.boss || null, B = boss && D.bosses[boss], group = args.group || (B && B.group) || null, b;
    if (group && D.groups[group]) b = RPG.k24StartFight(D, st, group, boss ? { boss: boss } : {});
    else {
      b = RPG.k24StartFight(D, st, group || 'preview', boss ? { boss: boss } : {});
      if (!b.foes.length) addFoes(b, boss ? [{ id: (B && B.foe) || boss, row: 'front' }] : PREVIEW, !!boss);   // shortcut: see PREVIEW
      if (boss) { b.boss = boss; b.canRun = false; }
    }
    if (!b.rows.heroes) b.rows.heroes = K24UI.rows(st);
    return b;
  }
  function title(args, b) {
    if (b.boss) return fname((F.D.bosses[b.boss] || {}).foe || b.boss);
    var g = args.group && F.D.groups[args.group] ? args.group : null;
    if (g) return K24UI.name('places', g.replace(/_g.*$/, '').replace(/^d_/, ''));
    return 'Fen Road ambush';
  }

  // ---------- the view model: live state, or the replay snapshot while a round plays ----------
  function snap() {
    var b = F.b, st = F.st, R = b.rows.heroes, v = { hp: {}, down: {}, fhp: {}, fdown: {}, frow: {}, rows: { front: R.front.slice(), back: R.back.slice() } };
    R.front.concat(R.back).forEach(function (h) { var H = st.heroes[h] || {}; v.hp[h] = H.hp; v.down[h] = !!H.down || H.hp <= 0; });
    b.foes.forEach(function (f) { v.fhp[f.uid] = f.hp; v.fdown[f.uid] = f.down; v.frow[f.uid] = f.row; });
    return v;
  }
  function V() { return F.vis || F.live; }
  function rows() { return F.vis ? F.vis.rows : F.u.rows; }
  function stats(h) { return F.stat[h] || (F.stat[h] = K24UI.heroStats(F.D, F.st, h)); }
  function heroRow(h) { var R = rows(); return R.front.indexOf(h) >= 0 ? 'front' : R.back.indexOf(h) >= 0 ? 'back' : null; }
  function foes() {
    var v = V();
    return F.b.foes.filter(function (f) { return !F.u.gone[f.uid]; }).map(function (f) {
      return { uid: f.uid, id: f.id, row: v.frow[f.uid], hp: v.fhp[f.uid], max: f.max, down: v.fdown[f.uid], big: !!F.b.boss && f.id === ((F.D.bosses[F.b.boss] || {}).foe || F.b.boss) };
    });
  }
  function hero(h) {
    var v = V(), S = stats(h), lv = (F.st.heroes[h] || {}).lv || 1;
    return { id: h, name: hname(h), row: heroRow(h), hp: v.hp[h], max: S.hp, down: v.down[h], reach: S.reach, lv: lv, runes: runeList(h) };
  }
  function party() { var R = rows(); return R.front.concat(R.back); }
  function liveParty() { return party().filter(function (h) { return !V().down[h]; }); }

  // runes the hero holds: K1's slots + spells + K5's rune table -> the menu rows
  function runeList(h) {
    var D = F.D, out = [], spells = RPG.k24Spells ? RPG.k24Spells(D, F.st, F.b, h) : [], lv = (F.st.heroes[h] || {}).lv || 1;
    var umax = RPG.k24RuneUses(lv), openLv = RPG.k24SpellOpen(lv), T = RPG.k24Tune || {};
    RPG.k24RuneSlots(D, F.st, h).forEach(function (s) {
      var R = s.rune && D.runes[s.rune]; if (!R) return;
      if (R.kind !== 'spell') { out.push({ id: s.rune, name: K24UI.name('runes', s.rune), kind: R.kind, text: R.text }); return; }
      var mine = spells.filter(function (x) { return x.rune === s.rune; }), open = mine.length ? mine.length : openLv;
      var left = [0, 1, 2, 3].map(function (i) { var m = mine.filter(function (x) { return x.n === i + 1; })[0]; return m ? m.left : null; });
      var max = umax.map(function (n, i) { var m = mine.filter(function (x) { return x.n === i + 1; })[0]; return m ? m.uses : n; });
      var at = R.openBy === 'seats' ? (R.open || []).map(function (n) { return n + ' seats'; }) : T.spellOpen;
      var L = P.levels(max, open, left, at);
      L.forEach(function (x, i) { var sp = (R.levels || [])[i] || {}; x.name = sp.name || 'Level ' + (i + 1); x.target = sp.target || 'foe1';
        x.words = (P.TWORDS[x.target] || x.target) + (sp.power ? ' \u00b7 ' + sp.power : sp.heal ? ' \u00b7 +' + sp.heal : sp.status ? ' \u00b7 ' + sp.status : ''); });
      out.push({ id: s.rune, name: K24UI.name('runes', s.rune), kind: 'spell', fixed: s.fixed, levels: L, line: P.pipText(L), el: R.el });
    });
    return out;
  }
  function bagItems() {
    var D = F.D, bag = F.st.bag || {}, used = {};
    Object.keys(F.u.picks).forEach(function (h) { var a = F.u.picks[h]; if (a.type === 'item') used[a.item] = (used[a.item] || 0) + 1; });
    return Object.keys(bag).filter(function (id) { return D.items[id] && D.items[id].battle && bag[id] > 0; }).map(function (id) {
      var I = D.items[id], t = I.target === 'party' ? 'the party' : I.target === 'none' ? '' : 'one friend';
      var w = I.heal ? (I.heal === 'full' ? 'full HP' : '+' + I.heal + ' HP') : I.cure ? 'cures ' + [].concat(I.cure).join(', ') : I.raise ? 'raises a fallen friend' : I.run ? 'escape the fight' : '';
      return { id: id, name: iname(id), n: bag[id] - (used[id] || 0), words: [t, w].filter(Boolean).join(' \u00b7 '), target: I.target, raise: !!I.raise };
    });
  }
  function unites(h) {
    var D = F.D;
    F.b.picks = F.u.picks;
    return Object.keys(D.unites || {}).filter(function (id) { return (D.unites[id].heroes || []).indexOf(h) >= 0; }).map(function (id) {
      var U = D.unites[id], s = RPG.k24UniteState(D, F.st, F.b, id, h);
      return { id: id, name: uname(id), with: U.heroes.filter(function (x) { return x !== h; }).map(hname).join(' + '), state: s, reach: U.reach };
    }).filter(function (x) { return x.state.why !== 'not lit' || F.u.showAll; });
  }
  function reachOf(uniteReach) { var m = /^([SML])1$/.exec(uniteReach || ''); return m ? m[1] : uniteReach === 'any1' ? 'L' : null; }

  // ---------- picking ----------
  function fresh() {
    var R = F.b.rows.heroes;
    F.live = snap(); F.vis = null; F.stat = {};
    F.u = { picks: {}, rows: { front: R.front.slice(), back: R.back.slice() }, gone: F.u ? F.u.gone : {}, log: F.u ? F.u.log : '' };
    F.b.foes.forEach(function (f) { if (f.down) F.u.gone[f.uid] = true; });
    next();
  }
  function next() {
    var u = F.u; u.menu = null; u.need = null; u.spell = null; u.item = null; u.unite = null; u.msg = null;
    u.act = liveParty().filter(function (h) { return !u.picks[h]; })[0] || null;
  }
  function pick(a) {
    var u = F.u, h = u.act;
    Object.keys(u.picks).forEach(function (x) { var p = u.picks[x]; if (p.member === h || (x === h && p.type === 'unite')) clearUnite(p.unite); });
    u.picks[h] = a;
    if (a.type === 'unite') F.D.unites[a.unite].heroes.forEach(function (m) { if (m !== h) u.picks[m] = { type: 'unite', unite: a.unite, member: h }; });
    F.b.picks = u.picks;
    next(); render();
  }
  function clearUnite(id) { var u = F.u; Object.keys(u.picks).forEach(function (x) { if (u.picks[x].unite === id) delete u.picks[x]; }); }
  function legal(h) {
    var need = F.u.need, R = need === 'unite' ? reachOf(F.D.unites[F.u.unite].reach) : stats(h).reach;
    return P.targets(RPG, R, heroRow(h), foes());
  }
  function orders() {
    var u = F.u;
    return Object.keys(u.picks).filter(function (h) { return !u.picks[h].member; }).map(function (h) {
      var a = {}, p = u.picks[h]; Object.keys(p).forEach(function (k) { if (k !== 'words') a[k] = p[k]; });
      return { hero: h, act: a };
    });
  }
  function rowFull(row) { var T = RPG.k24Tune, cap = row === 'front' ? T.frontSize : T.partySize - T.frontSize; return rows()[row].length >= cap; }
  function doShift(h, w) {
    var R = F.u.rows, from = heroRow(h), to = from === 'front' ? 'back' : 'front';
    if (w) { R[from][R[from].indexOf(h)] = w; R[to][R[to].indexOf(w)] = h; } else { R[from].splice(R[from].indexOf(h), 1); R[to].push(h); }
    pick({ type: 'shift', withHero: w || undefined, words: 'Shift' });
  }

  function onClick(e) {
    if (!F || F.busy) return;
    var el = e.target.closest('button'); if (!el) return;
    var d = el.dataset, u = F.u, h = u.act;
    if (d.end != null) return leave();
    if (d.go != null) return play();
    if (d.clear != null) { u.picks = {}; F.b.picks = {}; u.rows = { front: F.b.rows.heroes.front.slice(), back: F.b.rows.heroes.back.slice() }; next(); u.log = 'Cleared. Shifts are undone too.'; return render(); }
    if (d.back != null) { u.menu = null; u.need = null; u.unite = null; return render(); }
    if (d.uback != null) { u.unite = null; return render(); }
    if (d.cmd) {
      u.need = null; u.menu = null; u.msg = null; u.unite = null;
      if (d.cmd === 'attack') u.need = 'foe';
      else if (d.cmd === 'run') return pick({ type: 'run' });
      else u.menu = d.cmd;
      return render();
    }
    if (d.foe) {
      var uid = +d.foe, f = F.b.foes.filter(function (x) { return x.uid === uid; })[0];
      if (u.need === 'foe') return pick({ type: 'attack', target: uid });
      if (u.need === 'unite') return pick({ type: 'unite', unite: u.unite, target: uid });
      if (u.need === 'foe1' || u.need === 'foeRow') return pick({ type: 'rune', rune: u.spell.rune, spellLv: u.spell.lv, target: uid, words: u.spell.name });
      return;
    }
    if (d.frow && u.need === 'foeRow') { var any = foes().filter(function (x) { return x.row === d.frow && !x.down; })[0]; if (any) return pick({ type: 'rune', rune: u.spell.rune, spellLv: u.spell.lv, target: any.uid, words: u.spell.name }); }
    if (d.rune) {
      var R = runeList(h).filter(function (x) { return x.id === d.rune; })[0], L = R.levels[+d.lv - 1], need = P.need(L.target);
      u.spell = { rune: R.id, lv: +d.lv, name: L.name, target: L.target }; u.menu = null;
      if (!need) return pick({ type: 'rune', rune: R.id, spellLv: +d.lv, words: L.name });
      u.need = need; return render();
    }
    if (d.item) {
      var I = bagItems().filter(function (x) { return x.id === d.item; })[0]; u.menu = null;
      if (I.target !== 'hero') return pick({ type: 'item', item: I.id, words: I.name });
      u.item = I; u.need = 'ally1'; return render();
    }
    if (d.def === 'hold') return pick({ type: 'defend' });
    if (d.def === 'shift') {
      var to = heroRow(h) === 'front' ? 'back' : 'front';
      if (rowFull(to)) { u.menu = null; u.need = 'trade'; u.tradeRow = to; return render(); }
      return doShift(h);
    }
    if (d.unite) { u.unite = d.unite; return render(); }
    if (d.cast) {
      var Ux = F.D.unites[d.cast], r1 = reachOf(Ux.reach); u.menu = null;
      if (r1) { u.unite = d.cast; u.need = 'unite'; return render(); }
      return pick({ type: 'unite', unite: d.cast });
    }
    if (d.hrow && u.need === 'allyRow') { var who = rows()[d.hrow].filter(function (x) { return !V().down[x]; })[0]; if (who) return pick({ type: 'rune', rune: u.spell.rune, spellLv: u.spell.lv, target: who, words: u.spell.name }); }
    if (d.hero) {
      var t = d.hero, tdown = V().down[t];
      if (u.need === 'ally1') {
        if (u.item) { if (tdown !== u.item.raise) return; return pick({ type: 'item', item: u.item.id, target: t, words: u.item.name }); }
        if (tdown) return; return pick({ type: 'rune', rune: u.spell.rune, spellLv: u.spell.lv, target: t, words: u.spell.name });
      }
      if (u.need === 'allyRow') return pick({ type: 'rune', rune: u.spell.rune, spellLv: u.spell.lv, target: t, words: u.spell.name });
      if (u.need === 'trade') { if (tdown || heroRow(t) !== u.tradeRow || t === h) return; return doShift(h, t); }
      if (!tdown && !u.need) {
        var p = u.picks[t]; if (p) { if (p.type === 'unite') clearUnite(p.unite); else delete u.picks[t]; }
        next(); u.act = t; return render();
      }
    }
  }

  // ---------- render ----------
  function mount(host) {
    var r = K24UI.h('div', { class: 'f5' + (calm() ? ' f5-calm' : '') });
    r.innerHTML = '<header class="f5-top"><div><h1 data-k="title" data-focus></h1><small data-k="sub"></small></div><span class="f5-pill" data-k="round"></span></header>' +
      '<div class="f5-stage" data-k="stage"><canvas class="f5-cv" aria-hidden="true"></canvas><div data-k="over"></div></div>' +
      '<div class="f5-line" aria-hidden="true"><i></i>Foes above \u00b7 your rows below<i></i></div>' +
      '<div class="f5-field" data-k="field"><div data-k="hbands"></div></div>' +
      '<p class="f5-prompt" data-k="prompt" aria-live="polite"></p><div data-k="cmds"></div><div class="f5-go" data-k="go"></div>' +
      '<p class="f5-log" data-k="log" aria-live="polite"></p><canvas class="f5-fx" data-k="fx" aria-hidden="true"></canvas><div data-k="banner"></div><div data-k="end"></div>';
    host.appendChild(r);
    return r;
  }
  function geo() { return P.stage(q('stage').clientWidth || 370, foes().some(function (f) { return f.big; })); }
  function overStage(G) {
    var u = F.u, h = u.act, list = foes(), rowPick = u.need === 'foeRow', lg = (u.need === 'foe' || u.need === 'unite') && h ? legal(h) : null;
    var homes = P.foeHomes(G, list.filter(function (f) { return !f.down || !F.u.gone[f.uid]; })), out = '';
    F.dim = {};
    if (lg && lg.why.back) list.forEach(function (f) { if (f.row === 'back') F.dim[f.uid] = 1; });
    ['back', 'front'].forEach(function (r) {
      var top = r === 'back' ? 0 : G.mid, ht = r === 'back' ? G.mid : G.H - G.mid, any = list.some(function (f) { return f.row === r && !f.down; });
      var tag = '<span class="f5-tag">' + (r === 'back' ? 'Back row' : 'Front row') + '</span>', why = '';
      if (lg && lg.why[r]) why = '<span class="f5-why" style="top:' + (r === 'back' ? G.lab + 4 : 4) + 'px">' + E(lg.why[r]) + '</span>';
      else if (lg && r === 'back' && stats(h).reach === 'L' && u.need === 'foe') why = '<span class="f5-why ok" style="top:' + (G.lab + 4) + 'px">Long: any row</span>';
      out += rowPick && any ? '<button class="f5-band ' + r + ' rowtgt" data-frow="' + r + '" type="button" style="top:' + top + 'px;height:' + ht + 'px" aria-label="' + r + ' foe row">' + tag + '</button>'
        : '<div class="f5-band ' + r + '" style="top:' + top + 'px;height:' + ht + 'px">' + tag + why + '</div>';
    });
    list.forEach(function (f) {
      var p = homes[f.uid]; if (!p) return;
      var bx = P.foeBox(G, p, f.row), ok = lg ? !!lg.ok[f.uid] : (u.need === 'foe1' || rowPick) ? !f.down : false;
      var cls = 'f5-foe ' + f.row + ' lab-' + bx.label + (f.down ? ' down' : '') + (ok ? ' tgt' : '') + ((lg || u.need === 'foe1') && !ok && !f.down ? ' no' : '');
      out += '<button class="' + cls + '" data-foe="' + f.uid + '" type="button"' + (ok ? '' : ' disabled') + ' style="left:' + bx.left + 'px;top:' + bx.top + 'px;width:' + bx.width + 'px;height:' + bx.height + 'px"' +
        ' aria-label="' + E(fname(f.id) + ', ' + f.row + ' row, ' + f.hp + ' of ' + f.max + ' HP' + (ok ? '' : lg ? ', out of reach' : '')) + '">' +
        '<span class="f5-fl"><b>' + E(fname(f.id)) + '</b><span class="f5-bar"><i style="width:' + Math.round(100 * Math.max(0, f.hp) / f.max) + '%"></i></span></span></button>';
    });
    return out;
  }
  function pipsHtml(H) {
    var R = H.runes.filter(function (x) { return x.kind === 'spell'; })[0];
    if (!R) return '<span class="f5-pips none" aria-label="No spell rune"></span>';
    return '<span class="f5-pips" aria-label="' + E(R.name + ' ' + R.line) + '">' + R.levels.map(function (x) {
      if (!x.open) return '<em></em>'; var t = ''; for (var k = 0; k < x.max; k++) t += '<u class="' + (k < x.left ? 'on' : '') + '"></u>'; return '<span>' + t + '</span>';
    }).join('') + '</span>';
  }
  function badge(H) {
    if (H.down) return '<span class="f5-badge dn">Down</span>';
    var p = F.u.picks[H.id]; if (!p || F.vis) return '';
    var w = p.member ? 'Unite' : P.badge(p, { spell: p.words, item: p.words });
    return '<span class="f5-badge' + (p.type === 'defend' || p.type === 'shift' ? ' def' : '') + '">' + E(w) + '</span>';
  }
  function field() {
    var fd = q('field'), u = F.u, G = P.field(fd.clientWidth || 370, rows()), rt = u.need === 'allyRow';
    fd.style.height = G.H + 'px'; fd.style.setProperty('--line', Math.round(G.line) + 'px');
    q('hbands').innerHTML = ['front', 'back'].map(function (r) {
      var top = r === 'front' ? 0 : G.line, ht = r === 'front' ? G.line : G.H - G.line, tag = rt ? 'button type="button"' : 'div';
      return '<' + tag + ' class="f5-hband ' + r + (rt ? ' rowtgt' : '') + '" data-hrow="' + r + '" style="top:' + Math.round(top) + 'px;height:' + Math.round(ht) + 'px"' + (rt ? ' aria-label="Your ' + r + ' row"' : '') +
        '><span class="f5-hrt">' + (r === 'front' ? 'Front' : 'Back') + '</span></' + (rt ? 'button' : 'div') + '>';
    }).join('');
    var seen = {};
    party().forEach(function (id) {
      var H = hero(id), p = G.at[id], el = fd.querySelector('[data-hero="' + id + '"]'); seen[id] = 1;
      if (!el) {
        el = K24UI.h('button', { type: 'button', 'data-hero': id });
        el.innerHTML = '<span class="f5-fig">' + K24UI.fight5Art.heroSvg(id, H.reach) + '<span class="f5-bdg"></span></span><span class="f5-strip"></span>';
        fd.appendChild(el);
      }
      var tg = (u.need === 'ally1' && (u.item ? H.down === u.item.raise : !H.down)) || u.need === 'allyRow' || (u.need === 'trade' && H.row === u.tradeRow && !H.down && id !== u.act);
      var keep = (el.classList.contains('lift') ? ' lift' : '') + (el.classList.contains('hurt') ? ' hurt' : '');
      el.className = 'f5-hero ' + H.row + ' strip-' + p.strip + (id === u.act && !F.vis ? ' act' : '') + (H.down ? ' down' : '') +
        (tg ? ' tgt' : (u.need === 'ally1' || u.need === 'trade') ? ' no' : '') + keep;
      el.style.left = Math.round(p.x - p.w / 2) + 'px'; el.style.top = Math.round(p.top) + 'px'; el.style.width = Math.round(p.w) + 'px';
      el.style.zIndex = H.row === 'back' ? 3 : 2;
      var fig = el.querySelector('.f5-fig'); fig.style.width = Math.round(p.fw) + 'px'; fig.style.height = Math.round(p.fh) + 'px';
      el.querySelector('.f5-bdg').innerHTML = badge(H);
      var low = H.hp <= H.max * 0.3;
      el.querySelector('.f5-strip').innerHTML = '<span class="f5-nm"><b>' + E(H.name) + '</b><span class="f5-rg ' + H.reach + '"><u>' + H.reach + '</u></span><em>' + Math.max(0, H.hp) + '</em></span>' +
        '<span class="f5-bar' + (low ? ' low' : '') + '"><i style="width:' + Math.round(100 * Math.max(0, H.hp) / H.max) + '%"></i></span>' + pipsHtml(H);
      el.setAttribute('aria-label', H.name + ', ' + H.row + ' row, ' + (REACH[H.reach] || H.reach) + ' reach, ' + Math.max(0, H.hp) + ' of ' + H.max + ' HP' + (H.down ? ', down' : ''));
    });
    Array.prototype.forEach.call(fd.querySelectorAll('[data-hero]'), function (el) { if (!seen[el.getAttribute('data-hero')]) el.parentNode.removeChild(el); });
  }
  function prompt() {
    var u = F.u, h = u.act, nm = h ? '<b>' + E(hname(h)) + '</b>' : '';
    if (F.busy) return 'The round plays out\u2026';
    if (F.b.over) return '';
    if (u.need === 'foe') return nm + ' \u00b7 Attack \u00b7 tap a lit foe. ' + E(REACH[stats(h).reach] || '') + ' reach.';
    if (u.need === 'unite') return nm + ' \u00b7 ' + E(uname(u.unite)) + ' \u00b7 tap a lit foe.';
    if (u.need === 'foe1') return nm + ' \u00b7 ' + E(u.spell.name) + ' \u00b7 tap any foe. Spells reach every row.';
    if (u.need === 'foeRow') return nm + ' \u00b7 ' + E(u.spell.name) + ' \u00b7 tap a foe row.';
    if (u.need === 'ally1') return nm + ' \u00b7 ' + E(u.item ? u.item.name : u.spell.name) + ' \u00b7 tap a friend.';
    if (u.need === 'allyRow') return nm + ' \u00b7 ' + E(u.spell.name) + ' \u00b7 tap one of your rows.';
    if (u.need === 'trade') return nm + ' \u00b7 the ' + u.tradeRow + ' row is full. Tap who trades places.';
    if (u.msg) return u.msg;
    if (h) return nm + ' \u00b7 ' + heroRow(h) + ' row \u00b7 ' + E(REACH[stats(h).reach] || '') + ' reach';
    return 'All set. Press <b>GO</b>.';
  }
  function cmds() {
    var u = F.u, h = u.act; if (!h || F.b.over || F.busy) return '';
    var H = hero(h);
    if (u.menu === 'runes') return M.runes(H.name, H.lv, H.runes, u.spell);
    if (u.menu === 'items') return M.items(bagItems());
    if (u.menu === 'defend') { var to = H.row === 'front' ? 'back' : 'front'; return M.defend(H.row, rowFull(to)); }
    if (u.menu === 'unite') { var L = unites(h), sel = L.filter(function (x) { return x.id === u.unite; })[0]; return M.unite(L, u.unite, sel ? P.uniteTip(sel.state, hname, u.picks) : ''); }
    var lg = P.targets(RPG, H.reach, H.row, foes()), atkWhy = lg.any ? REACH[H.reach] : (lg.why.front || lg.why.back || 'no target');
    var left = 0; H.runes.forEach(function (R) { (R.levels || []).forEach(function (x) { left += x.left; }); });
    var items = bagItems().reduce(function (a, x) { return a + x.n; }, 0), U = unites(h), ul = P.uniteLine(U.map(function (x) { return x.state; }));
    function c(k, label, sub, dis, on) { return '<button class="f5-cmd' + (on ? ' on' : '') + '" data-cmd="' + k + '" type="button"' + (dis ? ' disabled' : '') + '>' + label + '<small>' + E(sub) + '</small></button>'; }
    return '<div class="f5-cmds" role="group" aria-label="Commands">' + c('attack', 'Attack', atkWhy, !lg.any, u.need === 'foe') + c('runes', 'Runes', H.runes.length ? left + ' left' : 'none', !H.runes.length) +
      c('items', 'Items', String(items), !items) + c('defend', 'Defend', 'or Shift') + c('run', 'Run', F.b.canRun === false ? 'no' : '\u00a0', F.b.canRun === false) +
      c('unite', 'Unite', ul, !U.length) + '</div>';
  }
  function render() {
    if (!F) return;
    var b = F.b;
    q('title').textContent = F.title;
    q('sub').textContent = (b.preview ? 'Preview round \u00b7 ' : '') + K24UI.chapterNo(F.st.ch) + ' \u00b7 ' + F.b.foes.length + ' foes';
    q('round').textContent = 'Round ' + b.round;
    var G = geo(); F.G = G;
    q('over').innerHTML = overStage(G);
    field();
    q('prompt').innerHTML = prompt();
    q('cmds').innerHTML = cmds();
    var ready = liveParty().every(function (h) { return F.u.picks[h]; });
    q('go').innerHTML = b.over || F.busy ? '' : '<button class="f5-cmd" data-clear type="button">Clear</button><button class="f5-cmd f5-gobtn" data-go type="button"' + (ready ? '' : ' disabled') + '>GO</button>';
    q('log').textContent = F.u.log || (b.round === 1 ? 'Short weapons need the front row. The back row takes \u00bd from Short hits.' : '');
    sizeFx(); F.fx.kick();
  }
  function sizeFx() { F.fx.size(F.root.clientWidth, F.root.scrollHeight); }

  // ---------- the foe stage, drawn each frame by the fx loop ----------
  function follow(x, t, dt) { if (calm()) return t; var v = x + (t - x) * (1 - Math.exp(-dt / 0.18)); return Math.abs(v - t) < 0.05 ? t : v; }
  function drawStage(dt, T) {
    if (!F) return false;
    var cv = q('stage').querySelector('canvas'), G = F.G || geo(), Art = K24UI.fight5Art, moving = false, still = calm();
    if (cv._w !== G.W || cv._h !== G.H) { cv._dpr = Art.fit(cv, G.W, G.H); cv._w = G.W; cv._h = G.H; }
    var g = cv.getContext('2d'); g.setTransform(cv._dpr, 0, 0, cv._dpr, 0, 0);
    Art.backdrop(g, G, still ? 0 : T);
    var list = foes(), homes = P.foeHomes(G, list);
    list.sort(function (a, c) { return (a.row === 'back' ? 0 : 1) - (c.row === 'back' ? 0 : 1); }).forEach(function (f) {
      var h = homes[f.uid], a = F.A[f.uid] || (F.A[f.uid] = { x: h.x, y: h.y, s: h.s, flash: 0, dx: 0, ly: 0, alpha: 1 });
      a.x = follow(a.x, h.x, dt); a.y = follow(a.y, h.y, dt); a.s = follow(a.s, h.s, dt);
      if (Math.abs(a.x - h.x) + Math.abs(a.y - h.y) > 0.3) moving = true;
      a.flash = Math.max(0, a.flash - dt * 3); a.dx = still ? 0 : a.dx * Math.pow(0.0005, dt); if (Math.abs(a.dx) < 0.2) a.dx = 0;
      a.ly = still ? 0 : a.ly * Math.pow(0.002, dt); if (Math.abs(a.ly) < 0.3) a.ly = 0;
      var aim = f.down ? 0 : 1; a.alpha = still ? aim : a.alpha + (aim - a.alpha) * Math.min(1, dt * 4);
      a.dim = F.dim && F.dim[f.uid] ? 0.45 : 1; a.T = T;
      if (a.flash > 0 || a.dx || a.ly || Math.abs(a.alpha - aim) > 0.01) moving = true;
      if (a.alpha > 0.02) Art.foe(g, Art.kind(f.id, f.big), a.x, a.y, a.s, a);
    });
    if (!still && list.some(function (f) { return /hexer|wisp/.test(Art.kind(f.id)); }) && !F.b.over) moving = true;
    F.lifted = F.lifted || [];
    return moving;
  }

  // ---------- the round replay ----------
  function at(ref) {
    var rb = F.root.getBoundingClientRect();
    if (typeof ref === 'number') {
      var sr = q('stage').getBoundingClientRect(), a = F.A[ref] || { x: 0, y: 0, s: 1 };
      return { x: sr.left - rb.left + 2 + a.x, y: sr.top - rb.top + 2 + a.y - 46 * a.s };
    }
    var c = F.root.querySelector('[data-hero="' + ref + '"] .f5-fig'); if (!c) return { x: 0, y: 0 };
    var r = c.getBoundingClientRect(); return { x: r.left - rb.left + r.width / 2, y: r.top - rb.top + r.height * 0.42 };
  }
  function heroEl(id) { return F.root.querySelector('[data-hero="' + id + '"]'); }
  function hurt(id) { var el = heroEl(id); if (el) { el.classList.remove('hurt'); void el.offsetWidth; el.classList.add('hurt'); } }
  function num(ref, text, col, size) { var p = at(ref); F.fx.push('num', p.x, p.y - 8, 0.9, { text: text, col: col, size: size || 19 }); }
  function nameOf(ref) { return typeof ref === 'number' ? fname((F.b.foes.filter(function (f) { return f.uid === ref; })[0] || {}).id) : hname(ref); }
  function impact(ref, d, crit) {
    var p = at(ref), C = K24UI.fight5Art.C;
    F.fx.push('spark', p.x, p.y, 0.4, { col: C.red });
    num(ref, (crit ? 'Crit ' : '') + '-' + d, C.red, crit ? 22 : 19);
    if (typeof ref === 'number') { var a = F.A[ref]; if (a) { a.flash = 1; a.dx = 7; } F.vis.fhp[ref] = Math.max(0, F.vis.fhp[ref] - d); }
    else { F.vis.hp[ref] = Math.max(0, F.vis.hp[ref] - d); hurt(ref); }
    F.fx.shake(2, 0.12);
  }
  function lift(ref) { if (typeof ref === 'number') { var a = F.A[ref]; if (a) { a.ly = 10; a.flash = 0.4; } } else { var el = heroEl(ref); if (el) { el.classList.add('lift'); root.setTimeout(function () { el.classList.remove('lift'); }, calm() ? 0 : 420); } } }
  function banner(text, us) {
    F.u.banner = text;
    var top = us ? q('field').offsetTop + P.field(q('field').clientWidth, rows()).line : q('stage').offsetTop + (F.G ? F.G.mid : 60);
    q('banner').innerHTML = text ? '<div class="f5-banner' + (us ? ' us' : '') + '" style="top:' + Math.round(top) + 'px" role="status">' + E(text) + '</div>' : '';
    if (text && F.onBanner) { var cb = F.onBanner; F.onBanner = null; cb(); }
  }
  async function show(e) {
    var C = K24UI.fight5Art.C, t = e.t, foeAct = (t === 'hit' || t === 'miss') && e.move != null;
    if (t === 'hit' || t === 'miss') {
      var from = foeAct ? e.foe : e.hero, to = foeAct ? e.hero : e.foe;
      lift(from); F.fx.kick(); await wait(180);
      var a = at(from), b = at(to);
      if (!foeAct && stats(e.hero).reach === 'L') { F.fx.push('arrow', a.x, a.y, 0.5, { tx: b.x, ty: b.y }); await wait(380); }
      else { F.fx.push('slash', b.x, b.y, 0.35, { r: 22, a0: foeAct ? 0.6 : -2.4 }); await wait(140); }
      if (t === 'miss') { num(to, 'Miss', C.soft, 17); render(); await wait(320); return nameOf(from) + (e.move ? ' (' + e.move + ')' : '') + ' misses ' + nameOf(to) + '.'; }
      impact(to, e.dmg, e.crit); render(); await wait(380);
      return nameOf(from) + (e.move ? ' \u00b7 ' + e.move : '') + ' hits ' + nameOf(to) + ' for ' + e.dmg + (e.counter ? ' (counter)' : '') + '.';
    }
    if (t === 'spell' || t === 'unite') {
      var who = t === 'unite' ? e.heroes : [e.hero], R = F.D.runes[e.rune] || {}, el = R.el;
      if (e.slip) return E(e.why || '') + ' \u00b7 the Unite slips.';
      who.forEach(lift); await wait(200);
      if (t === 'unite') who.forEach(function (h) { var p = at(h); F.fx.push('ring', p.x, p.y, 0.6, { col: C.gold, r: 30 }); });
      (e.hits || []).forEach(function (x, j) { var p = at(x.foe); F.fx.push(t === 'unite' ? 'slash' : K24UI.fight5Fx.spellKind(el), p.x, p.y, 0.7, { delay: j * 0.06, col: K24UI.fight5Fx.EL_COL[el], r: 26 }); });
      if (!(e.hits || []).length) { var pc = at(e.hero); F.fx.push('ring', pc.x, pc.y, 0.6, { col: K24UI.fight5Fx.EL_COL[el] || C.pine, r: 28 }); }
      await wait(420);
      (e.hits || []).forEach(function (x) { impact(x.foe, x.dmg); });
      render(); await wait(420);
      return t === 'unite' ? uname(e.id) + '! ' + who.map(hname).join(' + ') + ' strike together.' : hname(e.hero) + ': ' + (e.name || 'Rune') + '.';
    }
    if (t === 'heal') { var p = at(e.hero); F.fx.push('glow', p.x, p.y, 0.8, {}); num(e.hero, '+' + e.n, C.moss, 18); F.vis.hp[e.hero] = (F.vis.hp[e.hero] || 0) + e.n; render(); await wait(380); return hname(e.hero) + ' +' + e.n + ' HP.'; }
    if (t === 'dot') { var ref = e.foe != null ? e.foe : e.hero; num(ref, '-' + e.dmg, C.redD, 16); if (e.foe != null) F.vis.fhp[ref] -= e.dmg; else F.vis.hp[ref] -= e.dmg; render(); await wait(300); return nameOf(ref) + ' takes ' + e.dmg + ' (' + e.st + ').'; }
    if (t === 'ko') { F.vis.fdown[e.foe] = true; var pk = at(e.foe); F.fx.push('dust', pk.x, pk.y + 30, 0.6, {}); render(); await wait(450); F.u.gone[e.foe] = true; render(); return nameOf(e.foe) + ' falls.'; }
    if (t === 'freed') { F.vis.fdown[e.foe] = true; render(); await wait(300); F.u.gone[e.foe] = true; return nameOf(e.foe) + ' is freed from the Clasp.'; }
    if (t === 'down') { F.vis.down[e.hero] = true; render(); await wait(350); return hname(e.hero) + ' is down.'; }
    if (t === 'raise') { F.vis.down[e.hero] = false; render(); return hname(e.hero) + ' is back up.'; }
    if (t === 'stepup') {
      if (e.side === 'foe') e.ids.forEach(function (uid) { F.vis.frow[uid] = 'front'; });
      else { var all = F.vis.rows.front.concat(F.vis.rows.back); F.vis.rows = { front: e.ids.slice(), back: all.filter(function (h) { return e.ids.indexOf(h) < 0; }) }; }
      render(); banner(e.side === 'foe' ? 'Their back row steps up!' : e.ids.map(hname).join(' and ') + ' step up!', e.side !== 'foe');
      F.fx.kick(); await wait(1100); banner(null); await wait(200);
      return e.side === 'foe' ? 'Their back row steps up.' : 'Your back row steps up.';
    }
    if (t === 'shift') {
      if (e.foe != null) { F.vis.frow[e.foe] = e.row; render(); await wait(300); return nameOf(e.foe) + ' steps to the front.'; }
      var Rv = F.vis.rows, fr = e.row === 'front' ? 'back' : 'front';
      if (e.with) { Rv[fr][Rv[fr].indexOf(e.hero)] = e.with; Rv[e.row][Rv[e.row].indexOf(e.with)] = e.hero; }
      else if (Rv[fr].indexOf(e.hero) >= 0) { Rv[fr].splice(Rv[fr].indexOf(e.hero), 1); Rv[e.row].push(e.hero); }
      render(); await wait(calm() ? 0 : 520);
      return hname(e.hero) + (e.with ? ' and ' + hname(e.with) + ' trade places.' : ' shifts to the ' + e.row + ' row.');
    }
    var W = {
      defend: function () { return hname(e.hero) + ' defends.'; }, cover: function () { return hname(e.hero) + ' covers ' + hname(e.of) + '.'; },
      rune: function () { return hname(e.hero) + "'s rune: " + e.what + '.'; }, status: function () { return nameOf(e.foe != null ? e.foe : e.hero) + ': ' + e.st + '.'; },
      item: function () { return hname(e.hero) + ' uses ' + iname(e.item) + '.'; }, noitem: function () { return 'No ' + e.item + ' left.'; },
      noreach: function () { return hname(e.hero) + ': ' + e.why + '.'; }, noshift: function () { return hname(e.hero) + ' cannot shift: ' + e.why + '.'; },
      fizzle: function () { return hname(e.hero) + "'s rune fizzles."; }, wait: function () { return nameOf(e.foe) + ' waits.'; },
      skip: function () { return nameOf(e.foe != null ? e.foe : e.hero) + ' cannot act.'; }, norun: function () { return 'No running from this fight.'; },
      run: function () { return e.ok ? 'The party gets away!' : hname(e.hero) + ' could not get away.'; }, win: function () { return 'The foes break!'; }, lose: function () { return 'The party falls.'; }
    };
    return W[t] ? W[t]() : '';
  }
  async function play() {
    var u = F.u;
    F.busy = true; render();
    var before = snap(), ord = orders();
    F.b.picks = u.picks;
    var ev = RPG.k24PlayRound(F.D, F.st, F.b, ord);
    if (K24UI.fight5Demo.needed(ev)) { Object.keys(before.hp).forEach(function (h) { F.st.heroes[h].hp = before.hp[h]; }); ev = K24UI.fight5Demo.round(F.D, F.st, F.b, ord); }   // shortcut: stub engine only
    F.vis = before; F.vis.rows = { front: u.rows.front.slice(), back: u.rows.back.slice() };
    var lines = [];
    for (var i = 0; i < ev.length && F; i++) {
      var line = await show(ev[i]);
      if (!F) return;
      if (line) { lines.push(line); u.log = lines.slice(-2).join(' '); q('log').textContent = u.log; }
    }
    if (!F) return;
    F.busy = false; K24UI.say(lines.slice(-3).join(' '));
    var log = lines.slice(-2).join(' ');
    fresh(); F.u.log = log;
    if (F.b.over) finish(); else render();
    if (F.onRound) { var cb = F.onRound; F.onRound = null; cb(ev); }
  }
  function finish() {
    var b = F.b, over = b.over, w = null;
    if (over === 'win') { w = b.preview ? K24UI.fight5Demo.rewards(F.D, b) : RPG.k24FinishFight(F.D, F.st, b); K24UI.save(); }
    F.result = { over: over, gold: w ? w.gold : 0, exp: w ? w.exp : 0, items: w ? w.items : [] };
    render();
    var T = { win: 'Victory!', lose: 'The party falls', run: 'Got away' }[over] || over, lines = '';
    if (w) {
      var drops = {}; (w.items || []).forEach(function (id) { drops[id] = (drops[id] || 0) + 1; });
      lines = '<ul class="f5-spoils"><li><b>' + w.gold + '</b> gold</li><li><b>' + w.exp + '</b> EXP each</li>' +
        Object.keys(drops).map(function (id) { return '<li>' + E(iname(id)) + (drops[id] > 1 ? ' x' + drops[id] : '') + '</li>'; }).join('') + '</ul>' +
        ((w.ups || []).length ? '<p>' + w.ups.map(function (x) { return E(hname(x.hero)) + ' Lv ' + x.to; }).join(' \u00b7 ') + '</p>' : '');
    } else lines = '<p>' + (over === 'lose' ? 'Back to the last Inn. Nothing is lost.' : 'No spoils this time.') + '</p>';
    q('end').innerHTML = '<div class="f5-end f5-sub ' + over + '" role="dialog" aria-label="' + E(T) + '"><h2>' + E(T) + '</h2>' + (b.preview ? '<small>Preview round (no engine)</small>' : '') + lines +
      '<button class="f5-cmd f5-gobtn" data-end type="button">Go on</button></div>';
    var btn = q('end').querySelector('button'); if (btn) btn.focus();
  }
  function leave() {
    var bk = F.args.back, res = F.result;
    var to = typeof bk === 'string' ? { screen: bk, args: {} } : bk || { screen: K24UI.has('menus') ? 'menus' : 'title', args: {} };
    K24UI.go(to.screen, Object.assign({}, to.args, { result: res }));
  }

  K24UI.screens.fight5 = {
    open: function (host, args) {
      var D = K24UI.D(), st = K24UI.st;
      RPG = root.RPG;
      if (K24UI.flow && st && !K24UI.flow.canFight(D, st)) { var lr = K24UI.flow.lose(D, st); K24UI.save(); K24UI.go(lr.screen, lr.args); return; }   // no fight at 0 HP
      F = { D: D, st: st, args: args || {}, A: {}, u: null, vis: null, stat: {} };
      F.root = mount(host);
      F.b = start(D, st, F.args);
      F.title = title(F.args, F.b);
      F.fx = K24UI.fight5Fx.create(q('fx'), { frame: drawStage });
      F.root.addEventListener('click', onClick);
      F.resize = function () { F.A = {}; render(); };
      root.addEventListener('resize', F.resize);
      fresh(); render();
    },
    close: function () { if (!F) return; F.fx.stop(); root.removeEventListener('resize', F.resize); F = null; }
  };
  // Hooks for the headless shots and e2e (no rules: they press the same buttons a player does).
  K24UI.fight5Test = {
    on: function () { return !!F; },
    act: function (h) { F.u.act = h; F.u.menu = null; F.u.need = null; render(); },
    pick: function (h, a) { var k = F.u.act; F.u.act = h; pick(a); if (k !== h && !F.u.picks[k]) { F.u.act = k; render(); } },
    auto: function () {   // everyone attacks a legal foe, spreading over the front row
      var n = 0;
      while (F.u.act) { var lg = P.targets(RPG, stats(F.u.act).reach, heroRow(F.u.act), foes()), ok = Object.keys(lg.ok).map(Number); if (!ok.length) pick({ type: 'defend' }); else pick({ type: 'attack', target: ok[n++ % ok.length] }); }
    },
    go: function () { return new Promise(function (r) { F.onRound = r; play(); }); },
    untilBanner: function () {
      return new Promise(function (r) {
        F.onBanner = r;
        (function loop() { if (!F || F.b.over || !F.onBanner) return r(); K24UI.fight5Test.auto(); F.onRound = function () { root.setTimeout(loop, 30); }; play(); })();
      });
    },
    win: function () {
      return new Promise(function (r) { (function loop(i) { if (!F || F.b.over || i > 30) return r(F && F.b.over); K24UI.fight5Test.auto(); F.onRound = function () { root.setTimeout(function () { loop(i + 1); }, 30); }; play(); })(0); });
    },
    state: function () { return F && { round: F.b.round, over: F.b.over, preview: !!F.b.preview, picks: F.u.picks, log: F.u.log }; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
