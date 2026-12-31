// Pip Knights24 screens (K6): the Seat Board, the Round Oak (K24UI.screens.seatboard { back, tab, seat, who }).
// 24 seats round the Heart Knot as in the castle/ mock: ring + detail card + list. The ring is too small to read at
// 320 wide, so it is the picture and the list carries the words and the taps. Lit seats: face + role; dark seats:
// dashed '?' + a hint (RPG.k24SeatHint, layer by what the player knows). Second tab: Bonds (ui/bonds.js).
// OWNER: K6-B castle. Pure helpers: K24UI.seatLayer(D, st, seat), K24UI.seatRows(D, st), K24UI.seatRing(D, st, sel).
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var h = function () { return K24UI.h.apply(null, arguments); }, btn = function () { return K24UI.btn.apply(null, arguments); };
  function RPG() { return root.RPG || (typeof module !== 'undefined' && module.exports ? require('../k24.js') : null); }
  function chNo(c) { return c === 'void' ? 10 : +String(c || 'ch1').replace('ch', '') || 1; }
  function cap(t) { return t ? t[0].toUpperCase() + t.slice(1) : ''; }

  // seatLayer: 0 = vague (a later chapter), 1 = the board (this chapter), 2 = the stop (an earlier chapter: a missed seat).
  K24UI.seatLayer = function (D, st, seat) {
    var S = D.seats && D.seats[seat], c = S && S.chapter ? chNo(S.chapter) : ((K24UI.castInfo(seat) || {}).ch || 9), now = chNo(st.ch);
    return c > now ? 0 : c === now ? 1 : 2;
  };
  // seatHint(D, st, seat) -> { text, layer, join }: RPG.k24SeatHint at the layer the player knows (K3 gives the wait
  // line while a chapter is closed, late / moved hints, the Last Call hint); RPG.k24CanJoin says when they can join now.
  // Falls back to D.seats[seat].hint, then the preview words, if an engine call fails.
  K24UI.seatHint = function (D, st, seat) {
    var P = RPG(), layer = K24UI.seatLayer(D, st, seat), S = D.seats && D.seats[seat];
    var t = P.k24SeatHint ? K24UI.tryCall(function () { return P.k24SeatHint(D, st, seat, layer); }, '') : '';
    if (!t && S && S.hint) t = S.hint[layer] || S.hint[0];
    if (!t) t = K24UI.previewHint(seat);
    var j = P.k24CanJoin ? K24UI.tryCall(function () { return P.k24CanJoin(D, st, seat); }, null) : null;
    // j.board is checked too: a k24CanJoin that could not find where the seat waits has no board, so no 'join now' tag.
    return { text: t, layer: layer, join: !!(j && j.ok && j.board) };
  };
  // seatRows(D, st) -> 24 rows { seat, no, lit, name, role, hint, layer, join, room, line }
  K24UI.seatRows = function (D, st) {
    var P = RPG();
    return P.k24Ids.seats.map(function (s, i) {
      var lit = !!st.seats[s], T = K24UI.heroText(s), H = lit ? null : K24UI.seatHint(D, st, s), S = D.seats[s] || {};
      return { seat: s, no: S.no || i + 1, lit: lit, name: lit ? T.name : 'Empty', role: cap(T.role),
        hint: H ? H.text : '', layer: H ? H.layer : null, join: H ? H.join : false, room: S.room || null, line: T['catch'] || '' };
    });
  };
  // seatRing(D, st, sel) -> SVG string (aria-hidden picture): wedges, seat numbers, faces or dashed '?', the count.
  K24UI.seatRing = function (D, st, sel) {
    var rows = K24UI.seatRows(D, st), n = rows.length, cx = 180, cy = 180, R0 = 70, R1 = 128, RS = 152, s = '';
    s += '<svg class="k24-ring" viewBox="0 0 360 360" aria-hidden="true" focusable="false">';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (R1 + 6) + '" fill="#a7774b" stroke="#3b2617" stroke-width="3"/>';
    rows.forEach(function (r, i) {
      var a0 = -Math.PI / 2 + (i - 0.5) * 2 * Math.PI / n, a1 = a0 + 2 * Math.PI / n;
      var p = function (rr, a) { return (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1); };
      s += '<path d="M' + p(R0, a0) + ' L' + p(R1, a0) + ' A' + R1 + ' ' + R1 + ' 0 0 1 ' + p(R1, a1) + ' L' + p(R0, a1) + ' A' + R0 + ' ' + R0 + ' 0 0 0 ' + p(R0, a0) + 'Z" fill="' + (i % 2 ? '#e9d3a8' : '#d9b27c') + '"' + (r.lit ? '' : ' opacity=".7"') + '/>';
      var am = a0 + Math.PI / n, tx = cx + (R1 - 16) * Math.cos(am), ty = cy + (R1 - 16) * Math.sin(am);
      s += '<text x="' + tx.toFixed(1) + '" y="' + (ty + 4).toFixed(1) + '" text-anchor="middle" class="k24-ringno">' + r.no + '</text>';
    });
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R0 + '" fill="#fffaf0" stroke="#b8392c" stroke-width="10"/>';
    s += '<path d="M' + cx + ' ' + (cy - 30) + ' c-9 0 -14 7 -10 13 c-7 1 -8 10 -2 13 h24 c6 -3 5 -12 -2 -13 c4 -6 -1 -13 -10 -13z" fill="#5f8a3a" stroke="#3b2617" stroke-width="2"/><path d="M' + cx + ' ' + (cy - 4) + ' v10" stroke="#3b2617" stroke-width="3"/>';
    var lit = RPG().k24SeatCount(st);
    s += '<text x="' + cx + '" y="' + (cy + 30) + '" text-anchor="middle" class="k24-ringcount">' + lit + '/24</text>';
    rows.forEach(function (r, i) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n, x = cx + RS * Math.cos(a), y = cy + RS * Math.sin(a), size = 34;
      var f = r.lit ? K24UI.face(r.seat, 60) : K24UI.faceDark(60);
      if (r.seat === sel) s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="20.5" fill="none" stroke="#b8392c" stroke-width="4"/>';
      s += f.replace('<svg ', '<svg x="' + (x - size / 2).toFixed(1) + '" y="' + (y - size / 2).toFixed(1) + '" ').replace(/width="\d+" height="\d+"/, 'width="' + size + '" height="' + size + '"');
    });
    return s + '</svg>';
  };

  function detail(D, st, r) {
    var kids;
    if (r.lit) {
      kids = [h('span', { class: 'k24-sd-face', html: K24UI.face(r.seat, 76) }), h('div', { class: 'k24-sd-t' }, [h('span', { class: 'k24-note', text: 'Seat ' + r.no }),
        h('h2', { class: 'k24-h2', text: r.name }), h('span', { text: r.role }),
        r.room ? h('span', { class: 'k24-tag gold', text: 'Room: ' + (K24UI.roomWord ? K24UI.roomWord(r.room) : r.room) }) : null,
        r.line ? h('span', { class: 'k24-sd-line', text: '"' + r.line + '"' }) : null])];
    } else {
      kids = [h('span', { class: 'k24-sd-face', html: K24UI.faceDark(76) }), h('div', { class: 'k24-sd-t' }, [h('span', { class: 'k24-note', text: 'Seat ' + r.no }),
        h('h2', { class: 'k24-h2', text: 'Empty seat' }), h('span', { class: 'k24-sd-hint', text: r.hint }),
        h('span', { class: 'k24-tag' + (r.join ? ' gold' : ''), text: r.join ? 'Can join now' : ['Far off: a later chapter', 'This chapter: look on the road', 'Missed: go back and look'][r.layer] })])];
    }
    return h('div', { class: 'k24-seatdetail' + (r.lit ? ' lit' : ' dark'), 'aria-live': 'polite' }, kids);
  }

  K24UI.screens.seatboard = {
    open: function (host, a) {
      var D = K24UI.D(), st = K24UI.st, tab = a.tab === 'bonds' ? 'bonds' : 'seats', back = a.back || 'castle';
      var goBack = function () { if (typeof back === 'object') K24UI.go(back.screen, back.args || {}); else K24UI.go(back, {}); };
      host.classList.add('k24-seatboard');
      K24UI.top(host, 'The Round Oak', goBack);
      host.appendChild(h('div', { class: 'k24-bunting' }));
      var tabs = h('div', { class: 'k24-tabs', role: 'tablist', 'aria-label': 'Round Oak' });
      [['seats', 'Seats ' + RPG().k24SeatCount(st) + '/24'], ['bonds', 'Bonds']].forEach(function (t) {
        tabs.appendChild(h('button', { type: 'button', role: 'tab', class: 'k24-tab', 'aria-selected': t[0] === tab ? 'true' : 'false', text: t[1], 'data-tab': t[0],
          on: { click: function () { K24UI.go('seatboard', { back: back, tab: t[0] }); } } }));
      });
      host.appendChild(tabs);
      if (tab === 'bonds') { K24UI.bondsView(host, a); return; }
      var rows = K24UI.seatRows(D, st), sel = a.seat || null;
      // KI fix round 1: open on a seat that can join now, when there is one
      var cur = rows.filter(function (r) { return r.seat === sel; })[0] || rows.filter(function (r) { return r.join; })[0] || rows.filter(function (r) { return r.lit; }).pop() || rows[0];
      var ring = h('div', { class: 'k24-ringwrap', html: K24UI.seatRing(D, st, a.seat || cur.join ? cur.seat : null) });
      var det = h('div', {}, [detail(D, st, cur)]);
      host.appendChild(ring); host.appendChild(det);
      var list = h('div', { class: 'k24-seatlist' });
      rows.forEach(function (r) {
        list.appendChild(h('button', { type: 'button', class: 'k24-seatrow' + (r.lit ? ' lit' : ' dark'), 'data-seat': r.seat, 'aria-pressed': r.seat === cur.seat && a.seat ? 'true' : 'false',
          'aria-label': 'Seat ' + r.no + ': ' + (r.lit ? r.name + ', ' + r.role : 'empty. ' + r.hint + (r.join ? ' Can join now.' : '')),
          on: { click: function () {
            det.innerHTML = ''; det.appendChild(detail(D, st, r)); ring.innerHTML = K24UI.seatRing(D, st, r.seat);
            [].forEach.call(list.querySelectorAll('.k24-seatrow'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-seat') === r.seat)); });
            if (det.scrollIntoView) det.scrollIntoView({ block: 'nearest', behavior: K24UI.calm() ? 'auto' : 'smooth' });
          } } }, [h('span', { class: 'k24-sr-no', text: String(r.no) }), h('span', { class: 'k24-sr-face', html: r.lit ? K24UI.face(r.seat, 36) : K24UI.faceDark(36) }),
          h('span', { class: 'k24-sr-t' }, [h('b', { text: r.name }), h('span', { text: r.lit ? r.role : r.hint }), r.join ? h('span', { class: 'k24-tag gold', text: 'Can join now' }) : null])]));
      });
      host.appendChild(list);
      host.appendChild(h('p', { class: 'k24-note', text: 'Solid: a lit seat. Dashed: an empty seat and its hint. Each seat adds a room to Ringmoot.' }));
    },
    close: function () {}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
