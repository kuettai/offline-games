// Pip Ember & Ribbon: the chapter 1 dungeon, the Ember Bridge. 2 rooms: the Gatehouse and the Bridge (the boss).
// Tiles as SCENARIO-KIT 3 ('X' cracked wall: press A next to it). foes: a fixed route, one step per party step.
// The boss hint stands at the way in (Nessa, who ran ahead to warn him), on a floor tile next to the start.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c1_bridge.js',
    dungeons: {
      c1_bridge: { name: 'The Ember Bridge', bg: 'bridge', rooms: [
        { name: 'Gatehouse', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.......#', '#..#.#..#', '#.......#', '#.......#', '#.##.##.#', '#.......#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }],
          foes: [{ id: 'f1', group: 'c1_g_mitehusk', route: row(4, 1, 7), sight: 1 },
            { id: 'f2', group: 'c1_g_crowmite', route: row(1, 1, 7), sight: 1 },
            { id: 'f4', group: 'c1_g_pup2', route: row(7, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 8], items: ['salve', 'tea'], gold: 30 } },
          npcs: { nessa: { at: [6, 9], who: 'c1_nessa', lines: ['Prince! Varek sent his Chain Hound to the bridge.', 'Its Lock Jaw bites hard. Break the Chain first.',
            'Or cut all its Knots before it bites.', 'Ember cuts its Knots. Ember Edge cuts two.', 'Save three Steps for Ember Edge. Five cuts!',
            'At half HP it howls and ties two more.'] } } },
        { name: 'The Bridge', start: [4, 9],
          tiles: ['#########', '#.......#', '#.......#', '#.......#', '##.....##', '#.X.....#', '#.#.....#', '###.....#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }],
          camp: [6, 7],
          foes: [{ id: 'f3', group: 'c1_g_pupcrow', route: [[3, 8], [4, 8], [5, 8], [6, 8], [5, 8], [4, 8]], sight: 1 }],
          boss: { at: [4, 1], group: 'c1_g_hound', scene: 'c1_bridge', after: 'c1_fall' },
          chests: { c2: { at: [1, 6], items: ['c1_emberblade'], gold: 0, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
