// RPG UI: town moves in the talk panel (engine/moves.js). After a person's last line, each move they can take shows
// a button with its rank ("Read · rank 2"); a move whose owner is away shows a locked badge ("Lila's move"); a paid
// move shows a tick. Tapping one tries it: the success words, or "Come back stronger (rank N)". A Challenge starts a
// duel (the owner alone, no Run); win or lose, the party comes back to the town. A hidden shop a move opened gets a
// Shop button on that person. ui/talk.js calls moveActs and moveWire; ui/fight.js calls duelOver.
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI;
  var NAMES = { read: 'Read', challenge: 'Challenge', charm: 'Charm', show: 'Show' };

  function shopOf(T) {
    var M = T.npc.moves || {};
    return RPG.MOVES.map(function (mv) { var g = M[mv] && M[mv].gives; return g && g.shop && RPG.movePaid(ui.S, T.key, T.npc, mv) ? g.shop : null; }).filter(Boolean)[0] || null;
  }
  ui.moveActs = function (T) {
    if (!T.npc.moves || T.end != null) return '';
    var D = ui.D, S = ui.S, out = RPG.npcMoves(D, S, T.key, T.npc).map(function (m) {
      var lbl = NAMES[m.move] + (m.state === 'done' ? ' \u2713' : m.state === 'locked' ? ' \u00b7 ' + m.words : ' \u00b7 rank ' + m.rank);
      return '<button class="rp-btn tk-move ' + m.state + '" data-move="' + m.move + '" type="button"' + (m.state === 'done' || m.state === 'locked' ? ' disabled' : '') + '>' + ui.esc(lbl) + '</button>';
    }).join('');
    var sh = shopOf(T);
    return out + (sh ? '<button class="rp-btn" id="tk-mshop" type="button">' + ui.esc(D.shops[sh].name) + '</button>' : '');
  };
  ui.moveWire = function (T, draw) {
    var D = ui.D, S = ui.S, box = ui.$('dg-talk');
    if (!box || !T.npc.moves) return;
    Array.prototype.forEach.call(box.querySelectorAll('[data-move]'), function (b) {
      b.onclick = function () {
        var r = RPG.tryMove(D, S, T.key, T.npc, b.getAttribute('data-move'));
        ui.save();
        if (r.duel) {
          var dg = RPG.dgDef(D, S);
          S.fight = { b: RPG.duelStart(D, S, T.key, T.npc), ctx: { kind: 'duel', npc: T.key }, bg: (dg && dg.bg) || RPG.curMap(D, S).bg || 'sand', log: [] };   // a town has no fight stage: the map's
          ui.fx.logReset(); ui.talkEnd(); ui.save();
          return ui.show('fight');
        }
        var words = r.text || '';
        if (r.ok) (r.gives.items || []).forEach(function (it) { words += ' You got ' + ui.name(it) + '.'; });
        if (r.ok && r.gives.gold) words += ' +' + r.gives.gold + ' gold.';
        if (r.cheer) words += ' ' + ui.name(r.cheer) + ' cheers for you now.';
        if (r.cheer === false) words += ' (The extra slot is taken.)';
        T.end = words.trim() || 'Nothing happens.';
        draw(true);
      };
    });
    var s = ui.$('tk-mshop');
    if (s) s.onclick = function () { var sh = shopOf(T); ui.talkEnd(); ui.show('place', { kind: 'shop', shop: sh, name: D.shops[sh].name, back: 'dungeon' }); };
  };
  // A duel is over (ui/fight.js over): a win pays its EXP and the move; a loss is no game over (full HP, back to town).
  ui.duelOver = function (r, b, ctx) {
    var D = ui.D, S = ui.S, npc = RPG.townPeople(D, S.dg.id)[ctx.npc], won = r === 'win', w = won ? RPG.finishFight(D, S, b) : null;
    var res = RPG.duelEnd(D, S, ctx.npc, npc, won);
    ui.save();
    if (!won) { ui.toast(res.text); return ui.show('dungeon'); }
    return ui.loot({ title: 'You won the duel!', note: res.text, loot: w, exp: w.exp, ups: w.ups, then: 'dungeon', src: { kind: 'duel' } });
  };
})(typeof window !== 'undefined' ? window : globalThis);
