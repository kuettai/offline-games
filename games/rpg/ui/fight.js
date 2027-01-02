// RPG UI: the fight screen. Heroes seen from behind at the bottom, foes (or a boss's layered parts) facing them,
// party cards, the order strip with fast-foe pins and a swap button, "Combo ready", Hit / Tech / Skill / Item / Guard
// (/ Run), target picks, Repeat and GO. A round plays its events one by one (fight-fx.js draws the pops).
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI, doc = root.document;
  var picks = {}, order = [], active = null, menu = null, itemInfo = null, need = null, busy = false, intro = false, introT = 0;

  ui.fight = function (group, ctx, bg) {
    var S = ui.S;
    S.fight = { b: RPG.startFight(ui.D, S, group), ctx: ctx, bg: bg || 'sand', log: [] };
    ui.fx.logReset();
    picks = {}; order = S.party.slice(); active = null; menu = null; need = null;
    ui.save();
    ui.show('fight');
  };
  function F() { return ui.S.fight; }
  function live() { return RPG.liveHeroes(ui.S); }
  function nextActive() {
    var b = F().b;
    active = order.filter(function (h) { return !ui.S.heroes[h].down && !picks[h]; })[0] || null;
    if (active && b.hs[active] && b.hs[active].daze > 0) { picks[active] = { type: 'hit', target: RPG.liveFoes(b)[0].uid }; return nextActive(); }
  }
  function orders() { return order.filter(function (h) { return picks[h] && !ui.S.heroes[h].down; }).map(function (h) { return { hero: h, act: picks[h] }; }); }
  function ready() { return live().every(function (h) { return picks[h]; }); }
  function can(h, t) {
    var T = ui.D.techs[t], H = ui.S.heroes[h], b = F().b;
    if (T.kind === 'tech' && RPG.hushed(ui.D, b, h)) return false;   // Hush: no techs
    return T.cost ? H.en >= T.cost : T.uses ? (H.uses[t] || 0) > 0 : true;
  }

  // Tags under a foe: Frozen / Daze, debuffs (ATK -20%), an opened shell.
  function foeTags(f) {
    var D = ui.D, t = [];
    if (ui.fsteps) t.push(ui.fsteps.foeTags(D, ui.S, F().b, f));   // Knots, weak kinds, Undone (ui/fight-steps.js)
    if (f.st.frozen > 0) t.push('<span class="fg-st ice">Frozen</span>');
    else if (f.st.daze > 0) t.push('<span class="fg-st">Daze</span>');
    var m = RPG.liveMods(f);
    if (RPG.keys(m).length) t.push('<span class="fg-st low">' + ui.esc(RPG.modWords(m)) + '</span>');
    if (f.st.unshell > 0) t.push('<span class="fg-st low">Shell off</span>');
    if (!f.down && RPG.shieldCut(D, F().b, f) < 1) t.push('<span class="fg-st ice">Shielded</span>');
    if (!f.down && D.foes[f.id].opens) t.push(RPG.opened(D, F().b, f) ? '<span class="fg-st low">Weak x2</span>' : '<span class="fg-st ice">Sealed</span>');
    t = t.filter(Boolean);
    return t.length ? '<span class="fg-sts">' + t.join('') + '</span>' : '';
  }
  function foeHtml(f, big) {
    var D = ui.D, Fd = D.foes[f.id], b = F().b, gone = !RPG.targetable(D, b, f), tg = need === 'foe' && !gone;
    var K = ui.fsteps, wk = tg && K && K.weakFor(D, ui.S, active, picks._pending, f);   // Knots (ui/fight-steps.js): the plate, Undone, "Weak!"
    return '<button class="fg-foe' + (K && RPG.isUndone(f) && !f.down ? ' und' : '') + (wk ? ' wk' : '') + (big ? ' big' + (Fd.core || Fd.untouchable ? ' core' : '') : '') + (f.down ? ' down' : '') + (!f.down && gone ? ' gone' : '') + (tg ? ' tgt' : '') + (Fd.part && !Fd.core && !Fd.untouchable ? ' weak' : '') + '" data-foe="' + f.uid + '" type="button"' + (f.down || gone ? ' disabled' : '') +
      ' aria-label="' + ui.esc(Fd.name + ', ' + f.hp + ' of ' + f.max + ' HP' + (f.st.frozen > 0 ? ', frozen' : '')) + '">' +
      ui.art.foe[f.id](RPG.isUndone(f) ? { frozen: f.st.frozen > 0, undone: true } : { frozen: f.st.frozen > 0 }) +
      '<span class="fg-hp"><span class="fg-nm">' + ui.esc(RPG.foeLabel(D, F().b, f.uid)) + '</span>' + (Fd.untouchable ? '<span class="fg-php">Can\'t be hurt</span>' : Fd.part || f.scanned ? '<span class="fg-php">' + f.hp + '/' + f.max + '</span>' : '') + (Fd.untouchable ? '' : ui.bar(f.hp, f.max, 'hp')) + '</span>' +
      (K ? K.plate(D, ui.S, b, f) : '') + foeTags(f) + '</button>';
  }
  function stage() {
    var D = ui.D, S = ui.S, b = F().b, cd = RPG.bigCountdown(D, b), B = b.boss && D.bosses[b.boss];
    var foes = b.foes.filter(function (f) { return !f.down || D.foes[f.id].part; });
    var bg = F().bg || 'sand', art = ui.art.bg['fight' + bg.charAt(0).toUpperCase() + bg.slice(1)] || ui.art.bg.fightSand;
    var h = '<div class="fg-bg">' + art() + '</div>';
    if (RPG.diving(D, b)) h += '<div class="fg-cd dive" id="fg-dive"><b>~</b><span>' + ui.esc(B.name) + ' is out of reach this round · Guard or heal</span></div>';
    var off = cd === 0 && RPG.knotsOn(D) && RPG.bossLeads(D, b).some(function (f) { return f.skip > 0 && !f.down; });   // Undone: no big move this round
    if (off) h += '<div class="fg-cd off" id="fg-cd"><b>-</b><span>' + ui.esc(RPG.bigMove(D, b).name) + ' is off: ' + ui.esc(B.name) + ' is Undone!</span></div>';
    else if (cd != null) h += '<div class="fg-cd" id="fg-cd"><b>' + (cd === 0 ? '!' : cd) + '</b><span>' + ui.esc(RPG.bigMove(D, b).name) + (cd === 0 ? ' this round!' : ' in ' + cd) + ' · ' + ui.esc(B.big.hint || '') + '</span></div>';
    var nParts = b.foes.filter(function (f) { return D.foes[f.id].part; }).length;
    var core = b.boss && (foes.filter(function (f) { return D.foes[f.id].core; })[0] || foes.filter(function (f) { return D.foes[f.id].untouchable; })[0]);
    if (core) {
      // a boss: the core big in the middle, the other parts and any helpers in two side columns
      var side = [[], []];
      var np = 0, nh = 0;   // parts alternate left / right; helpers (spawned foes) gather on the side the next part would take
      foes.forEach(function (f) { if (f === core) return; if (D.foes[f.id].part) side[np++ % 2].push(f); else side[np ? np % 2 : nh++ % 2].push(f); });
      var col = function (L, k) { return '<div class="fg-side ' + k + (L.length > 1 ? ' two' : '') + '">' + L.map(function (f) { return foeHtml(f, D.foes[f.id].part); }).join('') + '</div>'; };
      h += '<div class="fg-foes boss' + (nParts > 2 ? ' parts3' : '') + '">' + col(side[0], 'l') + foeHtml(core, true) + col(side[1], 'r') + '</div>';
    } else h += '<div class="fg-foes' + (b.boss ? ' boss' : '') + '">' + foes.map(function (f) { return foeHtml(f, b.boss && D.foes[f.id].part); }).join('') + '</div>';
    h += '<div class="fg-heroes">' + S.party.map(function (id, i) { return '<div class="fg-hero' + (id === active ? ' act' : '') + (S.heroes[id].down ? ' down' : '') + '" style="--i:' + i + '" data-hero="' + id + '">' + ui.art.hero[id]() + '</div>'; }).join('') + '</div>';
    return h;
  }
  function party() {
    var D = ui.D, S = ui.S, b = F().b;
    return S.party.map(function (id) {
      var H = S.heroes[id], st = RPG.heroStats(D, S, id), hs = b.hs[id] || {}, tags = [];
      if (H.down) tags.push('Down');
      RPG.keys(hs).forEach(function (k) { if (hs[k] > 0 && D.status[k]) tags.push(D.status[k].name); });
      if (hs.half > 0) tags.push('Shielded');
      if (hs.cut > 0) tags.push('Ward ' + hs.cut);
      if (hs.quick > 0) tags.push('Quick');
      if (hs.haven > 0) tags.push('Haven');
      if (hs.def > 0) tags.push('DEF up');
      if (ui.fsteps) tags = tags.concat(ui.fsteps.partyTags(D, b, id));   // Steps, Shade (ui/fight-steps.js)
      return '<button class="fg-pc' + (id === active ? ' on' : '') + (need === 'hero' || (need === 'down' && H.down) ? ' tgt' : '') + '" data-pc="' + id + '" type="button"><b>' + ui.esc(ui.name(id)) + '<span class="lv"><span class="sep"> · </span>Lv ' + H.lv + '</span></b>' +
        ui.bar(H.hp, st.hp, 'hp') + ui.bar(H.en, st.en, 'en') + '<small><span class="hpn">' + H.hp + ' HP</span><span class="sep"> · </span><span class="enn">' + H.en + ' EN</span>' + (tags.length ? '<span class="sep"> · </span><span class="tgs">' + ui.esc(tags.join(', ')) + '</span>' : '<span class="tgs"></span>') + '</small>' + (ui.fsteps ? ui.fsteps.card(D, b, id) : '') + '</button>';
    }).join('') + (ui.fsteps ? ui.fsteps.cheer(D, S, b) : '');
  }
  function actLabel(a) {
    if (!a) return '...';
    var sx = ui.fsteps ? ui.fsteps.label(ui.D, a) : '';
    if (a.type === 'tech' || a.type === 'skill') return ui.name(a.tech) + sx;
    if (a.type === 'hit' && sx) return 'Hit' + sx;
    if (a.type === 'item') return ui.name(a.item);
    return { hit: 'Hit', guard: 'Guard', run: 'Run' }[a.type];
  }
  // a swap button between two heroes shown side by side (Chill and Haste can move heroes, so it names both)
  function swapBtn(a, c) { return '<button class="fg-swap" data-swap="' + a + ',' + c + '" type="button" aria-label="Swap ' + ui.esc(ui.name(a)) + ' and ' + ui.esc(ui.name(c)) + '">&#8646;</button>'; }
  function strip() {
    var D = ui.D, b = F().b, s = RPG.fightStrip(D, b, order.map(function (h) { return { hero: h, act: picks[h] }; }));
    var combos = RPG.findCombos(D, s.map(function (x) { return x.pin ? x : { hero: x.hero, act: x.act || { type: 'none' } }; }), function (h) { return RPG.canAct(ui.S, b, h) && !RPG.isGuest(ui.S, h); });
    // a combo that only hits machines (Rust Breaker) does nothing with no machine here: no combo mark, never "ready"
    var noMachine = !RPG.targets(D, b).some(function (f) { return RPG.isMachine(D, f); });
    function dead(c) { return c.state === 'yes' && D.combos[c.id].target === 'machines' && noMachine; }
    var inC = {};
    combos.forEach(function (c) { if (c.state === 'yes' && !dead(c)) for (var j = 0; j < c.len; j++) inC[c.at + j] = 1; });
    var out = '', n = 0, prev = null;
    s.forEach(function (x, i) {
      // a pin sits between two heroes: the swap button goes after it, so every two heroes next in order can swap
      if (x.pin) { var pf = RPG.foeByUid(b, x.pin); out += '<div class="fg-pin" title="A fast foe acts here"><i></i>' + ui.esc(D.foes[pf.id].name.split(' ').pop()) + '</div>' + (prev && i < s.length - 1 && !s[i + 1].pin ? swapBtn(prev, s[i + 1].hero) : ''); return; }
      n++;
      out += '<button class="fg-slot' + (inC[i] ? ' c' : '') + (x.hero === active ? ' on' : '') + '" data-slot="' + x.hero + '" type="button"><span class="n">' + n + '</span><span class="who">' + ui.esc(ui.name(x.hero)) + '</span><span class="a">' + ui.esc(actLabel(picks[x.hero])) + '</span></button>';
      if (i < s.length - 1 && !s[i + 1].pin) out += swapBtn(x.hero, s[i + 1].hero);
      prev = x.hero;
    });
    var banner = '';
    combos.forEach(function (c) {
      var C = D.combos[c.id];
      if (dead(c)) {
        if (ui.S.book[c.id]) banner = '<div class="fg-combo off" id="fg-combo"><span class="k">No machines here</span><b>' + ui.esc(C.name) + '</b><small>It would do nothing</small></div>';
        return;
      }
      if (c.state === 'yes') banner = ui.S.book[c.id] ? '<div class="fg-combo" id="fg-combo"><span class="k">Combo ready</span><b>' + ui.esc(C.name) + '</b><small>' + ui.esc(C.parts.map(ui.name).join(' + ')) + '</small></div>' :
        '<div class="fg-combo q" id="fg-combo"><span class="k">?</span><b>Something may happen...</b></div>';
      else if (!banner) banner = '<div class="fg-combo off" id="fg-combo"><span class="k">Wrong order</span><b>' + ui.esc(C.name) + '</b></div>';
    });
    return banner + '<div class="fg-strip' + (order.length > 3 ? ' many' : '') + '" id="fg-strip">' + out + '<span class="fg-then">then foes</span></div>';
  }
  function actions() {
    var D = ui.D, S = ui.S, b = F().b;
    if (!active) return '';
    var known = RPG.known(D, S, active).filter(function (t) { return RPG.fightTech(D.techs[t]); }), techs = known.filter(function (t) { return D.techs[t].kind === 'tech'; }), skills = known.filter(function (t) { return D.techs[t].kind === 'skill'; });
    var items = RPG.keys(S.items).filter(function (i) { return S.items[i] > 0 && RPG.itemUsable(D, b, i); });
    var quiet = RPG.hushed(D, b, active);
    var K = ui.fsteps;
    var h = '<div class="rp-row fg-acts"><button class="rp-btn" data-act="hit" type="button">Hit' + (K ? K.kinds(D, S, active, { type: 'hit' }) : '') + '</button><button class="rp-btn' + (menu === 'tech' ? ' sel' : '') + '" data-act="tech" type="button"' + (techs.length && !quiet ? '' : ' disabled') + '>' + (quiet ? 'Hushed' : 'Tech') + '</button>' +
      '<button class="rp-btn' + (menu === 'skill' ? ' sel' : '') + '" data-act="skill" type="button"' + (skills.length ? '' : ' disabled') + '>Skill</button><button class="rp-btn' + (menu === 'item' ? ' sel' : '') + '" data-act="item" type="button"' + (items.length ? '' : ' disabled') + '>Item</button>' +
      '<button class="rp-btn" data-act="guard" type="button">Guard</button>' + (b.canRun ? '<button class="rp-btn" data-act="run" type="button">Run</button>' : '') + '</div>';
    if (menu === 'tech' || menu === 'skill') h += '<div class="fg-menu">' + (menu === 'tech' ? techs : skills).map(function (t) {
      var T = D.techs[t];
      return '<button class="rp-btn sm" data-tech="' + t + '" type="button"' + (can(active, t) ? '' : ' disabled') + '><b>' + ui.esc(T.name) + (K ? K.kinds(D, S, active, { type: T.kind === 'skill' ? 'skill' : 'tech', tech: t }) : '') + '</b><small>' + (T.cost ? T.cost + ' EN' : T.uses ? (S.heroes[active].uses[t] || 0) + ' left' : 'free') + (K ? K.techNote(D, S, b, active, t) : '') + '</small></button>';
    }).join('') + '</div>';
    if (ui.fsteps) h += ui.fsteps.row(D, S, b, active);   // the Steps picker (ui/fight-steps.js)
    if (menu === 'item') {
      h += '<div class="fg-menu fg-items">' + items.map(function (i) {
        return '<span class="fg-it"><button class="rp-btn sm" data-item="' + i + '" type="button"><b>' + ui.esc(D.items[i].name) + ' <i>x' + S.items[i] + '</i></b><small class="it-line">' + ui.esc(RPG.itemLine(D, i)) + '</small></button>' +
          '<button class="rp-btn sm fg-info" data-iteminfo="' + i + '" type="button" aria-label="About ' + ui.esc(D.items[i].name) + '" aria-expanded="' + (itemInfo === i) + '">?</button></span>';
      }).join('') + '</div>';
      if (itemInfo && items.indexOf(itemInfo) >= 0) h += '<div class="rp-card fg-itcard" id="fg-itcard" role="note"><b>' + ui.esc(D.items[itemInfo].name) + '</b> <small>x' + S.items[itemInfo] + '</small><p>' + ui.esc(D.items[itemInfo].text || RPG.itemLine(D, itemInfo)) + '</p><small>' + ui.esc(RPG.itemLine(D, itemInfo)) + '</small></div>';
    }
    return h;
  }
  function render() {
    var D = ui.D, S = ui.S, f = F(), b = f.b, el = doc.querySelector('[data-scr="fight"]');
    if (!active && !ready()) nextActive();
    var title = b.boss ? D.bosses[b.boss].name : f.ctx.kind === 'place' ? RPG.curMap(D, S).places[f.ctx.place].name : f.ctx.kind === 'trip' ? D.maps[f.ctx.map].places[f.ctx.place].name : (RPG.dgDef(D, S) ? RPG.dgDef(D, S).name : 'Fight');
    var prompt = need === 'foe' ? 'Tap a foe.' : need === 'hero' ? 'Tap a hero card.' : need === 'down' ? 'Tap a fallen hero.' : active ? (ui.fsteps && ui.fsteps.prompt(D, active)) || ui.name(active) + ': pick a move.' : 'Ready. Press GO.';
    var fn = RPG.formNo(b), tip = RPG.spawnTip(D, b) || RPG.surviveTip(D, b) || RPG.regrowTip(D, b);
    var learn = ui.fsteps ? ui.fsteps.tip(D, S) : '', low = !!(root.matchMedia && root.matchMedia('(max-height: 700px)').matches);
    el.innerHTML = ui.top(title, b.boss ? 'Boss · ' + (fn ? 'Form ' + fn.n + '/' + fn.of + ' · ' : '') + b.foes.filter(function (x) { return D.foes[x.id].part; }).length + ' parts' : RPG.liveFoes(b).map(function (x) { return D.foes[x.id].name; }).join(', '), 'Round ' + b.round) +
      '<div class="fg-stage' + (b.boss ? ' boss' : '') + '" id="fg-stage">' + stage() + '<div class="fg-fx" id="fg-fx" aria-hidden="true"></div>' + (low ? '' : learn) + '</div>' +
      // the first-fight tip: on the stage's bottom on a tall phone; over the cards on a short one, off the art (fight.css)
      '<div class="fg-mid">' + (low ? learn : '') + (tip ? '<p class="fg-tip" id="fg-tip">' + ui.esc(tip) + '</p>' : '') + '<div class="fg-party">' + party() + '</div>' + strip() + '</div>' +
      '<p class="fg-prompt" id="fg-prompt">' + ui.esc(prompt) + '</p>' + actions() +
      '<div class="rp-row fg-go"><button class="rp-btn" id="fg-repeat" type="button"' + (b.last ? '' : ' disabled') + '>Repeat</button><button class="rp-btn" id="fg-reset" type="button">Clear</button>' +
      '<button class="rp-btn go" id="fg-go" type="button"' + (ready() && !busy ? '' : ' disabled') + '>GO</button></div>' +
      ui.fx.logHtml();
    el.setAttribute('data-busy', busy ? '1' : '0');
    el.classList.toggle('fg-arrive', intro);
    el.classList.toggle('fg-boss', !!b.boss);
    el.classList.toggle('fg-steps-on', !!ui.fsteps);   // the Steps row takes a line: a short phone gets a lower stage (fight.css)
    el.setAttribute('data-ready', intro ? '0' : '1');
    el.onclick = function () { if (intro) introDone(); };   // a tap anywhere skips the intro
    // mid-round (busy), a tap anywhere on the fight screen (stage, foe or hero card, menus, log) skips the round's
    // animations and does nothing else: caught before any button sees it
    if (!el.hasAttribute('data-skipwired')) {
      el.setAttribute('data-skipwired', '1');
      el.addEventListener('click', function (e) { if (busy && !intro) { e.stopPropagation(); e.preventDefault(); ui.anim.skip(); } }, true);
    }
    wire(el);
    ui.fx.logWire();
    ui.$('fg-stage').onclick = function (e) { if (intro) { e.stopPropagation(); return introDone(); } if (busy) ui.anim.skip(); };
  }
  function choose(act) {
    var D = ui.D, b = F().b, T = act.tech && D.techs[act.tech];
    var I = act.type === 'item' && D.items[act.item];
    var tgtKind = I ? (I.breaks ? null : I.raise && !I.heal ? 'down' : 'hero') : T ? (T.target === 'hero' ? (T.raise ? 'down' : 'hero') : T.target === 'foes' || T.target === 'heroes' || T.target === 'machines' ? null : 'foe') : act.type === 'hit' ? 'foe' : null;
    var can = RPG.targets(D, b), down = ui.S.party.filter(function (h) { return ui.S.heroes[h].down; });
    menu = null;
    if (tgtKind === 'foe' && can.length <= 1) { if (can[0]) act.target = can[0].uid; tgtKind = null; }   // none while a boss dives
    if (tgtKind === 'hero' && live().length === 1) { act.target = live()[0]; tgtKind = null; }
    if (tgtKind === 'down' && down.length <= 1) { act.target = down[0]; tgtKind = null; }
    if (tgtKind) { need = tgtKind; picks._pending = act; render(); return; }
    set(act);
  }
  function set(act) { if (ui.fsteps) act = ui.fsteps.apply(ui.D, active, act); picks[active] = act; delete picks._pending; need = null; active = null; nextActive(); render(); }
  function wire(el) {
    var D = ui.D, S = ui.S;
    var on = function (sel, fn) { Array.prototype.forEach.call(el.querySelectorAll(sel), function (x) { x.onclick = function (e) { e.stopPropagation(); if (intro) return introDone(); if (ui.fsteps) ui.fsteps.tipShut(F()); if (!busy) fn(x); }; }); };
    on('[data-act]', function (x) {
      var a = x.getAttribute('data-act');
      if (a === 'tech' || a === 'skill' || a === 'item') { menu = menu === a ? null : a; need = null; render(); return; }
      choose({ type: a });
    });
    on('[data-tech]', function (x) { var t = x.getAttribute('data-tech'); choose({ type: D.techs[t].kind === 'skill' ? 'skill' : 'tech', tech: t }); });
    on('[data-step]', function (x) { var p = x.getAttribute('data-step').split(':'); ui.fsteps.pick(active, p[0], +p[1]); render(); });
    on('[data-item]', function (x) { itemInfo = null; choose({ type: 'item', item: x.getAttribute('data-item') }); });
    on('[data-iteminfo]', function (x) { var i = x.getAttribute('data-iteminfo'); itemInfo = itemInfo === i ? null : i; render(); });
    on('[data-foe]', function (x) { if (need === 'foe') { var a = picks._pending; a.target = +x.getAttribute('data-foe'); set(a); } });
    on('[data-pc]', function (x) {
      var h = x.getAttribute('data-pc');
      if (need === 'hero' || (need === 'down' && S.heroes[h].down)) { var a = picks._pending; a.target = h; set(a); return; }
      if (!S.heroes[h].down) { delete picks[h]; active = h; menu = null; need = null; render(); }
    });
    on('[data-slot]', function (x) { var h = x.getAttribute('data-slot'); if (!S.heroes[h].down) { delete picks[h]; active = h; menu = null; need = null; render(); } });
    on('[data-swap]', function (x) { var p = x.getAttribute('data-swap').split(','), i = order.indexOf(p[0]), j = order.indexOf(p[1]); order[i] = p[1]; order[j] = p[0]; render(); });
    on('#fg-reset', function () { picks = {}; active = null; menu = null; need = null; render(); });
    on('#fg-repeat', function () {
      var b = F().b; picks = {}; order = b.last.map(function (o) { return o.hero; }).concat(S.party.filter(function (h) { return !b.last.some(function (o) { return o.hero === h; }); }));
      b.last.forEach(function (o) { var a = o.act; if ((a.type === 'tech' || a.type === 'skill') && !can(o.hero, a.tech)) return; if (a.type === 'item' && !(S.items[a.item] > 0)) return; if (!S.heroes[o.hero].down) picks[o.hero] = RPG.copy(a); });
      active = null; menu = null; need = null; render();
    });
    on('#fg-go', go);
    on('#fg-learn-ok', function () { ui.fsteps.tipDone(S); ui.save(); render(); });   // the first-fight tip (ui/fight-steps.js)
  }
  function go() {
    if (!ready() || busy || intro) return;
    var D = ui.D, S = ui.S, f = F(), b = f.b, round = b.round, ev = RPG.playRound(D, S, b, orders());
    ev.round = round;
    ui.save();
    busy = true;
    doc.querySelector('[data-scr="fight"]').setAttribute('data-busy', '1');
    var gb = ui.$('fg-go'); if (gb) gb.disabled = true;
    ui.fx.play(ev, b).then(function () {
      busy = false; picks = {}; active = null; menu = null; need = null;
      if (b.over) return over(b.over);
      render();
    });
  }
  // Where the win happened, for the loot screen (engine/loot-look.js): the fight kind, its stage, the place name.
  function lootSrc(D, S, b, ctx, bg) {
    var kind = RPG.lootFightKind(D, b.group, ctx.kind), M = S.map && D.maps[S.map.id], P = ctx.kind === 'place' && M && M.places[ctx.place];
    var where = P ? P.name : (RPG.dgDef(D, S) || {}).name || (M && M.name), B = b.boss && D.bosses[b.boss];
    if (B && where === B.name) where = (RPG.dgDef(D, S) || {}).name || (M && M.name);
    if (kind === 'boss' && b.boss && D.bosses[b.boss]) return { kind: kind, bg: bg, title: D.bosses[b.boss].name, sub: 'Boss' + (where ? ' · ' + where : '') };
    return { kind: kind, bg: bg, sub: P ? P.name : undefined };
  }
  function over(r) {
    var D = ui.D, S = ui.S, f = F(), b = f.b, ctx = f.ctx;
    if (ui.fsteps && r !== 'form') ui.fsteps.fightEnd(S);   // the first-fight tip: once, then never again (saved below)
    if (r === 'form') {   // a boss form fell: its between scene (once), then the next form, with no rest (engine/forms.js)
      var sc = D.bosses[RPG.formNext(D, b)].between;
      RPG.nextForm(D, S, b);
      ui.save();
      if (sc && !S.seen[sc]) return ui.play(sc, 'fight');
      return ui.show('fight');
    }
    if (ctx.kind === 'duel' && ui.duelOver) return ui.duelOver(r, b, ctx);   // a town Challenge (ui/moves.js)
    if (r === 'win') {
      var w = RPG.finishFight(D, S, b);
      S.fight = null;
      var then = 'route';
      if (ctx.kind === 'place') {
        S.map.won[ctx.place] = (S.map.won[ctx.place] || 0) + 1;
        var PA = RPG.curMap(D, S).places[ctx.place].after;   // a map fight boss's after scene, once
        if (PA && !S.seen[PA]) then = function () { ui.play(PA, 'route'); };
      }
      var V = b.held && D.bosses[b.boss].survive;
      if (V && V.after && !S.seen[V.after]) then = function () { ui.play(V.after, 'route'); };   // a hold-out: its scene, then the map
      if (ctx.kind === 'dg') { RPG.dgBeat(D, S, ctx.fid); then = 'dungeon'; }
      if (ctx.kind === 'trip') { RPG.tripWon(D, S, ctx.map, ctx.place); then = 'dungeon'; }   // a Skiff side trip: back to the past town
      if (ctx.kind === 'boss') {
        S.dgs[S.dg.id].boss = true;
        var after = ctx.after;
        // only the map's boss dungeon ends the chapter (its after scene gives, then the end screen and the page's
        // onChapterEnd hook, ui/shell.js); a mid boss plays its after scene and the party walks back to the route map
        if (RPG.bossEndsChapter(D, S, RPG.dgRoom(D, S))) then = function () { ui.play(after, 'end'); };
        else { RPG.dgLeave(D, S); then = after ? function () { ui.play(after, 'route'); } : 'route'; }
      }
      ui.save();
      return ui.loot({ title: b.held ? 'You held on!' : RPG.calmWin(D, b) ? 'Quiet at last.' : 'Victory!', loot: w, exp: w.exp, ups: w.ups, then: then, src: lootSrc(D, S, b, ctx, f.bg) });
    }
    if (r === 'run') {
      S.fight = null;
      if (ctx.kind === 'place') { RPG.walkBack(D, S); ui.save(); ui.toast('The crew got away.'); return ui.show('route'); }
      var R = RPG.dgRoom(D, S); S.dg.x = R.start[0]; S.dg.y = R.start[1]; ui.save(); ui.toast('The crew got away.');
      return ui.show('dungeon');
    }
    var lw = RPG.lose(D, S) || { paid: 0, rested: true };
    if (ctx.kind === 'place') RPG.walkBack(D, S);
    ui.save();
    ui.toast('The crew fell back to the last safe spot. ' + (lw.rested ? 'Rested for ' + lw.paid + ' gold.' : 'Short of gold: half HP.'));
    ui.show(S.dg ? 'dungeon' : 'route');
  }
  ui.screens.fight = { show: function () {
    if (!F()) return ui.show('route');
    picks = {}; order = ui.S.party.slice(); active = null; menu = null; need = null; busy = false;
    // the intro: stage, then foes, then heroes rise, then bars and menus (css/fight-anim.css .fg-arrive); input waits
    clearTimeout(introT);
    intro = !ui.calm();
    render();
    if (intro) introT = setTimeout(introDone, F().b.boss ? 1800 : 1700);
  } };
  // The intro is over (or was tapped away): show everything, take input.
  function introDone() {
    clearTimeout(introT);
    intro = false;
    var el = doc.querySelector('[data-scr="fight"]');
    el.classList.remove('fg-arrive');
    el.setAttribute('data-ready', '1');
  }
  ui.fightReady = function () { return !intro; };
})(typeof window !== 'undefined' ? window : globalThis);
