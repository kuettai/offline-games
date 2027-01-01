// Pip Star Crew data: the chapter 2 dungeon, the Moth Cave. 1 floor, 8 rooms. Owner: dungeons job.
// Tiles: '#' wall, '.' floor, 'D' door, 'E' exit, 'G' gate (opens with the room's switch), 'X' cracked wall
// (here: a thin sand fall; press A next to it), 'L' lock (opens from another room), 't' glow caps, 'r' rock.
// Secrets: the pocket behind the Sand Falls' sand fall holds the Moth Cloak; the Silk Hollow hides behind the
// Glow Grotto's sand fall. Way (RPG-RULES 4): Cave Mouth -> Sand Falls (switch gate) -> Wing Gallery, whose nest
// lock opens with the lever in the Moth Roost (west of the Wing Gallery) -> Queen's Nest. Side rooms: Glow Grotto
// (east of the Cave Mouth, holds the pocket key), Dust Pocket (below the Roost, a locked corner), Silk Hollow.
// Rooms 0-3 keep their index and things (old saves); new rooms are appended. look: art/looks-dungeons.js.
// foes: a fixed route, one step per party step; sight = how near they see you. bg: fight background (ENGINE-NEEDS).
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/mothcave.js',
    dungeons: {
      mothcave: { name: 'Moth Cave', bg: 'cave', look: 'mothcave', rooms: [
        { name: 'Cave Mouth', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.##.##.#', '#.......#', '#.......D', '##.....##', '#.......#', '#.t#.#t.#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }, { at: [8, 4], to: 6, toAt: [1, 3] }],
          foes: [{ id: 'm1', group: 'g2_cavehop', route: row(6, 1, 7), sight: 1 },
            { id: 'm2', group: 'g2_scorpwisp', route: row(3, 1, 7), sight: 1 },
            { id: 'm7', group: 'g2_mothhop', route: row(1, 1, 7), sight: 1 }],
          chests: { k1: { at: [7, 8], items: ['cookgel', 'grease'], gold: 40 } } },
        { name: 'Sand Falls', start: [4, 9],
          tiles: ['####D####', '#.......#', '#.......#', '###GGG###', '#....r..#', '#X#.....#', '#.#.....#', '###.....#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }, { at: [4, 0], to: 2, toAt: [4, 9] }],
          sw: { at: [7, 8], text: 'The sand stops. The gate slides open.' },
          pad: [1, 9],
          foes: [{ id: 'm3', group: 'g2_grubmoth', route: row(5, 3, 7), sight: 1 },
            { id: 'm4', group: 'g2_cave3', route: row(1, 1, 7), sight: 1 }],
          chests: { k2: { at: [7, 1], items: ['pipewrench'], gold: 0 },
            k3: { at: [1, 6], items: ['mothcloak'], gold: 0, secret: true } } },
        { name: 'Wing Gallery', start: [4, 9],
          tiles: ['####D####', '#t.....t#', '####L####', '#.......#', 'D.......#', '#.##.##.#', '#.......#', '#.......#', '#..#.#..#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 1, toAt: [4, 1] }, { at: [4, 0], to: 3, toAt: [4, 9] }, { at: [0, 4], to: 4, toAt: [5, 4] }],
          locks: [{ at: [4, 2], flag: 'c2_nest_gate', hint: 'A wall of old silk, pulled tight. Something in the Roost would loosen it.' }],
          foes: [{ id: 'm5', group: 'g2_grubscorp', route: row(3, 1, 7), sight: 1 },
            { id: 'm6', group: 'g2_kitecave', route: [[2, 6], [3, 6], [4, 6], [5, 6], [6, 6], [6, 7], [5, 7], [4, 7], [3, 7], [2, 7]], sight: 1 }],
          chests: { k4: { at: [7, 9], items: ['cookgel', 'cookgel'], gold: 80 } } },
        { name: "Queen's Nest", start: [4, 9],
          tiles: ['#########', '#t.....t#', '#.......#', '#.......#', '#.......#', '##.....##', '#.......#', '#.......#', '#.t...t.#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 2, toAt: [4, 1] }],
          camp: [2, 7],
          foes: [{ id: 'm8', group: 'g2_cave3', route: row(6, 3, 7), sight: 1 },
            { id: 'm9', group: 'g2_grubscorp', route: row(3, 1, 7), sight: 1 }],
          boss: { at: [4, 1], group: 'g2_queen', scene: 'queen', after: 'horn' } },
        // 4: west of the Wing Gallery: the moths' roost, the lever that loosens the nest silk
        { name: 'Moth Roost',
          tiles: ['#######', '#t...t#', '#.....#', '#..t..#', '#.....D', '#.t...#', '#.....#', '###D###'],
          doors: [{ at: [6, 4], to: 2, toAt: [1, 4] }, { at: [3, 7], to: 5, toAt: [3, 1] }],
          levers: { silk: { at: [1, 6], flag: 'c2_nest_gate', text: 'You pull an old root. Far off, silk tears and falls.' } },
          foes: [{ id: 'm10', group: 'g2_cavehop', route: row(2, 1, 5), sight: 1 }] },
        // 5: below the Roost: a dead end with a locked corner (the key is in the Glow Grotto)
        { name: 'Dust Pocket',
          tiles: ['###D##', '#t...#', '#..r.#', '##L###', '#...r#', '######'],
          doors: [{ at: [3, 0], to: 4, toAt: [3, 6] }],
          locks: [{ at: [2, 3], flag: 'c2_pocket_key', hint: 'A rusty grate. Its key must be somewhere in the cave.' }],
          chests: { q1: { at: [4, 1], items: ['wingdust'], gold: 50 },
            q2: { at: [1, 4], items: ['cookgel', 'grubshell'], gold: 60 } } },
        // 6: east of the Cave Mouth: glow caps, the pocket key, a thin sand fall
        { name: 'Glow Grotto',
          tiles: ['#######', '#t..t.#', '#.....#', 'D..t..#', '#.....#', '#t...XD', '#######'],
          doors: [{ at: [0, 3], to: 0, toAt: [7, 4] }, { at: [6, 5], to: 7, toAt: [1, 2] }],
          chests: { q3: { at: [5, 1], items: ['cookgel'], gold: 40, flag: 'c2_pocket_key' } } },
        // 7: secret, behind the Glow Grotto's sand fall
        { name: 'Silk Hollow',
          tiles: ['#####', '#t..#', 'D...#', '#..t#', '#####'],
          doors: [{ at: [0, 2], to: 6, toAt: [5, 5] }],
          chests: { q4: { at: [3, 1], items: ['cookgel', 'wingdust'], gold: 70, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
