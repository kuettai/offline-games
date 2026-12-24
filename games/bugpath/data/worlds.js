// Bug Path data: the waves, the maps (stages), the worlds, which world brings each tower, the loadout size and the
// towers a world requires. To add a stage: its waves and a MAPS entry (paths, waves, hp, look), its id in MAP_IDS and
// in its world's stages; a world: a WORLDS entry (with 5 stage ids), its look in ui/board.js, its REQUIRED towers.
(function (root) {
  'use strict';
  var DATA = root.BugPathData = root.BugPathData || {};
  var BUGS = DATA.BUGS;

  // Map 1 waves: [bug, count, gap seconds]; groups run one after another, 1.5 s apart.
  var W1 = [
    [['ant', 8, 1.2]],
    [['ant', 12, 0.9]],
    [['ant', 10, 0.8], ['mite', 6, 0.6]],
    [['ant', 8, 0.8], ['beetle', 4, 1.4]],
    [['ant', 8, 0.8], ['queen', 1, 1]],
    [['roach', 6, 1.4], ['mite', 10, 0.5]],
    [['ant', 10, 0.7], ['moth', 8, 1.0]],
    [['beetle', 6, 1.2], ['shade', 6, 1.0]],
    [['grub', 4, 2.0], ['nurse', 3, 1.5], ['ant', 12, 0.6]],
    [['beetle', 6, 1.0], ['stag', 1, 1]],
    [['roach', 10, 1.0], ['moth', 6, 0.9]],
    [['nurse', 3, 1.2], ['snail', 4, 2.5], ['mite', 12, 0.4]],
    [['shade', 10, 0.8], ['mite', 10, 0.4], ['beetle', 6, 1.0]],
    [['grub', 6, 1.6], ['moth', 10, 0.8]],
    [['moth', 8, 0.8], ['mother', 1, 1]],
    [['snail', 8, 2.0], ['nurse', 4, 1.0], ['shade', 8, 0.7]],
    [['beetle', 15, 0.8], ['shade', 8, 0.6], ['moth', 8, 0.6]],
    [['grub', 10, 1.2], ['nurse', 6, 0.9], ['moth', 10, 0.6]],
    [['snail', 6, 1.8], ['roach', 10, 0.8], ['shade', 10, 0.6], ['moth', 8, 0.6]],
    [['nurse', 4, 1.0], ['snail', 4, 2.0], ['hive', 1, 1]]
  ];
  // Bug Path review fix 10: Switchback (stage 1) is gentler: 12 waves, 7 bug kinds, one boss (the Queen Ant) at the
  // end, no Shades (they come on Spiral). W1 (20 waves) stays for Staple Run (W5) and the Switchback Challenge (chWaves).
  var W1S = [
    [['ant', 8, 1.2]],
    [['ant', 12, 0.9]],
    [['ant', 10, 0.8], ['mite', 6, 0.6]],
    [['ant', 8, 0.8], ['beetle', 4, 1.4]],
    [['roach', 6, 1.4], ['mite', 10, 0.5]],
    [['ant', 10, 0.7], ['moth', 8, 1.0]],
    [['beetle', 6, 1.2], ['mite', 10, 0.5]],
    [['roach', 8, 1.2], ['moth', 6, 0.9]],
    [['grub', 4, 2.0], ['ant', 12, 0.6]],
    [['beetle', 8, 1.0], ['moth', 8, 0.8]],
    [['grub', 6, 1.6], ['roach', 8, 1.0], ['moth', 8, 0.7]],
    [['ant', 10, 0.8], ['queen', 1, 1]]
  ];
  // Map 2 (Spiral, easy to cover): more bugs, tighter gaps. Map 3 (Two Gates): bugs alternate
  // between the gates, so fewer and slower groups. Tuned with tools/bugpath-sim.js.
  var W2 = [
    [['ant', 10, 1.0]],
    [['ant', 14, 0.8]],
    [['ant', 12, 0.7], ['mite', 8, 0.5]],
    [['ant', 10, 0.7], ['beetle', 6, 1.2]],
    [['ant', 10, 0.7], ['queen', 1, 1]],
    [['roach', 8, 1.2], ['mite', 12, 0.45]],
    [['ant', 12, 0.6], ['moth', 10, 0.9]],
    [['beetle', 8, 1.0], ['shade', 8, 0.9]],
    [['grub', 5, 1.8], ['nurse', 4, 1.3], ['ant', 14, 0.5]],
    [['beetle', 8, 0.9], ['stag', 1, 1]],
    [['roach', 12, 0.9], ['moth', 8, 0.8]],
    [['nurse', 4, 1.1], ['snail', 5, 2.2], ['mite', 14, 0.35]],
    [['shade', 12, 0.7], ['mite', 12, 0.35], ['beetle', 8, 0.9]],
    [['grub', 8, 1.4], ['moth', 12, 0.7]],
    [['moth', 10, 0.7], ['mother', 1, 1]],
    [['snail', 10, 1.8], ['nurse', 5, 0.9], ['shade', 10, 0.6]],
    [['beetle', 18, 0.7], ['shade', 10, 0.5], ['moth', 10, 0.5]],
    [['grub', 12, 1.1], ['nurse', 7, 0.8], ['moth', 12, 0.5]],
    [['snail', 8, 1.6], ['roach', 12, 0.7], ['shade', 12, 0.5], ['moth', 10, 0.5]],
    [['nurse', 5, 0.9], ['snail', 5, 1.8], ['hive', 1, 1]]
  ];
  var W3 = [
    [['ant', 8, 1.2]],
    [['ant', 10, 1.0]],
    [['ant', 10, 0.9], ['mite', 6, 0.7]],
    [['ant', 8, 0.9], ['beetle', 4, 1.5]],
    [['ant', 6, 0.9], ['queen', 1, 1]],
    [['roach', 6, 1.5], ['mite', 8, 0.6]],
    [['ant', 10, 0.8], ['moth', 6, 1.1]],
    [['beetle', 5, 1.3], ['shade', 6, 1.1]],
    [['grub', 3, 2.2], ['nurse', 3, 1.6], ['ant', 10, 0.7]],
    [['beetle', 5, 1.1], ['stag', 1, 1]],
    [['roach', 8, 1.1], ['moth', 6, 1.0]],
    [['nurse', 3, 1.3], ['snail', 3, 2.6], ['mite', 10, 0.5]],
    [['shade', 8, 0.9], ['mite', 8, 0.5], ['beetle', 5, 1.1]],
    [['grub', 5, 1.7], ['moth', 8, 0.9]],
    [['moth', 6, 0.9], ['mother', 1, 1]],
    [['snail', 6, 2.1], ['nurse', 3, 1.1], ['shade', 6, 0.8]],
    [['beetle', 12, 0.9], ['shade', 6, 0.7], ['moth', 6, 0.7]],
    [['grub', 8, 1.3], ['nurse', 5, 1.0], ['moth', 8, 0.7]],
    [['snail', 5, 1.9], ['roach', 8, 0.9], ['shade', 8, 0.7], ['moth', 6, 0.7]],
    [['nurse', 3, 1.1], ['snail', 3, 2.1], ['hive', 1, 1]]
  ];

  // Stage 4 Margin: 12 waves, bosses at 5, 10 and 12 (the last wave). Stage 5 Staple Run, the World 1
  // boss map: 20 waves, bosses at 5, 10, 15 and 20, each with a big crew (v1.130.0; two bosses at 10, 15, 20 before).
  var W4 = [
    [['ant', 10, 1.0]],
    [['ant', 10, 0.8], ['mite', 8, 0.6]],
    [['beetle', 5, 1.3], ['ant', 8, 0.8]],
    [['roach', 6, 1.3], ['moth', 6, 1.0]],
    [['ant', 8, 0.8], ['queen', 1, 1]],
    [['shade', 8, 0.9], ['mite', 10, 0.5]],
    [['grub', 4, 1.8], ['nurse', 3, 1.4], ['moth', 8, 0.9]],
    [['snail', 4, 2.2], ['beetle', 8, 1.0]],
    [['roach', 10, 0.9], ['shade', 8, 0.8]],
    [['beetle', 8, 1.0], ['stag', 1, 1]],
    [['snail', 6, 1.8], ['nurse', 4, 1.0], ['moth', 10, 0.7]],
    [['moth', 12, 0.8], ['mother', 1, 1]]   // v1.139.0 12 Moths (was 8): the Margin empty tree sits on a health cliff (88.5 at x1, 64 at x1.0025), so a wave tweak
  ];
  // Garden stage health factors (times the world's 1.25), tuned with tools/bugpath-sim.js.
  var GH = [1.007475, 1.528852, 0.94914, 1.059182, 0.902452];   // combo-balance retune (themes, coloured bugs, split paths): 8 x1.2 (was [1.007475, 1.528852, 0.79095, 1.059182, 0.902452])   // review-balance retune (Common rows 1-4 stronger; full and half tree): 9 x1.35 (was [1.007475, 1.528852, 0.79095, 0.784579, 0.902452])   // v1.155.0 retune (anti-air: Pin x0.67 on flyers, Glue Mark +55%): 7 x0.85, 8 x0.88, 9 x0.985, 10 x0.85 (was [1.007475, 1.79865, 0.898807, 0.796527, 1.061708])   // v1.149.0 retune (trouble bugs): 8 x0.9312, 9 x0.93 (was [1.007475, 1.79865, 0.965214, 0.856481, 1.061708])   // v1.143.0 retune (tower bans): 8 x0.97, 9 x1.1, 10 x0.9 (was [1.007475, 1.79865, 0.995066, 0.778619, 1.179675])   // v1.139.0 retune (slow Stamp, Glue Mark, packs): 8 x0.95, 9 x0.95, 10 x1.05 (was [1.007475, 1.79865, 1.047438, 0.819599, 1.1235])
  // v1.139.0 (support cuts, packs): Garden x1.05 (support-clusters pick B)
  // was [0.9595, 1.713, 0.99756, 0.78057, 1.07]   // v1.130.0 (boss escorts, auras, Elders): 6 x0.95, 8 x1.2   // v1.126.0 (hidden tags, grass): 9 x0.98   // v1.125.0 (routes v2, new roads): 6 x0.9, 7 x1.5, 8 x0.644, 9 x0.75 (was [1.122, 1.1417, 1.2908, 1.062, 1.07])   // v1.123.0 (the Slingshot; the bot's Garden kit drops Glue): 6 x1.1, 7 x1.08, 8 x1.07, 9 x0.9, 10 x1.18 (was [1.02, 1.0571, 1.2064, 1.18, 0.9068])   // v1.115.4 (puddles make Wet): 6 x1.02, 7 x1.03, 10 x1.02   // v1.107.0 (timing fix): 7 x0.97, 8 x1.04   // v1.104.0 (combos: Stamp x1.5 on big, Ink + Stamp): 7-10 harder
  var W5 = W1.map(function (w, i) {
    var x = w.map(function (g) { return g.slice(); });
    // v1.130.0 (boss-combos ANSWERS 5): no 2-boss waves before the Attic; the 2nd boss is swapped for its kids
    if (i === 9) x.push(['ant', 6, 0.6]);       // was the Queen Ant
    if (i === 14) x.push(['beetle', 3, 1.2]);   // was the Stag Beetle
    if (i === 19) x.push(['moth', 4, 0.8]);     // was the Moth Mother
    return x;
  });

  // World 2 The Garden: stages 1-4 have 12 waves (bosses at 5, 10 and 12), stage 5 has 20 (the Mole Cricket last).
  // Each stage's counts are the template's times its own factor (rounded, 1 at least).
  var G12 = [
    [['ant', 10, 1.0], ['hopper', 3, 1.6]],
    [['ant', 10, 0.8], ['leaf', 4, 1.2]],
    [['mite', 10, 0.5], ['hopper', 5, 1.2]],
    [['beetle', 5, 1.3], ['leaf', 6, 1.0]],
    [['ant', 8, 0.8], ['queen', 1, 1]],
    [['moth', 8, 0.9], ['hopper', 6, 1.0]],
    [['shade', 8, 0.9], ['leaf', 6, 0.9]],
    [['roach', 6, 1.2], ['hopper', 8, 0.8]],
    [['grub', 4, 1.6], ['nurse', 3, 1.3], ['leaf', 8, 0.8]],
    [['beetle', 8, 1.0], ['stag', 1, 1]],
    [['snail', 5, 1.8], ['hopper', 10, 0.7], ['moth', 8, 0.7]],
    [['leaf', 8, 0.8], ['mother', 1, 1]]
  ];
  var G20 = G12.concat([
    [['snail', 6, 1.6], ['leaf', 10, 0.7]],
    [['shade', 10, 0.7], ['hopper', 10, 0.6]],
    [['moth', 10, 0.7], ['mother', 1, 1]],
    [['grub', 8, 1.2], ['nurse', 5, 0.9], ['leaf', 10, 0.6]],
    [['beetle', 14, 0.8], ['hopper', 12, 0.5]],
    [['roach', 12, 0.8], ['moth', 10, 0.6], ['shade', 8, 0.6]],
    [['snail', 8, 1.5], ['leaf', 12, 0.6], ['nurse', 5, 0.9]],
    [['hopper', 10, 0.7], ['mole', 1, 1], ['nurse', 3, 1]]
  ]);
  function waves(base, k, last) {
    return base.map(function (w, i) {
      return w.map(function (g) { return BUGS[g[0]].boss ? (i === base.length - 1 && last ? [last, 1, 1] : g.slice()) : [g[0], Math.max(1, Math.round(g[1] * k)), g[2]]; });
    });
  }

  // World 3 The Kitchen: stages 1-4 have 12 waves, stage 5 has 20 (the Roach King last; stage 4 ends with him too).
  var K12 = [
    [['ant', 10, 0.9], ['silver', 6, 0.8]],
    [['silver', 10, 0.6], ['beetle', 4, 1.3]],
    [['weevil', 4, 1.5], ['ant', 10, 0.7]],
    [['mite', 10, 0.5], ['silver', 8, 0.6]],
    [['ant', 8, 0.8], ['queen', 1, 1]],
    [['weevil', 6, 1.2], ['moth', 8, 0.8]],
    [['roach', 6, 1.2], ['silver', 10, 0.5]],
    [['nurse', 3, 1.3], ['weevil', 6, 1.0], ['shade', 6, 0.9]],
    [['grub', 4, 1.6], ['silver', 12, 0.5]],
    [['beetle', 8, 1.0], ['stag', 1, 1]],
    [['snail', 5, 1.8], ['weevil', 8, 0.8], ['silver', 10, 0.5]],
    [['silver', 10, 0.6], ['mother', 1, 1]]
  ];
  var K20 = K12.concat([
    [['snail', 6, 1.6], ['silver', 14, 0.4]],
    [['weevil', 10, 0.8], ['shade', 8, 0.7]],
    [['moth', 10, 0.7], ['queen', 1, 1]],
    [['grub', 8, 1.2], ['nurse', 5, 0.9], ['silver', 12, 0.4]],
    [['beetle', 14, 0.8], ['weevil', 8, 0.7]],
    [['roach', 12, 0.8], ['moth', 10, 0.6], ['silver', 12, 0.4]],
    [['snail', 8, 1.5], ['weevil', 10, 0.7], ['nurse', 5, 0.9]],
    [['silver', 12, 0.5], ['king', 1, 1], ['nurse', 3, 1]]
  ]);
  var KH = [0.6156, 0.86423, 0.897914, 1.00477, 0.72036];   // review-balance retune (Common rows 1-4 stronger; full and half tree): 13 x0.9, 14 x1.55, 15 x1.08 (was [0.6156, 0.86423, 0.997682, 0.648239, 0.667])   // v1.155.0 retune (anti-air: Pin x0.67 on flyers, Glue Mark +55%): 13 x0.95 (was [0.6156, 0.86423, 1.050192, 0.648239, 0.667])   // v1.149.0 retune (trouble bugs: Click Beetles pay gold, empty tree up): 12 x1.2, 14 x1.1 (was [0.6156, 0.720192, 1.050192, 0.589308, 0.667])   // v1.143.0 retune (tower bans): 12 x1.1 (was [0.6156, 0.65472, 1.050192, 0.589308, 0.667])   // v1.130.0 (boss escorts, auras, Elders): 11 x0.9, 12 x0.88, 14 x0.87   // v1.128.0 (the Sugar Cube as a 7th slot): 13 x1.08   // v1.127.0 (the stove ring): 13 x1.04   // v1.126.0 (hidden tags): 14 x1.05 (Pantry empty 2 -> 0)   // v1.125.0 (routes v2, new roads): 11 x0.9, 12 x1.2, 13 x1.1, 14 x0.92 (was [0.76, 0.62, 0.85, 0.7, 0.667])   // v1.102.3: Big Kitchen eased (0.7); v1.104.0: Pantry 0.7
  // World 4 The Attic: stages 1-4 have 12 waves, stage 5 has 20 (the Spider Mother last; stage 4 ends with her too).
  var A12 = [
    [['ant', 10, 0.9], ['spider', 2, 2.0]],
    [['wasp', 6, 0.9], ['ant', 10, 0.7]],
    [['shade', 6, 1.0], ['spider', 3, 1.6]],
    [['beetle', 5, 1.3], ['wasp', 8, 0.7]],
    [['ant', 8, 0.8], ['queen', 1, 1]],
    [['moth', 8, 0.8], ['spider', 4, 1.3]],
    [['shade', 10, 0.8], ['wasp', 8, 0.7]],
    [['nurse', 3, 1.3], ['spider', 5, 1.1], ['roach', 6, 1.2]],
    [['grub', 4, 1.6], ['wasp', 10, 0.6], ['shade', 6, 0.8]],
    [['beetle', 8, 1.0], ['stag', 1, 1]],
    [['snail', 5, 1.8], ['spider', 6, 1.0], ['wasp', 10, 0.6]],
    [['shade', 10, 0.6], ['mother', 1, 1]]
  ];
  var A20 = A12.concat([
    [['snail', 6, 1.6], ['wasp', 12, 0.5]],
    [['spider', 8, 0.9], ['shade', 10, 0.6]],
    [['moth', 10, 0.7], ['queen', 1, 1]],
    [['grub', 8, 1.2], ['nurse', 5, 0.9], ['spider', 6, 0.9]],
    [['beetle', 14, 0.8], ['wasp', 12, 0.5]],
    [['roach', 12, 0.8], ['moth', 10, 0.6], ['shade', 12, 0.5]],
    [['snail', 8, 1.5], ['spider', 8, 0.8], ['nurse', 5, 0.9]],
    [['wasp', 12, 0.5], ['smother', 1, 1], ['nurse', 3, 1]]
  ]);
  var AH = [0.489907, 0.881215, 0.587014, 0.528095, 1.004686];   // combo-balance retune (themes, coloured bugs, split paths): 16 x0.68, 19 x0.9 (was [0.720451, 0.881215, 0.587014, 0.586772, 1.004686])   // review-balance retune (Common rows 1-4 stronger; full and half tree): 16 x1.2, 17 x1.14, 18 x1.05, 19 x1.075, 20 x1.02 (was [0.600376, 0.772996, 0.559061, 0.545834, 0.984986])   // v1.155.0 retune (anti-air: Pin x0.67 on flyers, Glue Mark +55%): 16 x0.94, 18 x0.92, 19 x0.9 (was [0.638698, 0.772996, 0.607675, 0.606482, 0.984986])   // v1.150.0 retune (Elites from wave 7 on 18-20): 19 x0.985 (was [0.638698, 0.772996, 0.607675, 0.615718, 0.984986])   // v1.149.0 retune (trouble bugs): 16 x1.03, 17 x0.92, 18 x0.98, 19 x1.0857, 20 x0.9 (was [0.620095, 0.840213, 0.620077, 0.567117, 1.094429])   // v1.147.1 retune (counters: the Lamp full on flyer bosses): 17 x1.1, 18 x1.135 (was [0.620095, 0.76383, 0.546323, 0.567117, 1.094429])   // v1.143.0 retune (tower bans): 19 x1.15, 20 x1.02 (was [0.620095, 0.76383, 0.546323, 0.493145, 1.03248])   // v1.139.0 retune (Glue Mark, cheap supports): 16 x1.12, 20 x1.2 (was [0.553656, 0.76383, 0.546323, 0.493145, 0.8604])
  // v1.131.1 Old Rug x1.03 (empty 3.5 -> 2.5; x1.15 gives 0.5 but full 50)   // v1.130.0 (boss escorts, auras, Elders): 16 x0.92, 17 x0.92, 18 x0.865, 19 x0.95   // v1.126.0 (hidden tags; the dark no longer cuts range): 16 x1.18, 17 x1.23, 18 x1.22   // v1.125.0 (routes v2, new roads): 16 x0.85, 17 x1.15, 18 x0.79, 19 x0.9, 20 x1.8 (was [0.6, 0.587, 0.636, 0.5768, 0.478])   // v1.107.0 (timing fix): 19 x1.03   // v1.104.0 (combos) 17-20 harder;   // Attic stage health factors (times the world's 1.75), tuned with tools/bugpath-sim.js   // Kitchen stage health factors (times the world's 1.5), tuned with tools/bugpath-sim.js

  // World 5 The Garage (v1.105.0, design worlds-5-6 section 2d): stages 1-4 have 12 waves, stage 5 has 20
  // (the Rhino Beetle last; stage 4 ends with it too).
  var X12 = [
    [['ant', 10, 0.9], ['pill', 3, 1.6]],
    [['hfly', 6, 0.9], ['ant', 10, 0.7]],
    [['pill', 5, 1.3], ['mite', 10, 0.5]],
    [['beetle', 5, 1.3], ['hfly', 8, 0.7]],
    [['ant', 8, 0.8], ['queen', 1, 1]],
    [['moth', 8, 0.8], ['pill', 6, 1.1]],
    [['shade', 8, 0.8], ['hfly', 10, 0.6]],
    [['nurse', 3, 1.3], ['pill', 6, 1.0], ['roach', 6, 1.2]],
    [['grub', 4, 1.6], ['hfly', 10, 0.6], ['wasp', 6, 0.7]],
    [['beetle', 8, 1.0], ['stag', 1, 1]],
    [['snail', 5, 1.8], ['pill', 8, 0.9], ['hfly', 10, 0.6]],
    [['hfly', 8, 0.6], ['mother', 1, 1]]
  ];
  var X20 = X12.concat([
    [['snail', 6, 1.6], ['hfly', 12, 0.5]],
    [['pill', 10, 0.8], ['shade', 10, 0.6]],
    [['wasp', 10, 0.6], ['queen', 1, 1]],
    [['grub', 8, 1.2], ['nurse', 5, 0.9], ['pill', 6, 0.9]],
    [['beetle', 14, 0.8], ['hfly', 12, 0.5]],
    [['roach', 12, 0.8], ['moth', 10, 0.6], ['spider', 6, 0.9]],
    [['snail', 8, 1.5], ['pill', 10, 0.8], ['nurse', 5, 0.9]],
    [['hfly', 12, 0.5], ['rhino', 1, 1], ['nurse', 3, 1]]
  ]);
  var XH = [0.731954, 0.682004, 0.596798, 0.560142, 0.312871];   // combo-balance retune (themes, coloured bugs, split paths): 23 x0.95 (was [0.731954, 0.682004, 0.628208, 0.560142, 0.312871])   // review-balance retune (Common rows 1-4 stronger; full and half tree): 21 x1.09, 22 x1.12, 23 x1.13, 24 x1.15, 25 x0.854 (was [0.671517, 0.608932, 0.555936, 0.48708, 0.366359])   // v1.155.0 retune (anti-air: Pin x0.67 on flyers, Glue Mark +55%): 21 x0.8, 22 x0.87, 23 x0.83, 25 x0.94 (was [0.839396, 0.699922, 0.669802, 0.48708, 0.389744])   // v1.150.0 retune (Elites and Leaders from wave 6 on 23-25): 23 x0.9 (was [0.839396, 0.699922, 0.744224, 0.48708, 0.389744])   // v1.149.0 retune (trouble bugs): 21 x0.95, 24 x0.8 (was [0.883575, 0.699922, 0.744224, 0.60885, 0.389744])   // v1.147.1 retune (counters): 23 x1.04 (was [0.883575, 0.699922, 0.7156, 0.60885, 0.389744])   // v1.145.1 retune (the Sniper hits flyers): 23 x1.13, 25 x1.25 (was [0.883575, 0.699922, 0.633274, 0.60885, 0.311795])   // v1.143.0 retune (tower bans): 22 x1.1, 24 x1.5 (was [0.883575, 0.636293, 0.633274, 0.4059, 0.311795])   // v1.139.0 retune: 24 x1.1 (was [0.883575, 0.636293, 0.633274, 0.369, 0.311795])
  // v1.131.1 Big Garage: x1.5 with its escorts keeping their own gate turns (escortAny)   // v1.130.0 (boss escorts, auras, Elders): 22 x1.08, 23 x0.87, 25 x0.48   // v1.126.0 (hidden tags, Big Needle bot): 21 x0.85, 23 x1.13, 25 x1.08 (was [1.0395, 0.58916, 0.64416, 0.369, 0.40097])   // v1.107.0 (timing fix): 21 x1.05, 22 x1.03, 23 x0.915, 25 x1.01   // Garage stage health factors (times the world's 2), tuned with tools/bugpath-sim.js

  // World 6 The Roof (v1.106.0, design worlds-5-6 section 3d): stages 1-4 have 12 waves, stage 5 has 20
  // (the Hornet Queen last; stage 4 ends with her too). Tiers (Elites, Leaders) on stages 3-5 from wave 6.
  var R12 = [
    [['ant', 10, 0.9], ['strider', 4, 1.2]],
    [['crane', 4, 1.6], ['ant', 10, 0.7]],
    [['strider', 8, 0.8], ['mite', 10, 0.5]],
    [['beetle', 6, 1.2], ['wasp', 8, 0.7]],
    [['ant', 10, 0.8], ['queen', 1, 1]],
    [['crane', 6, 1.2], ['strider', 6, 0.9]],
    [['shade', 10, 0.8], ['hfly', 8, 0.7]],
    [['nurse', 3, 1.3], ['roach', 8, 1.0], ['crane', 4, 1.2]],
    [['grub', 4, 1.6], ['crane', 6, 1.1], ['strider', 8, 0.7]],
    [['beetle', 8, 1.0], ['stag', 1, 1]],
    [['snail', 5, 1.8], ['crane', 8, 1.0], ['wasp', 10, 0.6]],
    [['strider', 10, 0.6], ['mother', 1, 1]]
  ];
  var R20 = R12.concat([
    [['snail', 6, 1.6], ['strider', 12, 0.5]],
    [['crane', 10, 0.9], ['shade', 10, 0.6]],
    [['wasp', 10, 0.6], ['queen', 1, 1]],
    [['grub', 8, 1.2], ['nurse', 5, 0.9], ['pill', 6, 0.9]],
    [['beetle', 14, 0.8], ['crane', 8, 0.8]],
    [['roach', 12, 0.8], ['hfly', 12, 0.5], ['strider', 10, 0.6]],
    [['snail', 8, 1.5], ['crane', 10, 0.8], ['nurse', 5, 0.9]],
    [['wasp', 12, 0.5], ['hornet', 1, 1], ['nurse', 3, 1]]
  ]);
  var RH = [1.098728, 0.313065, 0.704658, 0.42151, 0.504525];   // combo-balance retune (themes, coloured bugs, split paths): 27 x0.72, 29 x0.97, 30 x0.92 (was [1.098728, 0.434812, 0.704658, 0.434546, 0.548397])   // review-balance retune (Common rows 1-4 stronger; full and half tree): 26 x1.16, 27 x1.06, 28 x1.13, 29 x1.09, 30 x1.04 (was [0.947179, 0.4102, 0.623591, 0.398666, 0.527305])   // v1.155.0 retune (anti-air: Pin x0.67 on flyers, Glue Mark +55%): 26 x0.9064, 27 x0.93, 28 x0.93, 29 x0.87 (was [1.04499, 0.441075, 0.670528, 0.458237, 0.527305])   // v1.149.0 retune (trouble bugs): 26 x0.96, 28 x0.9, 29 x0.87, 30 x1.01 (was [1.088529, 0.441075, 0.745031, 0.526709, 0.522084])   // v1.145.1 retune (the Sniper hits flyers): 29 x1.25, 30 x1.15 (was [1.088529, 0.441075, 0.745031, 0.421367, 0.453986])   // v1.143.0 retune (tower bans): 29 x1.04 (was [1.088529, 0.441075, 0.745031, 0.405161, 0.453986])   // v1.139.0 retune: 27 x0.98 (was [1.088529, 0.450077, 0.745031, 0.405161, 0.453986])
  // v1.130.0 (boss escorts, auras, Elders): 26 x0.95, 27 x1.03, 28 x0.9, 29 x0.88, 30 x0.97   // v1.128.0 (the Honey Pot as a 7th slot): 30 x1.02   // v1.126.0 (hidden tags, rain shows, Big Needle bot): x1.13 / x1.19 / x1.1 / x1.03 / x1.05 (was [1.014, 0.3672, 0.752556, 0.447, 0.437])   // v1.107.0 (timing fix): 26 x1.04, 27 x1.02, 28 x1.054   // Roof stage health factors (times the world's 2.25), tuned with tools/bugpath-sim.js
  // v1.149.0 trouble bugs (design bug-path-2/disruptors Q4 A): each world its own, in groups like the Attic's Spiders
  // ([wave index, count]; the 20-wave maps 2 more). The 12-wave template's waves are shared with its 20-wave one.
  // From its world on, DATA.RIDE_N of each walk with every boss (bugpath.js queueOf).
  [[G12, G20, 'stink'], [K12, K20, 'click'], [X12, X20, 'termite'], [R12, R20, 'bomb']].forEach(function (x) {
    [[2, 2], [5, 3], [7, 4], [10, 5]].forEach(function (a) { x[0][a[0]].push([x[2], a[1], 1.4]); });
    [[13, 5], [17, 6]].forEach(function (a) { x[1][a[0]].push([x[2], a[1], 1.2]); });
  });
  // Route graphs (elites-routes section 4): nodes (tile coords; off-board = a gate or a store) and edges
  // [from, to, bends]. A node with no edge in is a gate, one with no edge out a store. roadsOf() turns every
  // gate-to-store walk into a polyline (MAPS[m].paths) plus its names (MAPS[m].routes: { gate, exit }).
  function roadsOf(g) {
    var ins = {}, out = [];
    g.edges.forEach(function (e) { ins[e[1]] = 1; });
    function walk(n, pts, gate) {
      var es = g.edges.filter(function (e) { return e[0] === n; });
      if (!es.length) { out.push({ gate: gate, exit: n, pts: pts }); return; }
      es.forEach(function (e) { walk(e[1], pts.concat(e[2] || [], [g.nodes[e[1]]]), gate); });
    }
    Object.keys(g.nodes).forEach(function (n) { if (!ins[n]) walk(n, [g.nodes[n]], n); });
    out.forEach(function (r) { r.pts = r.pts.filter(function (p, i) { var q = r.pts[i - 1]; return !q || q[0] !== p[0] || q[1] !== p[1]; }); });
    return { paths: out.map(function (r) { return r.pts; }), routes: out.map(function (r) { return { gate: r.gate, exit: r.exit }; }) };
  }
  // combo-balance (split paths): a stage whose roads moved keeps its old roads and squares for its Challenge (chOld: its
  // proven plan's board; bugpath.js newGame takes them when opts.ch)
  function graphMap(o) { var r = roadsOf(o.roads); o.paths = r.paths; o.routes = r.routes; if (o.chOld && o.chOld.roads) { var c = roadsOf(o.chOld.roads); o.chOld.paths = c.paths; o.chOld.routes = c.routes; delete o.chOld.roads; } return o; }
  DATA.roadsOf = roadsOf;

  // Maps: one or more paths of waypoints (tile coords; off-board ends are the gates).
  // v1.155.0 retune (anti-air: Desk bot on Triple Shot, empty tree, first play): 1 x0.83, 4 x0.725 (its last wave, the Moth Mother), 5 x0.96 (was 0.82326747, 0.73453926, 0.83481601).
  // review-balance: chHp = a stage's health before that retune (v1.157.0); a Challenge plays at it, so its proven plan holds.
  // hp: the map's bug health factor on top of the wave growth. v1.107.0 (timing fix): Desk 1, 4, 5 x0.97 / 0.955 / 0.92.
  // v1.139.0 (Glue Mark, the slow Stamp): Desk x1.04 / x1.06 / x1.18 / Margin see W4 / x1.04 (was 0.79160334 / 1.0334002 / 0.70531776 / 0.73453926 / 0.8027077).
  // v1.138.1 (Triple Shot hit 2 -> 1): Desk x0.86 / x0.98 / x0.96 / x0.87 / x0.85 (was 0.920469 / 1.05449 / 0.734706 / 0.844298 / 0.944362).
  var MAPS = DATA.MAPS = {
    1: { name: 'Switchback', hp: 1.88594, waves: W1S, chWaves: W1, chHp: 0.683312, about: 'Three bends from the top gate down to your store. 12 waves.',
         paths: [[[1, -1], [1, 3], [5, 3], [5, 6], [1, 6], [1, 9], [5, 9], [5, 11]]] },
    2: { name: 'Spiral', hp: 1.08445, chHp: 1.09540421,   /* review-balance x0.99 (empty 71.5, band 72-78); its Challenge keeps 1.09540421 (its proven plan) */ waves: W2, about: 'The path winds in to a store in the middle.',
         paths: [[[-1, 1], [5, 1], [5, 9], [1, 9], [1, 4], [3, 4], [3, 6]]] },
    3: { name: 'Two Gates', hp: 0.83227496, waves: W3, about: 'Two gates at the top. The roads meet, then run out.',
         paths: [[[1, -1], [1, 5], [3, 5], [3, 8], [7, 8]], [[5, -1], [5, 5], [3, 5], [3, 8], [7, 8]]] },
    4: { name: 'Margin', hp: 0.532541, waves: W4, about: 'Down the margin, up the middle, out the far side. 12 waves.',
         paths: [[[0, -1], [0, 9], [3, 9], [3, 1], [6, 1], [6, 11]]] },
    5: { name: 'Staple Run', hp: 0.801423, waves: W5, about: 'The boss map: every boss brings a big crew.',
         paths: [[[3, -1], [3, 2], [1, 2], [1, 5], [5, 5], [5, 8], [3, 8], [3, 11]]] },
    // World 2 The Garden: 9 x 13, puddles (water: bugs on it walk 30% slower and are Wet, STATUS.pudWet 2 s after; no building on it), health x1.25.
    6: { name: 'Lawn', hp: 1.25 * GH[0], waves: waves(G12, 1), cols: 9, rows: 13, about: 'Round the lawn to a store in the middle.',
         paths: [[[1, -1], [1, 10], [7, 10], [7, 2], [4, 2], [4, 6]]], water: [[1, 5], [5, 10], [7, 6], [2, 8], [6, 4], [8, 12]] },
    7: { name: 'Flower Bed', hp: 1.25 * GH[1], waves: waves(G12, 1.1), cols: 9, rows: 13, about: 'In at the bottom, round the bed, over its own road.',
         paths: [[[6, 13], [6, 4], [2, 4], [2, 8], [8, 8], [8, -1]]], water: [[4, 4], [2, 6], [7, 8], [4, 10], [0, 2], [4, 1]] },
    8: graphMap({ name: 'Pond Edge', hp: 1.25 * GH[2], chHp: 1.25 * 0.79095 /* combo-balance: its Challenge keeps the health its plan was proven at */, waves: waves(G12, 1.15), cols: 9, rows: 13, about: 'The road splits round the pond to two far stores: no square reaches both ways.',
         // combo-balance (split paths): the 2 ways run down cols 1 and 7 to their own stores (were X [3, 13] / Y [5, 13] by [3, 10] / [5, 10])
         roads: { nodes: { A: [4, -1], J: [4, 3], X: [1, 13], Y: [7, 13] }, edges: [['A', 'J'], ['J', 'X', [[1, 3]]], ['J', 'Y', [[7, 3]]]] },
         chOld: { roads: { nodes: { A: [4, -1], J: [4, 3], X: [3, 13], Y: [5, 13] }, edges: [['A', 'J'], ['J', 'X', [[1, 3], [1, 10], [3, 10]]], ['J', 'Y', [[7, 3], [7, 10], [5, 10]]]] } },
         water: [[3, 5], [4, 5], [5, 5], [3, 6], [4, 6], [5, 6], [3, 7], [4, 7], [5, 7], [1, 7], [7, 5], [4, 11]] }),
    9: { name: 'Hose Line', hp: 1.25 * GH[3], chHp: 1.25 * 0.784579, waves: waves(G12, 0.85, 'mole'), cols: 9, rows: 13, about: 'Bugs crawl into the hose and come out at the top.',
         paths: [[[1, -1], [1, 10], [3, 10], [7, 1], [7, 13]]], tunnels: [{ a: [3, 10], b: [7, 1], len: 3, look: 'hose' }],
         water: [[1, 4], [7, 7], [4, 6], [2, 2], [5, 11]] },
    10: { name: 'Mole Hill', hp: 1.25 * GH[4], waves: waves(G20, 1), cols: 9, rows: 13, about: 'The boss map: the Mole Cricket digs up the lawn.',
         paths: [[[-1, 1], [7, 1], [7, 4], [1, 4], [1, 7], [7, 7], [7, 10], [4, 10], [4, 13]]], water: [[3, 1], [4, 7], [2, 10], [6, 5], [0, 9]] },
    // World 3 The Kitchen: 9 x 13, split squares (`split`: 2 x 2 quarters) and a short cut: `lanes[i]` is the route
    // small bugs take instead of road i, in board units (a lane point on x.25 / x.75 sits on quarter centres).
    11: { name: 'Counter', hp: 1.5 * KH[0], waves: waves(K12, 1), cols: 9, rows: 13, about: 'One long lane down the counter. Line it with small towers.',
          paths: [[[4, -1], [4, 13]]],
          split: [[3, 3], [5, 3], [3, 4], [5, 4], [3, 8], [5, 8], [3, 9], [5, 9]] },
    12: { name: 'Sink', hp: 1.5 * KH[1], waves: waves(K12, 1.05), cols: 9, rows: 13, about: 'Down the drain in the sink, out of the pipe below.',
          paths: [[[-1, 1], [7, 1], [7, 5], [4, 5], [1, 8], [1, 11], [9, 11]]], tunnels: [{ a: [4, 5], b: [1, 8], len: 3, look: 'drain' }],
          split: [[3, 4], [5, 4], [3, 6], [5, 6], [4, 4], [4, 6]] },
    13: { name: 'Stove', hp: 1.5 * KH[2], chHp: 1.5 * 0.997682, waves: waves(K12, 1.1), cols: 9, rows: 13, about: 'Round the stove and over your own road. Small bugs cut across the top. Elites from wave 8.',
          tiers: { from: 8, per20: [1, 0] }, paths: [[[3, -1], [3, 8], [6, 8], [6, 4], [1, 4], [1, 13]]],
          split: [[4, 5], [5, 5], [4, 6], [5, 6], [4, 7], [5, 7]],
          lanes: [[[3.5, -0.5], [3.5, 6.25], [6.5, 6.25], [6.5, 4.5], [1.5, 4.5], [1.5, 13.5]]] },
    14: graphMap({ name: 'Pantry', hp: 1.5 * KH[3], chHp: 1.5 * 0.648239, waves: waves(K12, 0.9, 'king'), cols: 9, rows: 13, swap: 1, tiers: { from: 8, per20: [1, 0] }, about: 'Two doors: each wave one opens, in turns. Elites from wave 8. The King comes last.',
          roads: { nodes: { A: [-1, 2], B: [9, 2], J: [4, 10], X: [4, 13] }, edges: [['A', 'J', [[2, 2], [2, 10]]], ['B', 'J', [[6, 2], [6, 6], [4, 6]]], ['J', 'X']] },
          split: [[0, 4], [0, 5], [0, 6], [0, 7], [0, 8], [8, 6], [8, 7]] }),
    15: { name: 'Big Kitchen', hp: 1.5 * KH[4], chHp: 1.5 * 0.667, waves: waves(K20, 1), cols: 9, rows: 13, tiers: { from: 8, per20: [1, 0] }, about: 'The boss map: two short cuts, Elites from wave 8, then the Roach King.',
          paths: [[[-1, 1], [7, 1], [7, 5], [1, 5], [1, 9], [7, 9], [7, 13]]],
          split: [[4, 2], [4, 3], [4, 4], [4, 6], [4, 7], [4, 8], [3, 3], [3, 7]],
          lanes: [[[-0.5, 1.5], [4.75, 1.5], [4.75, 5.5], [4.25, 5.5], [4.25, 9.5], [7.5, 9.5], [7.5, 13.5]]] },
    // World 4 The Attic: 9 x 13, dark (`dark`: towers outside Lamp light lose 30% range and see no hidden bugs),
    // split squares. Routes v2 (design bug-path-2/routes-v2): `tunnels` [{ a, b, len, look }] (bugs walk len out of reach
    // between 2 path points; flyers fly straight), `bridges` [[c, r]] (the first pass is under, out of reach), `swap` (a
    // 2-gate route graph: each wave one gate, in turns) on stages 9, 12, 14, 17, 19.
    16: graphMap({ name: 'Trunk Room', hp: 1.75 * AH[0], chHp: 0.788 /* v1.159.0 world challenges: Trunk Room's Challenge at 0.75 of its old 1.050658 (no fair 6-tower kit held its wave-5 Queen Ant at gold) */, waves: waves(A12, 1), cols: 9, rows: 13, dark: 1, about: 'In at the bottom; two ways up by the walls, too far apart for one tower. Lamps first.',
          // combo-balance (split paths): the 2 ways keep to cols 0-1 and 7-8 (were J [4, 8], up cols 1 / 7 to X [3, -1] / Y [5, -1])
          roads: { nodes: { A: [4, 13], J: [4, 11], X: [1, -1], Y: [7, -1] }, edges: [['A', 'J'], ['J', 'X', [[1, 11], [1, 7], [0, 7], [0, 3], [1, 3]]], ['J', 'Y', [[7, 11], [7, 7], [8, 7], [8, 3], [7, 3]]]] },
          chOld: { roads: { nodes: { A: [4, 13], J: [4, 8], X: [3, -1], Y: [5, -1] }, edges: [['A', 'J'], ['J', 'X', [[1, 8], [1, 1], [3, 1]]], ['J', 'Y', [[7, 8], [7, 1], [5, 1]]]] }, win: [[8, 6], [0, 5]] } }),
    17: { name: 'Rafters', hp: 1.75 * AH[1], chHp: 1.75 * 0.772996, waves: waves(A12, 1.05), cols: 9, rows: 13, dark: 1, about: 'Under a beam, round, then back over it.',
          paths: [[[-1, 10], [6, 10], [6, 3], [2, 3], [2, 13]]], bridges: [[2, 10]],
          split: [[3, 6], [4, 6], [5, 6], [4, 5], [4, 7]] },
    18: { name: 'Old Rug', hp: 1.75 * AH[2], chHp: 1.75 * 0.559061, waves: waves(A12, 1.1), cols: 9, rows: 13, dark: 1, tiers: { from: 7, per20: [2, 0] }, about: 'All the way round the rug. Build on the rug. Elites from wave 7.',
          paths: [[[-1, 1], [7, 1], [7, 11], [1, 11], [1, 4], [-1, 4]]] },
    19: { name: 'Chimney', hp: 1.75 * AH[3], chHp: 1.75 * 0.545834, waves: waves(A12, 0.9), cols: 9, rows: 13, dark: 1, tiers: { from: 7, per20: [2, 0] }, about: 'Into the fireplace, up the flue, out by the window. Elites from wave 7.',
          paths: [[[-1, 10], [6, 10], [6, 7], [2, 7], [7, 2], [1, 2], [1, -1]]], tunnels: [{ a: [2, 7], b: [7, 2], len: 3, look: 'flue' }],
          split: [[3, 4], [4, 4], [4, 9], [5, 9]] },
    20: { name: 'Spider Loft', hp: 1.75 * AH[4], chHp: 1.75 * 0.984986, waves: waves(A20, 1), cols: 9, rows: 13, dark: 1, tiers: { from: 7, per20: [2, 0] }, about: 'The boss map: up the middle, over its own road twice, Elites from wave 7, then the Spider Mother.',
          paths: [[[7, 13], [7, 8], [1, 8], [1, 11], [4, 11], [4, 2], [7, 2], [7, 5], [1, 5], [1, -1]]],
          split: [[2, 6], [3, 6], [5, 6], [6, 6]] },
    // World 5 The Garage: 9 x 13, oil squares on the road (`oil`: a ground bug on one is Oiled 3 s; fire x2 on it),
    // route graphs (`roads`): 2 gates to 1 store (long + short), 1 gate to 2 stores (a fork).
    21: { name: 'Oil Stain', hp: 2 * XH[0], chHp: 2 * 0.671517, waves: waves(X12, 1), cols: 9, rows: 13, about: 'Oil on the floor: put a Torch by it.',
          paths: [[[1, -1], [1, 3], [7, 3], [7, 7], [1, 7], [1, 10], [5, 10], [5, 13]]], oil: [[3, 3], [7, 5], [4, 7], [1, 9], [5, 11]] },
    22: graphMap({ name: 'Tool Wall', hp: 2 * XH[1], chHp: 2 * 0.608932, waves: waves(X12, 1.05), cols: 9, rows: 13, about: 'Two gates: a long way and a short way to one store.',
          roads: { nodes: { A: [-1, 1], B: [8, -1], M: [4, 9], X: [4, 13] }, edges: [['A', 'M', [[6, 1], [6, 4], [1, 4], [1, 9]]], ['B', 'M', [[8, 9]]], ['M', 'X']] },
          oil: [[3, 1], [1, 6], [8, 5], [4, 11], [6, 9]] }),
    23: graphMap({ name: 'Car Bay', hp: 2 * XH[2], chHp: 2 * 0.555936, waves: waves(X12, 1.1), cols: 9, rows: 13, tiers: { from: 6, per20: [2, 1] }, about: 'One gate; the road splits to two far stores. Elites and Leaders from wave 6.',
          // combo-balance (split paths): the left way stays on col 1 to its store (was by [1, 8] / [3, 8] to X [3, 13]); oil [3, 10] -> [1, 9]
          roads: { nodes: { A: [4, -1], J: [4, 4], X: [1, 13], Y: [9, 10] }, edges: [['A', 'J'], ['J', 'X', [[1, 4]]], ['J', 'Y', [[7, 4], [7, 10]]]] },
          oil: [[4, 2], [2, 4], [7, 7], [1, 9], [6, 4]],
          chOld: { roads: { nodes: { A: [4, -1], J: [4, 4], X: [3, 13], Y: [9, 10] }, edges: [['A', 'J'], ['J', 'X', [[1, 4], [1, 8], [3, 8]]], ['J', 'Y', [[7, 4], [7, 10]]]] }, oil: [[4, 2], [2, 4], [7, 7], [3, 10], [6, 4]] } }),
    24: graphMap({ name: 'Paint Shelf', hp: 2 * XH[3], chHp: 2 * 0.48708, waves: waves(X12, 0.75, 'rhino'), cols: 9, rows: 13, tiers: { from: 11, per20: [2, 1] }, about: 'A short way up from the side. Elites and Leaders from wave 11. The Rhino comes last.',
          roads: { nodes: { A: [1, -1], B: [9, 11], M: [4, 8], X: [4, 13] }, edges: [['A', 'M', [[1, 2], [7, 2], [7, 5], [1, 5], [1, 8]]], ['B', 'M', [[7, 11], [7, 7], [4, 7]]], ['M', 'X']] },
          oil: [[4, 2], [7, 4], [2, 5], [7, 9], [4, 12]] }),
    25: graphMap({ name: 'Big Garage', hp: 2 * XH[4], chHp: 2 * 0.366359, waves: waves(X20, 0.92), escortAny: 1, cols: 9, rows: 13, tiers: { from: 6, per20: [2, 1] }, about: 'The boss map: a fork, a side gate, Elites and Leaders, then the Rhino Beetle.',
          roads: { nodes: { A: [4, -1], J: [4, 3], B: [9, 6], K: [7, 6], X: [3, 13], Y: [5, 13] },
                   edges: [['A', 'J'], ['J', 'X', [[1, 3], [1, 9], [3, 9]]], ['J', 'K', [[7, 3]]], ['B', 'K'], ['K', 'Y', [[7, 9], [5, 9]]]] },
          oil: [[4, 1], [2, 3], [1, 7], [7, 7], [8, 6], [5, 11], [3, 11]] }),
    // World 6 The Roof: 9 x 13, rain (`rain`: rects [c, r, w, h]) and a gutter along row 12 (`gutter`: no building
    // there; a road square next to it is wet). A bug on a wet square is Wet 3 s. Crossroads (2 gates, a shared middle,
    // 2 stores) from stage 3; Elites and Leaders (`tiers`) on stages 3-5.
    // v1.149+ (elites-mid, the user's ask): `tiers` from the Kitchen on, stages 3-5: Kitchen { from: 8, [1, 0] }, Attic
    // { from: 7, [2, 0] }, Garage { from: 6, [2, 1] } (Elites only in the Kitchen and the Attic; the Garage adds Leaders). Paint Shelf (24)
    // from wave 11 (the conductor's pick A): from 6 its hidden Elites at waves 8-10 took the full tree to 0, and no health fixed it.
    26: { name: 'Gutter Run', hp: 2.25 * RH[0], chHp: 2.25 * 0.947179, waves: waves(R12, 1), cols: 9, rows: 13, gutter: 12, about: 'Rain on the slates: sparks hit wet bugs x2.',
          paths: [[[2, -1], [2, 3], [6, 3], [6, 7], [2, 7], [2, 10], [6, 10], [6, 13]]], rain: [[5, 2, 2, 3], [1, 8, 3, 2]] },
    27: graphMap({ name: 'Skylight', hp: 2.25 * RH[1], chHp: 0.7384 /* v1.159.0 world challenges: Skylight's Challenge at 0.8 of its old 0.92295 (no fair kit held wave 11 at gold) */, waves: waves(R12, 1.05), cols: 9, rows: 13, gutter: 12, about: 'Two roads that never meet, one by each wall: build for both.',
          // combo-balance (split paths): each road keeps to its wall, cols 0-1 and 7-8 (they met in the middle at cols 3 and 5); rain [5, 5] -> [7, 5], vents [4, 6] / [2, 2] -> [6, 6] / [2, 5]
          roads: { nodes: { A: [0, -1], B: [8, -1], X: [0, 13], Y: [8, 13] }, edges: [['A', 'X', [[0, 4], [1, 4], [1, 8], [0, 8]]], ['B', 'Y', [[8, 3], [7, 3], [7, 9], [8, 9]]]] },
          rain: [[0, 9, 2, 2], [7, 5, 2, 2]],
          chOld: { roads: { nodes: { A: [1, -1], B: [7, -1], X: [1, 13], Y: [7, 13] }, edges: [['A', 'X', [[1, 4], [3, 4], [3, 8], [1, 8]]], ['B', 'Y', [[7, 3], [5, 3], [5, 9], [7, 9]]]] }, rain: [[0, 9, 2, 2], [5, 5, 2, 2]], vent: [[4, 6], [2, 2]] } }),
    28: graphMap({ name: 'Slate Cross', hp: 2.25 * RH[2], chHp: 2.25 * 0.623591, waves: waves(R12, 1.05), cols: 9, rows: 13, gutter: 12, about: 'A crossroads: every bug walks the middle road. Elites and Leaders.',
          roads: { nodes: { A: [1, -1], B: [7, -1], J: [4, 3], K: [4, 8], X: [1, 13], Y: [7, 13] }, edges: [['A', 'J', [[1, 3]]], ['B', 'J', [[7, 3]]], ['J', 'K'], ['K', 'X', [[1, 8]]], ['K', 'Y', [[7, 8]]]] },
          rain: [[3, 5, 3, 2], [6, 10, 2, 2]], tiers: { from: 6, per20: [4, 2] } }),
    29: graphMap({ name: 'Weather Vane', hp: 2.25 * RH[3], chHp: 2.25 * 0.398666, waves: waves(R12, 0.9, 'hornet'), cols: 9, rows: 13, gutter: 12, about: 'Gates on both sides; the Hornet Queen comes last.',
          roads: { nodes: { A: [-1, 2], B: [9, 2], J: [4, 2], K: [4, 6], X: [3, 13], Y: [5, 13] }, edges: [['A', 'J'], ['B', 'J'], ['J', 'K'], ['K', 'X', [[1, 6], [1, 10], [3, 10]]], ['K', 'Y', [[7, 6], [7, 10], [5, 10]]]] },
          rain: [[3, 3, 3, 3], [0, 11, 2, 1], [7, 11, 2, 1]], tiers: { from: 6, per20: [4, 3] } }),
    30: graphMap({ name: 'Storm Roof', hp: 2.25 * RH[4], chHp: 2.25 * 0.527305, waves: waves(R20, 1), cols: 9, rows: 13, gutter: 12, about: 'The boss map: a long crossroads in the storm, then the Hornet Queen.',
          roads: { nodes: { A: [-1, 1], B: [9, 1], J: [4, 4], K: [4, 7], X: [3, 13], Y: [5, 13] }, edges: [['A', 'J', [[3, 1], [3, 4]]], ['B', 'J', [[5, 1], [5, 4]]], ['J', 'K'], ['K', 'X', [[1, 7], [1, 10], [3, 10]]], ['K', 'Y', [[7, 7], [7, 10], [5, 10]]]] },
          rain: [[3, 5, 3, 2], [0, 8, 2, 2], [7, 8, 2, 2]], tiers: { from: 6, per20: [4, 4] } })
  };
  var MAP_IDS = DATA.MAP_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30];
  // Worlds. Only The Desk has its stages today; the others show locked ('Coming soon').
  // A world opens with STARS_TO_OPEN stars from the world before it. mult: Crumbs and (later) bug health.
  var STARS_TO_OPEN = DATA.STARS_TO_OPEN = 10;
  var WORLDS = DATA.WORLDS = [
    { id: 1, name: 'The Desk', about: 'A paper sheet on a desk. The 3 maps you know, plus 2.', stages: [1, 2, 3, 4, 5], mult: 1, tags: ['7 x 11', 'classic'] },
    { id: 2, name: 'The Garden', about: 'Bigger lawns. Puddles slow bugs and make them Wet.', stages: [6, 7, 8, 9, 10], mult: 1.25, tags: ['9 x 13', 'Sprinkler', 'Hopper'] },
    { id: 3, name: 'The Kitchen', about: 'Floor tiles split in 4. Small towers.', stages: [11, 12, 13, 14, 15], mult: 1.5, tags: ['quarter squares', 'Tack', 'Silverfish', 'Elites'] },
    { id: 4, name: 'The Attic', about: 'Dark. Only lamp light shows bugs.', stages: [16, 17, 18, 19, 20], mult: 1.75, tags: ['9 x 13', 'dark', 'Spider', 'Elites'] },
    { id: 5, name: 'The Garage', about: 'Oil on the floor. Fire hits oiled bugs x2. Two roads.', stages: [21, 22, 23, 24, 25], mult: 2, tags: ['9 x 13', 'oil', 'Torch', 'Fan', 'routes', 'Elites'] },
    { id: 6, name: 'The Roof', about: 'Rain makes bugs wet. Sparks hit wet bugs x2. Elites and Leaders.', stages: [26, 27, 28, 29, 30], mult: 2.25, tags: ['rain', 'crossroads', 'Elites', 'Leaders'] }
  ];
  // v1.126.0 env-effects (design bug-path-2/env-effects, placed on the routes v2 roads): tall grass on road squares
  // (Garden 7-10; Lawn teaches puddles first) hides ground bugs in it; window light squares by the Attic walls give a
  // Lamp or Mirror there +30% range. The left windows sit above row 8, clear of the next-wave list (bottom left).
  [[7, [[2, 4], [2, 5]]], [8, [[1, 5], [1, 6]]], [9, [[2, 10], [3, 10]]], [10, [[3, 4], [4, 4], [5, 7]]]].forEach(function (x) { MAPS[x[0]].grass = x[1]; });
  // v1.173.1 (design bug-path-2/special-tiles): a special build square must reach the road (its tower's road cover at
  // least half the best plain square's). Chimney's windows (8,5) / (0,6) reached 0 and 2: now (8,8) by the fireplace
  // road and (0,1) by the exit at the top.
  [[16, [[8, 9], [0, 9]]], [17, [[8, 4], [0, 6]]], [18, [[8, 4], [0, 6]]], [19, [[8, 8], [0, 1]]], [20, [[8, 6], [0, 3]]]].forEach(function (x) { MAPS[x[0]].win = x[1]; });
  // v1.127.0 env-effects (design bug-path-2/env-effects; routes v2 roads; moved squares noted): spilled ink on Desk 3-5
  // roads; the stove ring on Kitchen 12 / 13 / 15 roads, a stove top beside each; high shelves on Kitchen 11 / 14 and
  // Garage 22 / 24; wind vents and the turning wind on the Roof.
  [[3, [[3, 6], [3, 7]]], [4, [[3, 5], [6, 6]]], [5, [[1, 4], [5, 7]]]].forEach(function (x) { MAPS[x[0]].ink = x[1]; });
  // v1.173.1 special-tiles: Sink's tops (8,5) / (7,6) -> (6,4) / (8,4), beside the ring on the road's bend; Stove's
  // (5,3) stays (the only other square by its ring that is not road or split).
  [[12, [[7, 5], [7, 4]], [[6, 4], [8, 4]]], [13, [[4, 4], [5, 4], [4, 8]], [[4, 3], [5, 3]]], [15, [[5, 5], [6, 5]], [[5, 4], [6, 4]]]].forEach(function (x) { MAPS[x[0]].ring = x[1]; MAPS[x[0]].top = x[2]; });
  [[11, [[3, 6], [5, 6]]], [14, [[1, 4], [1, 7]]], [22, [[7, 3], [7, 6]]], [24, [[5, 6], [5, 9]]]].forEach(function (x) { MAPS[x[0]].shelf = x[1]; });
  // v1.173.1 special-tiles: vents a Fan there could not reach the road moved by a bend: Gutter Run (4,5) / (8,8) ->
  // (3,2) / (5,6), Slate Cross (7,6) -> (6,2), Weather Vane (4,8) -> (6,9), Storm Roof (4,9) -> (6,9).
  [[26, [[3, 2], [5, 6]]], [27, [[6, 6], [2, 5]]], [28, [[2, 9], [6, 2]]], [29, [[6, 9], [4, 7]]], [30, [[6, 9], [4, 2]]]].forEach(function (x) { MAPS[x[0]].vent = x[1]; MAPS[x[0]].wind = 1; });
  // The towers each world brings (World 1: the 5 we have). A stage takes KIT of the towers you own.
  var TOWER_WORLD = DATA.TOWER_WORLD = { pin: 1, ink: 1, glue: 1, lamp: 1, stamp: 1, sprinkler: 2, sling: 2, flytrap: 2, sugar: 3, candle: 4, honey: 6, tack: 3, pepper: 3, mirror: 4, trap: 4, torch: 5, fan: 5, sniper: 5, rod: 6, barrel: 6, factory: 2 };
  var KIT = DATA.KIT = 6;
  // v1.129.0 Swarm marks (design bug-path-2/swarm, the user's picks): opt-in rules on a stage, any mix of the 5. A
  // world's marks open when its stage 5 is won. Each mark's size is its Garden size x MARK_K[world]; Elite Call adds
  // round(e x K) Elites (at least 1) and round(l x K) Leaders per 20 bugs from wave 6, at plain gold. Swarm's extra
  // bugs pay no gold. Crumbs x (1 + MARK_CR x marks on). Bits: 1 Hide, 2 Swarm, 4 Elite Call, 8 Quick Feet, 16 Lean Purse.
  DATA.MARKS = [
    { k: 'hide', bit: 1, name: 'Thick Hide', hp: 0.08 },
    { k: 'swarm', bit: 2, name: 'Swarm', more: 0.1 },
    { k: 'call', bit: 4, name: 'Elite Call', e: 1, l: 1 },
    { k: 'feet', bit: 8, name: 'Quick Feet', sp: 0.05 },
    { k: 'purse', bit: 16, name: 'Lean Purse', gold: 0.05 }
  ];
  DATA.MARK_K = { 1: 1.47, 2: 0.45, 3: 3, 4: 1.2, 5: 0.65, 6: 0.41 };   // v1.144.0 (tower bans, trees v2; design bug-path-2/trees-v2): today tree, all 5 marks, stage 5, back to the pre-bans spread (Desk 61, Garden 67, Kitchen 4, Garage 47.5, Roof 31); the Attic set by the max tree + 5 marks band (30-70) (v1.130.0: 3.2 / 0.7 / 2 / 0.6 / 0.9 / 0.4)
  // (v1.130.0 note:)   // v1.130.0 retuned (boss escorts, auras, Elders): all 5 on stage 5, full tree: Desk 14.5, Garden 14.5, Kitchen 14, Attic 21, Garage 31, Roof 23.5 (v1.129.0: 4 / 1 / 2 / 0.7 / 0.6 / 0.4)
  DATA.MARK_CR = 0.2;
  // Required towers (v1.101.0, forks section 5): a world's own towers always come and sit first in the kit.
  var REQUIRED = DATA.REQUIRED = { 1: [], 2: ['sprinkler'], 3: ['tack', 'pepper'], 4: ['lamp', 'mirror'], 5: ['torch', 'fan'], 6: ['rod', 'barrel'] };
  // v1.143.0 tower bans (design bug-path-2/bans, the user's picks): normal stages only (not Challenge mode). Stage 1 of
  // a world: none; stages 2-3: one; stages 4-5: two. Each ban: [tower, try, why] (try: the tower that fills a saved
  // pick's slot and the reason line's hint; null: no hint). Never a world's must-take tower, never the last answer
  // to a threat on the stage; Lamp only from the Kitchen on; Pin never in the Garden or the Roof; Stamp never on Mole
  // Hill; no tower on all of a world's stages 2-5.
  // Bug Path review fixes: each why is about its Try tower (tests: logic-bugpath-review). Relax: bans need owned - bans >= KIT (bugpath.js bansOf).
  DATA.BANS = {
    2: [['stamp', 'glue', 'a glued boss takes +55%']], 3: [['pin', 'sling', 'it hits flyers']],
    4: [['stamp', 'glue', 'a glued boss takes +55%'], ['ink', 'sling', 'it hits flyers']], 5: [['pin', 'sling', 'it hits flyers'], ['ink', 'flytrap', 'it eats shells']],
    7: [['stamp', 'glue', 'a glued boss takes +55%']], 8: [['stamp', 'glue', 'a glued boss takes +55%']],
    9: [['stamp', 'glue', 'a glued boss takes +55%'], ['sling', 'ink', 'its blast hits the crowd']], 10: [['ink', 'flytrap', 'it eats shells'], ['glue', 'factory', 'it holds fast bugs']],
    12: [['lamp', 'sling', 'it hits flyers']], 13: [['ink', 'sugar', 'it holds fast bugs']],
    14: [['stamp', 'glue', 'a glued boss takes +55%'], ['pin', 'sugar', 'ground bugs stop at it while your Tacks hit them']], 15: [['ink', 'sling', 'it hits flyers'], ['lamp', 'sugar', 'hidden bugs stop to chew it too']],
    17: [['pin', 'sling', 'it hits flyers']], 18: [['stamp', 'trap', 'it bites bosses']],
    19: [['ink', 'trap', 'shells do not stop its snap'], ['glue', 'candle', 'put it by your Pins']], 20: [['ink', 'trap', 'it bites the Spider Mother'], ['glue', 'candle', 'put it by your Pins']],
    22: [['lamp', 'sling', 'it hits flyers']], 23: [['stamp', 'sniper', 'it hits bosses hard']],
    24: [['pin', 'sling', 'it hits flyers'], ['ink', 'sniper', 'it hits the Rhino hard']], 25: [['stamp', 'sniper', 'it hits the Rhino hard'], ['glue', null, '']],
    27: [['stamp', 'sniper', 'it hits bosses hard']], 28: [['lamp', 'sling', 'it hits flyers']],
    29: [['stamp', 'sniper', 'it hits the Hornet Queen hard'], ['ink', 'trap', 'shells do not stop its snap']], 30: [['stamp', 'sniper', 'it hits the Hornet Queen hard'], ['lamp', 'trap', 'it snaps hidden bugs too']]
  };
})(typeof window !== 'undefined' ? window : globalThis);
