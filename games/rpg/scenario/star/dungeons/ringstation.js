// Pip Star Crew data: the chapter 6 dungeon, the Ring Station. 3 floors, 12 rooms (DESIGN 7.2). Owner: dungeons job.
// Tiles: '#' wall, '.' floor, 'D' door, 'E' exit, 'G' gate (a broken bridge: it opens with the room's switch),
// 'X' cracked wall. floor: the floor a room is on (new, ENGINE NEEDS: mini-map label; one refill pad a floor).
// Floor 1 Outer Deck: Airlock, Cargo Hall, Bridge One (switch + pad), Store Room. Floor 2 Mid Ring: Lift Hall (the
// Lift Guard elite), Quiet Deck (secret), Bridge Two (switch + pad), Garden Pods. Floor 3 Core Ring: Root Hall,
// Bridge Three (switch + pad), Vine Store (secret behind a cracked wall), Core Chamber (camp, the Hush Core).
// Ring Repair: each bridge switch sets a flag (sw.flag, ENGINE NEEDS) and opens a side pocket with Epic gear.
// Quiet Deck: three speakers pressed low, middle, high (sw: [{ at, order }], REVIEW D); a wrong press resets them
// ('wrong' text). All three in order plays swScene c6_quiet: Bex learns Iron Stance. Old Ozzie gives the hint.
// foes: a fixed route, one step per party step; sight = how near they see you.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var HALL = ['####D####', '#.......#', '#.##.##.#', '#.......#', '#.......#', '#.......D', '#.......#', '#..#.#..#', '#.......#', '#.......#', '####D####'];
  var T = {
    file: 'dungeons/ringstation.js',
    dungeons: {
      c6_ring: { name: 'Ring Station', bg: 'ring', rooms: [
        // ---- floor 1: Outer Deck ----
        { name: 'Airlock', floor: 1, start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.##.##.#', '#.......#', '#.......#', '##.....##', '#.......#', '#..#.#..#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }],
          foes: [{ id: 'r1', group: 'c6_g_airlock', route: row(6, 1, 7), sight: 1 }, { id: 'r2', group: 'c6_g_cargo', route: row(3, 1, 7), sight: 1 }],
          chests: { k1: { at: [7, 8], items: ['c6_stargel', 'c6_ringcell'], gold: 150 } } },
        { name: 'Cargo Hall', floor: 1, tiles: HALL,
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }, { at: [4, 0], to: 2, toAt: [4, 9] }, { at: [8, 5], to: 3, toAt: [1, 5] }],
          foes: [{ id: 'r3', group: 'c6_g_cargo', route: row(8, 1, 7), sight: 1 }, { id: 'r4', group: 'c6_g_store', route: row(1, 1, 7), sight: 1 }] },
        { name: 'Bridge One', floor: 1,
          tiles: ['####D####', '#....#..#', '#....#..#', '#....#GG#', '#.......#', '#.......#', '#.##.##.#', '#.......#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 1, toAt: [4, 1] }, { at: [4, 0], to: 4, toAt: [4, 9] }],
          sw: { at: [1, 8], flag: 'c6_bridge1', text: 'Clunk! The broken bridge slides into place.' },
          pad: [7, 8],
          foes: [{ id: 'r5', group: 'c6_g_airlock', route: row(5, 1, 7), sight: 1 }, { id: 'r18', group: 'c6_g_cargo', route: row(1, 1, 4), sight: 1 }],
          chests: { k2: { at: [7, 1], items: ['c6_starblaster'], gold: 0 } } },
        { name: 'Store Room', floor: 1,
          tiles: ['#########', '#.......#', '#.......#', '#.ss.ss.#', '#.......#', 'D.......#', '#.......#', '#.ss.ss.#', '#.......#', '#.......#', '#########'],
          doors: [{ at: [0, 5], to: 1, toAt: [7, 5] }],
          foes: [{ id: 'r6', group: 'c6_g_store', route: row(6, 1, 7), sight: 1 }, { id: 'r19', group: 'c6_g_airlock', route: row(9, 1, 7), sight: 1 }],
          chests: { k3: { at: [7, 1], items: ['c6_ringcell', 'c6_lifedew'], gold: 200 } } },
        // ---- floor 2: Mid Ring ----
        { name: 'Lift Hall', floor: 2,
          tiles: ['####D####', '#.......#', '#.##.##.#', '#.......#', '#.......#', 'D.......#', '#.......#', '#..#.#..#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 2, toAt: [4, 1] }, { at: [4, 0], to: 5, toAt: [4, 9] }, { at: [0, 5], to: 7, toAt: [7, 5] }],
          foes: [{ id: 'r7', group: 'c6_g_liftguard', route: [[4, 3]], sight: 2 }, { id: 'r8', group: 'c6_g_lift', route: row(8, 1, 7), sight: 1 }],
          chests: { k4: { at: [7, 9], items: ['c6_stargel', 'c6_stargel'], gold: 220 } } },
        { name: 'Quiet Deck', floor: 2,
          tiles: ['####D####', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#.#...#.#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 4, toAt: [4, 1] }, { at: [4, 0], to: 6, toAt: [4, 9] }],
          sw: [{ at: [6, 2], order: 1, text: 'A low hum: mmmm.' }, { at: [2, 2], order: 2, text: 'A middle hum: hmmm.' },
            { at: [4, 2], order: 3, text: 'A high hum: eeee!' }],
          wrong: 'The speakers go silent. Try again from the low one.',
          swScene: 'c6_quiet',
          foes: [{ id: 'r9', group: 'c6_g_deck', route: row(6, 1, 7), sight: 1 }, { id: 'r20', group: 'c6_g_pods', route: row(8, 1, 7), sight: 1 }] },
        { name: 'Bridge Two', floor: 2,
          tiles: ['####D####', '#..#....#', '#..#....#', '#GG#....#', '#.......#', '#.......#', '#.##.##.#', '#.......#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 5, toAt: [4, 1] }, { at: [4, 0], to: 8, toAt: [4, 9] }],
          sw: { at: [7, 8], flag: 'c6_bridge2', text: 'Clunk! The second bridge slides into place.' },
          pad: [1, 8],
          foes: [{ id: 'r10', group: 'c6_g_pods', route: row(5, 1, 7), sight: 1 }, { id: 'r21', group: 'c6_g_lift', route: row(1, 4, 7), sight: 1 }],
          chests: { k5: { at: [1, 1], items: ['c6_starcloak'], gold: 0 } } },
        { name: 'Garden Pods', floor: 2,
          tiles: ['#########', '#.......#', '#.......#', '#.b.b.b.#', '#.......#', '#.......D', '#.......#', '#.b.b.b.#', '#.......#', '#.......#', '#########'],
          doors: [{ at: [8, 5], to: 4, toAt: [1, 5] }],
          foes: [{ id: 'r11', group: 'c6_g_pods', route: row(8, 1, 7), sight: 1 }, { id: 'r12', group: 'c6_g_deck', route: row(1, 2, 6), sight: 1 }],
          chests: { k6: { at: [1, 2], items: ['c6_quietbell'], gold: 0 } } },
        // ---- floor 3: Core Ring ----
        { name: 'Root Hall', floor: 3, tiles: HALL,
          doors: [{ at: [4, 10], to: 6, toAt: [4, 1] }, { at: [4, 0], to: 9, toAt: [4, 9] }, { at: [8, 5], to: 10, toAt: [1, 5] }],
          foes: [{ id: 'r13', group: 'c6_g_roothall', route: row(8, 1, 7), sight: 1 }, { id: 'r14', group: 'c6_g_corering', route: row(3, 1, 7), sight: 1 }] },
        { name: 'Bridge Three', floor: 3,
          tiles: ['####D####', '#....#..#', '#....#..#', '#....#GG#', '#.......#', '#.......#', '#.##.##.#', '#.......#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 8, toAt: [4, 1] }, { at: [4, 0], to: 11, toAt: [4, 9] }],
          sw: { at: [1, 8], flag: 'c6_bridge3', text: 'Clunk! The last bridge slides into place.' },
          pad: [7, 8],
          foes: [{ id: 'r15', group: 'c6_g_corering', route: row(5, 1, 7), sight: 1 }, { id: 'r22', group: 'c6_g_roothall', route: row(1, 1, 4), sight: 1 }],
          chests: { k7: { at: [7, 1], items: ['c6_novacannon'], gold: 0 } } },
        { name: 'Vine Store', floor: 3,
          tiles: ['#########', '#.....#.#', '#.....#.#', '#.....#X#', '#.......#', 'D.......#', '#.......#', '#..#.#..#', '#.......#', '#.......#', '#########'],
          doors: [{ at: [0, 5], to: 8, toAt: [7, 5] }],
          foes: [{ id: 'r16', group: 'c6_g_lastcamp', route: row(6, 1, 7), sight: 1 }, { id: 'r23', group: 'c6_g_corering', route: row(8, 1, 7), sight: 1 }],
          chests: { k8: { at: [7, 1], items: ['c6_ringstar'], gold: 0, secret: true }, k9: { at: [1, 9], items: ['c6_stargel', 'c6_stargel'], gold: 250 } } },
        { name: 'Core Chamber', floor: 3, start: [4, 9],
          tiles: ['#########', '#.......#', '#.......#', '#.......#', '#.......#', '##.....##', '#.......#', '#.......#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 9, toAt: [4, 1] }],
          camp: [2, 7],
          npcs: { tock: { at: [1, 1], who: 'c6_tock', lines: ['Beep. I am Tock. I kept the Core with Rook-7.', 'The Roots grow back. Drop all four in one round.',
            'The Eyes shield the Core. Break one to stop Twin Beam.', 'The Heart shrugs off plain hits. Use techs and combos.',
            'Last Hush comes on round eight. Safe Haven, or Guard!'] } },
          foes: [{ id: 'r17', group: 'c6_g_lastcamp', route: row(4, 1, 7), sight: 1 }, { id: 'r24', group: 'c6_g_roothall', route: row(8, 3, 7), sight: 1 }],
          boss: { at: [4, 1], group: 'c6_g_hush1', scene: 'c6_core', after: 'c6_calm' } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
