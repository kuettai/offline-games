// Pip Knights24 engine (K1): a human-like bot for balance sims (K7 / KI tools). Limited skill, some mistakes,
// no look-ahead: it plays like a casual player, not a solver (owner rule for every Offline Games sim).
// skill 0-1 (default 0.7): how often it makes the sensible pick (lowest-HP target, heal the hurt, Unite when ready);
// otherwise it picks a plain or random move. It never reads the dice or the foe's planned target.
//   k24BotOrders(D, st, b, opts) -> orders for k24PlayRound
//   k24BotFight(D, st, groupId, opts) -> { win, over, rounds, b, ev }   (plays one whole fight; st changes)
//   k24BotDuel(D, st, duelId, opts) -> { win, tries, ex }               (a reader that learns lines; retries on a loss)
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;

  function pick(r, list) { return list[Math.floor(r() * list.length)]; }
  function hpPct(D, st, h) { return st.heroes[h].hp / RPG.k24HeroStats(D, st, h).hp; }

  RPG.k24BotOrders = function (D, st, b, opts) {
    opts = opts || {};
    var r = opts.rng || RPG.rng(RPG.hash((st.seed || 'k24') + ':bot:' + b.no + ':' + b.round)), skill = opts.skill == null ? 0.7 : opts.skill;
    var party = RPG.k24LiveParty(st, b), orders = [], busy = {}, live = b.foes.filter(function (f) { return !f.down; });
    var useUnite = opts.unite !== false, useRunes = opts.runes !== false;
    party.forEach(function (h) {
      if (busy[h] || !RPG.k24CanAct(D, b.hs[h].st)) return;
      var row = RPG.k24HeroRow(b, h), S = RPG.k24HeroStats(D, st, h), act = null;
      // a mistake: a plain Attack on any foe it can reach, or a Defend
      if (r() > skill + (1 - skill) * 0.6) {
        var any = RPG.k24FoeTargets(b, S.reach, row);
        act = any.length ? { type: 'attack', target: pick(r, any).uid } : { type: 'defend' };
      }
      // Unite when a lit one is ready (casual players use the shiny button about half the time)
      if (!act && useUnite) {
        var ready = Object.keys(D.unites).filter(function (id) {
          var U = D.unites[id];
          return U.heroes.indexOf(h) >= 0 && !U.heroes.some(function (x) { return busy[x]; }) && RPG.k24UniteState(D, st, b, id, h).ok;
        });
        if (ready.length && r() < 0.5 * skill + 0.2) {
          var id = ready[0], tg = RPG.k24UniteTargets(D, b, id, null).sort(function (x, y) { return x.hp - y.hp; })[0];
          act = { type: 'unite', unite: id, target: tg ? tg.uid : null };
          D.unites[id].heroes.forEach(function (x) { busy[x] = true; });
        }
      }
      var spells = useRunes ? RPG.k24Spells(D, st, b, h).filter(function (x) { return x.left > 0; }) : [];
      // heal a hurt friend (lowest HP under 40%) with a heal spell, else a heal item
      if (!act && r() < skill) {
        var hurt = party.filter(function (x) { return hpPct(D, st, x) < 0.4; }).sort(function (x, y) { return hpPct(D, st, x) - hpPct(D, st, y); })[0];
        if (hurt) {
          var hs = spells.filter(function (x) { return x.heal && /^ally/.test(x.target); }).pop();
          var item = Object.keys(D.items).filter(function (i) { return D.items[i].heal && D.items[i].battle !== false && RPG.k24BagCount(st, i) > 0; })[0];
          if (hs) act = { type: 'rune', rune: hs.rune, spellLv: hs.n, target: hurt };
          else if (item) act = { type: 'item', item: item, target: hurt };
        }
      }
      // a damage spell: the biggest open level with a use left, on a group or a boss, some of the time
      if (!act && spells.length && r() < 0.45 * skill + 0.1) {
        var dmg = spells.filter(function (x) { return x.power && /^foe/.test(x.target); });
        var big = dmg.filter(function (x) { return x.target !== 'foe1'; });
        var sp = (live.length > 1 && big.length ? big : dmg).pop();
        if (sp && (live.length > 1 || b.boss || r() < 0.3)) act = { type: 'rune', rune: sp.rune, spellLv: sp.n, target: live.slice().sort(function (x, y) { return x.hp - y.hp; })[0].uid };
      }
      if (!act) {
        var can = RPG.k24FoeTargets(b, S.reach, row);
        if (can.length) {
          var t = r() < skill ? can.slice().sort(function (x, y) { return x.hp - y.hp; })[0] : pick(r, can);
          act = { type: 'attack', target: t.uid };
        } else if (row === 'back' && b.rows.heroes.front.length < RPG.k24Tune.frontSize && r() < skill) act = { type: 'shift' };
        else act = { type: 'defend' };
      }
      busy[h] = true;
      orders.push({ hero: h, act: act });
    });
    return orders;
  };

  RPG.k24BotFight = function (D, st, groupId, opts) {
    opts = opts || {};
    var b = RPG.k24StartFight(D, st, groupId, opts), ev = [], max = opts.maxRounds || 60;
    while (!b.over && b.round <= max) ev = RPG.k24PlayRound(D, st, b, RPG.k24BotOrders(D, st, b, opts));
    if (!b.over) b.over = 'lose';
    return { win: b.over === 'win', over: b.over, rounds: b.round - 1, b: b, ev: ev };
  };

  // k24BotRate(D, makeSave, groupId, n, opts) -> { wins, n, pct, rounds }: n fights, each on a fresh save from
  // makeSave(i) (give each its own st.seed). For KI / K7 sims: keep n near 200 and run one table at a time.
  RPG.k24BotRate = function (D, makeSave, groupId, n, opts) {
    var wins = 0, rounds = 0;
    for (var i = 0; i < n; i++) { var r = RPG.k24BotFight(D, makeSave(i), groupId, opts); if (r.win) wins++; rounds += r.rounds; }
    return { wins: wins, n: n, pct: n ? Math.round(1000 * wins / n) / 10 : 0, rounds: n ? Math.round(10 * rounds / n) / 10 : 0 };
  };

  // Duel reader (DESIGN 6.5): learns a line after seeing it twice, then picks right about 85% of the time; Reads
  // when it has 2 Focus and does not know the line; Flashes at 3 Focus. A tic is understood once seen with its move.
  RPG.k24BotDuel = function (D, st, duelId, opts) {
    opts = opts || {};
    var r = opts.rng || RPG.rng(RPG.hash((st.seed || 'k24') + ':duel:' + duelId)), right = opts.right == null ? 0.85 : opts.right;
    var tries = 0, s = RPG.k24DuelStart(D, st, duelId, opts), seen = {}, exs = 0;
    while (tries < (opts.maxTries || 5)) {
      tries++;
      while (!s.over && s.round < 40) {
        var t = RPG.k24DuelTell(D, s), key = t.line || 'pose:' + t.pose;
        if (opts.read !== false && !t.known && RPG.k24DuelCanRead(s)) { RPG.k24DuelRead(s); t = RPG.k24DuelTell(D, s); }
        else if (opts.read !== false && RPG.k24DuelCanFlash(s) && t.known) RPG.k24DuelFlash(s);
        var guess = t.read || ((seen[key] || 0) >= 2 && t.known && r() < right ? t.known : null);
        var move = guess ? RPG.k24DuelLoses[guess] : pick(r, ['cut', 'guard', 'lunge']);
        RPG.k24DuelRound(D, s, move);
        seen[key] = (seen[key] || 0) + 1; exs++;
      }
      if (s.over === 'win') break;
      s = RPG.k24DuelRetry(D, st, s);
    }
    RPG.k24DuelSave(st, s);
    return { win: s.over === 'win', tries: tries, ex: exs };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
