// Stats page: one section per registered game (see js/stats.js), with a
// per-game Reset. Built with DOM calls only; nothing here is user HTML.
(function () {
  'use strict';
  var main = document.getElementById('stats');
  var LABELS = { played: 'Played', won: 'Won', winPct: 'Win %', streak: 'Streak', bestStreak: 'Best streak' };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function fmtTime(ms) {
    var t = Math.floor(ms / 1000), m = Math.floor(t / 60), s = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function num(label, value) {
    var d = el('div', 'num');
    d.appendChild(el('dt', null, label));
    d.appendChild(el('dd', null, String(value)));
    return d;
  }

  function section(def) {
    var s = Stats.summary(def.id);
    var sec = el('section', 'game');
    sec.id = 'stats-' + def.id;
    sec.dataset.game = def.id;
    var head = el('div', 'game-head');
    head.appendChild(el('h2', null, def.name));
    var play = el('a', 'btn', 'Play');
    play.href = '../' + def.href;
    head.appendChild(play);
    sec.appendChild(head);

    var nums = el('dl', 'nums');
    def.fields.forEach(function (f) {
      var id = typeof f === 'string' ? f : f.id;
      var label = (typeof f === 'object' && f.label) || LABELS[id] || id;
      var n = num(label, s[id] != null ? s[id] : 0);
      n.dataset.field = id;
      nums.appendChild(n);
    });
    (def.sums || []).forEach(function (x) {
      var n = num(x.label, s.sums[x.key] || 0);
      n.dataset.field = 'sum-' + x.key;
      nums.appendChild(n);
    });
    (def.maxes || []).forEach(function (x) {
      var v = s.max && s.max[x.key] != null ? String(s.max[x.key]) : '\u2013';
      var n = num(x.label, v);
      n.dataset.field = 'max-' + x.key;
      nums.appendChild(n);
    });
    // One level only (2048): its best is one more number, not a table.
    var one = def.best && def.levels && def.levels.length === 1;
    if (one) {
      var b1 = s.best[def.levels[0].id] || {};
      var n1 = num(def.levels[0].label || (def.best === 'time' ? 'Best time' : 'Best score'),
        def.best === 'time' ? (b1.timeMs > 0 ? fmtTime(b1.timeMs) : '–') : (b1.score > 0 ? String(b1.score) : '–'));
      n1.dataset.field = 'best-' + def.levels[0].id;
      nums.appendChild(n1);
    }
    sec.appendChild(nums);

    if (def.best && def.levels && !one) {
      var t = el('table', 'best');
      var cap = el('caption', null, def.best === 'time' ? 'Best time' : 'Best score');
      t.appendChild(cap);
      var sp = def.split;
      if (sp) {  // Sudoku: Normal | Assist columns
        var hr = el('tr');
        hr.appendChild(el('td'));
        hr.appendChild(el('th', null, sp.main));
        hr.appendChild(el('th', null, sp.label));
        hr.lastChild.scope = hr.children[1].scope = 'col';
        var th = el('thead');
        th.appendChild(hr);
        t.appendChild(th);
      }
      var tb = el('tbody');
      var cell = function (id) {
        var b = s.best[id] || {};
        var v = def.best === 'time' ? (b.timeMs > 0 ? fmtTime(b.timeMs) : '–') : (b.score > 0 ? String(b.score) : '–');
        var td = el('td', null, v);
        td.dataset.level = id;
        return td;
      };
      def.levels.forEach(function (lv) {
        var tr = el('tr');
        tr.dataset.level = lv.id;
        tr.appendChild(el('th', null, lv.label));
        tr.appendChild(cell(lv.id));
        if (sp) tr.appendChild(cell(lv.id + sp.suffix));
        tb.appendChild(tr);
      });
      t.appendChild(tb);
      sec.appendChild(t);
    }

    if (def.dist) {
      var counts = [], most = 0;
      for (var i = 1; i <= def.dist.max; i++) {
        counts.push(s.dist[i] || 0);
        most = Math.max(most, s.dist[i] || 0);
      }
      var box = el('figure', 'dist');
      box.appendChild(el('figcaption', null, def.dist.label));
      var ol = el('ol');
      counts.forEach(function (c, i) {
        var li = el('li');
        li.dataset.n = i + 1;
        li.appendChild(el('span', 'dist-n', String(i + 1)));
        var bar = el('span', 'dist-bar');
        // Each bar is a share of the longest one, never shorter than its count.
        bar.style.setProperty('--w', most ? (c / most) : 0);
        bar.appendChild(el('b', null, String(c)));
        li.appendChild(bar);
        li.setAttribute('aria-label', (i + 1) + ': ' + c + (c === 1 ? ' game' : ' games'));
        ol.appendChild(li);
      });
      box.appendChild(ol);
      sec.appendChild(box);
    }

    var empty = !s.played && !Object.keys(s.best).length;
    if (empty) sec.appendChild(el('p', 'empty', 'No games yet.'));
    var reset = el('button', 'btn reset', 'Reset ' + def.name + ' stats');
    reset.type = 'button';
    reset.disabled = empty;
    reset.addEventListener('click', function () {
      if (!window.confirm('Reset all ' + def.name + ' stats? This cannot be undone.')) return;
      Stats.reset(def.id);
      render();
      var again = document.querySelector('#stats-' + CSS.escape(def.id) + ' h2');
      if (again) { again.tabIndex = -1; again.focus(); }
    });
    sec.appendChild(reset);
    return sec;
  }

  function render() {
    main.textContent = '';
    Stats.games().forEach(function (def) { main.appendChild(section(def)); });
  }

  render();
  // Back from a game restores this page from the browser cache: refresh the numbers.
  window.addEventListener('pageshow', function (e) { if (e.persisted) render(); });
})();
