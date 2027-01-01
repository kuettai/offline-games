// Pip Star Crew data: the chapter 5 dungeon, the Ice Vents under the seed vault. 1 floor, 10 rooms. Owner: dungeons job.
// Tiles: '#' wall, '.' floor, 'D' door, 'E' exit, 'G' gate (opens with the room's switch), 'X' ice wall, 'L' lock,
// 'r' ice rock, '~' slush pool, 'p' steam pipe. look: art/looks-dungeons.js tileSets.c5_icevents (white and pale blue).
// RPG-RULES 4: the Heart Hall door in Keeper's Rest is frozen shut ('L') until the heat valve in the Boiler Nook (off
// the Switch Hall) is turned. Side rooms: Drift Cave (off the Vent Mouth), Frozen Pool (off Keeper's Rest) and, behind
// its cracked ice, the Crystal Grotto. The lock is the tile you land on coming back from the Heart Hall (old saves).
// Seed Count: five seed pods (c5_seedpod) in fixed chests, two of them behind the Switch Hall gate.
// Secret (SIDE-QUESTS ch5): the Pod Rows ice wall hides the Star Room. walls[].needTech = it only breaks with Frost III
// used on the map (REVIEW D; until the engine reads it, it opens like any 'X' cracked wall). Its chest teaches Kip
// Comet Shot: chest `learn: { hero: techId }` (an engine need, HANDOVER) plus a Star Chart key item to show for it.
// foes: a fixed route, one step per party step; sight = how near they see you. bg: fight background art 'fightIcevents'.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/icevents.js',
    dungeons: {
      c5_icevents: { name: 'Ice Vents', look: 'c5_icevents', bg: 'icevents', rooms: [
        { name: 'Vent Mouth', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.rr.rr.#', '#.......#', '#.......#', '#r.....r#', '#.......#', '#..~.~..#', 'D.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }, { at: [0, 8], to: 9, toAt: [5, 3] }],
          foes: [{ id: 'v1', group: 'c5_g_mouth1', route: row(6, 1, 7), sight: 1 },
            { id: 'v2', group: 'c5_g_mouth2', route: row(3, 1, 7), sight: 1 }],
          npcs: { kes: { at: [6, 9], who: 'c5_kes', lines: ['Titan Quake hits on round six. Guard or use Steady!', 'In Star Fall, Lumo goes first. Spark leads.', 'Near the end it roars faster. Keep Thaw Gel ready.'] } },
          chests: { k1: { at: [7, 8], items: ['c5_seedpod', 'c5_thawgel'], gold: 120 } } },
        { name: 'Pod Rows', start: [4, 9],
          tiles: ['####D####', '#.......#', '#.#.#.#.#', '#.......#', '#.......#', 'DX......#', '#.......#', '#.#.#.#.#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }, { at: [4, 0], to: 2, toAt: [4, 9] }, { at: [0, 5], to: 5, toAt: [7, 5] }],
          walls: [{ at: [1, 5], needTech: 'frost3', text: 'Frost III cracks the ice wall. A hidden room!', hint: 'Thick ice. Only a big ice storm could crack it.' }],
          foes: [{ id: 'v3', group: 'c5_g_pods1', route: row(4, 2, 7), sight: 1 },
            { id: 'v4', group: 'c5_g_pods2', route: row(6, 2, 7), sight: 1 },
            { id: 'v9', group: 'c5_g_mouth2', route: row(8, 2, 6), sight: 1 }],
          chests: { k2: { at: [1, 1], items: ['c5_seedpod'], gold: 0 }, k3: { at: [7, 8], items: ['c5_seedpod', 'c5_moongel'], gold: 0 } } },
        { name: 'Switch Hall', start: [4, 9],
          tiles: ['####D####', '#.......#', '#.......#', 'rrrGGGrrr', '#.......#', '#.......#', '#.......D', '#.......#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 1, toAt: [4, 1] }, { at: [4, 0], to: 3, toAt: [4, 9] }, { at: [8, 6], to: 6, toAt: [1, 3] }],
          sw: { at: [7, 8], text: 'Warm air hisses. The ice gate melts open.' },
          pad: [1, 9],
          foes: [{ id: 'v5', group: 'c5_g_switch1', route: row(5, 1, 7), sight: 1 },
            { id: 'v6', group: 'c5_g_switch2', route: row(7, 2, 6), sight: 1 },
            { id: 'v10', group: 'c5_g_pods1', route: row(2, 2, 6), sight: 1 }],
          chests: { k4: { at: [1, 1], items: ['c5_seedpod'], gold: 0 }, k5: { at: [7, 1], items: ['c5_seedpod', 'c5_thawgel'], gold: 150 } } },
        { name: "Keeper's Rest", start: [4, 9],
          tiles: ['####D####', '#r..L...#', '#..r.r..#', '#.......#', '#.......#', '#~.....~#', '#.......#', '#.......#', 'D.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 2, toAt: [4, 1] }, { at: [4, 0], to: 4, toAt: [4, 9] }, { at: [0, 8], to: 7, toAt: [6, 3] }],
          locks: [{ at: [4, 1], flag: 'c5_vent_heat', hint: 'Frozen shut. Warm air from another room could thaw it.' }],
          camp: [2, 7],
          npcs: { plaque: { at: [6, 7], who: 'c5_vault', lines: ['A keeper slept here, long ago.', 'Her note says: the seed is for sharing.'] } },
          foes: [{ id: 'v7', group: 'c5_g_rest1', route: row(4, 1, 7), sight: 1 },
            { id: 'v11', group: 'c5_g_heart1', route: row(9, 3, 7), sight: 1 }],
          chests: { k6: { at: [7, 1], items: ['c5_keepercloak'], gold: 0 } } },
        { name: 'Heart Hall', start: [4, 9],
          tiles: ['#########', '#r.....r#', '#.......#', '#.~...~.#', '#.......#', '#r.....r#', '#.......#', '#.......#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 3, toAt: [4, 1] }],
          foes: [{ id: 'v8', group: 'c5_g_heart1', route: row(6, 1, 7), sight: 1 }],
          boss: { at: [4, 1], group: 'c5_g_titan', scene: 'c5_titan', after: 'c5_note' } },
        { name: 'Star Room', start: [7, 5],
          tiles: ['#########', '#.......#', '#.#...#.#', '#.......#', '#.......#', '#.......D', '#.......#', '#.#...#.#', '#.......#', '#.......#', '#########'],
          doors: [{ at: [8, 5], to: 1, toAt: [2, 5] }],
          chests: { k7: { at: [4, 4], items: ['c5_starchart'], gold: 300, secret: true, learn: { kip: 'cometshot' } } } },
        // ---- side rooms (RPG-RULES 4) ----
        { name: 'Boiler Nook',
          tiles: ['#######', '#pp.pp#', '#.....#', 'D.....#', '#.r...#', '#.....#', '#######'],
          doors: [{ at: [0, 3], to: 2, toAt: [7, 6] }],
          levers: { heat: { at: [3, 1], flag: 'c5_vent_heat', text: 'The heat valve squeals open. Warm air rushes down the vents.' } },
          chests: { k8: { at: [5, 5], items: ['c5_thawgel', 'c5_crystal'], gold: 80 } } },
        { name: 'Frozen Pool',
          tiles: ['########', '#r~~~~r#', '#.~~~~.#', '#......D', 'DX.....#', '#.r..r.#', '########'],
          doors: [{ at: [7, 3], to: 3, toAt: [1, 8] }, { at: [0, 4], to: 8, toAt: [4, 2] }],
          walls: [{ at: [1, 4], text: 'The thin ice cracks and falls. A glittering grotto!' }],
          chests: { k9: { at: [6, 4], items: ['c5_thawgel', 'c5_warmstone'], gold: 90 } } },
        { name: 'Crystal Grotto',
          tiles: ['######', '#r.r.#', '#....D', '#.r..#', '######'],
          doors: [{ at: [5, 2], to: 7, toAt: [2, 4] }],
          chests: { k10: { at: [4, 3], items: ['c5_moongel', 'c5_crystal'], gold: 100, secret: true } } },
        { name: 'Drift Cave',
          tiles: ['#######', '#~~.rr#', '#.....#', '#.....D', '#..r~.#', '#######'],
          doors: [{ at: [6, 3], to: 0, toAt: [1, 8] }],
          chests: { k11: { at: [1, 4], items: ['c5_thawgel', 'c5_thawgel'], gold: 80 } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
