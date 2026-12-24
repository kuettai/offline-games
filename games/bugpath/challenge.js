// Bug Path Challenge mode (v1.140.0, design offline-apps-design/bug-path-2/challenge, the user's rulings). A puzzle on
// each Desk stage: 6 set towers (no Pin, Stamp or Lamp) and a Magnifier base, tree off, 180 gold, 20 lives, no marks.
// Opens after 3 stars on the stage and owning every kit tower. A win: a silver flag (+20 Crumbs, once); a win with
// all 20 lives: a gold flag (+20 more, once). Hints: the proven plan's steps, 2 free, then 1 more after each lost try.
// Each plan is a test (tests/logic-bugpath.test.js): it must win with 20 lives, so a balance change that breaks a
// challenge fails. No DOM; adds itself to BugPath (loaded after save.js).
// v1.157.0 world challenges: the Garden and the Kitchen too (6-15); v1.159.0 the Attic, the Garage and the Roof (16-30), each with its own kit, bases, cap and plan (CH below).
// v1.144.1 a tower limit a challenge (C.cap: towers on the board at once; bases do not count; a sell frees a slot).
// save.chal = { map: { f: 0 none | 1 silver | 2 gold, l: lost tries } }. A challenge run is never saved (no Continue).
(function (root) {
  'use strict';
  var BP = root.BugPath, DATA = root.BugPathData;
  // A plan step: [wave, act, c, r, tower or base, side]. Done in build time, before that wave starts.
  // act: b build, u upgrade (side on the last one; none = the tower's usual side), s sell, m a base.
  // The plans: offline-apps-design/bug-path-2/challenge/limit (v1.144.1: found by the search under each stage's tower
  // limit, cap; proven at gold on v1.144.0: the exact run and 200 late runs). v1.145.1 (thrown shots land later): Margin
  // adds [8,'u',1,8] (a beetle got out at 1 health on wave 8), proven again at gold; the other 4 still win at gold.
  // v1.147.1 (Inked bugs do not heal): Burn line adds [20,'u',4,8] (the Hive Queen split sooner, 6 lives out), proven at gold.
  var CH = {
    1: { name: 'Burn line', kit: ['tack', 'sugar', 'candle', 'ink', 'sprinkler', 'sling'], bases: ['mag'],
         job: { tack: 'x1.5 on chewers', sugar: 'stops bugs', candle: 'shots burn', ink: 'splash', sprinkler: 'pushes back', sling: 'hits flyers' },
         lean: [2, 0.9], cap: 13, plan: [[1,'b',1,9,'sugar'], [1,'b',3,5,'sling'], [2,'b',4,4,'ink'], [2,'b',2,2,'tack'], [4,'b',3,4,'sling'], [6,'b',2,7,'candle'], [6,'b',0,2,'sprinkler'], [7,'m',3,7,'mag'], [7,'b',3,7,'ink'], [8,'u',4,4], [9,'u',4,4,0,'b'], [9,'b',0,0,'tack'], [10,'b',2,4,'ink'], [11,'u',3,7], [11,'u',3,4], [11,'u',2,4], [12,'b',3,2,'ink'], [13,'u',3,4,0,'b'], [13,'b',4,8,'sling'], [14,'b',2,8,'sprinkler'], [14,'u',3,7,0,'a'], [15,'u',0,2], [15,'u',2,4,0,'b'], [16,'s',1,9], [16,'u',0,2,0,'a'], [16,'u',3,2], [16,'u',2,8], [16,'u',0,0], [17,'u',2,8,0,'a'], [17,'b',4,5,'tack'], [17,'u',3,2,0,'a'], [18,'u',0,0,0,'b'], [18,'u',3,5], [19,'u',4,5], [19,'u',3,5,0,'a'], [19,'u',4,5,0,'a'], [20,'s',2,2], [20,'b',2,1,'ink'], [20,'u',2,1], [20,'u',2,1,0,'a'], [20,'u',4,8]] },
    2: { name: 'Soak and zap', kit: ['barrel', 'rod', 'glue', 'pepper', 'trap', 'honey'], bases: ['mag'],
         job: { barrel: 'makes Wet', rod: 'x2 on Wet', glue: 'holds', pepper: 'no heals', trap: 'hits hidden', honey: 'pays gold' },
         lean: [12, 0.2], cap: 5, plan: [[1,'b',4,3,'rod'], [2,'b',4,2,'barrel'], [3,'u',4,2], [3,'u',4,2,0,'a'], [4,'b',4,5,'glue'], [5,'b',3,3,'rod'], [6,'b',2,5,'glue'], [6,'m',3,2,'mag'], [6,'s',4,5], [6,'b',0,3,'honey'], [7,'s',2,5], [7,'b',3,2,'rod'], [8,'u',3,2], [9,'u',4,3], [10,'u',3,3], [11,'u',3,3,0,'b'], [12,'s',4,2], [12,'b',2,4,'trap'], [12,'u',4,3,0,'b'], [12,'u',3,2,0,'b'], [13,'s',2,4], [13,'b',2,8,'pepper'], [14,'s',2,8], [14,'b',3,7,'rod'], [15,'u',3,7], [15,'u',3,7,0,'a'], [19,'s',0,3], [19,'b',4,4,'glue'], [20,'u',4,4], [20,'u',4,4,0,'b']] },
    3: { name: 'Fire at the fork', kit: ['torch', 'fan', 'flytrap', 'sling', 'pepper', 'ink'], bases: ['mag'],
         job: { torch: 'x2 on Oiled', fan: 'pushes flyers', flytrap: 'eats one', sling: 'hits flyers', pepper: 'no heals', ink: 'splash' },
         lean: [12, 0.3], cap: 7, plan: [[1,'b',4,6,'ink'], [2,'b',2,6,'torch'], [3,'b',3,4,'sling'], [4,'b',2,4,'sling'], [5,'b',4,9,'flytrap'], [5,'s',4,9], [5,'b',2,7,'fan'], [6,'b',4,9,'pepper'], [6,'m',4,7,'mag'], [7,'s',4,9], [7,'b',4,7,'torch'], [8,'b',4,4,'pepper'], [9,'u',4,7], [10,'u',2,6], [10,'u',4,6], [11,'u',4,7,0,'a'], [12,'u',3,4], [12,'u',2,6,0,'a'], [13,'u',4,6,0,'b'], [14,'u',3,4,0,'b'], [15,'s',2,7], [15,'b',5,6,'sling'], [16,'s',3,4], [16,'b',4,9,'flytrap'], [18,'s',4,9], [18,'b',2,7,'torch'], [18,'u',2,7], [18,'u',2,7,0,'b'], [19,'s',4,4], [19,'b',4,9,'fan'], [20,'u',4,9]] },
    4: { name: 'The keeper', kit: ['honey', 'tack', 'trap', 'sling', 'barrel', 'glue'], bases: ['mag'],
         job: { honey: 'pays gold', tack: 'cheap hits', trap: 'hits hidden', sling: 'hits flyers', barrel: 'makes Wet', glue: 'holds' },
         lean: [5, 0.4], cap: 6, plan: [[1,'b',0,10,'honey'], [1,'b',2,7,'sling'], [1,'b',4,2,'tack'], [2,'b',1,8,'sling'], [3,'b',1,0,'tack'], [3,'b',1,2,'tack'], [4,'m',1,1,'mag'], [4,'u',4,2], [5,'s',0,10], [5,'b',1,1,'tack'], [6,'s',1,0], [6,'b',6,5,'trap'], [6,'s',6,5], [6,'b',1,3,'barrel'], [6,'u',4,2,0,'b'], [6,'u',1,1], [6,'u',1,1,0,'a'], [7,'s',1,3], [7,'b',2,8,'glue'], [8,'u',2,7], [8,'u',1,8], [9,'u',2,8], [9,'u',2,8,0,'a'], [10,'s',4,2], [10,'b',1,7,'sling'], [11,'s',1,2]] },
    5: { name: 'Hold the boss', kit: ['sugar', 'trap', 'ink', 'rod', 'pepper', 'flytrap'], bases: ['mag'],
         job: { sugar: 'stops bugs', trap: 'big bite', ink: 'splash', rod: 'big bolt', pepper: 'no heals', flytrap: 'eats one' },
         lean: [15, 0.05], cap: 6, plan: [[1,'b',2,1,'ink'], [2,'b',2,3,'rod'], [3,'b',5,7,'sugar'], [4,'u',2,1], [4,'u',5,7], [5,'b',4,8,'trap'], [6,'b',2,4,'rod'], [7,'u',5,7,0,'b'], [8,'b',0,4,'pepper'], [9,'u',2,1,0,'a'], [10,'u',2,4], [11,'u',2,4,0,'b'], [11,'m',4,7,'mag'], [12,'s',0,4], [12,'b',4,7,'ink'], [13,'m',3,3,'mag'], [13,'u',2,3], [13,'u',2,3,0,'a'], [13,'u',4,7], [14,'s',4,7], [14,'b',3,3,'rod'], [14,'s',4,8], [14,'b',4,6,'flytrap'], [15,'u',3,3], [15,'u',3,3,0,'b'], [15,'u',4,6], [15,'u',4,6,0,'b'], [16,'s',5,7], [16,'b',5,6,'trap'], [17,'s',5,6], [17,'b',3,7,'rod'], [19,'s',2,1], [19,'b',5,7,'sugar'], [20,'u',5,7], [20,'u',5,7,0,'a']] },
    // v1.157.0 world challenges (design offline-apps-design/bug-path-2/challenge/worlds): one on every stage of worlds 2-6.
    // Kits: as many of the world's own towers as a fair kit allows (2+ answers to every threat the stage sends), the rest
    // from any world. Plans: found by worlds/search.js under the cap, proven at gold (the exact run and 200 late runs),
    // lean from worlds/lean.js (none when 300 or less is left before the last wave anyway).
    // WORLDS-BEGIN
    6: { name: 'Soak the lawn', kit: ['sprinkler', 'sling', 'flytrap', 'glue', 'pepper', 'rod'], bases: ['mag', 'cork'],
         job: { sprinkler: 'makes Wet', sling: 'hits flyers', flytrap: 'eats one', glue: 'holds', pepper: 'no heals', rod: 'x2 on Wet' },
         lean: [5, 0.9], cap: 5, plan: [[1,'b',5,3,'rod'], [2,'b',5,4,'rod'], [3,'b',3,4,'sling'], [4,'b',6,3,'sprinkler'], [5,'b',0,1,'pepper'], [5,'s',0,1], [5,'b',2,3,'rod'], [6,'s',6,3], [6,'b',2,4,'rod'], [7,'u',5,3], [8,'s',5,4], [8,'b',0,1,'flytrap'], [8,'u',2,4], [9,'u',2,4,0,'b'], [9,'s',0,1], [9,'b',0,3,'glue'], [10,'s',3,4], [10,'b',3,3,'sling'], [10,'u',0,3], [10,'u',0,3,0,'a'], [12,'u',3,3], [12,'u',3,3,0,'b']] },
    7: { name: 'Toy guard', kit: ['sling', 'flytrap', 'factory', 'pin', 'glue', 'trap'], bases: ['mag', 'cork'],
         job: { sling: 'hits flyers', flytrap: 'eats one', factory: 'toy soldiers', pin: 'hits flyers', glue: 'holds', trap: 'hits hidden' },
         lean: [7, 0.9], cap: 6, plan: [[1,'b',7,6,'factory'], [1,'u',7,6], [2,'b',7,7,'glue'], [2,'b',7,5,'pin'], [3,'b',5,7,'flytrap'], [4,'b',5,9,'pin'], [4,'u',7,5], [5,'u',7,5,0,'a'], [6,'b',4,6,'pin'], [7,'u',7,7], [7,'u',4,6], [7,'u',4,6,0,'a'], [8,'u',7,7,0,'a'], [9,'s',5,9], [9,'b',5,6,'factory'], [10,'u',5,6], [10,'u',5,6,0,'a'], [10,'u',5,7], [11,'s',7,6], [11,'b',6,8,'trap'], [12,'s',5,6], [12,'b',4,7,'sling'], [12,'u',4,7], [12,'u',6,8], [12,'u',6,8,0,'b'], [12,'u',4,7,0,'b']] },
    8: { name: 'Wet sparks', kit: ['sprinkler', 'flytrap', 'factory', 'lamp', 'trap', 'rod'], bases: ['mag', 'cork'],
         job: { sprinkler: 'makes Wet', flytrap: 'eats one', factory: 'toy soldiers', lamp: 'sees hidden', trap: 'hits hidden', rod: 'x2 on Wet' },
         lean: [11, 0.9], cap: 5, plan: [[1,'b',3,0,'lamp'], [1,'m',5,2,'cork'], [1,'b',5,2,'sprinkler'], [2,'b',3,1,'factory'], [3,'b',3,12,'trap'], [4,'u',3,1], [5,'b',3,2,'rod'], [6,'u',3,1,0,'b'], [7,'s',3,12], [7,'b',5,1,'rod'], [8,'u',3,0], [8,'u',3,2], [9,'s',3,1], [9,'b',2,1,'rod'], [9,'u',3,0,0,'b'], [9,'u',5,1], [10,'u',3,2,0,'b'], [11,'u',2,1], [11,'u',2,1,0,'a'], [12,'u',5,2]] },
    9: { name: 'Hose and bolt', kit: ['sprinkler', 'sling', 'factory', 'ink', 'trap', 'rod'], bases: ['mag', 'cork'],
         job: { sprinkler: 'makes Wet', sling: 'hits flyers', factory: 'toy soldiers', ink: 'splash', trap: 'hits hidden', rod: 'x2 on Wet' },
         lean: [11, 0.9], cap: 6, plan: [[1,'b',0,4,'ink'], [1,'b',2,9,'sling'], [2,'b',0,3,'factory'], [3,'u',0,3], [4,'u',0,4], [5,'b',7,8,'trap'], [6,'b',0,1,'rod'], [7,'u',0,4,0,'b'], [8,'b',0,6,'factory'], [9,'u',0,6], [10,'s',0,1], [10,'b',0,5,'factory'], [11,'u',0,5], [11,'u',0,6,0,'a'], [12,'s',7,8], [12,'b',0,7,'ink'], [12,'u',0,7], [12,'u',0,7,0,'a']] },
    10: { name: 'Up and under', kit: ['sling', 'flytrap', 'factory', 'trap', 'fan', 'rod'], bases: ['mag', 'cork'],
         job: { sling: 'hits flyers', flytrap: 'eats one', factory: 'toy soldiers', trap: 'hits hidden', fan: 'pushes flyers', rod: 'big bolt' },
         lean: [13, 0.05], cap: 6, plan: [[1,'b',5,2,'rod'], [2,'b',6,2,'factory'], [3,'b',2,6,'fan'], [3,'s',2,6], [3,'b',6,10,'trap'], [4,'b',5,3,'rod'], [5,'b',6,9,'sling'], [6,'b',4,12,'trap'], [6,'s',4,12], [6,'u',6,2], [7,'u',6,2,0,'a'], [8,'b',2,6,'flytrap'], [8,'s',2,6], [8,'b',6,3,'rod'], [9,'u',5,3], [10,'u',5,3,0,'a'], [11,'u',6,3], [11,'u',6,3,0,'a'], [12,'u',5,2], [13,'s',6,9], [13,'b',3,5,'rod'], [13,'u',5,2,0,'b'], [13,'u',3,5], [17,'s',6,10]] },
    11: { name: 'Sticky counter', kit: ['pepper', 'sugar', 'glue', 'sling', 'flytrap', 'rod'], bases: ['mag'],
         job: { pepper: 'no heals', sugar: 'stops bugs', glue: 'holds', sling: 'hits flyers', flytrap: 'eats one', rod: 'big bolt' },
         lean: [11, 0.9], cap: 7, plan: [[1,'b',3,2,'glue'], [1,'u',3,2], [1,'u',3,2,0,'a'], [2,'b',4,11,'sugar'], [2,'b',3,10,'glue'], [2,'s',4,11], [3,'b',5,1,'pepper'], [4,'b',5,2,'rod'], [5,'s',3,10], [5,'m',3,5,'mag'], [5,'u',5,1], [6,'s',5,1], [6,'s',5,2], [6,'b',3,7,'rod'], [6,'u',3,7], [6,'u',3,7,0,'b'], [7,'b',5,1,'glue'], [8,'b',3,5,'glue'], [8,'u',3,5], [8,'u',3,5,0,'a'], [9,'b',3,6,'rod'], [10,'b',5,5,'sling'], [10,'b',5,7,'sling'], [11,'u',5,7], [11,'u',5,7,0,'b'], [12,'s',5,1], [12,'b',5,0,'flytrap']] },
    12: { name: 'Storm in the sink', kit: ['pepper', 'glue', 'lamp', 'flytrap', 'rod', 'barrel'], bases: ['mag'],
         job: { pepper: 'no heals', glue: 'holds', lamp: 'sees hidden', flytrap: 'eats one', rod: 'x2 on Wet', barrel: 'makes Wet' },
         lean: [6, 0.6], cap: 5, plan: [[1,'b',1,2,'glue'], [1,'u',1,2], [1,'u',1,2,0,'a'], [2,'b',6,2,'lamp'], [3,'b',2,0,'pepper'], [4,'b',0,10,'glue'], [4,'s',2,0], [4,'b',3,10,'rod'], [5,'b',2,10,'barrel'], [6,'s',0,10], [6,'b',2,0,'barrel'], [7,'s',1,2], [7,'b',0,10,'lamp'], [7,'s',0,10], [7,'b',6,3,'rod'], [8,'s',2,10], [8,'b',5,3,'rod'], [8,'s',3,10], [8,'b',6,4,'barrel'], [9,'u',2,0], [9,'u',2,0,0,'b'], [9,'u',5,3], [9,'u',6,4], [9,'u',6,4,0,'b'], [10,'s',6,2], [10,'b',0,10,'flytrap'], [10,'s',0,10], [10,'b',5,2,'rod']] },
    13: { name: 'Toy cooks', kit: ['pepper', 'sprinkler', 'sling', 'factory', 'trap', 'rod'], bases: ['mag'],
         job: { pepper: 'no heals', sprinkler: 'makes Wet', sling: 'hits flyers', factory: 'toy soldiers', trap: 'hits hidden', rod: 'x2 on Wet' },
         lean: [9, 0.8], cap: 5, plan: [[1,'b',2,6,'pepper'], [1,'b',2,7,'factory'], [2,'b',2,5,'sling'], [3,'b',1,7,'trap'], [4,'b',3,4,'trap'], [5,'s',2,5], [5,'b',4,3,'rod'], [6,'s',2,6], [6,'m',2,5,'mag'], [6,'b',2,5,'sprinkler'], [6,'s',3,4], [6,'b',1,3,'rod'], [7,'s',2,7], [7,'b',2,6,'rod'], [8,'s',4,3], [8,'b',2,7,'rod'], [8,'u',2,6], [8,'u',2,6,0,'b'], [9,'s',1,7], [9,'b',2,3,'sling'], [10,'s',2,3], [10,'b',2,3,'sling'], [10,'u',1,3], [10,'u',2,3], [10,'u',1,3,0,'a'], [11,'u',2,3,0,'b']] },
    14: { name: 'Sweet snap', kit: ['sugar', 'sling', 'flytrap', 'factory', 'trap', 'rod'], bases: ['mag'],
         job: { sugar: 'stops bugs', sling: 'hits flyers', flytrap: 'eats one', factory: 'toy soldiers', trap: 'hits hidden', rod: 'big bolt' },
         lean: [6, 0.7], cap: 5, plan: [[1,'b',3,9,'factory'], [1,'b',3,12,'factory'], [2,'b',5,10,'factory'], [3,'b',3,10,'trap'], [4,'u',5,10], [5,'s',3,9], [5,'b',3,8,'rod'], [6,'m',3,11,'mag'], [6,'b',3,11,'rod'], [7,'s',3,10], [7,'b',2,11,'factory'], [8,'s',2,11], [8,'b',4,11,'sugar'], [8,'u',5,10,0,'a'], [9,'u',4,11], [9,'u',3,8], [10,'s',3,12], [10,'u',3,8,0,'a'], [10,'u',3,11], [11,'b',3,7,'sling'], [12,'s',3,7], [12,'b',5,11,'flytrap'], [12,'s',5,11]] },
    15: { name: 'Rain and boots', kit: ['pepper', 'stamp', 'sling', 'factory', 'rod', 'barrel'], bases: ['mag'],
         job: { pepper: 'no heals', stamp: 'big hit', sling: 'hits flyers', factory: 'toy soldiers', rod: 'x2 on Wet', barrel: 'makes Wet' },
         lean: [13, 0.05], cap: 6, plan: [[1,'b',5,10,'factory'], [1,'b',3,2,'pepper'], [2,'u',5,10], [3,'b',3,6,'barrel'], [4,'b',5,3,'rod'], [5,'b',2,7,'sling'], [6,'u',5,3], [7,'m',5,8,'mag'], [7,'b',5,8,'stamp'], [8,'u',5,3,0,'b'], [10,'s',2,7], [10,'b',6,3,'rod'], [11,'s',3,2], [11,'b',5,4,'rod'], [11,'u',5,4], [11,'u',6,3], [11,'u',5,4,0,'b'], [13,'u',6,3,0,'b'], [14,'s',3,6], [14,'b',5,2,'rod'], [15,'u',5,2], [15,'u',5,2,0,'a'], [16,'s',5,10], [16,'b',3,2,'barrel']] },
    16: { name: 'Rods in the trunks', kit: ['trap', 'glue', 'sling', 'flytrap', 'factory', 'rod'], bases: ['mag', 'coin'],
         job: { trap: 'hits hidden', glue: 'holds', sling: 'hits flyers', flytrap: 'eats one', factory: 'toy soldiers', rod: 'big bolt' },
         lean: [5, 0.9], cap: 5, plan: [[1,'m',3,10,'mag'], [1,'b',3,10,'sling'], [1,'b',5,11,'factory'], [2,'b',3,9,'glue'], [3,'b',5,10,'factory'], [4,'b',2,9,'factory'], [5,'u',2,9], [6,'u',5,10], [6,'s',5,11], [6,'b',5,9,'sling'], [7,'s',5,9], [7,'b',3,11,'rod'], [7,'s',2,9], [7,'b',2,10,'rod'], [8,'u',3,9], [8,'u',3,9,0,'a'], [9,'u',5,10,0,'a'], [11,'u',3,10], [11,'u',3,10,0,'b'], [12,'u',2,10], [12,'u',2,10,0,'b']] },
    17: { name: 'Lamps in the beams', kit: ['trap', 'glue', 'lamp', 'sling', 'flytrap', 'factory'], bases: ['mag', 'coin'],
         job: { trap: 'hits hidden', glue: 'holds', lamp: 'sees hidden', sling: 'hits flyers', flytrap: 'eats one', factory: 'toy soldiers' },
         lean: [6, 0.85], cap: 6, plan: [[1,'b',1,9,'sling'], [1,'b',3,11,'lamp'], [2,'b',3,9,'glue'], [3,'b',2,10,'trap'], [4,'b',4,8,'sling'], [4,'u',3,9], [5,'u',3,9,0,'a'], [6,'b',4,9,'factory'], [6,'u',1,9], [7,'s',4,8], [7,'b',0,11,'flytrap'], [8,'u',3,11], [9,'s',0,11], [9,'b',1,8,'sling'], [9,'u',2,10], [9,'u',2,10,0,'b'], [9,'u',4,9], [10,'u',1,9,0,'b'], [11,'u',4,9,0,'a'], [11,'u',1,8]] },
    18: { name: 'Pins and glue', kit: ['trap', 'pin', 'glue', 'sling', 'flytrap', 'factory'], bases: ['mag', 'coin'],
         job: { trap: 'hits hidden', pin: 'hits flyers', glue: 'holds', sling: 'hits flyers', flytrap: 'eats one', factory: 'toy soldiers' },
         lean: [10, 0.5], cap: 8, plan: [[1,'m',6,10,'mag'], [1,'b',6,10,'pin'], [1,'b',2,10,'pin'], [2,'b',5,2,'sling'], [3,'b',6,2,'factory'], [3,'u',2,10], [4,'b',3,10,'pin'], [5,'b',0,7,'glue'], [5,'b',0,2,'flytrap'], [6,'u',2,10,0,'a'], [7,'u',6,10], [7,'s',3,10], [7,'b',0,6,'factory'], [8,'u',0,6], [8,'u',0,7], [8,'u',6,10,0,'a'], [9,'b',2,9,'sling'], [10,'s',6,2], [10,'m',0,5,'mag'], [10,'b',0,5,'flytrap'], [10,'s',5,2], [10,'b',1,6,'trap'], [10,'u',0,7,0,'a'], [10,'u',0,5], [10,'u',2,9], [11,'s',0,6], [11,'b',3,10,'sling']] },
    19: { name: 'Soot and sparks', kit: ['trap', 'lamp', 'flytrap', 'factory', 'rod', 'barrel'], bases: ['mag', 'coin'],
         job: { trap: 'hits hidden', lamp: 'sees hidden', flytrap: 'eats one', factory: 'toy soldiers', rod: 'x2 on Wet', barrel: 'makes Wet' },
         lean: [7, 0.5], cap: 5, plan: [[1,'b',2,1,'factory'], [2,'b',3,8,'rod'], [3,'b',1,11,'barrel'], [4,'u',1,11], [5,'b',3,1,'lamp'], [6,'b',0,1,'flytrap'], [6,'s',0,1], [6,'b',4,8,'rod'], [7,'s',3,1], [7,'b',3,9,'lamp'], [7,'u',3,9], [8,'u',3,9,0,'b'], [8,'s',2,1], [8,'b',4,2,'trap'], [10,'s',4,2], [10,'b',2,9,'rod'], [10,'u',3,8]] },
    20: { name: 'Pins in the rain', kit: ['trap', 'pin', 'flytrap', 'factory', 'rod', 'barrel'], bases: ['mag', 'coin'],
         job: { trap: 'hits hidden', pin: 'hits flyers', flytrap: 'eats one', factory: 'toy soldiers', rod: 'x2 on Wet', barrel: 'makes Wet' },
         lean: [13, 0.3], cap: 7, plan: [[1,'m',2,9,'mag'], [1,'b',2,9,'pin'], [1,'b',3,9,'pin'], [2,'m',5,4,'mag'], [2,'b',5,4,'pin'], [3,'b',3,4,'pin'], [4,'b',5,7,'rod'], [5,'b',5,9,'barrel'], [6,'u',5,7], [7,'u',5,7,0,'b'], [8,'m',3,7,'mag'], [8,'b',3,7,'rod'], [9,'u',3,7], [9,'u',2,9], [10,'s',3,9], [10,'b',1,0,'trap'], [10,'s',3,4], [10,'b',3,10,'rod'], [11,'u',3,7,0,'a'], [12,'s',1,0], [12,'b',6,3,'flytrap'], [14,'s',5,4], [14,'u',2,9,0,'a'], [14,'u',3,10], [14,'u',3,10,0,'b'], [15,'b',3,4,'factory'], [16,'s',5,9], [16,'b',1,1,'trap'], [16,'s',6,3], [16,'b',5,4,'factory'], [16,'u',3,4], [16,'u',3,4,0,'b'], [16,'u',5,4], [16,'u',5,4,0,'b'], [19,'m',6,4,'mag'], [20,'s',1,1], [20,'b',3,9,'rod'], [20,'s',3,9], [20,'b',6,4,'rod']] },
    21: { name: 'Sugar and scope', kit: ['sniper', 'sling', 'flytrap', 'factory', 'sugar', 'trap'], bases: ['mag', 'heat'],
         job: { sniper: 'hits anywhere', sling: 'hits flyers', flytrap: 'eats one', factory: 'toy soldiers', sugar: 'stops bugs', trap: 'hits hidden' },
         cap: 6, plan: [[1,'b',3,9,'factory'], [1,'b',2,8,'flytrap'], [2,'b',2,9,'sling'], [3,'b',3,10,'trap'], [4,'b',4,10,'sugar'], [5,'m',3,8,'mag'], [5,'b',3,8,'sniper'], [6,'m',4,9,'mag'], [6,'b',4,9,'sling'], [7,'s',2,8], [7,'b',1,10,'sugar'], [7,'s',1,10], [7,'b',6,5,'sling'], [8,'s',6,5], [8,'b',5,12,'sugar'], [8,'u',3,8], [8,'u',3,8,0,'a'], [8,'u',2,9], [9,'b',2,2,'factory'], [10,'s',2,9], [10,'b',6,6,'factory'], [10,'u',6,6], [10,'u',3,9], [10,'u',4,9], [11,'s',3,9], [11,'b',4,10,'trap'], [11,'u',2,2], [11,'u',6,6,0,'b'], [11,'u',2,2,0,'b'], [12,'u',3,10], [12,'u',4,9,0,'b'], [12,'u',3,10,0,'b']] },
    22: { name: 'Glue the gaps', kit: ['sniper', 'glue', 'sling', 'factory', 'pepper', 'trap'], bases: ['mag', 'heat'],
         job: { sniper: 'hits anywhere', glue: 'holds', sling: 'hits flyers', factory: 'toy soldiers', pepper: 'no heals', trap: 'hits hidden' },
         lean: [5, 0.75], cap: 5, plan: [[1,'b',5,11,'factory'], [2,'b',5,10,'sling'], [3,'b',3,11,'factory'], [3,'b',0,0,'glue'], [4,'b',4,3,'sniper'], [4,'s',0,0], [5,'m',3,10,'mag'], [5,'b',3,10,'sling'], [6,'u',5,11], [7,'u',3,10], [7,'u',3,11], [8,'s',4,3], [8,'b',4,11,'trap'], [9,'u',3,10,0,'a'], [10,'u',4,11], [10,'u',4,11,0,'a'], [12,'s',3,11], [12,'b',6,10,'sniper'], [12,'u',6,10], [12,'u',6,10,0,'b']] },
    23: { name: 'Snipe the bay', kit: ['sniper', 'sprinkler', 'factory', 'pepper', 'trap', 'rod'], bases: ['mag', 'heat'],
         job: { sniper: 'hits anywhere', sprinkler: 'makes Wet', factory: 'toy soldiers', pepper: 'no heals', trap: 'hits hidden', rod: 'x2 on Wet' },
         cap: 8, plan: [[1,'b',3,2,'rod'], [1,'b',5,3,'sprinkler'], [2,'b',5,2,'sprinkler'], [3,'b',3,3,'factory'], [4,'b',5,1,'factory'], [5,'m',3,5,'mag'], [5,'b',3,5,'rod'], [6,'m',3,0,'mag'], [6,'b',3,0,'sprinkler'], [7,'m',2,2,'heat'], [7,'u',3,5], [7,'u',5,2], [8,'b',3,1,'rod'], [9,'s',5,2], [9,'b',5,5,'sniper'], [9,'s',5,1], [9,'b',2,2,'rod'], [10,'u',5,5], [10,'u',3,0], [10,'u',3,0,0,'a'], [10,'u',3,3], [11,'u',3,3,0,'b'], [11,'u',3,5,0,'b'], [12,'u',5,3], [12,'u',5,3,0,'b'], [12,'u',2,2], [12,'u',3,2]] },
    24: { name: 'One shot, wet', kit: ['sniper', 'pin', 'factory', 'pepper', 'trap', 'barrel'], bases: ['mag', 'heat'],
         job: { sniper: 'hits anywhere', pin: 'hits flyers', factory: 'toy soldiers', pepper: 'no heals', trap: 'hits hidden', barrel: 'makes Wet' },
         lean: [6, 0.9], cap: 5, plan: [[1,'b',3,10,'pin'], [1,'b',5,8,'pin'], [2,'u',3,10], [3,'b',5,9,'factory'], [4,'u',5,9], [5,'u',3,10,0,'a'], [5,'b',0,0,'barrel'], [6,'b',6,9,'sniper'], [6,'s',0,0], [7,'b',3,11,'pepper'], [8,'u',5,8], [8,'u',5,8,0,'a'], [9,'s',3,11], [9,'b',5,6,'pepper'], [10,'u',6,9], [11,'u',5,9,0,'b'], [12,'s',5,6], [12,'b',3,8,'trap'], [12,'u',3,8], [12,'u',3,8,0,'b']] },
    25: { name: 'Last stand', kit: ['sniper', 'pin', 'sprinkler', 'flytrap', 'factory', 'trap'], bases: ['mag', 'heat'],
         job: { sniper: 'hits anywhere', pin: 'hits flyers', sprinkler: 'pushes back', flytrap: 'eats one', factory: 'toy soldiers', trap: 'hits hidden' },
         lean: [12, 0.3], cap: 8, plan: [[1,'b',6,8,'flytrap'], [1,'b',4,10,'pin'], [1,'u',4,10], [3,'b',4,11,'factory'], [4,'u',4,10,0,'a'], [5,'u',4,11], [6,'b',5,7,'sniper'], [6,'m',6,10,'mag'], [7,'b',4,9,'sprinkler'], [7,'b',6,10,'flytrap'], [8,'m',3,2,'heat'], [8,'b',3,2,'pin'], [9,'b',3,1,'pin'], [10,'u',3,1], [10,'u',6,10], [10,'u',4,11,0,'b'], [10,'u',5,7], [11,'s',3,2], [11,'b',5,9,'trap'], [12,'u',4,9], [12,'u',6,10,0,'a'], [12,'u',5,7,0,'b'], [12,'u',3,1,0,'a'], [13,'s',5,9], [13,'b',5,0,'sprinkler'], [14,'s',5,0], [14,'b',2,4,'flytrap'], [14,'u',2,4], [14,'u',6,8], [14,'u',6,8,0,'a'], [17,'s',3,1], [17,'b',2,10,'flytrap'], [17,'u',2,10], [17,'u',2,10,0,'b'], [18,'s',4,9], [18,'b',7,10,'pin'], [19,'u',7,10], [19,'u',7,10,0,'a']] },
    26: { name: 'Glue and bolt', kit: ['rod', 'glue', 'flytrap', 'factory', 'trap', 'sniper'], bases: ['mag'],
         job: { rod: 'big bolt', glue: 'holds', flytrap: 'eats one', factory: 'toy soldiers', trap: 'hits hidden', sniper: 'hits anywhere' },
         lean: [9, 0.8], cap: 5, plan: [[1,'b',3,9,'glue'], [1,'u',3,9], [1,'u',3,9,0,'a'], [2,'b',5,4,'flytrap'], [3,'b',6,11,'trap'], [4,'s',6,11], [4,'b',3,8,'rod'], [5,'b',4,8,'rod'], [6,'u',3,8], [6,'u',4,8], [7,'b',3,1,'factory'], [8,'s',5,4], [8,'b',4,9,'rod'], [9,'u',3,8,0,'b'], [10,'s',3,1], [10,'b',4,4,'sniper'], [10,'u',4,8,0,'b'], [10,'u',4,9], [11,'s',3,9], [11,'u',4,4], [12,'u',4,4,0,'b']] },
    27: { name: 'No rod', kit: ['barrel', 'pin', 'flytrap', 'factory', 'trap', 'sniper'], bases: ['mag'],
         job: { barrel: 'makes Wet', pin: 'hits flyers', flytrap: 'eats one', factory: 'toy soldiers', trap: 'hits hidden', sniper: 'hits anywhere' },
         lean: [11, 0.9], cap: 8, plan: [[1,'b',4,5,'pin'], [1,'m',4,7,'mag'], [1,'b',4,7,'pin'], [2,'u',4,7], [2,'b',2,6,'pin'], [3,'b',2,3,'flytrap'], [4,'b',6,4,'flytrap'], [5,'b',1,6,'sniper'], [6,'b',4,4,'pin'], [6,'b',4,8,'factory'], [7,'u',4,7,0,'a'], [7,'u',4,8], [8,'s',4,5], [8,'u',4,4], [8,'u',2,6], [8,'u',2,6,0,'a'], [9,'b',4,6,'flytrap'], [10,'u',4,8,0,'a'], [10,'u',1,6], [10,'u',4,6], [11,'s',6,4], [11,'b',1,10,'trap'], [11,'u',4,4,0,'a'], [11,'u',2,3], [12,'s',1,10], [12,'u',1,6,0,'a'], [12,'b',0,0,'barrel']] },
    28: { name: 'Sticky slates', kit: ['rod', 'glue', 'flytrap', 'pepper', 'sugar', 'sniper'], bases: ['mag'],
         job: { rod: 'big bolt', glue: 'holds', flytrap: 'eats one', pepper: 'no heals', sugar: 'stops bugs', sniper: 'hits anywhere' },
         lean: [8, 0.7], cap: 5, plan: [[1,'b',3,5,'glue'], [1,'u',3,5], [1,'u',3,5,0,'a'], [2,'b',4,7,'sugar'], [3,'b',5,4,'pepper'], [4,'m',3,6,'mag'], [4,'b',3,6,'rod'], [5,'u',4,7], [6,'u',3,6], [6,'b',3,7,'rod'], [7,'u',3,6,0,'b'], [8,'u',4,7,0,'a'], [9,'s',5,4], [9,'b',2,7,'rod'], [10,'u',3,7], [10,'u',3,7,0,'a'], [10,'u',2,7], [11,'s',3,5], [11,'b',5,5,'sniper'], [11,'s',4,7], [11,'b',5,4,'flytrap'], [11,'s',5,4], [12,'u',2,7,0,'b']] },
    29: { name: 'Storm crew', kit: ['rod', 'barrel', 'factory', 'pepper', 'trap', 'sniper'], bases: ['mag'],
         job: { rod: 'x2 on Wet', barrel: 'makes Wet', factory: 'toy soldiers', pepper: 'no heals', trap: 'hits hidden', sniper: 'hits anywhere' },
         lean: [11, 0.9], cap: 6, plan: [[1,'b',3,5,'rod'], [2,'b',3,4,'factory'], [3,'b',4,6,'trap'], [4,'b',3,3,'barrel'], [4,'u',3,4], [5,'b',2,4,'rod'], [6,'b',5,3,'sniper'], [7,'u',2,4], [8,'s',4,6], [8,'u',2,4,0,'b'], [8,'u',5,3], [9,'u',5,3,0,'b'], [10,'b',2,3,'rod'], [10,'u',3,5], [12,'u',3,4,0,'a'], [12,'u',3,3], [12,'u',2,3], [12,'u',2,3,0,'a']] },
    30: { name: 'Eye of the storm', kit: ['rod', 'barrel', 'flytrap', 'factory', 'trap', 'sniper'], bases: ['mag'],
         job: { rod: 'x2 on Wet', barrel: 'makes Wet', flytrap: 'eats one', factory: 'toy soldiers', trap: 'hits hidden', sniper: 'hits anywhere' },
         lean: [13, 0.1], cap: 6, plan: [[1,'b',5,6,'factory'], [1,'u',5,6], [2,'b',3,6,'flytrap'], [3,'b',3,5,'factory'], [4,'b',3,8,'rod'], [5,'u',3,8], [6,'m',5,5,'mag'], [6,'b',5,5,'rod'], [7,'b',2,5,'rod'], [7,'s',3,5], [7,'b',2,2,'barrel'], [8,'m',3,5,'mag'], [8,'s',2,2], [8,'b',5,9,'sniper'], [9,'u',5,5], [9,'u',3,8,0,'b'], [10,'u',5,5,0,'a'], [10,'u',3,6], [11,'u',2,5], [11,'u',5,6,0,'a'], [11,'u',3,6,0,'a'], [12,'u',2,5,0,'a'], [12,'u',5,9], [13,'s',3,6], [13,'b',3,11,'trap'], [13,'u',5,9,0,'b'], [15,'s',3,11], [15,'b',3,5,'rod'], [15,'u',3,5], [15,'u',3,5,0,'b'], [16,'s',5,6], [16,'b',3,6,'barrel'], [18,'u',3,6], [18,'u',3,6,0,'b'], [19,'s',5,5], [19,'b',2,6,'rod'], [20,'u',2,6]] }
    // WORLDS-END
  };
  var CH_CR = 20, CH_HINTS = 2, CH_GOLD = 180, CH_LIVES = 20;
  // combo-balance (design bug-path-2/combo-balance part 2, the picks): challenges with a key tree row. From wave `from`
  // every `every`-th plain bug is hidden (or blue), and one box of a kit tower answers it: key 'branch:row:side'. Such a
  // challenge plays with your rows of its kit towers (chTree); its plan is proven at gold with only the key box on
  // (tests). Found by tools/bugpath-chtune.js: the loose-plan player at the full tree, key box vs the row's other side.
  // Hold the boss: its lean waves pay 5% (was 20%): with Rod Sight 360 gold was left before the last wave.
  var CH_KEYS = { 2: ['hide', 9, 1, 'rod:2:a'], 5: ['hide', 9, 2, 'rod:2:a'], 10: ['hide', 9, 1, 'rod:2:a'], 11: ['hide', 6, 2, 'rod:2:a'],
    13: ['hide', 6, 1, 'rod:2:a'], 15: ['b', 9, 1, 'rod:3:c'], 26: ['hide', 6, 2, 'rod:2:a'] };
  Object.keys(CH_KEYS).forEach(function (m) { var K = CH_KEYS[m]; CH[m].theme = [{ k: K[0], from: K[1], every: K[2] }]; CH[m].key = K[3]; });

  function challengeOf(m) { return CH[m] || null; }
  function chSave(save, m) { return (save.chal && save.chal[m]) || { f: 0, l: 0 }; }
  function chFlag(save, m) { return chSave(save, m).f || 0; }
  // The kit towers (and bases) the save does not own yet.
  function chNeed(save, m) {
    var C = CH[m], own = BP.owned(save), ob = BP.ownedBases(save);
    return C.kit.filter(function (k) { return own.indexOf(k) < 0; }).concat(C.bases.filter(function (b) { return ob.indexOf(b) < 0; }));
  }
  // gold | silver | open | stars (3 stars first) | towers (own the kit first); null: no challenge on this stage.
  function chState(save, m) {
    if (!CH[m]) return null;
    var f = chFlag(save, m);
    if (f) return f >= 2 ? 'gold' : 'silver';
    if (!BP.unlocked(save, m) || BP.starsOf(save.best[m]) < 3) return 'stars';
    return chNeed(save, m).length ? 'towers' : 'open';
  }
  function chOpen(save, m) { var st = chState(save, m); return st === 'open' || st === 'silver' || st === 'gold'; }
  // A challenge run: tree off, the set kit, 180 gold, 20 lives, no marks. s.ch = the stage; s.chBases = the bases it may use.
  // combo-balance (design bug-path-2/combo-balance part 2): `tree` = the save's tree; only the kit towers' own rows
  // count (chTree: no Common row, no other tower's row). None: tree off (the proven plans' proof).
  function chTree(m, tree) {
    var C = CH[m], out = {}; if (!C.key) return out;   // no key row: tree off, as before
    Object.keys(tree || {}).forEach(function (k) { if (C.kit.indexOf(k.split(':')[0]) >= 0) out[k] = tree[k]; });
    return out;
  }
  function newChallenge(m, tree) {
    var C = CH[m], cw = BP.MAPS[m].chWaves, s = BP.newGame(m, { ch: 1, tree: chTree(m, tree), kit: C.kit.slice(), gold: CH_GOLD, lives: CH_LIVES, mk: 0, waves: cw ? cw.length : 0 });   // review fix 10: Switchback's Challenge keeps its 20 waves (MAPS[1].chWaves)
    s.ch = m; s.chBases = C.bases.slice(); s.cap = C.cap; s.theme = C.theme || []; if (C.lean) s.lean = C.lean.slice(); return s;   // combo-balance: a challenge's own theme, not the stage's
  }
  // Hints open: 2, and 1 more for each lost try, up to the plan's length.
  function chHints(save, m) { return Math.min(CH[m].plan.length, CH_HINTS + (chSave(save, m).l || 0)); }
  // Do plan step st on run s (in build time). True when it worked.
  function chApply(s, st) {
    var a = st[1], c = st[2], r = st[3];
    if (a === 'b') return !!BP.build(s, st[4], c, r);
    if (a === 'm') return !!BP.placeBase(s, st[4], c, r);
    var t = s.towers.filter(function (x) { return x.c === c && x.r === r && x.q == null; })[0];
    if (!t) return false;
    if (a === 'u') return !!BP.upgrade(s, t, st[5] || undefined);
    if (a === 's') { BP.sell(s, t); return true; }
    return false;
  }
  // Play a whole plan from the start (the logic test; the plan's proof). Returns the finished run.
  // combo-balance: a challenge with a key row plays with only its key box on (tree: none to turn it off).
  function keyTree(m) { var C = CH[m], t = {}; if (C.key) { var p = C.key.split(':'); t[p[0] + ':' + p[1]] = p[2]; } return t; }
  function chPlay(m, plan, tree) {
    var s = newChallenge(m, tree || keyTree(m)), steps = (plan || CH[m].plan).slice(), guard = 0;
    while (!s.over && guard++ < 100) {
      while (steps.length && steps[0][0] <= s.wave + 1) { if (!chApply(s, steps.shift())) { s.chFail = 1; return s; } }
      BP.startWave(s);
      while (s.running && !s.over && s.time < 5000) BP.step(s, 0.05);
      if (s.time >= 5000) break;
    }
    return s;
  }
  // Hint n (0-based) in words and where: { w, a, c, r, k, text, up, side }. The tower at a square is read from the plan
  // itself (not the run), so the words stay right when the player built something else.
  var AN = /^[AEIOU]/;
  // v1.157.0 (world challenges): what each base does, said after a base hint
  var BASE_SAY = { mag: 'It sees hidden bugs.', cork: 'The tower on it reaches 0.3 further.', cap: 'Any tower can stand on this water.', coin: 'Kills by the tower on it pay 1 more gold.', heat: 'The tower on it fires 15% faster.' };
  function an(nm) { return (AN.test(nm) ? 'an ' : 'a ') + nm; }
  function chHint(m, n) {
    var P = CH[m].plan, at = {}, i;
    if (!P[n]) return null;
    for (i = 0; i < n; i++) {
      var p = P[i], q = p[2] + ',' + p[3];
      if (p[1] === 'b') at[q] = { k: p[4], lvl: 0 }; else if (p[1] === 'u' && at[q]) at[q].lvl++; else if (p[1] === 's') delete at[q];
    }
    var st = P[n]; if (!st) return null;
    var key = st[2] + ',' + st[3], cur = at[key], when = 'Before wave ' + st[0] + ': ', h = { w: st[0], a: st[1], c: st[2], r: st[3], k: st[1] === 'b' || st[1] === 'm' ? st[4] : cur && cur.k };
    if (st[1] === 'b') h.text = when + an(DATA.TOWERS[st[4]].name) + ' here.';
    else if (st[1] === 'm') h.text = when + an(DATA.BASES[st[4]].name) + ' base here. ' + BASE_SAY[st[4]];   // v1.157.0 any base
    else if (st[1] === 's') h.text = when + 'sell this ' + DATA.TOWERS[cur.k].name + '. That frees a slot and gold.';   // v1.144.1 (the tower limit)
    else { var T = DATA.TOWERS[cur.k], u = cur.lvl === 1 ? DATA.FORKS[cur.k][st[5] || DATA.FORK_TODAY[cur.k]] : T.ups[0]; h.up = cur.lvl + 1; h.side = cur.lvl === 1 ? st[5] || DATA.FORK_TODAY[cur.k] : null; h.text = when + 'upgrade this ' + T.name + ': ' + u.name + '.'; }
    return h;
  }
  // A finished challenge run pays once (s.chPaid): a win sets the flag (silver, or gold with all 20 lives) and pays
  // 20 Crumbs for each new flag tier; a loss adds a lost try (1 more hint). Returns { tier, old, crumbs, hint }.
  function payChallenge(save, s) {
    if (!s.ch || s.chPaid || !s.over) return null;
    s.chPaid = 1;
    var m = s.ch, cur = chSave(save, m), out = { tier: 0, old: cur.f || 0, crumbs: 0, hint: false };
    save.chal = save.chal || {};
    var rec = save.chal[m] = { f: cur.f || 0, l: cur.l || 0 };
    if (s.won) {
      out.tier = s.lives >= CH_LIVES ? 2 : 1;
      if (out.tier > rec.f) { out.crumbs = CH_CR * (out.tier - rec.f); rec.f = out.tier; save.crumbs += out.crumbs; }
    } else {
      var before = chHints(save, m); rec.l = Math.min(99, rec.l + 1); out.hint = chHints(save, m) > before;
    }
    return out;
  }
  // stages: only these (a world's; v1.157.0), else every challenge
  function chCount(save, stages) { var n = { gold: 0, silver: 0, open: 0 }; Object.keys(CH).filter(function (m) { return !stages || stages.indexOf(+m) >= 0; }).forEach(function (m) { var st = chState(save, +m); if (n[st] != null) n[st]++; }); return n; }
  // save.chal from any stored value: challenge stages only, f 0-2, l 0-99.
  function cleanChal(o) {
    var out = null; if (!o || typeof o !== 'object') return out;
    Object.keys(CH).forEach(function (m) {
      var v = o[m]; if (!v || typeof v !== 'object') return;
      var f = Math.floor(+v.f), l = Math.floor(+v.l); f = f >= 0 && f <= 2 ? f : 0; l = l >= 0 && l <= 99 ? l : 0;
      if (f || l) { out = out || {}; out[m] = { f: f, l: l }; }
    });
    return out;
  }
  var rs = BP.readSave;
  BP.readSave = function (raw) {
    var out = rs(raw), o = raw;
    if (typeof raw === 'string') { try { o = JSON.parse(raw); } catch (e) { o = null; } }
    var c = o && o.v === 2 ? cleanChal(o.chal) : null; if (c) out.chal = c;
    return out;
  };
  // 'From wave 12: 20% gold' (the sheet, the run's toast)
  function chLeanSay(C) { return C.lean ? 'From wave ' + C.lean[0] + ': ' + Math.round(C.lean[1] * 100) + '% gold' : ''; }
  BP.chLeanSay = chLeanSay;
  // combo-balance: the theme chip ('From wave 9: hidden bugs') and the tip (the key box, after the first loss or a win):
  // { text, name, br, row, side, have, bought, now, cost }; null: none yet
  function chThemeSay(C) { var P = (C.theme || [])[0]; return P ? 'From wave ' + P.from + ': ' + DATA.THEME_INFO[P.k].name.toLowerCase() : ''; }
  function chTip(save, m) {
    var C = CH[m]; if (!C || !C.key) return null;
    var st = chSave(save, m); if (!(st.l > 0 || st.f > 0)) return null;
    var p = C.key.split(':'), br = p[0], row = +p[1], side = p[2], box = DATA.TREE[br].rows[row]['abc'.indexOf(side)], cur = save.tree && save.tree[BP.treeKey(br, row)];
    var nowBox = cur ? DATA.TREE[br].rows[row]['abc'.indexOf(cur)] : null;
    return { text: box.name + ' (' + DATA.TREE[br].name + ' row ' + (row + 1) + ': ' + box.text + ') helps here.', name: box.name, br: br, row: row, side: side,
      have: cur === side, bought: !!cur, now: nowBox ? nowBox.name : '', cost: BP.rowCost(br, row) };
  }
  BP.chThemeSay = chThemeSay; BP.chTip = chTip;
  BP.CHALLENGES = CH; BP.CH_CR = CH_CR; BP.CH_HINTS = CH_HINTS; BP.CH_GOLD = CH_GOLD;
  BP.challengeOf = challengeOf; BP.chState = chState; BP.chOpen = chOpen; BP.chNeed = chNeed; BP.chFlag = chFlag; BP.chCount = chCount;
  BP.newChallenge = newChallenge; BP.chTree = chTree; BP.chKeyTree = keyTree; BP.chHints = chHints; BP.chApply = chApply; BP.chPlay = chPlay; BP.chHint = chHint; BP.payChallenge = payChallenge;
})(typeof window !== 'undefined' ? window : globalThis);
