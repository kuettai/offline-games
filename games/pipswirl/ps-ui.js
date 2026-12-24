// Pip Swirl page: camp (shards, places, today, 4 tiles), the hill, places, build, heroes and team, the Notice Board,
// stage and place cards, the fight (ps-board.js), the win / loss card, pause, How to play, Library, the save.
// Save og.pipswirl.v1 = { v, prog, mode, run } (ps-prog.js load() moves older saves up). Test hooks: window.__ps.
(function () {
  'use strict';
  var PS = window.PipSwirl, P = window.PSProg, A = window.PSArt, T = window.PSText, Fight = window.PSFight, FX = window.FX || null;
  var C = window.PSClimb, CU = window.PSClimbUI, H = window.PSHelper, BU = window.PSBloomUI, BL = window.PSBloom;
  var KEY = 'og.pipswirl.v1';
  var $ = function (id) { return document.getElementById(id); };
  var esc = T.esc;
  function read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function write() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* full or blocked: play on */ } }
  function today() { return window.__psToday || P.today(); }
  var S = P.load(read());
  var prog = S.prog;
  P.newDay(prog, today());
  write();
  var U = { view: 'camp', from: 'camp', place: null, quest: null, libTab: 'heroes', result: null };

  // ---- small helpers ----
  function sh(k, n, px) { return '<span class="shn">' + A.tag(k === 'C' ? 'crest' : 'shard:' + k, px || 16) + n + '</span>'; }
  function cost(c, have) { return Object.keys(c).map(function (k) { var short = have && (prog.sh[k] || 0) < c[k]; return '<span class="shn' + (short ? ' short' : '') + '">' + A.tag('shard:' + k, 14) + (have ? (prog.sh[k] || 0) + '/' : '') + c[k] + '</span>'; }).join(' '); }
  function resHtml() {
    return ['E', 'W', 'L', 'G'].map(function (k) { return '<span class="rc" title="' + P.SHNAME[k] + ' shards">' + A.tag('shard:' + k, 18) + '<b>' + prog.sh[k] + '</b></span>'; }).join('') +
      '<span class="rc cr" title="Crests">' + A.tag('crest', 18) + '<b>' + prog.cr + '</b></span>';
  }
  function resSay() { return 'Ember ' + prog.sh.E + ', Wave ' + prog.sh.W + ', Leaf ' + prog.sh.L + ', Glow ' + prog.sh.G + ' shards, ' + prog.cr + ' Crest' + (prog.cr === 1 ? '' : 's'); }
  function paintRes() {
    Array.prototype.forEach.call(document.querySelectorAll('#res, [data-res]'), function (el) { el.innerHTML = resHtml(); el.setAttribute('aria-label', resSay()); el.setAttribute('role', 'group'); A.fill(el); });
  }
  var toastT = 0;
  function toast(t) { var el = $('ps-toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('show'); }, 2200); }
  function stars(n) { var s = ''; for (var i = 0; i < 3; i++) s += '<i class="' + (i < n ? 'on' : '') + '">\u2605</i>'; return '<span class="stars" aria-hidden="true">' + s + '</span>'; }
  function placeName(id) { var p = PS.place(id); return p ? p.name : id; }
  function previewLine(id) {
    var pv = P.preview(prog, id, today()); if (!pv) return '';
    if (pv.kind === 'first') return '<span class="pv first">' + (pv.n ? A.tag('shard:' + pv.sh, 14) + 'first clear: ' + pv.n : 'first clear') + (pv.hero ? ' + ' + esc(PS.HEROES[pv.hero].name) : '') + (pv.crest ? ' + ' + pv.crest + ' Crest' + (pv.crest > 1 ? 's' : '') : '') + '</span>';
    if (pv.kind === 'today') return '<span class="pv tday">' + A.tag('shard:' + pv.sh, 14) + 'today: ' + pv.n + '</span>';
    return '<span class="pv done">\u2713 today: +' + pv.n + '</span>';
  }

  // ---- views ----
  var VIEWS = ['camp', 'hill', 'spec', 'build', 'team', 'quests', 'fight', 'how', 'lib'];
  function show(v, from) {
    U.view = v; if (from) U.from = from;
    document.body.setAttribute('data-view', v);
    VIEWS.forEach(function (k) { $('v-' + k).hidden = k !== v; });
    $('b-how').hidden = v === 'fight';
    if (v !== 'fight') { Fight.pause(false); }
    if (v === 'camp') renderCamp();
    if (v === 'hill') renderHill();
    if (v === 'spec') renderPlaces();
    if (v === 'build') renderBuild();
    if (v === 'team') renderTeam();
    if (v === 'quests') renderQuests();
    if (v === 'how') { $('how-body').innerHTML = T.how(); A.fill($('how-body')); }
    if (v === 'lib') renderLib();
    paintRes();
    // Sub-screens: the header's Exit reads Back (js/app.js OGBack), and Esc and the phone's back go up one level.
    if (window.OGBack) {
      if (v === 'camp') OGBack.clear();
      else if (v === 'fight') OGBack.set(function () { pauseOpen(); }, { esc: false });
      else if (v === 'quests') OGBack.set(function () { show('spec'); });
      else if (v === 'how' || v === 'lib') OGBack.set(function () { back(); });
      else OGBack.set(function () { show('camp'); });
    }
    window.scrollTo(0, 0);
  }
  var howFrom = 'camp';
  function back() { var to = howFrom; howFrom = 'camp'; if (to === 'fight' && S.run) { show('fight'); Fight.layout(); } else show(to === 'fight' ? 'camp' : to); }

  // ---- camp ----
  var SPOTS = [[0.14, 0.42], [0.38, 0.36], [0.62, 0.41], [0.86, 0.36], [0.14, 0.68], [0.38, 0.72], [0.62, 0.7], [0.86, 0.68]];
  function renderCamp() {
    var c = $('campc'), box = $('camp'), w = box.clientWidth || 360, h = box.clientHeight || 220, dpr = Math.min(2, devicePixelRatio || 1);
    c.width = w * dpr; c.height = h * dpr; c.style.width = w + 'px'; c.style.height = h + 'px';
    var g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    A.backdrop(g, w, h, 0);
    var s = Math.min(62, h * 0.26, w * 0.16);
    PS.PLACES.forEach(function (pl, i) {
      var sp = SPOTS[i]; if (!sp) return; // the camp map has 8 spots; Long Climb lives in Places and Build
      var x = sp[0] * w, y = sp[1] * h + s * 0.3;
      if (prog.built.indexOf(pl.id) >= 0) {
        A.building(g, x, y, s, pl.id);
        g.save(); g.font = '700 11px system-ui, sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#fff'; g.strokeText(pl.name, x, y + 12); g.fillStyle = '#1d1a22'; g.fillText(pl.name, x, y + 12); g.restore();
      } else if (P.plotOpen(prog, pl.id)) A.building(g, x, y, s, 'plot');
    });
    prog.team.slice(0, 4).forEach(function (id, i) { A.hero(g, w * (0.26 + i * 0.16), h * 0.91, Math.min(15, h * 0.065), id); });
    $('cont').hidden = !S.run;
    if (S.run) $('cont-what').textContent = placeName(S.run.place) + ', wave ' + (S.run.wave + 1) + ', turn ' + (S.run.turn + 1);
    // today
    P.newDay(prog, today());
    var open = PS.STAGES.map(function (st) { return st.id; }).filter(function (id) { return P.isOpen(prog, id); }).concat(prog.built.filter(function (id) { return id !== 'board' && id !== 'climb'; }));
    var left = open.filter(function (id) { return prog.today.indexOf(id) < 0; }).length;
    var chips = prog.today.filter(function (id) { return id !== 'qday'; }).map(function (id) { return '<span class="chip done">\u2713 ' + esc(placeName(id)) + '</span>'; });
    var next = PS.STAGES.filter(function (st, i) { return P.stageOpen(prog, i) && prog.first.indexOf(st.id) < 0; })[0];
    if (next) chips.push('<span class="chip first">' + A.tag('shard:' + next.shard, 14) + esc(next.name) + ': ' + P.FIRST + ' first clear</span>');
    if (prog.built.indexOf('board') >= 0) chips.push(prog.today.indexOf('qday') >= 0 ? '<span class="chip done">\u2713 Quest of the day</span>' : '<span class="chip">Quest of the day: +' + P.QDAY + '</span>');
    $('today').innerHTML = '<b>Today</b> First wins left with full drops: ' + left + ' of ' + open.length + '<div class="chips">' + chips.join('') + '</div>';
    A.fill($('today'));
    // tiles
    var st = P.starTotal(prog), nextS = next ? 'next: ' + next.name : 'all clear';
    $('t-hill-s').textContent = '\u2605 ' + st + ' of 24 \u00b7 ' + nextS; $('t-hill-b').style.width = (100 * st / 24) + '%';
    var built = prog.built.length;
    $('t-spec-s').textContent = built ? built + ' place' + (built > 1 ? 's' : '') + (prog.built.indexOf('board') >= 0 ? ' \u00b7 Quest of the day' : '') : 'Build places to play here'; $('t-spec-b').style.width = (100 * built / PS.PLACES.length) + '%';
    var ready = PS.PLACES.filter(function (pl) { return P.canBuild(prog, pl.id); });
    var plots = PS.PLACES.filter(function (pl) { return P.plotOpen(prog, pl.id) && prog.built.indexOf(pl.id) < 0; });
    $('t-build-s').textContent = ready.length ? ready[0].name + ' is ready to build' : plots.length ? plots.length + ' plot' + (plots.length > 1 ? 's' : '') + ' open' : 'First clears open plots';
    $('t-build-b').style.width = (100 * built / PS.PLACES.length) + '%';
    var hc = P.heroCount(prog), rec = ['coalby', 'misty'].filter(function (id) { return !P.has(prog, id); })[0];
    $('t-team-s').textContent = hc + ' of 15' + (rec ? ' \u00b7 recruit ' + PS.HEROES[rec].name : ''); $('t-team-b').style.width = (100 * hc / 15) + '%';
    Array.prototype.forEach.call(document.querySelectorAll('#mode-set [data-mode]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === S.mode)); });
  }
  $('camp').addEventListener('click', function (e) {
    var r = $('campc').getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, best = -1, bd = 0.02;
    PS.PLACES.forEach(function (pl, i) { if (!SPOTS[i]) return; var d = Math.pow(SPOTS[i][0] - x, 2) + Math.pow(SPOTS[i][1] - y, 2); if (d < bd && (prog.built.indexOf(pl.id) >= 0 || P.plotOpen(prog, pl.id))) { bd = d; best = i; } });
    if (best < 0) return;
    var pl = PS.PLACES[best];
    if (prog.built.indexOf(pl.id) >= 0) openPlace(pl.id); else show('build');
  });

  // ---- the hill ----
  function renderHill() {
    $('stages').innerHTML = PS.STAGES.map(function (st, i) {
      var on = P.stageOpen(prog, i), n = prog.stars[st.id] || 0, best = prog.best[st.id];
      return '<button type="button" class="pc st" data-place="' + st.id + '"' + (on ? '' : ' disabled') + ' aria-label="Stage ' + (i + 1) + ', ' + st.name + (on ? (n ? ', ' + n + ' of 3 stars' : ', not won yet') + ', drops ' + P.SHNAME[st.shard] : ', locked') + '">' +
        '<b class="num">' + (i + 1) + '</b><span class="mid"><b>' + esc(st.name) + '</b>' + (on ? previewLine(st.id) : '<span class="pv">Win ' + esc(PS.STAGES[i - 1].name) + ' first</span>') + '</span>' +
        '<span class="end">' + (on ? stars(n) + (best ? '<small>best ' + best + ' combo</small>' : '') + (P.steepOpen(prog, st.id + 'h') ? '<small class="stp">' + (prog.first.indexOf(st.id + 'h') >= 0 ? 'Steep \u2713' : 'Steep open') + '</small>' : '') : '<span class="lock">Locked</span>') + '</span></button>';
    }).join('');
    A.fill($('stages'));
  }
  $('stages').addEventListener('click', function (e) { var b = e.target.closest('[data-place]'); if (b && !b.disabled) openPlace(b.getAttribute('data-place')); });

  // ---- places ----
  function renderPlaces() {
    $('places').innerHTML = PS.PLACES.map(function (pl) {
      var built = prog.built.indexOf(pl.id) >= 0, plot = P.plotOpen(prog, pl.id);
      var line = built ? (pl.quests ? '<span class="pv">' + prog.quests.length + ' of 18 quests' + (prog.today.indexOf('qday') < 0 ? ' \u00b7 Quest of the day: +' + P.QDAY : ' \u00b7 \u2713 Quest of the day') + '</span>' : previewLine(pl.id))
        : plot ? '<span class="pv">Build: ' + cost(pl.cost, true) + '</span>' : '<span class="pv">Plot opens after ' + esc(placeName(pl.after)) + '</span>';
      if (built && pl.weekly) line += '<span class="pv">This week: ' + esc(P.weekRule(today()).name) + '</span>';
      if (built && pl.climb) line = CU.line(prog, today());
      return '<button type="button" class="pc st" data-place="' + pl.id + '"' + (built || plot ? '' : ' disabled') + ' aria-label="' + pl.name + (built ? '' : plot ? ', not built yet' : ', locked') + '">' +
        A.tag('place:' + pl.id + (built ? '' : ':off'), 40) + '<span class="mid"><b>' + esc(pl.name) + '</b><small>' + esc(pl.twist) + '</small>' + line + '</span>' +
        '<span class="end">' + (built ? (prog.first.indexOf(pl.id) >= 0 ? '<span class="won">\u2713 won</span>' : '') : plot ? '<span class="lock">Build</span>' : '<span class="lock">Locked</span>') + '</span></button>';
    }).join('');
    A.fill($('places'));
  }
  $('places').addEventListener('click', function (e) {
    var b = e.target.closest('[data-place]'); if (!b || b.disabled) return;
    var id = b.getAttribute('data-place');
    if (prog.built.indexOf(id) >= 0) openPlace(id); else show('build');
  });

  // ---- build ----
  function renderBuild() {
    $('builds').innerHTML = PS.PLACES.map(function (pl) {
      var built = prog.built.indexOf(pl.id) >= 0, plot = P.plotOpen(prog, pl.id), can = P.canBuild(prog, pl.id), first = [];
      if (pl.first.crest) first.push(pl.first.crest + ' Crests'); if (pl.first.hero) first.push(PS.HEROES[pl.first.hero].name);
      return '<div class="pc st bld">' + A.tag('place:' + pl.id + (built ? '' : ':off'), 40) + '<span class="mid"><b>' + esc(pl.name) + '</b><small>' + esc(pl.twist) + '</small>' +
        '<span class="pv">' + (built ? 'Built' : plot ? cost(pl.cost, true) : 'Plot opens after ' + esc(placeName(pl.after))) + (first.length ? ' \u00b7 first clear: ' + esc(first.join(' + ')) : '') + '</span></span>' +
        '<span class="end">' + (built ? '<span class="won">\u2713</span>' : '<button class="btn sm' + (can ? ' primary' : '') + '" type="button" data-build="' + pl.id + '"' + (can ? '' : ' disabled') + ' aria-label="Build ' + pl.name + '">Build</button>') + '</span></div>';
    }).join('');
    A.fill($('builds'));
  }
  $('builds').addEventListener('click', function (e) {
    var b = e.target.closest('[data-build]'); if (!b) return;
    var id = b.getAttribute('data-build');
    if (P.build(prog, id)) { write(); toast(placeName(id) + ' is built'); say(placeName(id) + ' is built. ' + resSay() + '.'); if (FX) { FX.pop(b.closest('.bld')); FX.vibrate(20); } renderBuild(); paintRes(); }
  });

  // ---- heroes and team ----
  function renderTeam() {
    var html = '';
    for (var i = 0; i < 4; i++) {
      var id = prog.team[i];
      html += id ? '<button type="button" class="slot" data-hero="' + id + '" aria-label="Slot ' + (i + 1) + (i === 0 ? ', leader' : '') + ': ' + PS.HEROES[id].name + ', Lv ' + prog.heroes[id] + '">' + A.tag('hero:' + id, 40) + '<b>' + (i === 0 ? '\u265b ' : '') + esc(PS.HEROES[id].name) + '</b><small>Lv ' + prog.heroes[id] + '</small></button>'
        : '<span class="slot empty" aria-label="Slot ' + (i + 1) + ', empty">Empty</span>';
    }
    $('slots').innerHTML = html;
    var L = prog.team[0];
    $('leadl').innerHTML = L ? '\u265b <b>' + esc(PS.HEROES[L].name) + '</b> leads: ' + esc(PS.leadText(L, prog.heroes[L])) : '';
    $('tsl').innerHTML = T.tsLine(prog.team);
    var r = '';
    ['E', 'W', 'L', 'S', 'M'].forEach(function (k) {
      r += '<div class="rcol" role="group" aria-label="' + PS.NAME[k] + ' heroes">';
      PS.ORDER.filter(function (id) { return PS.HEROES[id].k === k; }).forEach(function (id) {
        var own = P.has(prog, id), inT = prog.team.indexOf(id);
        r += '<button type="button" class="rh' + (own ? '' : ' off') + (inT >= 0 ? ' in' : '') + '" data-hero="' + id + '" aria-label="' + PS.HEROES[id].name + ', ' + PS.NAME[k] + (own ? ', Lv ' + prog.heroes[id] + (inT >= 0 ? ', in team slot ' + (inT + 1) : '') : ', not yet: ' + PS.HEROES[id].earn) + '">' +
          A.tag('hero:' + id + (own ? '' : ':off'), 36) + '<small>' + esc(PS.HEROES[id].name) + '</small>' + (own ? '<i class="lv">' + prog.heroes[id] + '</i>' : '') + '</button>';
      });
      r += '</div>';
    });
    $('roster').innerHTML = r;
    A.fill($('v-team'));
  }
  $('v-team').addEventListener('click', function (e) { var b = e.target.closest('[data-hero]'); if (b) heroCard(b.getAttribute('data-hero')); });
  function heroCard(id) {
    var h = PS.HEROES[id], own = P.has(prog, id), lv = own ? prog.heroes[id] : 1, inT = prog.team.indexOf(id), lc = own ? P.lvCost(prog, id) : null, rc = P.recruitCost(id);
    var btns = '';
    if (own) {
      if (inT < 0) btns += '<button class="btn primary" type="button" data-act="add"' + (prog.team.length >= 4 ? ' disabled' : '') + '>Add to team</button>';
      else { if (inT > 0) btns += '<button class="btn" type="button" data-act="lead">Make leader</button>'; if (prog.team.length > 1) btns += '<button class="btn" type="button" data-act="out">Take out</button>'; }
      if (lc) btns += '<button class="btn' + (lc.ok ? ' primary' : '') + '" type="button" data-act="lv"' + (lc.ok ? '' : ' disabled') + '>Lv ' + (lv + 1) + ': ' + sh(lc.sh, lc.n, 14) + (lc.cr ? ' + ' + sh('C', lc.cr, 14) : '') + '</button>';
    } else if (rc) btns += '<button class="btn' + (P.canRecruit(prog, id) ? ' primary' : '') + '" type="button" data-act="rec"' + (P.canRecruit(prog, id) ? '' : ' disabled') + '>Recruit: ' + cost(rc) + '</button>';
    if (own && inT < 0 && prog.team.length >= 4) btns += '<p class="small">The team is full: take one out first.</p>';
    panel('<h2 id="ov-h">' + A.tag('hero:' + id + (own ? '' : ':off'), 48) + esc(h.name) + ' <small>' + esc(h.animal) + '</small></h2>' +
      '<p>' + PS.NAME[h.k] + ' \u00b7 attack ' + h.atk + ' \u00b7 HP ' + h.hp + (own ? ' \u00b7 Lv ' + lv : '') + '</p>' +
      '<p>\u265b <b>Leader</b>: ' + esc(PS.leadText(id, lv)) + '</p>' +
      '<p><b>Skill</b>: ' + esc(h.act[2]) + ' \u00b7 ' + PS.actTurns(id, lv) + ' turns</p>' + T.lvTable(id, own ? lv : 0) + (own ? T.nextLv(prog, id) : '') +
      (own ? '' : '<p class="earn">Get it: ' + esc(h.earn) + '</p>') + BU.section(ctx(), id, own) +
      '<div class="row2">' + btns + '<button class="btn" type="button" data-act="close">Close</button></div>', function (act) {
      if (act === 'bloompay') { if (BL.pay(prog, id)) { toast(h.name + ': Bloom paid'); write(); paintRes(); } heroCard(id); return; }
      if (act === 'bloomfight') { closePanel(); startFight('bloom', BU.battle(ctx(), id, window.__psSeed || seed(), S.mode)); return; }
      if (act === 'add') { prog.team.push(id); }
      else if (act === 'lead') { prog.team.splice(inT, 1); prog.team.unshift(id); }
      else if (act === 'out') { prog.team.splice(inT, 1); }
      else if (act === 'lv') { if (P.levelUp(prog, id)) toast(h.name + ' is Lv ' + prog.heroes[id]); }
      else if (act === 'rec') { if (P.recruit(prog, id)) toast(h.name + ' joins'); }
      write(); closePanel(); renderTeam(); paintRes();
      if (act !== 'close') { var b = document.querySelector('#v-team [data-hero="' + id + '"]'); if (b) b.focus(); }
    });
  }

  // ---- stage and place cards ----
  function teamLine(id) {
    var t = P.teamFor(prog, id);
    return '<div class="tm2">' + (t.length ? t.map(function (h, i) { return '<span>' + A.tag('hero:' + h.id, 34) + '<small>' + (i === 0 ? '\u265b ' : '') + esc(PS.HEROES[h.id].name) + '</small></span>'; }).join('') : '<p class="small">No hero of this element yet.</p>') + '</div>';
  }
  function openPlace(id) {
    var pl = PS.place(id);
    if (pl.quests) { show('quests'); return; }
    if (pl.climb) { CU.card(ctx()); return; }
    var stage = PS.isStage(id), steep = !!pl.steep, sid = steep ? pl.steep : id, foes = {};
    var steepOk = (stage || steep) && P.steepOpen(prog, sid + 'h');
    var path = stage || steep ? '<div class="seg sm path" role="group" aria-label="Path"><button type="button" data-act="easy" aria-pressed="' + !steep + '">Easy path</button>' +
      '<button type="button" data-act="steep" aria-pressed="' + steep + '"' + (steepOk ? '' : ' disabled') + '>Steep path</button></div>' +
      (steepOk ? '' : '<p class="small">Steep path: win this stage with 3 stars to open it.</p>') : '';
    pl.waves.forEach(function (w) { w.forEach(function (f) { foes[f] = 1; }); });
    var t = P.teamFor(prog, id), rule = pl.weekly ? P.weekRule(today()) : null, pv = P.preview(prog, id, today());
    var hp = t.length ? H.offer(prog, id, t[0].id) : '', HH = hp ? PS.HEROES[hp] : null;
    var help = hp ? '<div class="helper" id="ps-helper">' + A.tag('hero:' + hp, 44) + '<div><p><b class="hh">A friend can help.</b> <b>' + esc(HH.name) + '</b> walks with you this fight.</p>' +
      '<p>\u265b ' + esc(PS.leadText(hp, 1)) + '</p><p class="small">Only ' + esc(HH.name) + '\u2019s leader skill joins; ' + esc(HH.name) + ' does not fight. You lost here twice in a row. Stars and drops stay the same.</p></div></div>' : '';
    var weak = PS.weakTo(id, rule ? rule.id : '').slice(0, 2);
    var rw = pv.kind === 'first' ? (pv.n ? 'First clear: ' + sh(pv.sh, pv.n, 14) : 'First clear:') + (pv.hero ? ' + ' + esc(PS.HEROES[pv.hero].name) : '') + (pv.crest ? (pv.n || pv.hero ? ' + ' : ' ') + sh('C', pv.crest, 14) + ' Crest' + (pv.crest > 1 ? 's' : '') : '') + '. First win today: ' + sh(pv.sh, pv.today, 14)
      : pv.kind === 'today' ? 'First win today: ' + sh(pv.sh, pv.n, 14) + ' (+' + P.COMBO8 + ' for an 8+ combo turn)' : 'Won today. Each win now: ' + sh(pv.sh, pv.n, 14);
    var pick = pl.daily && pl.daily.pick ? '<div class="lab">Reward shard</div><div class="seg sm" id="pick" role="group" aria-label="Reward shard">' + PS.SHARDS.map(function (k) { return '<button type="button" data-pick="' + k + '" aria-pressed="' + (prog.pick === k) + '">' + A.tag('shard:' + k, 14) + P.SHNAME[k] + '</button>'; }).join('') + '</div>' : '';
    panel('<h2 id="ov-h">' + (stage || steep ? 'Stage ' + sid.slice(1) + ': ' : '') + esc(pl.name) + '</h2>' + path +
      (stage ? '<p>' + stars(prog.stars[id] || 0) + ' Par ' + pl.par + ' turns' + (prog.best[id] ? ' \u00b7 best ' + prog.best[id] + ' combo' : '') + '</p>' : '<p>' + esc(pl.twist) + '</p>') +
      (rule ? '<p><b>This week: ' + esc(rule.name) + '.</b> ' + esc(rule.says) + '</p>' : '') +
      '<p class="foes-l">' + Object.keys(foes).map(function (f) { return '<span>' + A.tag('foe:' + f, 34) + '<small>' + esc(PS.FOES[f].name) + '</small></span>'; }).join('') + '</p>' +
      (weak.length ? '<p class="weak" id="ps-weak">Weak to: ' + weak.map(function (k) { return '<span>' + A.tag('orb:' + k, 16) + esc(PS.NAME[k]) + '</span>'; }).join(' ') + '</p>' : '') +
      '<p class="small">' + pl.waves.length + ' waves' + (stage && pl.kinds === 4 ? ' \u00b7 4 orb kinds' : '') + (pl.only ? ' \u00b7 ' + esc(pl.team) : '') + '</p>' +
      '<p class="rw">' + rw + '</p>' + pick + '<div class="lab">Team</div>' + teamLine(id) + (t.length ? T.tsLine(t.map(function (h) { return h.id; })) : '') + help +
      '<div class="row2">' + (hp ? '<button class="btn primary" type="button" data-act="helper">Go with ' + esc(HH.name) + '</button>' : '') +
      '<button class="btn' + (hp ? '' : ' primary') + '" type="button" data-act="play"' + (t.length ? '' : ' disabled') + '>' + (hp ? 'Play alone' : 'Play') + '</button><button class="btn" type="button" data-act="team">Team</button><button class="btn" type="button" data-act="close">Close</button></div>', function (act, b) {
      if (act === 'pick') { prog.pick = b.getAttribute('data-pick'); write(); openPlace(id); return; }
      if (act === 'easy') { if (steep) openPlace(sid); return; }
      if (act === 'steep') { if (!steep && steepOk) openPlace(sid + 'h'); return; }
      closePanel();
      if (act === 'play') startFight(id);
      if (act === 'helper') startFight(id, null, hp);
      if (act === 'team') show('team');
    });
  }

  // What ps-climb-ui.js needs from this screen.
  function pickSeg() { return '<div class="lab">Reward shard</div><div class="seg sm" id="pick" role="group" aria-label="Reward shard">' + PS.SHARDS.map(function (k) { return '<button type="button" data-pick="' + k + '" aria-pressed="' + (prog.pick === k) + '">' + A.tag('shard:' + k, 14) + P.SHNAME[k] + '</button>'; }).join('') + '</div>'; }
  function ctx() { return { prog: prog, today: today(), panel: panel, closePanel: closePanel, startFight: startFight, show: show, write: write, sh: sh, teamLine: teamLine, pickSeg: pickSeg, say: say, stop: function () { Fight.stop(); }, seed: seed, mode: function () { return S.mode; }, rush: function () { return window.PSRushUI ? PSRushUI.modeFor(S.rush) : ''; } }; }

  // ---- a panel (dialog) ----
  var panelFn = null, panelBack = null;
  function panel(html, fn) {
    panelBack = document.activeElement;
    $('ov-panel').innerHTML = html; A.fill($('ov-panel')); $('ov').hidden = false; panelFn = fn;
    var f = $('ov-panel').querySelector('.btn.primary:not([disabled])') || $('ov-panel').querySelector('button:not([disabled])'); if (f) f.focus();
  }
  function closePanel() { $('ov').hidden = true; panelFn = null; if (panelBack && panelBack.focus && document.body.contains(panelBack)) panelBack.focus(); }
  $('ov').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act], [data-pick], [data-mode]');
    if (!b) { if (e.target === $('ov') && U.view !== 'fight') closePanel(); return; }
    if (b.hasAttribute('data-pick')) { if (panelFn) panelFn('pick', b); return; }
    if (b.hasAttribute('data-mode')) { if (panelFn) panelFn('mode', b); return; }
    var act = b.getAttribute('data-act');
    if (act === 'close' && !panelFn) { closePanel(); return; }
    if (panelFn) panelFn(act, b); else closePanel();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !$('ov').hidden) { e.preventDefault(); e.stopPropagation(); if (panelFn) panelFn(U.view === 'fight' && U.paused ? 'resume' : 'close'); else closePanel(); }
  }, true);

  // ---- the fight ----
  function seed() { return (Date.now() ^ (Math.random() * 1e9)) | 0 || 7; }
  function startFight(id, st, helper) {
    var pl = PS.place(id);
    if (!st) {
      var rule = pl.weekly ? P.weekRule(today()).id : '';
      st = PS.newBattle({ place: id, team: P.teamFor(prog, id), seed: window.__psSeed || seed(), rule: rule, mode: S.mode, helper: helper || '', date: today(), rush: window.PSRushUI ? PSRushUI.modeFor(S.rush) : '' });
    }
    S.run = st; U.quest = null; write();
    show('fight');
    $('sub-t') && ($('sub-t').textContent = '');
    Fight.start(st, { mode: S.mode, save: function () { write(); }, onEnd: endFight, onTurn: function () { } });
    say(pl.name + '. Wave ' + (st.wave + 1) + ' of ' + pl.waves.length + '. ' + (st.helper ? PS.HEROES[st.helper].name + ' helps: ' + PS.leadText(st.helper, 1) + '. ' : '') + st.foes.map(function (f) { return PS.FOES[f.id].name + ' strikes in ' + f.d; }).join('. ') + '.');
    if (st.helper && st.turn === 0) toast(PS.HEROES[st.helper].name + ' helps: ' + PS.leadText(st.helper, 1));
  }
  function endFight(st) {
    var won = st.over === 'won', id = st.place, out = null, n = PS.stars(st), wasStars = prog.stars[id] || 0;
    S.run = null;
    if (PS.place(id).bloomFight) { // a Bloom fight: the hero reaches Lv 4, or tries again later
      if (window.Stats) Stats.record('pipswirl', { result: won ? 'win' : 'loss', level: id });
      BU.result(ctx(), st); if (won && FX) { FX.confetti(); FX.vibrate(30); }
      return;
    }
    if (PS.place(id).climb) { // Long Climb: keep what you earned
      out = C.end(prog, won ? C.WAVES : st.wave, today()); write();
      if (window.Stats) Stats.record('pipswirl', { result: won ? 'win' : 'end', level: id, extra: { climbWaves: out.cleared } });
      CU.result(ctx(), st, out); if (won && FX) { FX.confetti(); FX.vibrate(30); }
      return;
    }
    H.note(prog, id, won);
    if (won) out = P.win(prog, id, { stars: n, combo8: st.combo8, best: st.best }, today());
    else if (st.best && !(prog.best[id] >= st.best)) prog.best[id] = st.best;
    write();
    if (window.Stats) Stats.record('pipswirl', { result: won ? 'win' : 'loss', level: id, extra: { firstClears: out && out.first ? 1 : 0, combos8: st.combo8 ? 1 : 0, stars: won && PS.isStage(id) ? Math.max(0, n - wasStars) : 0 } });
    resultCard(st, out, n);
    if (won && FX) { FX.confetti(); FX.vibrate(30); }
  }
  function resultCard(st, out, n) {
    var won = st.over === 'won', id = st.place, pl = PS.place(id), stage = PS.isStage(id), idx = stage ? +id.slice(1) - 1 : -1;
    var gain = out ? Object.keys(out.sh).map(function (k) { return sh(k, '+' + out.sh[k], 16); }).join(' ') + (out.cr ? ' ' + sh('C', '+' + out.cr, 16) : '') : '';
    var heroes = out && out.heroes.length ? '<div class="newh">' + out.heroes.map(function (h) { return '<span>' + A.tag('hero:' + h, 48) + '<b>' + esc(PS.HEROES[h].name) + ' joins!</b></span>'; }).join('') + '</div>' : '';
    var opens = out && out.opens.length ? '<p class="small">Now open: ' + out.opens.map(function (o) { return esc(PS.isStage(o) ? PS.place(o).name : PS.place(o).name + ' plot'); }).join(', ') + '</p>' : '';
    var next = stage && won && PS.STAGES[idx + 1];
    var tp = won ? null : PS.tip(st);
    var readyB = PS.PLACES.filter(function (q) { return P.canBuild(prog, q.id); })[0];
    panel('<h2 id="ov-h">' + (won ? 'You won!' : 'The team fell') + '</h2>' +
      '<p>' + esc(pl.name) + (won && stage ? ' ' + stars(n) : '') + ' \u00b7 ' + st.turn + ' turns \u00b7 best ' + st.best + ' combo' + (S.mode !== 'timer' ? ', ' + (S.mode === 'calm' ? 'Calm' : 'Tap path') : '') + '</p>' +
      (won ? '<ul class="rl">' + out.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul><p class="gain">' + gain + '</p>' + heroes + opens + (readyB ? '<p class="small">Ready to build: ' + esc(readyB.name) + '</p>' : '')
        : '<p>No reward, and today\u2019s first win is still there.</p><p class="tip" id="ps-tip" data-tip="' + tp.id + '"><b>Tip:</b> ' + esc(tp.says) + '</p>') +
      '<div class="row2">' + (next ? '<button class="btn primary" type="button" data-act="next">Next: ' + esc(next.name) + '</button>' : '') +
      '<button class="btn' + (next ? '' : ' primary') + '" type="button" data-act="again">Play again</button><button class="btn" type="button" data-act="camp">Camp</button></div>', function (act) {
      closePanel(); Fight.stop();
      if (act === 'next') { show('hill'); openPlace(next.id); }
      else if (act === 'again') startFight(id);
      else show('camp');
    });
    say((won ? 'You won. ' + (out ? out.lines.join('. ') : '') : 'The team fell. No reward. Tip: ' + tp.says));
  }
  // pause
  function pauseOpen() {
    if (U.view !== 'fight' || !$('ov').hidden) return;
    var fs = Fight.state(); U.paused = true; Fight.pause(true);
    var quest = !!U.quest, climb = !quest && fs && PS.place(fs.st.place).climb;
    panel('<h2 id="ov-h">Paused</h2><div class="lab">Drag</div><div class="seg" role="group" aria-label="Drag">' +
      [['timer', 'Timer 5 s'], ['calm', 'Calm'], ['tap', 'Tap path']].map(function (m) { return '<button type="button" data-mode="' + m[0] + '" aria-pressed="' + (S.mode === m[0]) + '">' + m[1] + '</button>'; }).join('') + '</div>' +
      '<div class="row2"><button class="btn primary" type="button" data-act="resume">Resume</button><button class="btn" type="button" data-act="how">How to play</button>' +
      '<button class="btn" type="button" data-act="quit">' + (quest ? 'Leave quest' : climb ? CU.leaveText(fs.st) : 'Give up') + '</button><button class="btn" type="button" data-act="camp">Camp (keep the fight)</button></div>' +
      (quest ? '' : climb ? '<p class="small">Leave ends today\u2019s climb; you keep what you earned. Camp keeps the climb for Continue.</p>' : '<p class="small">Give up counts as a loss. Camp keeps the fight for Continue.</p>'), function (act, b) {
      if (act === 'mode') { setMode(b.getAttribute('data-mode')); Array.prototype.forEach.call($('ov-panel').querySelectorAll('[data-mode]'), function (x) { x.setAttribute('aria-pressed', String(x === b)); }); return; }
      closePanel(); U.paused = false; Fight.pause(false);
      if (act === 'how') { howFrom = 'fight'; show('how'); }
      else if (act === 'quit') { if (quest) { Fight.stop(); show('quests'); } else { var st = fs.st; st.over = 'lost'; Fight.stop(); endFight(st); } }
      else if (act === 'camp') { Fight.stop(); show('camp'); }
    });
    void fs;
  }
  $('b-pause').addEventListener('click', pauseOpen);
  function setMode(m) { if (['timer', 'calm', 'tap'].indexOf(m) < 0) return; S.mode = m; write(); if (Fight.state()) Fight.setMode(m); renderModeSegs(); }
  function renderModeSegs() { Array.prototype.forEach.call(document.querySelectorAll('#mode-set [data-mode], #mode-fight [data-mode]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === S.mode)); }); }
  $('mode-set').addEventListener('click', function (e) { var b = e.target.closest('[data-mode]'); if (b) { setMode(b.getAttribute('data-mode')); toast(b.textContent + ': saved'); } });
  $('mode-fight').addEventListener('click', function (e) { var b = e.target.closest('[data-mode]'); if (b && !b.disabled) setMode(b.getAttribute('data-mode')); });
  // a hero card in the fight: the skill
  $('team').addEventListener('click', function (e) {
    var du = e.target.closest('[data-duo]'), fsd = Fight.state();
    if (du && fsd && !fsd.q) { duoCard(du.getAttribute('data-duo')); return; }
    var b = e.target.closest('[data-hero]'), fs = Fight.state(); if (!b || !fs || fs.q) return;
    var hi = +b.getAttribute('data-hero'), h = fs.st.team[hi], H = PS.HEROES[h.id], lead = fs.st.leads.some(function (l) { return l.id === h.id; });
    var ready = h.cd === 0 && !fs.busy && !fs.drag && !fs.st.over;
    panel('<h2 id="ov-h">' + A.tag('hero:' + h.id, 40) + esc(H.name) + ' <small>Lv ' + h.lv + '</small></h2><p><b>Skill</b>: ' + esc(H.act[2]) + '.</p><p>' + (h.cd ? 'Ready in ' + h.cd + ' turn' + (h.cd > 1 ? 's' : '') + '.' : 'Ready. Use it before your drag.') + ' It counts ' + h.max + ' turns after use.</p>' +
      (lead ? '<p>\u265b Leads: ' + esc(PS.leadText(h.id, h.lv)) + '</p>' : '') +
      '<div class="row2"><button class="btn primary" type="button" data-act="use"' + (ready ? '' : ' disabled') + '>Use</button><button class="btn" type="button" data-act="close">Close</button></div>', function (act) {
      closePanel(); if (act === 'use') Fight.useSkill(hi);
    });
  });

  // a Duo move card in the fight: both skills and the bonus, Use
  function duoCard(id) {
    var d = window.PSDuo.duo(id), fs = Fight.state(), ok = window.PSDuo.ready(fs.st).some(function (p) { return p.id === id; }) && !fs.busy && !fs.drag;
    panel('<h2 id="ov-h">\u2726 Duo move: ' + esc(d.name) + '</h2><p class="duo-h">' + A.tag('hero:' + d.a, 34) + ' + ' + A.tag('hero:' + d.b, 34) + ' <b>' + esc(PS.HEROES[d.a].name) + ' + ' + esc(PS.HEROES[d.b].name) + '</b></p>' +
      '<p>' + esc(window.PSDuo.says(d)) + '</p><p class="small">Both skills count their turns again after. Tap a hero to use only its own skill.</p>' +
      '<div class="row2"><button class="btn primary" type="button" data-act="use"' + (ok ? '' : ' disabled') + '>Use the Duo</button><button class="btn" type="button" data-act="close">Close</button></div>', function (act) {
      closePanel(); if (act === 'use') Fight.useDuo(id);
    });
  }

  // ---- Notice Board ----
  function renderQuests() {
    var dq = PS.dailyQuest(today()), dd = prog.today.indexOf('qday') >= 0;
    var html = '<div class="lab">Quest of the day</div><button type="button" class="pc st q" data-q="day"><span class="mid"><b>' + esc(dq.says) + '</b><span class="pv ' + (dd ? 'done' : 'tday') + '">' + (dd ? '\u2713 done today' : A.tag('shard:' + dq.sh, 14) + 'first clear today: +' + P.QDAY) + '</span></span></button>';
    PS.PACKS.forEach(function (pk, pi) {
      var qs = PS.QUESTS.filter(function (q) { return q.pack === pi; }), done = qs.filter(function (q) { return prog.quests.indexOf(q.id) >= 0; }).length;
      html += '<div class="lab">' + esc(pk) + ' pack \u00b7 ' + done + ' of 6' + (done === 6 ? ' \u00b7 \u2713 Crest' : ' \u00b7 all 6: +1 Crest') + '</div>';
      html += qs.map(function (q, i) { var d = prog.quests.indexOf(q.id) >= 0; return '<button type="button" class="pc st q" data-q="' + q.id + '" aria-label="Quest ' + (i + 1) + ': ' + esc(q.says) + (d ? ', done' : '') + '"><b class="num">' + (i + 1) + '</b><span class="mid"><b>' + esc(q.says) + '</b><span class="pv ' + (d ? 'done' : 'first') + '">' + (d ? '\u2713 done' : A.tag('shard:' + q.sh, 14) + '+' + P.QUEST) + '</span></span></button>'; }).join('');
    });
    html += '<p class="small">All 18 quests: Lumen joins. ' + prog.quests.length + ' of 18 done. In a quest no new orbs drop in: every set is yours.</p>';
    $('quests').innerHTML = html; A.fill($('quests'));
  }
  $('quests').addEventListener('click', function (e) { var b = e.target.closest('[data-q]'); if (b) startQuest(b.getAttribute('data-q')); });
  function startQuest(qid) {
    var q = qid === 'day' ? PS.dailyQuest(today()) : PS.quest(qid), st = PS.newQuest(q);
    U.quest = q; show('fight');
    Fight.start(st, { mode: S.mode, quest: q, save: function () { }, onEnd: function (st2, log) { questEnd(q, st2, log); } });
    say('Quest: ' + q.says);
  }
  function questEnd(q, st, log) {
    var out = st.over === 'won' ? P.questWin(prog, q, today()) : null;
    write();
    if (window.Stats) Stats.record('pipswirl', { result: 'end', level: 'quest', extra: { quests: out && (out.first || out.daily) ? 1 : 0 } });
    var gain = out ? Object.keys(out.sh).map(function (k) { return sh(k, '+' + out.sh[k], 16); }).join(' ') + (out.cr ? ' ' + sh('C', '+' + out.cr, 16) : '') : '';
    panel('<h2 id="ov-h">' + (out ? 'Quest done!' : 'Not yet') + '</h2><p>' + esc(q.says) + '</p><p>' + (log ? log.combos : 0) + ' combo' + (log && log.combos === 1 ? '' : 's') + '.</p>' +
      (out ? (out.lines.length ? '<ul class="rl">' + out.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul><p class="gain">' + gain + '</p>' : '<p class="small">Done before: no new reward.</p>') +
        (out.heroes.length ? '<div class="newh">' + out.heroes.map(function (h) { return '<span>' + A.tag('hero:' + h, 48) + '<b>' + esc(PS.HEROES[h].name) + ' joins!</b></span>'; }).join('') + '</div>' : '') : '<p>Same board: try another route.</p>') +
      '<div class="row2"><button class="btn primary" type="button" data-act="retry">' + (out ? 'Play again' : 'Try again') + '</button><button class="btn" type="button" data-act="list">Quests</button></div>', function (act) {
      closePanel(); Fight.stop();
      if (act === 'retry') startQuest(q.id === 'day' ? 'day' : q.id); else show('quests');
    });
    if (out && FX) FX.confetti();
  }

  // ---- library ----
  function renderLib() {
    $('lib-tabs').innerHTML = T.TABS.map(function (t) { return '<button type="button" data-tab="' + t[0] + '" aria-pressed="' + (U.libTab === t[0]) + '">' + t[1] + '</button>'; }).join('');
    $('lib-body').innerHTML = T.lib(U.libTab, prog); A.fill($('lib-body'));
  }
  $('lib-tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (b) { U.libTab = b.getAttribute('data-tab'); renderLib(); } });

  // ---- buttons ----
  $('t-hill').addEventListener('click', function () { show('hill'); });
  $('t-spec').addEventListener('click', function () { show('spec'); });
  $('t-build').addEventListener('click', function () { show('build'); });
  $('t-team').addEventListener('click', function () { show('team'); });
  $('b-how').addEventListener('click', function () { howFrom = U.view === 'how' ? howFrom : U.view; show('how'); });
  $('b-lib').addEventListener('click', function () { howFrom = 'camp'; show('lib'); });
  $('b-cont').addEventListener('click', function () { if (S.run) startFight(S.run.place, S.run); });
  function say(t) { var l = $('live'); l.textContent = ''; setTimeout(function () { l.textContent = t; }, 30); }
  window.addEventListener('resize', function () { if (U.view === 'camp') renderCamp(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) write(); });

  if (window.PSRushUI) PSRushUI.init({ S: function () { return S; }, write: write, toast: toast, panel: panel, closePanel: closePanel, say: say,
    phase: function (t) { Fight.phase(t); }, save: write });
  // hooks for tests
  window.__ps = { S: S, prog: function () { return prog; }, show: show, openPlace: openPlace, startFight: startFight, startQuest: startQuest, write: write, today: today, U: U,
    reload: function () { S = P.load(read()); prog = S.prog; window.__ps.S = S; show('camp'); } };

  show('camp');
})();
