// Pip Star Crew data: chapter 4's boss dungeon, Lab 1 (deep under the Pod Hall). 7 rooms. Owner: dungeons job.
// Tiles as in dungeons/c4_lab0.js, plus 't' root, 'p' pipe, '~' sap pool, 'r' rock. look: art/looks-dungeons.js
// tileSets.c4_lab1 (green root tunnels and orange pipes). RPG-RULES 4: roots have grown over the Root Gallery door to
// the Root Heart ('L'); the big valve in the Valve Room (off Pod Pipes) pushes them back. The Sap Pool is a side room off
// the Gallery; a cracked root wall in the Root Tunnels hides the Seed Cellar. The Caretaker Pass (key item: drops the Warden's Shield Core in the fight) is in
// the Pod Pipes room behind the switch gate. A cracked pipe wall hides the Quiet Bell (charm, WILL +6: Hush lands
// less). The Root Heart has a camp and the Hush Warden; after it, c4_dad plays (the pod opens).
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c4_lab1.js',
    dungeons: {
      c4_lab1: { name: 'Lab 1', look: 'c4_lab1', bg: 'lab', rooms: [
        { name: 'Root Tunnels', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.tt.tt.#', '#.......#', 'DX......#', '#t.....t#', '#.......#', '#..t.r..#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }, { at: [0, 4], to: 6, toAt: [5, 3] }],
          walls: [{ at: [1, 4], text: 'The cracked roots snap apart. A cellar behind them!' }],
          npcs: { bram: { at: [6, 9], who: 'c4_bram', lines: ['The Hush Warden waits in the Root Heart.', 'Its Shield Core makes your hits tiny.',
            'Rust Breaker cracks the shield. So does a lab card.', 'The card is past the Pod Pipes gate.', 'When it gets low, its Root Arms grow back.',
            'Quiet Pulse comes on round 5, then every 5.', 'Ward and Scan side by side block the Hush.'] } },
          foes: [{ id: 'y1', group: 'c4_g_l1a', route: row(6, 1, 7), sight: 1 },
            { id: 'y2', group: 'c4_g_l1b', route: row(3, 1, 7), sight: 1 },
            { id: 'y8', group: 'c4_g_l1d', route: row(1, 1, 7), sight: 1 }],
          chests: { d1: { at: [7, 8], items: ['c4_labgel', 'c4_cell'], gold: 120 } } },
        { name: 'Pod Pipes', start: [4, 9],
          tiles: ['####D####', '#.......#', '#.p.p.p.#', 'pppGGGppp', '#.......#', '#X#.....#', '#.#.....D', '#pp.....#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }, { at: [4, 0], to: 2, toAt: [4, 9] }, { at: [8, 6], to: 5, toAt: [1, 4] }],
          sw: { at: [7, 8], text: 'Steam hisses. The pipe gate swings open.' },
          pad: [1, 9],
          foes: [{ id: 'y3', group: 'c4_g_l1c', route: row(5, 3, 7), sight: 1 },
            { id: 'y4', group: 'c4_g_l1d', route: row(1, 1, 7), sight: 1 }],
          chests: { d2: { at: [7, 1], items: ['c4_pass'], gold: 0 },
            d3: { at: [1, 6], items: ['c4_hushcharm'], gold: 0, secret: true } } },
        { name: 'Root Gallery', start: [4, 9],
          tiles: ['####D####', '#t..L..t#', '#.t...t.#', '#.......#', 'D.......#', '#.tt.tt.#', '#.......#', '#.......#', '#..t.t..#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 1, toAt: [4, 1] }, { at: [4, 0], to: 3, toAt: [4, 9] }, { at: [0, 4], to: 4, toAt: [5, 2] }],
          locks: [{ at: [4, 1], flag: 'c4_lab1_valve', hint: 'Thick roots cover the door. Something in another room must push them back.' }],
          foes: [{ id: 'y5', group: 'c4_g_l1e', route: row(3, 1, 7), sight: 1 },
            { id: 'y6', group: 'c4_g_l1f', route: [[2, 6], [3, 6], [4, 6], [5, 6], [6, 6], [6, 7], [5, 7], [4, 7], [3, 7], [2, 7]], sight: 1 }],
          chests: { d4: { at: [7, 9], items: ['c4_rootmail'], gold: 200 } } },
        { name: 'Root Heart', start: [4, 9],
          tiles: ['#########', '#t.....t#', '#.......#', '#.......#', '#.......#', '#t.....t#', '#.......#', '#.......#', '#.......#', '#t.....t#', '####D####'],
          doors: [{ at: [4, 10], to: 2, toAt: [4, 1] }],
          camp: [2, 7],
          foes: [{ id: 'y7', group: 'c4_g_l1g', route: row(6, 3, 7), sight: 1 },
            { id: 'y9', group: 'c4_g_l1e', route: row(3, 1, 7), sight: 1 }],
          boss: { at: [4, 1], group: 'c4_g_warden', scene: 'c4_warden', after: 'c4_dad' } },
        // ---- side rooms (RPG-RULES 4) ----
        { name: 'Sap Pool',
          tiles: ['#######', '#t~~~t#', '#.....D', '#.~~..#', '#.....#', '#######'],
          doors: [{ at: [6, 2], to: 2, toAt: [1, 4] }],
          chests: { d5: { at: [1, 4], items: ['c4_labgel', 'c4_rootbit'], gold: 70 } } },
        { name: 'Valve Room',
          tiles: ['########', '#pp..pp#', '#......#', '#......#', 'D......#', '#.r..r.#', '########'],
          doors: [{ at: [0, 4], to: 1, toAt: [7, 6] }],
          levers: { valve: { at: [3, 1], flag: 'c4_lab1_valve', text: 'The big valve turns. Far off, roots hiss and pull back from a door.' } },
          chests: { d6: { at: [6, 2], items: ['c4_cell'], gold: 60 } } },
        { name: 'Seed Cellar',
          tiles: ['#######', '#t.r.t#', '#.....#', '#.....D', '#.t...#', '#######'],
          doors: [{ at: [6, 3], to: 0, toAt: [2, 4] }],
          chests: { d7: { at: [3, 4], items: ['c4_labgel', 'c4_cell'], gold: 90, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
