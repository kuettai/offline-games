// One game's stats as DOM (v1.211.0; was the body of the old Stats page, stats/stats-page.js). Used by the
// Stats part of each game's (i) sheet on the home page (js/menu/stats.js). Built with DOM calls only; nothing
// here is user HTML. Reads js/stats.js (the same og.stats.v1 key as before: nothing is moved or reset).
//   StatsView.section(doc, def, { href, head, onReset }) -> <section id="stats-<def.id>" class="game">
//   StatsView.has(def)   -> true when that Stats id has anything to show
//   StatsView.key(def)   -> { label, value } its one key number, for the Stats list
(function (root) {
  'use strict';
  var LABELS = { played: 'Played', won: 'Won', winPct: 'Win %', streak: 'Streak', bestStreak: 'Best streak' };
  function S() { return root.Stats; }

  function el(doc, tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function fmtTime(ms) {
    var t = Math.floor(ms / 1000), m = Math.floor(t / 60), s = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function bestText(def, b) {
    b = b || {};
    return def.best === 'time' ? (b.timeMs > 0 ? fmtTime(b.timeMs) : '\u2013') : (b.score > 0 ? String(b.score) : '\u2013');
  }
  function num(doc, label, value, field) {
    var d = el(doc, 'div', 'num');
    d.appendChild(el(doc, 'dt', null, label));
    d.appendChild(el(doc, 'dd', null, String(value)));
    d.dataset.field = field;
    return d;
  }
  function fieldOf(f) { return typeof f === 'string' ? { id: f, label: LABELS[f] || f } : { id: f.id, label: f.label || LABELS[f.id] || f.id }; }

  function has(def) {
    var s = S().summary(def.id);
    return !!(s.played || s.won || Object.keys(s.best).length);
  }
  // The number the Stats list shows: the "won" count under its own name (Solved, Runs won) once there is one,
  // else a one-level best (2048's Best score), else the first field (Played).
  function key(def) {
    var s = S().summary(def.id), fs = def.fields.map(fieldOf), w = fs.filter(function (x) { return x.id === 'won'; })[0];
    if (w && s.won > 0) return { label: w.label, value: s.won };
    var lv = def.best && def.levels && def.levels.length === 1 && def.levels[0];
    if (lv && s.best[lv.id] && bestText(def, s.best[lv.id]) !== '\u2013') return { label: lv.label || 'Best', value: bestText(def, s.best[lv.id]) };
    var f = fs[0];
    if (f) return { label: f.label, value: s[f.id] != null ? s[f.id] : 0 };
    return { label: 'Played', value: s.played || 0 };
  }

  function section(doc, def, o) {
    o = o || {};
    var s = S().summary(def.id);
    var sec = el(doc, 'section', 'game');
    sec.id = 'stats-' + def.id;
    sec.dataset.game = def.id;
    // A game with more than one Stats id (Hidden Digits: Division, Multiplication) names each, with its own Play.
    if (o.head) {
      var head = el(doc, 'div', 'game-head');
      head.appendChild(el(doc, 'h4', null, def.name));
      var play = el(doc, 'a', 'btn', 'Play');
      play.href = (o.href || '') + def.href;
      head.appendChild(play);
      sec.appendChild(head);
    }

    var nums = el(doc, 'dl', 'nums');
    def.fields.forEach(function (f) {
      f = fieldOf(f);
      nums.appendChild(num(doc, f.label, s[f.id] != null ? s[f.id] : 0, f.id));
    });
    (def.sums || []).forEach(function (x) { nums.appendChild(num(doc, x.label, s.sums[x.key] || 0, 'sum-' + x.key)); });
    (def.maxes || []).forEach(function (x) {
      nums.appendChild(num(doc, x.label, s.max && s.max[x.key] != null ? String(s.max[x.key]) : '\u2013', 'max-' + x.key));
    });
    // One level only (2048): its best is one more number, not a table.
    var one = def.best && def.levels && def.levels.length === 1;
    if (one) {
      var lv = def.levels[0];
      nums.appendChild(num(doc, lv.label || (def.best === 'time' ? 'Best time' : 'Best score'), bestText(def, s.best[lv.id]), 'best-' + lv.id));
    }
    sec.appendChild(nums);

    if (def.best && def.levels && !one) {
      var t = el(doc, 'table', 'best');
      t.appendChild(el(doc, 'caption', null, def.best === 'time' ? 'Best time' : 'Best score'));
      var sp = def.split;
      if (sp) {  // Sudoku: Normal | Assist columns
        var hr = el(doc, 'tr');
        hr.appendChild(el(doc, 'td'));
        hr.appendChild(el(doc, 'th', null, sp.main));
        hr.appendChild(el(doc, 'th', null, sp.label));
        hr.lastChild.scope = hr.children[1].scope = 'col';
        var th = el(doc, 'thead');
        th.appendChild(hr);
        t.appendChild(th);
      }
      var tb = el(doc, 'tbody');
      var cell = function (id) {
        var td = el(doc, 'td', null, bestText(def, s.best[id]));
        td.dataset.level = id;
        return td;
      };
      def.levels.forEach(function (lv) {
        var tr = el(doc, 'tr');
        tr.dataset.level = lv.id;
        tr.appendChild(el(doc, 'th', null, lv.label));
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
      var box = el(doc, 'figure', 'dist');
      box.appendChild(el(doc, 'figcaption', null, def.dist.label));
      var ol = el(doc, 'ol');
      counts.forEach(function (c, i) {
        var li = el(doc, 'li');
        li.dataset.n = i + 1;
        li.appendChild(el(doc, 'span', 'dist-n', String(i + 1)));
        var bar = el(doc, 'span', 'dist-bar');
        // Each bar is a share of the longest one, never shorter than its count.
        bar.style.setProperty('--w', most ? (c / most) : 0);
        bar.appendChild(el(doc, 'b', null, String(c)));
        li.appendChild(bar);
        li.setAttribute('aria-label', (i + 1) + ': ' + c + (c === 1 ? ' game' : ' games'));
        ol.appendChild(li);
      });
      box.appendChild(ol);
      sec.appendChild(box);
    }

    var empty = !s.played && !Object.keys(s.best).length;
    if (empty) sec.appendChild(el(doc, 'p', 'empty', 'No games yet.'));
    var reset = el(doc, 'button', 'reset', 'Reset ' + def.name + ' stats');
    reset.type = 'button';
    reset.disabled = empty;
    reset.addEventListener('click', function () {
      if (!root.confirm('Reset all ' + def.name + ' stats? This cannot be undone.')) return;
      S().reset(def.id);
      if (o.onReset) o.onReset(def.id);
    });
    sec.appendChild(reset);
    return sec;
  }

  root.StatsView = { section: section, has: has, key: key, fmtTime: fmtTime };
})(typeof window !== 'undefined' ? window : globalThis);
