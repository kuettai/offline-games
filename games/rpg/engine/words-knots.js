// RPG engine part 11b: log lines for Knots, Steps, Surge, Shaded, mirror, cheers and the town moves' fights. It wraps
// RPG.logLine (engine/words.js): these events get their words here, every other event keeps its old line.
// Names come from the data only. Pure functions the ui and tests share.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;
  var base = RPG.logLine;

  function nm(D, id) { var x = D.heroes[id] || D.techs[id] || D.items[id] || D.foes[id]; return x ? x.name : String(id); }
  RPG.kindName = function (k) { return k ? k.charAt(0).toUpperCase() + k.slice(1) : ''; };
  function pl(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  // A line for one of the new events, or null (not one of ours).
  RPG.knotLine = function (D, b, e) {
    var H = function (id) { return nm(D, id); }, F = function (uid) { return RPG.foeLabel(D, b, uid); };
    switch (e.t) {
      case 'knot': return (e.why === 'calm' ? 'The calm reaches it. ' : '') + 'A Knot on ' + F(e.foe) + ' is cut' + (e.n > 1 ? ' (x' + e.n + ')' : '') + '. ' + (e.left ? pl(e.left, 'Knot') + ' left.' : 'None left!');
      case 'undone': return F(e.foe) + ' is Undone! It loses its next move and takes double damage.';
      case 'tie': return e.text || F(e.foe) + ' ties ' + pl(e.n, 'Knot') + '.';
      case 'retie': return F(e.foe) + ' ties itself up again: ' + pl(e.left, 'Knot') + '.';
      case 'weakfound': return F(e.foe) + ' is weak to ' + RPG.kindName(e.kind) + '!';
      case 'fheal': return F(e.foe) + ' uses ' + e.move + ': +' + e.n + ' HP.';
      case 'steps': return H(e.hero) + ' spends ' + pl(e.n, 'Step') + '.';
      case 'surge': return H(e.hero) + ' Surges: ' + pl(e.n, 'Step') + ' for HP.';
      case 'shade': return H(e.hero) + "'s Shade grows (" + e.bar + '/' + e.of + ').';
      case 'shaded': return H(e.hero) + ' is Shaded! Stronger, wild, and no heals.';
      case 'unshaded': return H(e.hero) + ' is calm again.';
      case 'calm': return H(e.hero) + ' uses ' + H(e.tech) + (e.target !== e.hero ? ' on ' + H(e.target) : '') + ': ' + (e.ok ? 'the Shade goes quiet.' : 'all calm.');
      case 'pass': return e.target ? H(e.hero) + ' passes ' + pl(e.n, 'Step') + ' to ' + H(e.target) + '.' : H(e.hero) + ' has nobody to pass to.';
      case 'mirror': return F(e.foe) + ' mirrors ' + e.name + '.';
      case 'feed': return 'The Shade feeds on the Surge: ATK +' + e.atk + '.';
      case 'cheer': return e.heal != null ? H(e.hero) + ' cheers: ' + e.name + ' on ' + H(e.target) + ', +' + e.heal + ' HP.' : H(e.hero) + ' cheers: ' + e.name + ' on ' + F(e.foe) + ', ' + e.dmg + ' damage.';
      case 'quietcut': return e.text || 'All goes still.';
      case 'laststand': return e.text || 'The last one stands. ' + pl(e.n, 'round') + ' left.';
      case 'heal': return e.shaded ? H(e.target) + ' is Shaded: no heals.' : null;
      case 'skip':
        if (e.why !== 'undone') return null;
        return e.big ? e.big + ' never comes: the boss is Undone!' : F(e.foe) + ' is Undone and loses its move.';
    }
    return null;
  };
  RPG.logLine = function (D, b, e) { var s = RPG.knotLine(D, b, e); return s != null ? s : base(D, b, e); };
  // A cut Knot gets a small burst in the cutting kind's colour; the other new events have no animation of their own.
  var baseLook = RPG.actLook;
  RPG.actLook = function (D, e) { return e.t === 'knot' ? 'burst' : e.t === 'cheer' && e.foe ? 'shot' : baseLook(D, e); };
  // A foe's Knot pips for its bar: { left, max, undone } or null (no Knots).
  RPG.knotPips = function (D, f) { return f && f.knots != null ? { left: f.knots, max: Math.max(f.knots, D.foes[f.id].knots || 0), undone: f.undone > 0 } : null; };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
