// Chinese Chess openings: the shared page state and the list screen (two tabs: Red openings, you move first 先手;
// Black defences, you move second 後手). The walkthrough, Try it and Play from here are xiangqi-openings-walk.js.
// Save: og.xiangqi.openings { v: 1, seen: { id: 1 } } (xiangqi-openings.js clean).
(function () {
  'use strict';
  var XO = window.XiangqiOpenings, B = window.XQOBoard;
  var SET_KEY = 'og.xiangqi.settings';
  var $ = function (id) { return document.getElementById(id); };
  var I = function (d, w) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var IC = {
    tick: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 2.4),
    tip: I('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
    bad: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>'),
    prev: I('<path d="M15 6l-6 6 6 6"/>'), next: I('<path d="M9 6l6 6-6 6"/>'),
    again: I('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/>')
  };
  function load() { try { return XO.clean(JSON.parse(localStorage.getItem(XO.KEY))); } catch (e) { return XO.clean(null); } }
  var U = {
    IC: IC, save: load(), tab: 'r',
    write: function () { try { localStorage.setItem(XO.KEY, JSON.stringify(U.save)); } catch (e) { /* storage full or blocked */ } },
    esc: function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); },
    look: function () {
      try { var s = JSON.parse(localStorage.getItem(SET_KEY)); return s && window.XiangqiArt.parseLook(s) || 'trad'; } catch (e) { return 'trad'; }
    },
    screen: function (id) {
      ['list', 'walk'].forEach(function (k) { $('scr-' + k).hidden = k !== id; });
      document.body.dataset.screen = id;
      window.scrollTo(0, 0);
    },
    title: function (html, end) { $('title').innerHTML = html; $('bar-end').innerHTML = end || ''; },
    // 'Central Cannon 中炮' (long names: Chinese only in the bar)
    name: function (o, short) {
      return (short && o.en.length > 16 ? '' : U.esc(o.en) + ' ') + '<span class="zh" lang="zh-Hant">' + o.zh + '</span>';
    },
    toGame: function () { location.href = './?new'; },
    // The header's Exit reads Back and goes one level up; so do Esc and the phone's or browser's back (one history
    // entry), as js/app.js OGBack does on the game's own pages.
    // shortcut: js/app.js only knows index.html and puzzles.html as game pages; when it learns openings.html, use OGBack.set.
    setBack: function (fn) {
      backFn = fn;
      var a = document.querySelector('header.bar a[data-exit]');
      if (a) { a.classList.add('is-back'); a.innerHTML = BACK_ICON + ' Back'; a.setAttribute('aria-label', 'Back'); }
      if (!pushed) { try { history.pushState({ xoBack: 1 }, '', location.href); pushed = true; } catch (e) { /* no history: the button and Esc still work */ } }
    }
  };
  var backFn = null, pushed = false;
  var BACK_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('header.bar a[data-exit]');
    if (!a || !backFn) return;
    e.preventDefault();
    backFn();
  });
  window.addEventListener('popstate', function () {
    if (!pushed) return;
    pushed = false;
    if (backFn) backFn();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || e.defaultPrevented || !backFn || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); backFn();
  });
  window.XQOUI = U;

  function row(o) {
    var ns = XO.notes(o), n = ns[o.side === 'r' ? 0 : 1], seen = !!U.save.seen[o.id];
    return '<button class="xo-op" type="button" data-id="' + o.id + '" aria-label="' + U.esc(o.en) + ', ' + o.steps.length + ' steps' + (seen ? ', seen' : '') + '">' +
      '<span class="thumb">' + B.mini(o) + '</span>' +
      '<span class="mid"><span class="nm">' + U.esc(o.en) + ' <span class="zh" lang="zh-Hant">' + o.zh + '</span></span>' +
      '<span class="mv">' + (o.side === 'b' ? '<span class="vs">vs <span class="zh">' + ns[0].zh + '</span> \u2192 </span>' : '') +
      '<span class="zh">' + n.zh + '</span> \u00b7 ' + n.wxf + '</span><span class="sub">' + U.esc(o.tag) + '</span></span>' +
      '<span class="rt">' + (seen ? '<span class="ok">' + IC.tick + ' seen</span>' : '') + o.steps.length + ' steps</span></button>';
  }
  U.showList = function (tab) {
    if (tab) U.tab = tab;
    var list = XO.LIST.filter(function (o) { return o.side === U.tab; });
    var seenAll = XO.LIST.filter(function (o) { return U.save.seen[o.id]; }).length;
    var seenHere = list.filter(function (o) { return U.save.seen[o.id]; }).length;
    U.title('Openings <span class="zh" lang="zh-Hant">\u958b\u5c40</span>', '<span id="seen-total">' + seenAll + ' / ' + XO.LIST.length + '</span><span class="sr-only"> seen</span>');
    document.querySelectorAll('#xo-tabs .btn').forEach(function (b) {
      var on = b.dataset.tab === U.tab;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.classList.toggle('on', on);
      b.tabIndex = on ? 0 : -1;
    });
    var red = U.tab === 'r';
    $('xo-sec').innerHTML = '<span class="gl' + (red ? '' : ' b') + '" aria-hidden="true">' + (red ? '\u5e25' : '\u5c07') + '</span>' +
      '<h2>' + (red ? 'Red openings' : 'Black defences') + '</h2><span class="zh" lang="zh-Hant">' + (red ? '\u7d05\u65b9 \u5148\u624b' : '\u9ed1\u65b9 \u5f8c\u624b') + '</span>' +
      '<span class="n">' + seenHere + ' / ' + list.length + '</span>';
    $('xo-sub').textContent = red ? 'You move first. You choose the plan.' : 'Red moved first. Here is how to answer.';
    $('xo-rows').innerHTML = list.map(row).join('');
    U.screen('list');
    U.setBack(U.toGame);
  };
  $('xo-tabs').addEventListener('click', function (e) {
    var b = e.target.closest('.btn');
    if (b && b.dataset.tab !== U.tab) U.showList(b.dataset.tab);
  });
  $('xo-tabs').addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    U.showList(U.tab === 'r' ? 'b' : 'r');
    document.querySelector('#xo-tabs .btn.on').focus();
  });
  $('xo-rows').addEventListener('click', function (e) {
    var b = e.target.closest('.xo-op');
    if (b) U.open(XO.byId(b.dataset.id), 0);
  });
})();
