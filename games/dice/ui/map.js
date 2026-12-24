// Pip Climb screens, part 3: the floor map.
(function () {
  'use strict';
  var priv = window.DiceUI, ui = priv.st;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var $ = priv.$, D = priv.D, Mt = priv.Mt, bH = priv.bH, cur = priv.cur, esc = priv.esc, foeName = priv.foeName,
      ic = priv.ic, iconsOn = priv.iconsOn, lvRead = priv.lvRead, shortOn = priv.shortOn;
  function bag() { return priv.bag.apply(this, arguments); }   // in a later part
  function goLabel() { return priv.goLabel.apply(this, arguments); }   // in a later part
  function renderMe() { return priv.renderMe.apply(this, arguments); }   // in a later part
  function roomLabel() { return priv.roomLabel.apply(this, arguments); }   // in a later part
  priv.artTap = artTap; priv.bagCount = bagCount; priv.closeArts = closeArts; priv.openArts = openArts;
  priv.renderMap = renderMap; priv.renderPauseExtras = renderPauseExtras; priv.useRow = useRow; priv.xpBar = xpBar;
  // ---- floor map ----
  var TYPE_IC = { fight: 'sword', elite: 'skull', chest: 'chest', rest: 'fire', boss: 'crown', event: 'event', gold: 'gold' };   // gold: floor 4's Gold Camp
  // Map art (map-art.js): one stage per floor, drawn once per floor and put back after each
  // innerHTML write (renderMap runs on every tap). Static, light mode only, pointer-events none.
  // v1.40.0: each floor has its own shape, so the art is kept per run seed and floor.
  var ART_STAGE = { 1: '1', 2: '2', 3: '3b' }, artG = null, artFloor = '';
  function mapArt(svg, floor, m, key) {
    var st = ART_STAGE[floor];
    if (!st || !window.MapArt) return;
    if (artFloor !== key || !artG) { artG = MapArt.draw(svg, st, m.pos, m.edges, m.boss); artFloor = key; if (artG) artG.setAttribute('data-stage', st); }
    else svg.insertBefore(artG, svg.firstChild);
    var bossG = svg.querySelector('.node.boss');
    if (artG && bossG) MapArt.gate(bossG, st);
  }
  // v1.153.0 the tapped map room, kept for this run, floor and step (a key of its own, not in the run save)
  var MS_KEY = 'og.dice.mapsel.v1';
  function msAt(s) { return s.code + '|' + s.floor + '|' + s.path[s.floor - 1].length; }
  function msRead(s) { try { var o = JSON.parse(localStorage.getItem(MS_KEY)); return o && o.at === msAt(s) && typeof o.n === 'number' ? o.n : -1; } catch (e) { return -1; } }
  function msWrite(s, n) { try { if (n >= 0) localStorage.setItem(MS_KEY, JSON.stringify({ at: msAt(s), n: n })); else localStorage.removeItem(MS_KEY); } catch (e) { /* ignore */ } }
  function renderMap() {
    var s = ui.S, m = D.mapOf(s), path = s.path[s.floor - 1], ch = D.choices(s);
    if (ui.mapSel < 0) ui.mapSel = msRead(s);   // v1.153.0 the room you tapped comes back after a reload (review bug 10)
    if (ch.indexOf(ui.mapSel) < 0) ui.mapSel = ch.length === 1 ? ch[0] : -1;
    msWrite(s, ui.mapSel);
    var h = '';
    m.edges.forEach(function (e) {
      var a = m.pos[e[0]], b = m.pos[e[1]], cls = 'edge';
      var ia = path.indexOf(e[0]);
      if (ia >= 0 && path[ia + 1] === e[1]) cls += ' done';
      else if (e[0] === s.at && ch.indexOf(e[1]) >= 0) cls += ' next';
      // Floor 4 (secret): the line is drawn as stairs.
      var dy = (b[1] - a[1]) / 3;
      h += '<path class="' + cls + '" d="M' + a[0] + ' ' + a[1] + (m.deep ? ' V' + (a[1] + dy) + ' H' + (a[0] + 22) + ' V' + (a[1] + 2 * dy) + ' H' + b[0] + ' V' + b[1] : ' L' + b[0] + ' ' + b[1]) + '"/>';
    });
    var dl = '';
    if (m.deep) m.pos.forEach(function (p, n) { var t = m.types[n]; dl += '<text class="dlab" x="' + (p[0] + 32) + '" y="' + (p[1] - 2) + '">' + (t === 'gold' ? 'Gold Camp' : t === 'rest' ? 'Camp' : esc(foeName(m.foes[n]))) + '</text><text class="dsub" x="' + (p[0] + 32) + '" y="' + (p[1] + 14) + '">' + (t === 'gold' ? 'gold only' : t === 'rest' ? 'sleep or 1 upgrade' : 'the secret boss') + '</text>'; });   // drawn after the rooms (below)
    m.pos.forEach(function (p, n) {
      var t = m.types[n], boss = n === m.boss, w = boss ? 48 : 40, cls = 'node';
      if (n === s.at) cls += ' here'; else if (path.indexOf(n) >= 0) cls += ' done';
      var shut = D.shut(s, n);
      if (ch.indexOf(n) >= 0) cls += ' can';
      else if (shut) cls += ' shut';
      if (n === ui.mapSel) cls += ' sel';
      if (boss) cls += ' boss';
      if (t === 'elite') cls += ' elite';
      var fog = D.fogHid(s, n);   // v1.63.0 Fog Path: a ? until you stand next to it
      if (fog) cls += ' fog';
      if (t === 'chest' && !D.chestOpen(s) && path.indexOf(n) < 0 && !fog) cls += ' locked';
      var label = fog ? 'A room in the fog (Fog Path)' : roomLabel(m, n);
      h += '<g class="' + cls + '" data-n="' + n + '"' + (ch.indexOf(n) >= 0 ? ' role="button" tabindex="0" aria-pressed="' + (n === ui.mapSel) + '"' : shut ? ' role="button" tabindex="0" aria-disabled="true"' : ' role="img"') +
        ' aria-label="' + esc(label + (n === s.at ? ', you are here' : path.indexOf(n) >= 0 ? ', done' : shut ? ', shut: ' + shut : '')) + '">' +
        '<rect class="hit" x="' + (p[0] - 30) + '" y="' + (p[1] - 27) + '" width="60" height="54"/>' +   // v1.47.0: 54 tall, so rows 55+ apart (issue #12 offsets) never overlap
        '<rect x="' + (p[0] - w / 2) + '" y="' + (p[1] - w / 2) + '" width="' + w + '" height="' + w + '" rx="4"/>' +
        (fog ? '<text class="fogq" x="' + p[0] + '" y="' + (p[1] + 7) + '" aria-hidden="true">?</text>' : '<g class="g" transform="translate(' + (p[0] - 12) + ' ' + (p[1] - 12) + ')"><use href="#i-' + TYPE_IC[t] + '" width="24" height="24"/></g>') +
        (m.keys[n] && path.indexOf(n) < 0 && !fog ? '<g class="kmark" transform="translate(' + (p[0] + w / 2 - 8) + ' ' + (p[1] - w / 2 - 8) + ')"><circle cx="8" cy="8" r="9"/><use href="#i-key" x="1" y="1" width="14" height="14"/></g>' : '') + '</g>';
    });
    if (!m.deep) h += '<text x="' + m.pos[0][0] + '" y="' + (m.pos[0][1] + 31) + '">' + (s.at === 0 ? '' : 'Start') + '</text>';   // v1.47.0: under the start room (issue #12 offsets)
    // v1.86.0 XP (no boss door): the line over the boss says how far the next weapon step is.
    var xn = D.xpNext(s);
    if (m.deep) h = '<text class="dtitle" x="8" y="22">Floor 4 \u00b7 Secret</text><text class="dsub" x="8" y="40">A dark stair. One way down.</text>' + h;
    else h += '<text class="gate open" id="gate" x="150" y="68">' + (s.at === m.boss || !xn ? 'Boss' : esc(xn.to) + ' at ' + xn.left + ' more XP') + '</text>';
    h += dl;
    if (s.at >= 0) { var y = m.pos[s.at]; h += '<text class="you" x="' + y[0] + '" y="' + (y[1] + (s.at === 0 ? 31 : 33)) + '">You</text>'; }
    $('fmap').innerHTML = h;
    $('fmap').classList.toggle('deep', !!m.deep);   // floor 4: dark ink paper
    mapArt($('fmap'), s.floor, m, s.seed + ':' + s.floor);
    $('fmap').setAttribute('aria-label', m.deep ? 'Floor 4, secret: Gold Camp, Camp, ' + foeName(m.foes[2]) : 'Floor ' + s.floor + ' map');
    $('map-msg').textContent = s.at < 0 ? (s.floor === 1 ? 'Floor 1. Your first room is a fight.' : 'Floor ' + s.floor + '. Your Herbs grew back: ' + D.herbLeft(s) + ' uses.') : 'Pick the next room. Paths only go up.';
    $('map-msg').textContent += ' Battles give XP: a fight ' + D.XP.fight + ', an elite or boss ' + D.XP.elite + '.';   // v1.86.0
    if (m.deep) $('map-msg').textContent = 'Floor 4 \u00b7 Secret. The run is won already. Win here for +' + D.DEEP_PIPS + ' Pips and a Deep mark; lose and it still counts as won.';
    renderMe('map');
    $('map-bag').innerHTML = bag(s, true);
    $('map-arts').innerHTML = artsRow(s);
    $('map-gifts').innerHTML = giftsRow(s);
    xpBar(s, 'map-xp');
    $('gearline').innerHTML = D.gearOrder(s).map(function (i) { var g = s.gear[i], c = D.card(g); return '<span class="chip">' + ic(c.icon, D.cardCls(g.id)) + esc(c.name) + '</span>'; }).join('');
    var go = $('go');
    go.disabled = ui.mapSel < 0;
    go.innerHTML = ui.mapSel < 0 ? 'Pick a room' : goLabel(m, ui.mapSel);
  }
  // v1.86.0 the XP bar by the weapon (map and fight): 'Sword 5 / 8 XP -> Sword+'. Gone once no step is left.
  function xpBar(s, id) {
    var el = $(id); if (!el) return;
    var x = D.xpNext(s);
    el.hidden = !x;
    if (!x) { el.innerHTML = ''; return; }
    var g = s.gear[0], c = D.card(g), pc = Math.max(0, Math.min(100, Math.round(100 * (x.xp - x.prev) / (x.at - x.prev))));
    el.setAttribute('aria-label', c.name + ': ' + x.xp + ' of ' + x.at + ' XP. At ' + x.at + ' XP it becomes ' + x.to + '.');
    el.innerHTML = '<span class="xpw">' + ic(c.icon, D.cardCls(g.id)) + esc(c.name) + '</span><span class="xpt" aria-hidden="true"><b style="width:' + pc + '%"></b></span>' +
      '<span class="xpv" aria-hidden="true"><b>' + x.xp + '</b> / ' + x.at + ' XP \u2192 ' + esc(x.to) + '</span>';
  }
  function artsRow(s) {
    return (s.arts || []).map(function (id) {
      var a = D.ARTS[id], used = id === 'bone' && s.boneUsed;
      return '<button type="button" data-art="' + id + '"' + (used ? ' class="used"' : a.curse ? ' class="curse"' : '') + ' aria-label="' + esc(a.name + ': ' + a.text + (used ? ' Used.' : '')) + '" title="' + esc(a.name) + '">' + ic('art-' + id) + (a.curse ? '<i class="curse-mark" aria-hidden="true">\u2715</i>' : '') + '</button>';
    }).join('');
  }
  // v1.63.0 Trail Gifts: their own row by the artifacts (a tag, not a round artifact slot); a tap opens the same sheet.
  // v1.69.0: in a fight (fight true) the Flip Coin tag is where a lifted die flips: lit when it can (tap it, or drop the
  // die on it), greyed while the coin rests. No die lifted: a tap opens the sheet, as every tag does.
  // v1.75.0: only (an id) draws just that gift (the Flip Coin in the kit row's middle).
  function giftsRow(s, fight, only) {
    return D.giftList(s).filter(function (x) { return !only || x.id === only; }).map(function (x) {
      var lab = 'Trail Gift ' + x.g.name + ': ' + x.up + (x.down ? ' But: ' + x.down : ''), cls = 'gtag', fl = '', tag = '';
      if (fight && x.id === 'flip' && !ui.T && s.fight) {
        var f = s.fight, rest = f.flipT != null && f.turn - f.flipT <= D.FLIP_REST, can = ui.sel >= 0 && !D.cantFlip(s, ui.sel);
        fl = ' data-flip="1"';
        cls += ' flipslot' + (rest ? ' used' : '') + (can ? ' target' : ui.sel >= 0 && !rest ? ' nofit' : '');
        lab = can ? 'Flip Coin: turn the ' + f.dice[ui.sel].v + ' over (it becomes a ' + (D.dieSides(s, f.dice[ui.sel]) + 1 - f.dice[ui.sel].v) + '). Then the coin rests 1 turn.' :
          rest ? D.cantFlip(s, 0) + ' ' + lab : ui.sel >= 0 ? 'Flip Coin: ' + D.cantFlip(s, ui.sel) : lab + ' Lift a die, then tap here to flip it.';
        if (rest) tag = '<i class="usetag" aria-hidden="true">rests</i>';
      }
      return '<button type="button" class="' + cls + '" data-gift="' + x.id + '"' + fl + ' aria-label="' + esc(lab) + '" title="' + esc(x.g.name) + '">' + ic(x.g.icon) + '<i class="gtag-bow" aria-hidden="true">' + ic('gift') + '</i>' + tag + '</button>';
    }).join('');
  }
  // v1.75.0 the kit row's middle: the items you tap in a fight (Sly Die, Flip Coin). They light up for a lifted die
  // (tap them or drop the die on them). The Magician uses them through its hand buttons, so it has none here.
  function useRow(s) {
    var f = s.fight, h = '';
    if (ui.T || !f || f.hands) return '';
    if (D.has(s, 'sly')) {
      var used = !!f.slyUsed, can = ui.sel >= 0 && !D.cantSly(s, ui.sel);
      h += '<button type="button" class="useart slyslot' + (used ? ' used' : can ? ' target' : ui.sel >= 0 ? ' nofit' : '') + '" data-sly="1" title="Sly Die" aria-label="' +
        esc(used ? 'Sly Die: used this fight.' : can ? 'Sly Die: turn the ' + f.dice[ui.sel].v + ' to ' + (D.sides(s) === 4 ? '4' : '6') + '. Once a fight.' : 'Sly Die: lift a die, then tap here to turn it to ' + (D.sides(s) === 4 ? '4' : '6') + '. Once a fight.') + '">' +
        ic('art-sly') + '<i class="usetag" aria-hidden="true">' + (used ? 'used' : '1\u00d7') + '</i></button>';
    }
    if (D.hasGift(s, 'flip')) h += giftsRow(s, true, 'flip');
    return h;
  }
  function useItem(kind, id) { return kind === 'art' ? id === 'sly' : id === 'flip'; }
  // Every artifact and gift you carry: the bag's count, the same as its sheet.
  function bagCount(s) { return (s.arts || []).length + D.giftList(s).length; }
  // v1.75.0: in a fight, a tap-to-use item's sheet line says where it is.
  function whereLine(s, kind, id) { return s.fight && !s.fight.hands && s.phase === 'fight' && useItem(kind, id) ? '<small class="where">Tap it in the row by your bag.</small>' : ''; }
  function giftItems(s) {
    return D.giftList(s).map(function (x) {
      return '<li class="gift" data-gift="' + x.id + '"><span class="gtag sm" aria-hidden="true">' + ic(x.g.icon) + '</span><span><b>' + esc(x.g.name) + '</b><br>' + bH(x.up) + (x.down ? '<br><em class="gdown">But: ' + bH(x.down) + '</em>' : '') + whereLine(s, 'gift', x.id) + '</span></li>';
    }).join('');
  }
  // v1.34.0 (#2): tap the artifact row: a sheet with every artifact you carry and its text (the tapped one marked).
  function artItems(s) {
    return (s.arts || []).map(function (id) {
      var a = D.ARTS[id], used = (id === 'bone' && s.boneUsed) || ((id === 'sly' || id === 'loose') && s.fight && s.fight[id + 'Used']);   // v1.95.0 Loose Knot
      return '<li data-art="' + id + '"' + (a.curse ? ' class="curse"' : '') + '>' + ic('art-' + id) + '<span><b>' + esc(a.name) + '</b>' + (used ? ' <small>used</small>' : '') + '<br>' + bH(a.text) + whereLine(s, 'art', id) + '</span></li>';   // v1.35.0 (#6): Short text
    }).join('');
  }
  var artFrom = null;
  function openArts(id, from) {
    var s = cur();
    if (!s || !((s.arts || []).length || (s.gifts || []).length)) return;
    $('ash-list').innerHTML = artItems(s);
    $('ash-list').hidden = !(s.arts || []).length;
    $('ash-h').hidden = !(s.arts || []).length;
    $('ash-glist').innerHTML = giftItems(s);   // v1.63.0
    $('ash-gifts').hidden = !(s.gifts || []).length;
    var li = document.querySelector('#asheet [data-art="' + id + '"], #asheet [data-gift="' + id + '"]');
    if (li) li.classList.add('on');
    artFrom = from || null;
    $('asheet').hidden = false; $('ash-back').hidden = false;
    $('ash-close').focus();
    if (li && li.scrollIntoView) li.scrollIntoView({ block: 'nearest' });
  }
  function closeArts() {
    if ($('asheet').hidden) return;
    $('asheet').hidden = true; $('ash-back').hidden = true;
    if (artFrom && artFrom.isConnected) artFrom.focus();
    artFrom = null;
  }
  function artTap(e) {
    var b = e.target.closest('[data-art], [data-gift]');
    if (b) openArts(b.dataset.art || b.dataset.gift, b);
  }
  // Pause screen (v1.34.0, #2): the Short text switch and the artifact list.
  function renderPauseExtras() {
    var on = shortOn(), b = $('pz-short');
    $('pz-perks').hidden = !(ui.S && Mt.treeOpen(lvRead()));   // v1.74.0
    b.setAttribute('aria-pressed', String(on));
    b.textContent = 'Short text: ' + (on ? 'on' : 'off');
    var ib = $('pz-icons'); ib.setAttribute('aria-pressed', String(iconsOn())); ib.textContent = 'Icon text: ' + (iconsOn() ? 'on' : 'off');   // v1.137.0
    $('pz-arts').hidden = !(ui.S && (ui.S.arts || []).length);
    $('pz-alist').innerHTML = ui.S ? artItems(ui.S) : '';
    $('pz-gifts').hidden = !(ui.S && (ui.S.gifts || []).length);   // v1.63.0 Trail Gifts
    $('pz-glist').innerHTML = ui.S ? giftItems(ui.S) : '';
    var ql = ui.S ? D.questList(ui.S) : [];   // v1.39.0 quests: open, done, failed
    $('pz-quests').hidden = !ql.length;
    $('pz-qlist').innerHTML = ql.map(function (x) { return '<li class="q-' + x.state + '">' + ic('quest') + '<span><b>' + esc(x.q.name) + '</b> <small>' + (x.state === 'open' ? 'Quest ' + x.n + '/' + x.of : x.state === 'done' ? 'Quest done' : 'Quest failed') + '</small><br>' + bH(x.q.goal) + '</span></li>'; }).join('');   // v1.137.1 icon line
  }
})();
