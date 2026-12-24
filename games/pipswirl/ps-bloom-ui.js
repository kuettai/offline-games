// Pip Swirl Bloom screens: the Bloom part of a hero card (cost, Pay, Bloom fight, the passive) and the end card of a
// Bloom fight. ps-ui.js calls these with its helpers (ctx); the rules are in ps-bloom.js. window.PSBloomUI. Light only.
(function () {
  'use strict';
  var PS = window.PipSwirl, B = window.PSBloom, A = window.PSArt;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // The Bloom part of a hero card. own: the hero is yours.
  function section(x, id, own) {
    var prog = x.prog, p = B.passive(id), lv = own ? prog.heroes[id] : 0, k = B.shard(id);
    var h = '<div class="bloom" id="ps-bloom"><p><b class="bh">\u273f Bloom (Lv 4): ' + esc(p.name) + '</b> ' + esc(p.says) + '.</p>';
    if (lv >= B.LV) return h + '<p class="bdone">Bloomed. Skill turns, attack, HP and the leader skill stay as Lv 3.</p></div>';
    if (lv === 3 && B.ready(prog, id)) return h + '<p>Paid. Now win the Bloom fight alone: ' + esc(PS.HEROES[id].name) + ' against 3 waves.</p>' +
      '<button class="btn primary" type="button" data-act="bloomfight">Bloom fight</button></div>';
    if (lv === 3) return h + '<p>Pay ' + x.sh(k, B.COST.sh, 14) + ' + ' + x.sh('C', B.COST.cr, 14) + ', then win the Bloom fight alone. A loss keeps the payment.</p>' +
      '<button class="btn' + (B.canPay(prog, id) ? ' primary' : '') + '" type="button" data-act="bloompay"' + (B.canPay(prog, id) ? '' : ' disabled') + '>Bloom: ' + x.sh(k, B.COST.sh, 14) + ' + ' + x.sh('C', B.COST.cr, 14) + '</button></div>';
    return h + '<p class="small">Opens at Lv 3.</p></div>';
  }
  // A Bloom fight for a paid Lv 3 hero: just that hero.
  function battle(x, id, seed, mode) { return PS.newBattle({ place: 'bloom', team: [{ id: id, lv: x.prog.heroes[id] }], seed: seed, mode: mode, date: x.today, rush: x.rush ? x.rush() : '' }); }
  // The end of a Bloom fight.
  function result(x, st) {
    var id = st.team[0].id, won = st.over === 'won', p = B.passive(id), name = PS.HEROES[id].name;
    if (won) B.win(x.prog, id); x.write();
    x.panel('<h2 id="ov-h">' + A.tag('hero:' + id, 44) + ' ' + (won ? esc(name) + ' blooms!' : 'Not yet') + '</h2>' +
      (won ? '<p class="bdone">\u273f Lv 4: <b>' + esc(p.name) + '</b>: ' + esc(p.says) + '.</p><p class="small">On while ' + esc(name) + ' is on your team.</p>'
        : '<p>' + esc(name) + ' fell after ' + st.wave + ' of 3 waves. The payment stays: try again any time.</p>') +
      '<div class="row2">' + (won ? '' : '<button class="btn primary" type="button" data-act="again">Try again</button>') + '<button class="btn' + (won ? ' primary' : '') + '" type="button" data-act="team">Heroes</button></div>', function (act) {
      x.closePanel(); x.stop();
      if (act === 'again') x.startFight('bloom', battle(x, id, x.seed(), x.mode())); else x.show('team');
    });
    x.say(won ? name + ' blooms. Lv 4: ' + p.name + ': ' + p.says + '.' : 'Not yet. The payment stays.');
  }
  window.PSBloomUI = { section: section, battle: battle, result: result };
})();
