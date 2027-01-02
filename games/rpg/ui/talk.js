// RPG UI: talking to a person in a walkable town. The talk panel shows their face, name tag and one bubble at a
// time (Next / Bye); after the last line it offers what they do: take their job, answer their riddle, turn a job
// in, or open the shop, a rest or the Job Board. The talk script comes from the engine (RPG.npcTalk).
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI, doc = root.document;
  var T = null;   // { npc, s: script, i: line, q: question, end: words shown after a choice }

  function person(id) { return (ui.D.people && ui.D.people[id]) || ui.D.heroes[id] || { name: '', color: '#fff' }; }
  ui.talking = function () { return !!T; };
  ui.talkEnd = function () { T = null; var b = ui.$('dg-talk'); if (b) b.innerHTML = ''; if (ui.screens.dungeon.redraw) ui.screens.dungeon.redraw(); };
  ui.talk = function (npc, key) {
    T = { npc: npc, key: key || npc.who, s: RPG.npcTalk(ui.D, ui.S, npc), i: 0, q: null, end: null };
    // a person who gives something once (a Combo Book entry): it is theirs now, and the last line says so
    var g = RPG.npcGift(ui.D, ui.S, npc);
    if (g) {
      (g.book || []).forEach(function (c) { T.s.lines.push('New combo! ' + ui.D.combos[c].name + ' is in the Combo Book.'); });
      (g.items || []).forEach(function (it) { T.s.lines.push('You got ' + ui.name(it) + '.'); });
      ui.save();
    }
    draw(true);
  };

  function btn(id, label, go) { return '<button class="rp-btn' + (go ? ' go' : '') + '" id="' + id + '" type="button">' + ui.esc(label) + '</button>'; }
  function draw(pop) {
    var box = ui.$('dg-talk'); if (!box || !T) return;
    var D = ui.D, s = T.s, P = person(s.who), text, acts = '', last = T.i >= s.lines.length - 1;
    if (T.end != null) { text = T.end; acts = btn('tk-bye', 'Bye', true); }
    else if (T.q) {
      text = 'Question ' + (T.q.i + 1) + ' of ' + D.jobs[T.q.job].need.asks.length + ':';
      acts = T.q.opts.map(function (o, k) { return '<button class="rp-btn" data-ans="' + k + '" type="button">' + ui.esc(o) + '</button>'; }).join('');
    } else {
      text = s.lines[T.i] || '';
      if (!last) acts = btn('tk-bye', 'Bye') + btn('tk-next', 'Next (' + (T.i + 1) + '/' + s.lines.length + ')', true);
      else if (s.offer) acts = btn('tk-bye', 'Not now') + btn('tk-take', 'Take the job', true);
      else if (s.ask) acts = btn('tk-bye', 'Not now') + btn('tk-ask', 'Ask me!', true);
      else if (s.turnIn) acts = btn('tk-turn', 'Turn in the job', true);
      else if (s.then === 'shop') acts = btn('tk-bye', 'Bye') + btn('tk-shop', 'Shop', true);
      else if (s.then === 'rest') acts = btn('tk-bye', 'Bye') + btn('tk-rest', 'Rest (' + RPG.innCost(D, ui.S, ui.S.dg && ui.S.dg.id) + ' g)', true);
      else if (s.then === 'jobs') acts = btn('tk-bye', 'Bye') + btn('tk-jobs', 'See jobs', true);
      else if (s.then === 'travel') acts = btn('tk-bye', 'Bye') + btn('tk-travel', 'See the towns', true);   // the Skiff (ui/travel.js)
      else acts = btn('tk-bye', 'Bye', true);
      if (last && ui.moveActs) acts = ui.moveActs(T) + acts;   // town moves: Read, Challenge, Charm, Show (ui/moves.js)
    }
    box.innerHTML = '<div class="rp-card tk" role="dialog" aria-label="' + ui.esc(P.name) + ' talks"><div class="tk-face" style="background:' + P.color + '">' + (ui.art.face[s.who] ? ui.art.face[s.who]('smile') : '') + '</div>' +
      '<div class="tk-main"><span class="tk-name" style="background:' + P.color + '">' + ui.esc(P.name) + '</span><p class="tk-text' + (pop && !ui.calm() ? ' pop' : '') + '" id="tk-text">' + ui.esc(text) + '</p>' +
      (T.q && T.end == null ? '<p class="tk-q">' + ui.esc(T.q.q) + '</p>' : '') + '<div class="tk-acts">' + acts + '</div></div></div>';
    ui.say(P.name + ': ' + text + (T.q && T.end == null ? ' ' + T.q.q : ''));
    wire();
    var f = box.querySelector('.rp-btn.go') || box.querySelector('.rp-btn'); if (f) f.focus({ preventScroll: true });
  }
  function on(id, fn) { var b = ui.$(id); if (b) b.onclick = fn; }
  function wire() {
    var D = ui.D, S = ui.S, s = T.s;
    on('tk-next', function () { T.i++; draw(true); });
    on('tk-bye', ui.talkEnd);
    on('tk-take', function () {
      RPG.jobTake(D, S, s.offer); ui.save(); ui.toast('Job taken: ' + D.jobs[s.offer].name);
      if (D.jobs[s.offer].need.asks) { T.q = RPG.jobQuestion(D, S, s.offer); return draw(true); }
      T.end = D.jobs[s.offer].wait || 'Thank you!'; draw(true);
    });
    on('tk-ask', function () { T.q = s.ask; draw(true); });
    on('tk-turn', function () { turnIn(s.turnIn); });
    on('tk-shop', function () { var n = T.npc; ui.talkEnd(); ui.show('place', { kind: 'shop', shop: n.shop, name: person(n.who).name, back: 'dungeon' }); });
    on('tk-jobs', function () { ui.talkEnd(); ui.show('place', { kind: 'jobs', back: 'dungeon' }); });
    on('tk-travel', function () { ui.talkEnd(); ui.show('travel'); });
    if (ui.moveWire) ui.moveWire(T, draw);
    on('tk-rest', function () {
      var c = RPG.innCost(D, S, S.dg && S.dg.id);
      if (!RPG.innPay(D, S, S.dg && S.dg.id)) { T.end = 'A room is ' + c + ' gold. Come back when you have it.'; return draw(true); }
      ui.save(); T.end = 'All rested for ' + c + ' gold. Full HP and EN, skills refilled.'; draw(true);
    });
    Array.prototype.forEach.call(ui.$('dg-talk').querySelectorAll('[data-ans]'), function (b) {
      b.onclick = function () {
        var j = T.q.job, r = RPG.jobAnswer(D, S, j, +b.getAttribute('data-ans'));
        ui.save();
        if (r === 'wrong') { T.q = null; T.end = D.jobs[j].wrong || 'Not quite. Try again later.'; return draw(true); }
        if (r === 'right') { T.q = RPG.jobQuestion(D, S, j); return draw(true); }
        T.q = null; turnIn(j);
      };
    });
  }
  function turnIn(j) {
    var D = ui.D, S = ui.S, got = RPG.jobTurnIn(D, S, j);
    if (!got) return ui.talkEnd();
    var f = D.jobs[j].need.flag;
    if (f && D.items[f] && S.items[f] > 0) S.items[f]--;
    T = null; ui.save();
    ui.loot({ title: D.jobs[j].name, note: D.jobs[j].thanks, loot: got, exp: got.exp, ups: got.ups, src: { kind: 'job' }, then: got.scene ? function () { ui.play(got.scene, 'dungeon'); } : 'dungeon' });   // a job's scene plays after
  }
  ui.talkKey = function (e) {
    if (!T) return false;
    if (e.key === 'Escape') { ui.talkEnd(); return true; }
    return false;
  };
})(typeof window !== 'undefined' ? window : globalThis);
