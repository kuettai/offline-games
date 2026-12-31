// Pip Knights24 screens (K6): the Smithy (K24UI.screens.smithy). One fixed weapon per hero, grown level by level for
// gold + materials (15.13); the cap rises with the smith tier. OWNER: K6-B castle. Rules: RPG.k24SmithCost / k24SmithUp.
// Pure helper: K24UI.smithRows(D, st) -> [{ hero, weapon, lv, atk, nextAtk, cost, mats: [[name, need, have]], cap, max }].
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var h = function () { return K24UI.h.apply(null, arguments); }, btn = function () { return K24UI.btn.apply(null, arguments); };
  function RPG() { return root.RPG || (typeof module !== 'undefined' && module.exports ? require('../k24.js') : null); }
  var TIER = ['Camp anvil', 'Ottilie\'s forge', 'Master smith', 'Rune smith'];

  K24UI.smithRows = function (D, st) {
    var R = RPG(), F = R.k24Ids.fighters;
    return Object.keys(st.heroes).filter(function (id) { return F.indexOf(id) >= 0; }).map(function (id) {
      var W = D.weapons[id], c = R.k24SmithCost(D, st, id), lv = c.lv;
      var row = { hero: id, weapon: W ? W.name : K24UI.who(id) + '\'s weapon', lv: lv, atk: W && W.lv[lv] ? W.lv[lv].atk : null,
        nextAtk: W && W.lv[lv + 1] ? W.lv[lv + 1].atk : null, cost: c, cap: c.cap, max: W ? W.lv.length - 1 : 0, mats: [] };
      Object.keys(c.mats || {}).forEach(function (m) { row.mats.push([K24UI.thing('mats', m), c.mats[m], R.k24BagCount ? R.k24BagCount(st, m) : (st.bag[m] || 0)]); });
      return row;
    });
  };
  // Player words for the engine's why.
  K24UI.smithWhy = function (c) {
    var w = c.why;
    if (w === 'needs a better smith') return 'Cap Lv ' + c.cap + '. A better smith raises it.';
    if (w === 'max level') return 'Top level.';
    if (w === 'no weapon') return 'No weapon data yet.';
    if (/^needs \d+ /.test(w)) { var m = w.match(/^needs (\d+) (.+)$/); return 'Needs ' + m[1] + ' more ' + K24UI.thing('mats', m[2]) + '.'; }
    return K24UI.why(w).replace(/^./, function (x) { return x.toUpperCase(); }).replace(/([^.])$/, '$1.');
  };

  K24UI.screens.smithy = {
    open: function (host, a) {
      var D = K24UI.D(), st = K24UI.st, R = RPG(), tier = st.smithTier || 0, focus = a.hero;
      host.classList.add('k24-room', 'k24-smithy');
      K24UI.top(host, 'Smithy', function () { K24UI.go('castle', {}); });
      host.appendChild(h('div', { class: 'k24-bunting' }));
      var cap = R.k24Tune.smithCap[Math.min(tier, R.k24Tune.smithCap.length - 1)];
      host.appendChild(h('div', { class: 'k24-room-intro' }, [h('span', { class: 'k24-chipface', html: K24UI.face('ottilie', 48) }),
        h('p', {}, [h('b', { text: (TIER[tier] || 'Smith') + ': ' }), 'weapons up to Lv ' + cap + '. One weapon each, for life.'])]));
      K24UI.smithRows(D, st).forEach(function (r) {
        var c = r.cost, full = c.why === 'max level';
        var lines = [h('b', { text: K24UI.who(r.hero) + ' · ' + r.weapon }),
          h('span', { text: 'Lv ' + r.lv + (r.atk != null ? ' · ATK ' + r.atk : '') + (r.nextAtk != null && !full ? ' \u2192 Lv ' + c.next + ' ATK ' + r.nextAtk : '') })];
        if (!full) lines.push(h('span', { class: 'k24-cost', text: c.gold + ' g' + (r.mats.length ? ' · ' + r.mats.map(function (m) { return m[0] + ' ' + m[2] + '/' + m[1]; }).join(', ') : '') }));
        if (!c.ok) lines.push(h('span', { class: 'k24-why', text: K24UI.smithWhy(c) }));
        var b = btn(full ? 'Top' : 'Upgrade', function () {
          var res = R.k24SmithUp(D, st, r.hero);
          if (!res.ok) { var t = K24UI.smithWhy({ why: res.why, cap: c.cap }); K24UI.toast(t); K24UI.say(t); return; }
          K24UI.save(); K24UI.toast(r.weapon + ' is now Lv ' + res.lv); K24UI.say(r.weapon + ' is now level ' + res.lv);
          K24UI.go('smithy', { hero: r.hero });
        }, c.ok ? 'primary' : '', { 'aria-disabled': c.ok ? null : 'true', 'aria-label': (full ? 'Top level: ' : 'Upgrade ') + r.weapon });
        var el = h('div', { class: 'k24-card k24-smith-row' + (c.ok ? '' : ' no'), 'data-hero': r.hero }, [
          h('span', { class: 'k24-chipface', html: K24UI.face(r.hero, 40) }), h('div', { class: 'k24-card-t' }, lines), b]);
        host.appendChild(el);
        if (focus === r.hero) root.setTimeout(function () { el.scrollIntoView && el.scrollIntoView({ block: 'nearest' }); }, 0);
      });
      host.appendChild(h('p', { class: 'k24-note', text: 'Materials drop from foes and zones. You have ' + st.gold + ' g.' }));
    },
    close: function () {}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
