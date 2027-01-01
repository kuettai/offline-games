// Pip Knights24 screens (K6): Muster = party of 5 in two rows (3 front, 2 back, any 5, 15.2) and split groups.
// K24UI.musterPlan is pure (node-tested): slot moves and group picks. The screen asks RPG.k24SetParty / k24Split /
// k24Rejoin (K1) and shows their why text; it never decides who may stand where itself.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var FRONT = 3, BACK = 2;

  var P = K24UI.musterPlan = {
    // Put hero into rows[row][i]. If someone stands there, they swap to the hero's old spot (or go to the bench).
    place: function (form, hero, row, i) {
      var f = { front: form.front.slice(), back: form.back.slice() }, from = null, fi = -1;
      ['front', 'back'].forEach(function (r) { var k = f[r].indexOf(hero); if (k >= 0) { from = r; fi = k; } });
      var cap = row === 'front' ? FRONT : BACK, other = f[row][i];
      if (from) f[from].splice(fi, 1, null);
      if (other && other !== hero) { if (from) f[from][fi] = other; }
      if (i >= cap) i = cap - 1;
      while (f[row].length < i) f[row].push(null);
      f[row][i] = hero;
      f.front = f.front.filter(Boolean).slice(0, FRONT); f.back = f.back.filter(Boolean).slice(0, BACK);
      return f;
    },
    // Take hero out of the rows (to the bench).
    bench: function (form, hero) { return { front: form.front.filter(function (h) { return h !== hero; }), back: form.back.filter(function (h) { return h !== hero; }) }; },
    // Add hero to the first free slot, front first unless they like the back row. null when both rows are full.
    add: function (form, hero, likes) {
      var f = P.bench(form, hero), order = likes === 'back' ? ['back', 'front'] : ['front', 'back'];
      for (var k = 0; k < 2; k++) { var r = order[k]; if (f[r].length < (r === 'front' ? FRONT : BACK)) { f[r] = f[r].concat([hero]); return f; } }
      return null;
    },
    // Fighters who have joined, party first.
    roster: function (D, st) {
      var F = (RPG.k24Ids && RPG.k24Ids.fighters) || Object.keys(st.heroes);
      var joined = Object.keys(st.heroes).filter(function (h) { return F.indexOf(h) >= 0; });
      return st.party.filter(function (h) { return joined.indexOf(h) >= 0; }).concat(joined.filter(function (h) { return st.party.indexOf(h) < 0; }));
    },
    // Split groups from a pick map { hero: groupIndex } -> [[ids]...] with empty groups dropped.
    groups: function (pick, n) {
      var g = []; for (var i = 0; i < n; i++) g.push([]);
      Object.keys(pick).forEach(function (h) { if (pick[h] >= 0 && pick[h] < n) g[pick[h]].push(h); });
      return g.filter(function (x) { return x.length; });
    }
  };

  // ---- screen ----
  var h, btn, sel = null, tab = 'rows', pick = {}, nGroups = 2;
  function D() { return K24UI.D(); }
  function token(id) {
    if (K24UI.face) { try { return K24UI.h('span', { class: 'k24-m-face', html: K24UI.face(id, 40), 'aria-hidden': 'true' }); } catch (e) { /* no face yet */ } }
    return K24UI.h('span', { class: 'k24-m-face k24-m-init', text: K24UI.who(id).replace(/^Sir /, '').charAt(0), 'aria-hidden': 'true' });
  }
  function heroBtn(id, extra) {
    var st = K24UI.st, s = K24UI.heroStats(D(), st, id), H = st.heroes[id] || {}, hd = K24UI.heroData(D(), id);
    var b = K24UI.h('button', { type: 'button', class: 'k24-m-hero' + (sel === id ? ' sel' : ''), 'aria-pressed': sel === id ? 'true' : 'false',
      'aria-label': K24UI.who(id) + ', level ' + (H.lv || 1) + ', reach ' + s.reach + (extra ? ', ' + extra : '') }, [
      token(id),
      K24UI.h('span', { class: 'k24-m-txt' }, [K24UI.h('b', { text: K24UI.who(id) }),
        K24UI.h('span', { text: 'Lv ' + (H.lv || 1) + ' · HP ' + (H.hp != null ? H.hp : s.hp) + '/' + s.hp + (hd.row === 'back' ? ' · likes back' : '') })]),
      K24UI.h('span', { class: 'k24-reach r' + s.reach, text: s.reach })]);
    b.addEventListener('click', function () { sel = sel === id ? null : id; draw(); });
    return b;
  }
  var host0 = null;
  function draw() { if (!host0) return; K24UI.clear(host0); render(host0); }
  function tryForm(f, added) {
    var st = K24UI.st, r = RPG.k24SetParty(D(), st, f.front, f.back);
    if (!r.ok) { K24UI.toast('Cannot: ' + r.why); return false; }
    // the player's party order (engine/lineup.js): a knight back from the bench takes their saved row and place;
    // any other move here is the player's choice too, so the saved order follows it
    if (st.lineup && RPG.k24LineupNote) { if (added) RPG.k24LineupApply(D(), st); RPG.k24LineupNote(st); }
    (r.ups || []).forEach(function (u) { K24UI.toast(K24UI.who(u.hero) + ' caught up: Lv ' + u.from + ' to ' + u.to); });
    K24UI.save(); return true;
  }
  function slot(row, i, f) {
    var id = f[row][i], b;
    if (id) {
      b = heroBtn(id, row + ' row');
      b.classList.add('in-slot');
      b.addEventListener('click', function (e) {
        if (sel && sel !== id) { e.stopImmediatePropagation(); var nf = P.place(f, sel, row, i); sel = null; tryForm(nf); draw(); }
      }, true);
    } else {
      b = K24UI.h('button', { type: 'button', class: 'k24-m-empty', text: sel ? 'Put ' + K24UI.who(sel) + ' here' : 'Empty', 'aria-label': (sel ? 'Put ' + K24UI.who(sel) + ' in ' : 'Empty ') + row + ' row slot ' + (i + 1) });
      b.addEventListener('click', function () { if (!sel) return; var nf = P.place(f, sel, row, i); sel = null; tryForm(nf); draw(); });
    }
    return b;
  }
  function render(host) {
    var st = K24UI.st, f = K24UI.rows(st);
    K24UI.top(host, 'Party', 'menus');
    var tabs = K24UI.h('div', { class: 'k24-tabs', role: 'tablist' }, [['rows', 'Rows'], ['split', 'Split groups']].map(function (t) {
      return K24UI.h('button', { type: 'button', role: 'tab', class: 'k24-tab', 'aria-selected': tab === t[0] ? 'true' : 'false', text: t[1],
        on: { click: function () { tab = t[0]; sel = null; draw(); } } });
    }));
    host.appendChild(tabs);
    if (st.split) host.appendChild(K24UI.h('p', { class: 'k24-note', text: 'The party is split in ' + st.split.length + ' groups.' }));
    if (tab === 'rows') rows(host, st, f); else split(host, st);
  }
  function rows(host, st, f) {
    host.appendChild(K24UI.h('p', { class: 'k24-note', text: sel ? 'Now tap a slot or a hero to swap with ' + K24UI.who(sel) + '.' : 'Tap a hero, then a slot. Short reach fights from the front row.' }));
    [['front', FRONT, 'Front row'], ['back', BACK, 'Back row']].forEach(function (r) {
      var box = K24UI.h('section', { class: 'k24-m-row k24-m-' + r[0], 'aria-label': r[2] }, [K24UI.h('h2', { text: r[2] + ' (' + f[r[0]].length + '/' + r[1] + ')' })]);
      var grid = K24UI.h('div', { class: 'k24-m-grid' });
      for (var i = 0; i < r[1]; i++) grid.appendChild(slot(r[0], i, f));
      box.appendChild(grid); host.appendChild(box);
    });
    var bench = P.roster(D(), st).filter(function (x) { return st.party.indexOf(x) < 0; });
    var bb = K24UI.h('section', { class: 'k24-m-row k24-m-bench', 'aria-label': 'Bench' }, [K24UI.h('h2', { text: 'Bench (' + bench.length + ')' })]);
    if (!bench.length) bb.appendChild(K24UI.h('p', { class: 'k24-note', text: 'New knights join as seats light.' }));
    var grid = K24UI.h('div', { class: 'k24-m-grid' });
    bench.forEach(function (id) { grid.appendChild(heroBtn(id, 'on the bench')); });
    bb.appendChild(grid); host.appendChild(bb);
    if (sel) {
      var inParty = st.party.indexOf(sel) >= 0, likes = K24UI.heroData(D(), sel).row;
      host.appendChild(K24UI.h('div', { class: 'k24-row k24-m-acts' }, [
        inParty ? K24UI.btn('To the bench', function () { var nf = P.bench(f, sel); sel = null; tryForm(nf); draw(); })
          : K24UI.btn('Add to party', function () { var nf = P.add(f, sel, likes); if (!nf) { K24UI.toast('Both rows are full. Tap a slot to swap.'); return; } sel = null; tryForm(nf, true); draw(); }, 'primary'),
        K24UI.btn('Cancel', function () { sel = null; draw(); }, 'k24-ghost')]));
    }
  }
  function split(host, st) {
    if (st.split) {
      st.split.forEach(function (g, i) { host.appendChild(K24UI.card('Group ' + (i + 1) + (st.splitAt === i ? ' (on the board)' : ''), g.map(K24UI.who).join(', '))); });
      host.appendChild(K24UI.btn('Meet again (rejoin)', function () { RPG.k24Rejoin(st); K24UI.save(); K24UI.toast('The party is whole again.'); draw(); }, 'primary'));
      return;
    }
    host.appendChild(K24UI.h('p', { class: 'k24-note', text: 'Some roads need two or three groups at once. Pick a group for each hero.' }));
    host.appendChild(K24UI.h('div', { class: 'k24-row' }, [2, 3].map(function (n) {
      return K24UI.h('button', { type: 'button', class: 'k24-btn', 'aria-pressed': nGroups === n ? 'true' : 'false', text: n + ' groups', on: { click: function () { nGroups = n; draw(); } } });
    })));
    P.roster(D(), st).forEach(function (id) {
      var row = K24UI.h('div', { class: 'k24-m-split' }, [token(id), K24UI.h('b', { text: K24UI.who(id) })]);
      var chips = K24UI.h('div', { class: 'k24-m-chips', role: 'radiogroup', 'aria-label': K24UI.who(id) + ' group' });
      for (var g = -1; g < nGroups; g++) (function (g) {
        chips.appendChild(K24UI.h('button', { type: 'button', role: 'radio', class: 'k24-m-chip g' + g, 'aria-checked': (pick[id] == null ? -1 : pick[id]) === g ? 'true' : 'false',
          text: g < 0 ? 'Rest' : String(g + 1), 'aria-label': g < 0 ? 'stays behind' : 'group ' + (g + 1), on: { click: function () { pick[id] = g; draw(); } } }));
      })(g);
      row.appendChild(chips); host.appendChild(row);
    });
    host.appendChild(K24UI.btn('Split the party', function () {
      var r = RPG.k24Split(D(), st, P.groups(pick, nGroups));
      if (!r.ok) { K24UI.toast('Cannot: ' + r.why); return; }
      K24UI.save(); K24UI.toast('Group 1 takes the road first.'); draw();
    }, 'primary'));
  }
  K24UI.screens.muster = {
    open: function (host, a) { host0 = host; sel = null; tab = a.tab === 'split' ? 'split' : 'rows'; pick = {}; render(host); },
    close: function () { host0 = null; }
  };
  h = K24UI.h; btn = K24UI.btn;
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
