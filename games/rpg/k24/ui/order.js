// Pip Knights24 screens: Party order (RPG-RULES 8). An Order button sits beside Book in the board, town, dungeon and
// walk top bars (K24UI.orderBtn). The screen: the two rows as the fight shows them (battle-ui-v2: back row behind,
// front row near), then a card per knight in the front row and the back row. Tap two knights to swap them (row and
// place), use up / down to move one place in a row, or the row button to move a knight to the other row. Row sizes
// and the rest are K1's rules (RPG.k24SetLineup: front 1-3, back 0-2); the screen shows its why text. Every change
// saves at once; every fight starts in these rows (engine/lineup.js).
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var RPG = function () { return root.RPG; };
  var h, pick = null, back = null, host0 = null;
  var ROWS = [['front', 'Front row'], ['back', 'Back row']];

  // the Order button (rule 8): beside Book
  // An icon button (css/order.css; the word Order is for screen readers and the tooltip), and the gold sits under
  // Order + Book, so the top-bar title keeps the room it has without Order.
  var ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 20V5M3 9l4-4 4 4M17 4v15M13 15l4 4 4-4"/></svg>';
  K24UI.orderBtn = function (bk) {
    return K24UI.h('button', { type: 'button', class: 'k24-btn k24-bookbtn k24-orderbtn', 'aria-label': 'Party order: who stands where', title: 'Party order', 'data-order': '1',
      on: { click: function () { K24UI.go('order', { back: bk }); } } }, [
      K24UI.h('span', { class: 'k24o-ic', html: ICON, 'aria-hidden': 'true' }), K24UI.h('span', { class: 'k24o-lbl', text: 'Order' })]);
  };

  function D() { return K24UI.D(); }
  function goBack() { pick = null; if (!back) K24UI.go('board', {}); else if (typeof back === 'string') K24UI.go(back, {}); else K24UI.go(back.screen, back.args || {}); }
  function draw(focus) {
    if (!host0) return;
    K24UI.clear(host0); render(host0);
    var f = focus && host0.querySelector(focus);
    if (f && f.disabled) f = f.parentNode.querySelector('button:not([disabled])');
    if (f) f.focus();
  }
  function setRows(front, back2, msg, focus) {
    var r = RPG().k24SetLineup(D(), K24UI.st, front, back2);
    if (!r.ok) { K24UI.toast('Cannot: ' + r.why); draw(focus); return; }
    K24UI.save(); K24UI.say(msg + ' Order saved.'); draw(focus);
  }
  function rowsNow() { var f = K24UI.rows(K24UI.st); return { front: f.front.slice(), back: f.back.slice() }; }
  function where(f, id) { var r = f.front.indexOf(id) >= 0 ? 'front' : 'back'; return { row: r, i: f[r].indexOf(id) }; }
  function tap(id) {
    if (!pick || pick === id) { pick = pick === id ? null : id; draw('[data-pick="' + id + '"]'); return; }
    var f = rowsNow(), a = where(f, pick), c = where(f, id), p = pick;
    f[a.row][a.i] = id; f[c.row][c.i] = p; pick = null;
    setRows(f.front, f.back, K24UI.who(p) + ' and ' + K24UI.who(id) + ' swapped.', '[data-pick="' + id + '"]');
  }
  function move(id, d) {
    var f = rowsNow(), w = where(f, id), j = w.i + d, R = f[w.row];
    if (j < 0 || j >= R.length) return;
    R[w.i] = R[j]; R[j] = id; pick = null;
    setRows(f.front, f.back, K24UI.who(id) + ' moved ' + (d < 0 ? 'up' : 'down') + '.', '[data-mv="' + id + ',' + d + '"]');
  }
  function flip(id) {
    var f = rowsNow(), w = where(f, id), to = w.row === 'front' ? 'back' : 'front';
    f[w.row].splice(w.i, 1); f[to].push(id); pick = null;
    setRows(f.front, f.back, K24UI.who(id) + ' is in the ' + to + ' row.', '[data-row="' + id + '"]');
  }
  function fig(id, row) {
    var A = K24UI.fight5Art, s = K24UI.heroStats(D(), K24UI.st, id);
    return h('div', { class: 'k24o-fig' + (pick === id ? ' sel' : ''), 'data-fig': id, 'data-frow': row, html: A && A.heroSvg ? A.heroSvg(id, s.reach) : '' });
  }
  function stage(f) {
    return h('div', { class: 'k24o-stage', 'aria-hidden': 'true' }, [
      h('div', { class: 'k24o-band back' }, [h('span', { class: 'k24o-rt', text: 'BACK' })].concat(f.back.map(function (id) { return fig(id, 'back'); }))),
      h('div', { class: 'k24o-band front' }, [h('span', { class: 'k24o-rt', text: 'FRONT' })].concat(f.front.map(function (id) { return fig(id, 'front'); })))]);
  }
  function face(id) {
    if (K24UI.face) { try { return h('span', { class: 'k24-m-face', html: K24UI.face(id, 40), 'aria-hidden': 'true' }); } catch (e) { /* no face yet */ } }
    return h('span', { class: 'k24-m-face k24-m-init', text: K24UI.who(id).charAt(0), 'aria-hidden': 'true' });
  }
  function card(id, row, i, n, f, no) {
    var st = K24UI.st, s = K24UI.heroStats(D(), st, id), H = st.heroes[id] || {}, nm = K24UI.who(id), other = row === 'front' ? 'back' : 'front';
    var full = f[other].length >= (other === 'front' ? RPG().k24Tune.frontSize : RPG().k24Tune.partySize - RPG().k24Tune.frontSize);
    var last = row === 'front' && f.front.length === 1;
    return h('li', { class: 'k24o-card' + (pick === id ? ' sel' : ''), 'data-po': id }, [
      h('span', { class: 'k24o-no', text: String(no), 'aria-hidden': 'true' }),
      h('button', { type: 'button', class: 'k24o-who', 'data-pick': id, 'aria-pressed': pick === id ? 'true' : 'false',
        'aria-label': nm + ', ' + row + ' row, place ' + (i + 1) + ' of ' + n + (pick && pick !== id ? '. Tap to swap with ' + K24UI.who(pick) : ''), on: { click: function () { tap(id); } } }, [
        face(id), h('span', { class: 'k24-m-txt' }, [h('b', { text: nm }), h('span', { text: 'Lv ' + (H.lv || 1) + ' · SPD ' + (s.spd != null ? s.spd : '?') })])]),
      h('span', { class: 'k24-reach r' + s.reach, text: s.reach, title: 'Reach ' + s.reach }),
      h('span', { class: 'k24o-mv' }, [
        h('button', { type: 'button', class: 'k24o-row', 'data-row': id, text: row === 'front' ? 'To back' : 'To front', disabled: full || last,
          'aria-label': 'Move ' + nm + ' to the ' + other + ' row' + (full ? ' (full)' : last ? ' (the front row needs someone)' : ''), on: { click: function () { flip(id); } } }),
        h('button', { type: 'button', class: 'k24o-ar', 'data-mv': id + ',-1', text: '\u25B2', 'aria-label': 'Move ' + nm + ' up', disabled: i === 0, on: { click: function () { move(id, -1); } } }),
        h('button', { type: 'button', class: 'k24o-ar', 'data-mv': id + ',1', text: '\u25BC', 'aria-label': 'Move ' + nm + ' down', disabled: i === n - 1, on: { click: function () { move(id, 1); } } })])]);
  }
  function render(host) {
    var st = K24UI.st, f = rowsNow(), T = RPG().k24Tune, no = 0;
    host.classList.add('k24-room', 'k24o');
    K24UI.top(host, 'Party order', goBack);
    if (st.split) {
      host.appendChild(h('p', { class: 'k24-note', text: 'The party is split in groups. Each group stands in its own rows until they meet again.' }));
      host.appendChild(h('div', { class: 'k24-row' }, [K24UI.btn('Back', goBack, 'primary')]));
      return;
    }
    host.appendChild(stage(f));
    host.appendChild(h('p', { class: 'k24-note k24o-tip', id: 'k24o-tip', text: pick ? 'Now tap the knight to swap with ' + K24UI.who(pick) + '.' : 'Tap two knights to swap them. Short reach (S) hits only from the front row.' }));
    ROWS.forEach(function (r) {
      var cap = r[0] === 'front' ? T.frontSize : T.partySize - T.frontSize, L = f[r[0]];
      var ol = h('ol', { class: 'k24o-list', 'aria-label': r[1] });
      L.forEach(function (id, i) { ol.appendChild(card(id, r[0], i, L.length, f, ++no)); });
      if (!L.length) ol.appendChild(h('li', { class: 'k24-note k24o-empty', text: 'Empty. Move a knight here with To back.' }));
      host.appendChild(h('section', { class: 'k24-m-row k24-m-' + r[0], 'aria-label': r[1] }, [h('h2', { text: r[1] + ' (' + L.length + '/' + cap + ')' }), ol]));
    });
    host.appendChild(h('p', { class: 'k24-note', text: 'Every fight starts in these rows. Turns still go by SPD. A knight who goes to the bench keeps this place for when they come back.' }));
    host.appendChild(h('div', { class: 'k24-row' }, [K24UI.btn('Back', goBack, 'primary', { id: 'k24o-back' })]));
  }
  K24UI.screens.order = {
    open: function (host, a) { h = K24UI.h; host0 = host; back = a.back || null; pick = null; render(host); },
    close: function () { host0 = null; pick = null; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
