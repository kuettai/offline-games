// Pip Parade Errands panel (v1.187.0; rules in errands.js). On the world screen under Start: up to 3 cards, each with the
// goal, its progress and the reward; a done card has a Take button, a random one a New button (the world's errand stays).
// PQErrUI.init(o) with o = { save(), ctx(), write(), refresh(), say(t) }; render() fills #errs; count(S, won) adds a run
// and returns the errands it finished; endNote(list) words for the end panel.
(function (root) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, O = null;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function err() { var s = O.save(); s.err = s.err && s.err.list ? s.err : PQErr.fix(s.err, O.ctx()); return s.err; }
  function init(o) { O = o; var s = O.save(); s.err = PQErr.fix(s.err, O.ctx()); O.write(); $('errs').addEventListener('click', click); }
  function icon(e) { var h = e.rw && e.rw.h || e.h; return '<span class="eic' + (h ? ' c-' + h : ' dust') + '" aria-hidden="true">' + PQArt.svg(h || 'star') + '</span>'; }
  function render() {
    var s = O.save(), c = O.ctx(), open = PQErr.isOpen(c), box = $('errs'), lab = $('l-err');
    box.hidden = lab.hidden = !open;
    if (!open) { box.innerHTML = ''; return; }
    var E = PQErr.fill(err(), c), n = E.list.filter(PQErr.done).length;
    lab.textContent = 'Errands · ' + n + ' of ' + E.list.length + ' done';
    box.innerHTML = E.list.map(function (e, i) {
      var t = PQErr.text(e), d = PQErr.done(e), pct = Math.round(100 * Math.min(1, e.have / e.n));
      return '<div class="err' + (d ? ' done' : '') + (e.w != null ? ' wq' : '') + '">' + icon(e) +
        '<div class="et"><b><span class="lg">' + esc(t.goal) + '</span><span class="sh">' + esc(t.short) + '</span></b>' +
        '<span class="ep"><span class="pr" aria-hidden="true"><i style="width:' + pct + '%"></i></span><small>' + esc(d ? 'Done' : t.prog) + '</small></span></div>' +
        (d ? '<button class="gb sm etk" type="button" data-etake="' + i + '" aria-label="Take: ' + esc(t.reward) + ' for ' + esc(t.goal) + '">Take<small>' + esc(t.reward) + '</small></button>'
          : '<span class="erw" aria-label="Reward ' + esc(t.reward) + '">' + esc(t.reward) + '</span>' + (e.w == null ? '<button class="gb sm enew" type="button" data-enew="' + i + '" aria-label="New errand instead of: ' + esc(t.goal) + '">New</button>' : '')) + '</div>';
    }).join('');
    s.err = E; var sig = JSON.stringify(E); if (sig !== render.sig) { render.sig = sig; O.write(); } // keep the filled list
  }
  function click(ev) {
    var t = ev.target.closest('[data-etake]'), k = ev.target.closest('[data-enew]'), E = err(), c = O.ctx();
    if (t) { var i = +t.getAttribute('data-etake'), e = E.list[i], rw = PQErr.take(E, i, O.save(), c); if (rw) { O.say('Errand done: ' + PQErr.text(e).reward + '.'); O.write(); O.refresh(); focusAt(i); } }
    else if (k) { var j = +k.getAttribute('data-enew'); if (PQErr.skip(E, j, c)) { O.say('New errand: ' + PQErr.text(E.list[E.list.length - 1]).goal + '.'); O.write(); O.refresh(); focusAt(j); } }
  }
  function focusAt(i) { var b = $('errs').querySelectorAll('.err')[i] || $('errs').querySelector('.err'); var f = b && b.querySelector('button'); if (f) f.focus(); }
  function count(S, won) { var E = err(), got = PQErr.count(E, S, won); return got.map(function (i) { return PQErr.text(E.list[i]).goal; }); }
  function endNote(list) { return list && list.length ? '<p class="errd">Errand done: <b>' + list.map(esc).join(', ') + '</b>. Take it on the world screen.</p>' : ''; }
  root.PQErrUI = { init: init, render: render, count: count, endNote: endNote };
})(this);
