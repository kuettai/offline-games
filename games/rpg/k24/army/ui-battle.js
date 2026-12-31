// Pip Knights24 army ui (K2): the battle screen (K24UI.screens.army). Map (ui-map.js), the squad / foe card with exact
// previews, actions (move, attack, a power with its burst, wait), event playback, plan arrows, the end card:
// a win pays and lights the banner; a loss offers Retry or Back to preparation (15.5), with a hint after two losses.
// open(host, { st, battle, prep, onEnd(result), resume }). The battle lives in st.army, so a reload resumes it.
(function (root) {
  'use strict';
  var UI = root.K24UI = root.K24UI || { screens: {} };
  var K = UI.army = UI.army || {};
  var cur = null;
  function open(host, args) {
    var RPG = root.RPG, D = RPG.k24D, H = RPG.k24ArmyHelpers, st = args.st || {}, bid = args.battle, B = D.army.battles[bid], esc = K.esc, C = K.C;
    var S = { D: D, A: null, view: null, sel: null, aim: null, pick: null, inspect: null, kb: null, plan: [], busy: false, onTap: tapCell, onEsc: clear };
    var map = null, tm = 0, skipped = false, stepNow = null, $ = function (k) { return host.querySelector('[data-k="' + k + '"]'); };
    if (args.resume && st.army && st.army.battle === bid && !st.army.over) S.A = st.army;
    else S.A = RPG.k24ArmyStart(D, st, bid, args.prep || null, args.opts);
    S.view = S.A;
    host.innerHTML = '<div class="k24a k24a-battle">' +
      '<header class="k24a-top"><div><h1>' + esc(B.title) + '</h1><small data-k="turn"></small></div><span class="k24a-pill">' + esc(goalText()) + '</span></header>' +
      '<div class="k24a-sides"><span class="us"><i></i><b>Round Oak</b> <span data-k="us"></span></span><span class="them"><span data-k="them"></span> <b>the Clasp</b><i></i></span></div>' +
      '<div class="k24a-field" data-k="wrap"><canvas data-k="field" tabindex="0" role="application" aria-label="War map, ' + B.cols + ' by ' + B.rows + ' squares. Drag to look round, pinch or use the zoom buttons. Arrow keys move a cursor, Enter taps."></canvas>' +
      '<div class="k24a-zoom"><button data-act="zin" aria-label="Zoom in">+</button><button data-act="zout" aria-label="Zoom out">&minus;</button><button data-act="zfit" class="fit" aria-label="Show the whole map">all</button></div>' +
      '<canvas class="k24a-mini" data-k="mini" role="img" aria-label="Mini-map: tap to jump"></canvas>' +
      '<button class="k24a-skip" data-act="skip" data-k="skip" hidden>Tap to skip</button><div class="k24a-banner" data-k="banner" hidden></div></div>' +
      '<p class="k24a-legend"><b>Foot</b> › Horse › Bow › Foot (x1.5). Rune hits a square + 4 round it. <b>Steel rim</b> = no weak side.</p>' +
      '<div class="k24a-card k24a-sq" data-k="card"></div>' +
      '<div class="k24a-row2"><button class="k24a-big prep" data-act="prep">War Room</button><button class="k24a-big ink" data-act="end">End turn</button></div>' +
      '<p class="k24a-log" data-k="log" aria-live="polite"></p><div class="k24a-end k24a-card" data-k="endcard" hidden></div></div>';
    map = K.makeMap(S, { field: $('field'), mini: $('mini'), wrap: $('wrap') });
    function goalText() {
      if (B.goal === 'hold') return 'Goal: hold ' + B.turns + ' turns';
      if (B.goal === 'escort') return 'Goal: the cart to the far edge';
      var bs = B.foes.filter(function (f) { return f.banner; });
      return 'Goal: break ' + (bs.length > 1 ? bs.length + ' banners' : bs[0].name + '\u2019s banner');
    }
    function nm(s) { return s.side ? s.name : s.cart ? s.name : K.name(D, s.lead) + '\u2019s ' + D.army.kinds[s.kind].name; }
    function say(t) { $('log').textContent = t; }
    function banner(t, cls) { var b = $('banner'); b.textContent = t; b.className = 'k24a-banner ' + (cls || ''); b.hidden = false; root.clearTimeout(banner.t); banner.t = root.setTimeout(function () { b.hidden = true; }, K.calm() ? 1400 : 1100); }
    function defText(s) {
      var g = RPG.k24ArmyGround(D, S.A, s.col, s.row).at, T = D.army.tune.rules, parts = [String(T.def)];
      if (g.def) parts.push(g.name + ' ' + g.def);
      if (s.f.def) parts.push((s.side ? 'commander ' : 'shields ') + s.f.def);
      if (s.shred) parts.push('\u2212' + s.shred + ' broken');
      return 'Def ' + H.defOf(D, S.A, s) + (parts.length > 1 ? ' = ' + parts.join(' + ').replace('+ \u2212', '\u2212 ') : '');
    }
    function pvText(s, t, pid) {
      var p = RPG.k24ArmyPreview(D, S.A, s.id, t ? t.id : null, pid), out = [];
      p.hits.forEach(function (h) { out.push(esc(nm(H.get(S.A, h.id))) + ': ' + h.from + ' \u2192 ' + h.to + (h.mult > 1 ? ' (x' + h.mult + ')' : '')); });
      p.heal.forEach(function (h) { out.push(esc(nm(H.get(S.A, h.id))) + ': ' + h.from + ' \u2192 ' + h.to); });
      p.wall.forEach(function (h) { out.push(esc(nm(H.get(S.A, h.id))) + ' takes half'); });
      if (p.shred) out.push('def \u2212' + p.shred);
      var txt = out.join(' · ') || 'No one in reach.';
      if (p.ret) txt += '. It hits back: ' + p.ret.from + ' \u2192 ' + p.ret.to + '.'; else if (p.hits.length) txt += '. No hit back.';
      return txt;
    }
    function faces(s) {
      if (s.side || s.cart) return '<div class="k24a-faces">' + K.img(K.face(K.look(D, s.who, 1, s), 'flat'), 'k24a-pt') + '</div>';
      return '<div class="k24a-faces">' + s.members.map(function (id, i) { return K.img(K.face(K.look(D, id, 0), 'flat'), 'k24a-pt' + (i ? ' sm' : ''), K.name(D, id)); }).join('') + '</div>';
    }
    function card() {
      var el = $('card'), s = (S.inspect && H.get(S.A, S.inspect)) || (S.sel && H.get(S.A, S.sel)), h = '';
      if (!s) { el.className = 'k24a-card k24a-sq'; el.innerHTML = '<div class="k24a-info"><b class="nm">Tap a squad</b><div class="rec">Blue = your squads. Red = the Clasp. Gold ring = a commander. A notched steel rim = <b>no weak side</b>.</div></div>'; return; }
      var foe = s.side === 1, me = S.sel && H.get(S.A, S.sel);
      h += faces(s) + '<div class="k24a-info"><b class="nm">' + esc(nm(s)) + '</b><span class="ty">' + D.army.kinds[s.kind].name + (foe || s.cart ? '' : ' · ' + s.members.length + ' seat' + (s.members.length > 1 ? 's' : '')) + '</span>' +
        '<div class="k24a-bar"><i style="width:' + Math.round(s.troops / s.max * 100) + '%"></i></div>' +
        '<div class="rec"><b>' + s.troops + '</b>/' + s.max + ' troops · ' + defText(s) + (foe ? '' : ' · Move ' + H.moveOf(D, s)) + '</div><div class="k24a-chips">';
      if (foe) {
        var w = RPG.k24ArmyWeak(D, s);
        if (s.cmd) h += '<span class="k24a-chip cmd">★ Commander</span>';
        if (s.guard) h += '<span class="k24a-chip guard">' + esc(s.title || 'Guard') + '</span>'; else h += '<span class="k24a-chip weak">' + esc(w.text) + '</span>';
        if (s.kin) h += '<span class="k24a-chip kin">' + esc(K.name(D, s.kin)) + '\u2019s kin</span>';
        h += '</div>';
        if (s.guard) h += '<div class="k24a-warn"><b>Weak to: none.</b> Nothing gets x1.5 on it. Break it with powers, ground and focus fire.</div>';
        if (s.kind === 'gate') h += '<div class="k24a-warn">Powers cannot hurt a gate. Sappers (Wat, Nell, Mags) hit it x2.</div>';
        if (s.kin) h += '<div class="rec">Break it with ' + esc(K.name(D, s.kin)) + ' in the squad and ' + esc(s.name) + ' is freed, not beaten.</div>';
        h += '<div class="rec soft">' + esc(RPG.k24ArmyRuleText(s, S.A)) + '</div>';
        if (me && !me.done && !S.aim && RPG.k24ArmyTargets(D, S.A, me.id).indexOf(s.id) >= 0) h += '<div class="k24a-pv">' + esc(nm(me)) + ' hits ' + pvText(me, s) + '</div><div class="k24a-acts"><button class="go" data-act="attack">Attack</button><button data-act="back">Back</button></div>';
        if (me && S.aim && S.pick === s.id) h += '<div class="k24a-pv gold">★ ' + esc(D.army.powers[S.aim].name) + ': ' + pvText(me, s, S.aim) + '</div><div class="k24a-acts"><button class="pw" data-act="cast">Cast ' + esc(D.army.powers[S.aim].name) + '</button><button data-act="cancel">Cancel</button></div>';
      } else if (s.cart) {
        h += '</div><div class="rec soft">It rolls one square on at the end of each turn when the way is clear. You can walk it too. Keep it alive.</div>';
        if (!s.done && !s.moved) h += '<div class="k24a-acts"><button data-act="wait">Stay</button></div>';
      } else {
        RPG.k24ArmySquadInfo(D, st, s.members, bid).features.forEach(function (F) { h += '<span class="k24a-chip feat">' + esc(F.name) + ' ' + esc(F.text) + '</span>'; });
        if (s.wall) h += '<span class="k24a-chip feat">Iron Wall: half damage</span>';
        h += '</div>';
        if (S.aim) {
          var P = D.army.powers[S.aim];
          h += '<div class="k24a-pv gold">★ <b>' + esc(P.name) + '</b>: ' + esc(P.text) + '</div>';
          if (P.aim === 'foe') h += '<div class="rec">Tap a <b>gold-ringed</b> foe (' + P.range[0] + '-' + P.range[1] + ' squares).</div><div class="k24a-acts"><button data-act="cancel">Cancel</button></div>';
          else h += '<div class="k24a-pv">' + pvText(s, null, S.aim) + '</div><div class="k24a-acts"><button class="pw" data-act="cast">Cast ' + esc(P.name) + '</button><button data-act="cancel">Cancel</button></div>';
        } else if (s.done) h += '<div class="rec soft">Done this turn.</div>';
        else {
          h += '<div class="k24a-acts">';
          s.powers.forEach(function (p) { h += '<button class="pw" data-pow="' + p + '"' + (S.A.used[p] ? ' disabled' : '') + '>★ ' + esc(D.army.powers[p].name) + (S.A.used[p] ? ' (used)' : '') + '</button>'; });
          h += '<button data-act="wait">Wait</button></div>';
          if (!s.powers.length) h += '<div class="rec soft">No power: this mix has no pair. Change it in the War Room.</div>';
        }
      }
      h += '</div>';
      el.className = 'k24a-card k24a-sq' + (foe ? ' foe' : ''); el.innerHTML = h;
    }
    function refresh() {
      var A = S.A;
      $('turn').textContent = 'Turn ' + Math.min(A.turn, A.turns) + '/' + A.turns;
      $('us').textContent = RPG.k24ArmyTotal(A, 0); $('them').textContent = RPG.k24ArmyTotal(A, 1);
      S.plan = A.over ? [] : RPG.k24ArmyPlan(D, A);
      card(); map.kick();
    }
    // ---------- event playback: the rules already ran; replay the events on a copy ----------
    function applyEv(v, e) {
      var by = H.get(v, e.by);
      if (e.kind === 'move') { by.col = e.to[0]; by.row = e.to[1]; return; }
      if (e.kind === 'mend') { by.troops = e.to; return; }
      if (e.kind === 'arrive') { by.out = false; by.reserve = false; by.col = e.to[0]; by.row = e.to[1]; return; }
      if (e.kind === 'freed') { by.out = true; by.freed = true; return; }
      (e.hits || []).forEach(function (h) { var x = H.get(v, h.id); x.troops = h.to; if (x.troops <= 0) x.out = true; });
      (e.heal || []).forEach(function (h) { H.get(v, h.id).troops = h.to; });
      (e.wall || []).forEach(function (h) { H.get(v, h.id).wall = true; });
      if (e.back) { by.troops = e.back.to; if (by.troops <= 0) by.out = true; }
      if (e.shred) (e.hits || []).forEach(function (h) { var x = H.get(v, h.id); x.shred = (x.shred || 0) + e.shred; });
      if (e.kind === 'power') v.used[e.power] = true;
      if (by) by.done = true;
    }
    function fxFor(v, e) {
      var by = H.get(v, e.by), a = by ? map.cxy(by) : [0, 0];
      if (e.kind === 'move') { K.push('dust', a[0], a[1] + 14, 0.4, {}); return 0.3; }
      if (e.kind === 'mend') { K.push('num', a[0], a[1] - 20, 0.8, { text: '+' + (e.to - by.troops), col: C.moss, size: 16 }); return 0.25; }
      if (e.kind === 'arrive') { var p = [e.to[0] * K.TS + 24, e.to[1] * K.TS + 24]; K.push('ring', p[0], p[1], 0.7, { col: C.gold, r: 30 }); return 0.4; }
      if (e.kind === 'freed') { K.push('ring', a[0], a[1], 0.9, { col: C.gold, r: 40 }); K.push('num', a[0], a[1] - 18, 1, { text: 'freed', col: C.mossD, size: 16 }); return 0.7; }
      var pw = e.kind === 'power' ? D.army.powers[e.power] : null, ty = pw ? pw.effect.type : null;
      (e.hits || []).forEach(function (h, i) {
        var x = H.get(v, h.id), b = map.cxy(x), d = 0.12 + i * 0.05;
        if (ty === 'area' && e.power !== 'stoneRain') K.push('fire', b[0], b[1], 0.9, { delay: d });
        else if (e.power === 'arrowStorm' || (!pw && e.kind === 'shot')) K.push('arrow', a[0], a[1], 0.6, { tx: b[0], ty: b[1] });
        else if (e.power === 'stoneRain') K.push('ring', b[0], b[1], 0.6, { col: C.steelD, r: 34, delay: d });
        else if (!pw && e.kind === 'rune') K.push('ring', b[0], b[1], 0.6, { col: C.gold, r: 30, delay: d });
        else K.push('slash', b[0], b[1], 0.45, { col: ty === 'shred' ? C.gold : C.ink, r: 22 });
        K.push('spark', b[0], b[1], 0.5, { delay: d + 0.2, col: pw ? pw.colour : C.red });
        K.push('num', b[0], b[1] - 18, 1, { text: String(h.to - h.from), delay: d + 0.25, col: x.side ? C.redD : C.pineD });
      });
      (e.heal || []).forEach(function (h) { var b = map.cxy(H.get(v, h.id)); K.push('ring', b[0], b[1], 0.7, { col: C.moss, r: 30 }); K.push('num', b[0], b[1] - 18, 1, { text: '+' + (h.to - h.from), col: C.moss }); });
      (e.wall || []).forEach(function (h) { var b = map.cxy(H.get(v, h.id)); K.push('ring', b[0], b[1], 0.8, { col: C.moss, r: 26, r0: 10 }); });
      if (e.back) { K.push('spark', a[0], a[1], 0.5, { delay: 0.4, col: C.pine }); K.push('num', a[0], a[1] - 18, 1, { text: String(e.back.to - e.back.from), delay: 0.45, col: C.pineD }); }
      if (pw) K.shake(3, 0.25); else if ((e.hits || []).length) K.shake(2, 0.12);
      return pw ? 1.0 : 0.65;
    }
    function play(evs, done) {
      var calm = K.calm(), i = 0; S.busy = true; S.view = H.copy(S.view); $('skip').hidden = calm || !evs.length;
      function step() {
        if (skipped || calm) for (; i < evs.length; i++) applyEv(S.view, evs[i]);
        if (i >= evs.length) { stepNow = null; S.busy = false; S.view = S.A; $('skip').hidden = true; skipped = false; map.kick(); if (done) done(); return; }
        var e = evs[i++], dur = fxFor(S.view, e); applyEv(S.view, e); map.kick();
        var f = H.get(S.A, e.by); if (f && f.side === 1) map.follow(f);
        tm = root.setTimeout(step, dur * 1000);
      }
      stepNow = step;
      step();
    }
    // Tap to skip: apply the rest of the playback at once and finish it (KI fix: it used to stop the timer and never
    // run step() again, so S.busy stayed true and the battle froze).
    function skip() { if (!S.busy || !stepNow) return; skipped = true; root.clearTimeout(tm); K.fx.length = 0; var f = stepNow; stepNow = null; f(); }
    // ---------- actions ----------
    function clear() { S.aim = null; S.pick = null; S.sel = null; S.inspect = null; card(); map.kick(); }
    function doMove(s, c) { var ev = RPG.k24ArmyMove(D, S.A, s.id, c.col, c.row); S.pick = null; play(ev, function () { refresh(); say(nm(s) + ' moves. Tap a red-ringed foe to see the hit.'); if (S.A.over) endCard(); }); }
    function doAttack(s, t) { var ev = RPG.k24ArmyAttack(D, S.A, s.id, t.id); S.pick = null; S.inspect = null; play(ev, function () { S.sel = null; after(ev); }); }
    function doCast(s, pid, t) {
      S.busy = true; card();
      K.burst(D, pid, t ? K.look(D, t.who, 1, t) : K.look(D, s.lead, 0), function () {
        var ev = RPG.k24ArmyCast(D, S.A, s.id, pid, t ? t.id : null), P = D.army.powers[pid];
        S.aim = null; S.pick = null; S.inspect = null; S.busy = false;
        banner('★ ' + P.name, 'pow');
        play(ev, function () { S.sel = null; after(ev); say(P.name + '! ' + logOf(ev[0])); });
      }, { st: st });
    }
    function logOf(e) { if (!e) return ''; return (e.hits || []).map(function (h) { return nm(H.get(S.A, h.id)) + ' ' + h.from + '\u2192' + h.to; }).concat((e.heal || []).map(function (h) { return nm(H.get(S.A, h.id)) + ' +' + (h.to - h.from); })).join(', '); }
    function after(ev) {
      refresh();
      (ev || []).forEach(function (e) { (e.freed || []).forEach(function (id) { var x = H.get(S.A, id); banner(x.name + ' is freed!', 'win'); }); });
      if (S.A.over) return endCard();
      if (!S.A.squads.some(function (s) { return s.side === 0 && !s.out && !s.cart && !s.done; })) say('All squads done. End the turn.');
    }
    function endTurn() {
      if (S.busy || S.A.over) return; clear();
      banner('The Clasp moves');
      var ev = RPG.k24ArmyFoePhase(D, S.A);
      root.setTimeout(function () {
        play(ev, function () { refresh(); if (S.A.over) return endCard(); banner('Turn ' + S.A.turn + ' · your move'); say('Red arrows show the Clasp\u2019s next move if you end the turn now.'); });
      }, K.calm() ? 0 : 500);
    }
    function endCard() {
      var A = S.A, win = A.over === 'win', r = RPG.k24ArmyEnd(D, st), e = $('endcard'), left = A.squads.filter(function (s) { return s.side === 0 && !s.out && !s.cart; }).length;
      var why = win ? '' : B.goal === 'escort' && A.squads.some(function (s) { return s.cart && s.out; }) ? 'The cart broke.' : left ? (B.goal === 'hold' ? 'The Clasp took the keep.' : 'Out of time: the banner still stands.') : 'Every squad broke.';
      e.innerHTML = '<h2>' + (win ? (B.goal === 'banner' ? 'Banner broken!' : 'Victory!') : 'Defeat') + '</h2><p>' +
        (win ? esc(B.title) + ' is ours on turn ' + Math.min(A.turn, A.turns) + '. Gold +' + r.gold + '. Powers used: ' + Object.keys(A.used).length + '.' : esc(why)) + '</p>' +
        (r.hurt.length ? '<p class="rec">Hurt, not lost: ' + r.hurt.map(function (id) { return esc(K.name(D, id)); }).join(', ') + '. They rest after the battle.</p>' : '') +
        (r.freed && r.freed.length ? '<p class="rec">Freed: ' + r.freed.map(function (id) { return esc(K.name(D, id)); }).join(', ') + '.</p>' : '') +
        (r.hint ? '<p class="k24a-pv">' + esc(r.hint) + '</p>' : '') +
        (win ? '<button class="k24a-big" data-act="done">Go on</button>' : '<button class="k24a-big" data-act="retry">Retry</button><button class="k24a-big ink" data-act="toprep">Back to preparation</button>');
      e.hidden = false; banner(win ? 'Victory' : 'Defeat', win ? 'win' : 'lose');
      var b = e.querySelector('button'); if (b) b.focus();
      cur.result = r;
    }
    function restart(prep) {
      if (map) map.stop();
      UI.open('army', host, { st: st, battle: bid, prep: prep || (st.armyPrep && st.armyPrep[bid]) || null, onEnd: args.onEnd, opts: args.opts });
    }
    function toPrep() {
      if (map) map.stop();
      UI.open('armyPrep', host, { st: st, battle: bid, onMarch: function (p) { restart(p); }, onBack: S.A.over ? null : function () { UI.open('army', host, { st: st, battle: bid, resume: true, onEnd: args.onEnd, opts: args.opts }); } });
    }
    // ---------- input ----------
    function tapCell(c) {
      if (S.busy || S.A.over) return;
      if (c.col < 0 || c.row < 0 || c.col >= B.cols || c.row >= B.rows) return;
      var A = S.A, o = H.at(A, c.col, c.row), s = S.sel && H.get(A, S.sel);
      if (S.aim && s) {
        var P = D.army.powers[S.aim];
        if (P.aim === 'foe' && o && o.side === 1 && RPG.k24ArmyPowerTargets(D, A, s.id, S.aim).indexOf(o.id) >= 0) {
          if (S.pick === o.id) return doCast(s, S.aim, o);
          S.pick = o.id; S.inspect = o.id; card(); map.kick(); say('★ ' + P.name + ' on ' + o.name + ': ' + pvText(s, o, S.aim)); return;
        }
        S.aim = null; S.pick = null; S.inspect = null; card(); map.kick(); say('Power put away.'); return;
      }
      if (o && o.side === 0) { S.sel = o.id; S.inspect = null; S.pick = null; card(); map.kick(); say(nm(o) + ': ' + (o.done ? 'done this turn.' : 'tap a blue square to move, a red ring to hit.')); return; }
      if (o && o.side === 1) {
        if (s && !s.done && RPG.k24ArmyTargets(D, A, s.id).indexOf(o.id) >= 0) {
          if (S.pick === o.id) return doAttack(s, o);
          S.pick = o.id; S.inspect = o.id; card(); map.kick(); say(nm(s) + ' hits ' + pvText(s, o) + ' Tap again to attack.'); return;
        }
        S.inspect = o.id; S.pick = null; card(); map.kick(); say(o.name + ': ' + RPG.k24ArmyWeak(D, o).text + '.'); return;
      }
      if (s && RPG.k24ArmyReach(D, A, s.id).some(function (q) { return q.col === c.col && q.row === c.row; })) return doMove(s, c);
      clear();
    }
    function click(e) {
      var b = e.target.closest('button'); if (!b) return;
      var act = b.dataset.act, s = S.sel && H.get(S.A, S.sel);
      if (act === 'skip') return skip();
      if (act === 'zin') return map.zoomBy(1.25);
      if (act === 'zout') return map.zoomBy(0.8);
      if (act === 'zfit') return map.fit();
      if (act === 'retry') return restart();
      if (act === 'toprep') return toPrep();
      if (act === 'done') { if (args.onEnd) args.onEnd(cur.result); return; }
      if (S.busy) return;
      if (act === 'prep') return toPrep();
      if (act === 'end') return endTurn();
      if (b.dataset.pow && s) { S.aim = b.dataset.pow; S.pick = null; S.inspect = null; var P = D.army.powers[S.aim]; card(); map.kick(); say('★ ' + P.name + (P.aim === 'foe' ? ': tap a gold-ringed foe.' : ': check the numbers, then cast.')); return; }
      if (act === 'attack' && s && S.pick) doAttack(s, H.get(S.A, S.pick));
      else if (act === 'cast' && s && S.aim) doCast(s, S.aim, S.pick ? H.get(S.A, S.pick) : null);
      else if (act === 'cancel') { S.aim = null; S.pick = null; S.inspect = null; card(); map.kick(); }
      else if (act === 'back') { S.pick = null; S.inspect = null; card(); map.kick(); }
      else if (act === 'wait' && s) { RPG.k24ArmyWait(D, S.A, s.id); S.sel = null; after(); }
    }
    host.addEventListener('click', click);
    map.start(); refresh();
    say(B.intro || 'Drag the map to look round.');
    if (S.A.over) endCard();
    cur = {
      S: S, map: map, tap: function (c, r) { tapCell({ col: c, row: r }); }, endTurn: endTurn, skip: skip,
      close: function () { root.clearTimeout(tm); if (map) map.stop(); host.removeEventListener('click', click); }
    };
    return cur;
  }
  UI.screens.army = { open: open, close: function () { if (cur) cur.close(); cur = null; }, get cur() { return cur; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = UI;
})(typeof window !== 'undefined' ? window : globalThis);
