// Bug Path data: coloured bugs and stage themes (design offline-apps-design/bug-path-2/combo-balance, the picks).
// Plain data, no DOM; loaded after data/worlds.js and before bugpath.js. The rules live in bugpath.js (themeUp, hit,
// wetBug); the board draws a coloured bug in its colour with a small glyph (ui/board.js); the next-wave list has a row a
// colour. Stage data (MAPS) is not touched here: a theme only marks the bugs of a wave's queue.
(function (root) {
  'use strict';
  var DATA = root.BugPathData = root.BugPathData || {};

  // Coloured bugs (part 1c). x: what that element does to it (TINT_X); dry: never Wet. col: body colour, ic: the glyph.
  // fire = Torch hits and burns (Candle, stove ring); zap = Storm Rod bolts, Lamp sparks, Mirror bounces.
  DATA.TINTS = {
    r: { name: 'Red', el: 'fire', x: 0.25, col: '#c8321f', ic: 'flame', text: 'Red bugs: fire does x\u00bc to them (Torch, Candle, stove ring).' },
    y: { name: 'Yellow', el: 'zap', x: 0.25, col: '#c99700', ic: 'bolt', text: 'Yellow bugs: lightning does x\u00bc to them (Storm Rod, Lamp sparks, Mirror bounces).' },
    b: { name: 'Blue', el: 'wet', dry: 1, col: '#2a62c4', ic: 'drop', text: 'Blue bugs are never Wet: no rain, puddle, spray or Rain Barrel sticks, so Wet combos miss them.' }
  };
  // Only plain bugs take a colour (a bug with its own look and trick keeps it: Hopper, Stink Bug, every boss ...).
  DATA.TINT_BUGS = { ant: 1, mite: 1, beetle: 1, moth: 1, roach: 1, grub: 1, nurse: 1, snail: 1, wasp: 1 };

  // Stage themes (part 1b): a stage's waves lean on one kind of bug. THEMES[stage] = parts in wave order, each
  // { k, from, to, every }: from wave `from` to `to` (default the last), every `every`-th plain bug (TINT_BUGS for a
  // colour; any non-boss, non-trouble bug for hide / shield) gets it; fly: flyer groups x THEME_FLY. From the part's
  // `el` wave on, THEME_EL Elites per 20 of the theme's own bugs (the theme grows with Elites, not new kinds).
  // shield: one hit does nothing (the Shield Wall rule); hide: hidden (the Lamp, a Magnifier, a seeing tower).
  DATA.THEME_INFO = {
    fly: { name: 'Flyers', ic: 'wing', text: 'More flyers, and from late waves flying Elites.' },
    hide: { name: 'Hidden', ic: 'eye', text: 'Many bugs are hidden: bring light or a tower that sees.' },
    shield: { name: 'Shields', ic: 'shield', text: 'Many bugs carry a shield: their first hit does nothing. Quick towers break shields; one big slow hit is wasted.' },
    r: { name: 'Red bugs', ic: 'flame', text: DATA.TINTS.r.text },
    y: { name: 'Yellow bugs', ic: 'bolt', text: DATA.TINTS.y.text },
    b: { name: 'Blue bugs', ic: 'drop', text: DATA.TINTS.b.text }
  };
  DATA.THEME_FLY = 1.3; DATA.THEME_EL = 1;
  DATA.THEMES = {
    // the Desk: flyers on Two Gates, shields on Margin; the boss map runs flyers, then shields, then hidden
    3: [{ k: 'fly', from: 7, el: 14 }],
    4: [{ k: 'shield', from: 6, every: 3, el: 9 }],
    5: [{ k: 'fly', from: 6, to: 10 }, { k: 'shield', from: 11, to: 15, every: 3 }, { k: 'hide', from: 16, every: 3, el: 17 }],
    // the Garden (Wet starts here): blue bugs by the pond, yellow on Hose Line; Mole Hill blue, yellow, red
    8: [{ k: 'b', from: 4, every: 2, el: 9 }],
    9: [{ k: 'y', from: 4, every: 2, el: 9 }],
    10: [{ k: 'b', from: 5, to: 10, every: 2 }, { k: 'y', from: 11, to: 15, every: 2 }, { k: 'r', from: 16, every: 2, el: 17 }],
    // the Kitchen: yellow bugs on Stove, shields in the Pantry
    13: [{ k: 'y', from: 4, every: 2, el: 9 }],
    14: [{ k: 'shield', from: 5, every: 3, el: 9 }],
    15: [{ k: 'fly', from: 6, to: 10 }, { k: 'y', from: 11, to: 15, every: 2 }, { k: 'shield', from: 16, every: 3, el: 17 }],
    // the Attic: blue on Old Rug, yellow up the Chimney (the dark's Lamps spark less)
    18: [{ k: 'b', from: 4, every: 2, el: 9 }],
    19: [{ k: 'y', from: 4, every: 2, el: 9 }],
    20: [{ k: 'shield', from: 6, to: 12, every: 3 }, { k: 'y', from: 13, every: 2, el: 17 }],
    // the Garage (fire): red bugs in Car Bay, blue on Paint Shelf; Big Garage red, then blue, then yellow
    23: [{ k: 'r', from: 4, every: 2, el: 9 }],
    24: [{ k: 'b', from: 4, every: 2, el: 9 }],
    25: [{ k: 'r', from: 5, to: 10, every: 2 }, { k: 'b', from: 11, to: 15, every: 2 }, { k: 'y', from: 16, every: 2, el: 17 }],
    // the Roof (rain + bolts): yellow on Slate Cross, blue at the Weather Vane; Storm Roof yellow, blue, then shields
    28: [{ k: 'y', from: 4, every: 2, el: 9 }],
    29: [{ k: 'b', from: 4, every: 2, el: 9 }],
    30: [{ k: 'y', from: 5, to: 10, every: 2 }, { k: 'b', from: 11, to: 15, every: 2 }, { k: 'shield', from: 16, every: 3, el: 17 }]
  };
})(typeof window !== 'undefined' ? window : globalThis);
