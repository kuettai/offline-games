// Bug Path places (v1.129.0 env-effects, routes v2; moved here from ui/library.js in v1.148.0, design
// bug-path-2/floor-tips): one entry a special square or road part, the one source for the Library's Places tab, the
// first-time card at a stage start, the tip bubble on a tapped square and the build ring's line for the picked tower.
// Numbers are read from the engine (BugPath) at call time, so a rule change shows everywhere.
// on(m): the stage has it. road: a road part (else a build square). tw: the towers it helps.
// text(): the Library card's rule. tip(): one line for the card and the bubble. fx(k, s): what tower k gets on this
// square ('' = nothing; build squares only).
(function (root) {
  'use strict';
  var DATA = root.BugPathData = root.BugPathData || {};
  function BP() { return root.BugPath; }
  function E() { return BP().ENVX; }
  function pc(x) { return Math.round(x * 100) + '%'; }
  function px(s) { return BP().placeX(s && s.mods); }   // v1.144.0 Map Smart
  function r2(v) { return Math.round(v * 100) / 100; }
  var PLACES = [
    { id: 'ink', name: 'Spilled ink', road: 1, on: function (m) { return m.ink; }, tw: ['ink'],
      text: function () { return 'Road squares. A ground bug on one is Inked ' + BP().STATUS.ink + ' s. An Ink Pot blot on a bug standing in the ink splashes ' + E().inkSplash + ' wider.'; },
      tip: function () { return 'Bugs on it are Inked ' + BP().STATUS.ink + ' s. Ink Pot blots here splash wider.'; } },
    { id: 'water', name: 'Water', road: 1, on: function (m) { return (m.water && m.water.length) || m.gutter != null; }, tw: ['sprinkler', 'barrel', 'rod'],
      text: function () { var W = BP().WATER_BONUS; return 'Garden puddles and the Roof gutter. A puddle slows ground bugs ' + pc(BP().WATER_SLOW) + ' and makes them Wet ' + BP().STATUS.pudWet + ' s. On a water square only a Sprinkler, Rain Barrel or Storm Rod stands (or any tower on a Bottle Cap). There a Sprinkler pushes ' + W.push + ' more, a Barrel splashes ' + W.splash + ' wider and a Rod jumps ' + W.jumps + ' more.'; },
      tip: function () { return 'Bugs walk ' + pc(BP().WATER_SLOW) + ' slower and get Wet. Only water towers stand here.'; },
      fx: function (k) { var W = BP().WATER_BONUS; return k === 'sprinkler' ? '+' + W.push + ' push' : k === 'barrel' ? '+' + W.splash + ' splash' : k === 'rod' ? '+' + W.jumps + ' jump' : ''; } },
    { id: 'grass', name: 'Tall grass', road: 1, on: function (m) { return m.grass; }, tw: ['lamp'],
      text: function () { return 'Road squares. A ground bug in the grass is hidden (not bosses): only a Lamp\u2019s light or a tower that sees hidden bugs can hit it.'; },
      tip: function () { return 'Ground bugs hide in it. A Lamp\u2019s light shows them.'; } },
    { id: 'tunnel', name: 'Tunnel', road: 1, on: function (m) { return m.tunnels; }, tw: [],
      text: function () { return 'Ground bugs go under for 3 squares: nothing can hit them there, and puddles and oil above do nothing. Flyers fly over. A burn keeps burning inside. A push stops at the exit.'; },
      tip: function () { return 'Ground bugs go under: nothing hits them inside. Flyers fly over.'; } },
    { id: 'ring', name: 'Stove ring', road: 1, on: function (m) { return m.ring; }, tw: ['pepper', 'torch'],
      text: function () { return 'Road squares. A ground bug that crosses one burns ' + E().ringDps + ' a second for ' + E().ringT + ' s (Wet bugs do not catch). A Pepper cloud there hurts +' + E().ringPep + ' a second; fire hits there x' + E().ringFire + '.'; },
      tip: function () { return 'Bugs that cross it burn ' + E().ringDps + ' a second. Fire hits here x' + E().ringFire + '.'; } },
    { id: 'top', name: 'Stove top', on: function (m) { return m.top; }, tw: ['pepper', 'torch'],
      text: function () { return 'Build squares by a stove ring. A Pepper Shaker or Torch here fires ' + pc(1 / E().topX - 1) + ' more often. No base on it.'; },
      tip: function () { return 'A Pepper Shaker or Torch here fires ' + pc(1 / E().topX - 1) + ' more often.'; },
      fx: function (k) { return k === 'pepper' || k === 'torch' ? '+' + pc(1 / E().topX - 1) + ' fire rate' : ''; } },
    { id: 'shelf', name: 'High shelf', on: function (m) { return m.shelf; }, tw: [],
      text: function () { return 'Build squares. Any whole-square tower here has +' + E().shelfR + ' range. It costs ' + E().shelfCost + ' more gold. No base on it.'; },
      tip: function () { return 'Any tower here +' + E().shelfR + ' range. It costs ' + E().shelfCost + ' more.'; },
      fx: function (k, s) { return '+' + r2(E().shelfR * px(s)) + ' range, +' + E().shelfCost + ' gold'; } },
    { id: 'swap', name: 'Door switch', road: 1, on: function (m) { return m.swap; }, tw: [],
      text: function () { return 'Two gates. All the bugs of a wave take one gate: A, then B, then A. The shut gate has a red bar; the next-wave list names the open one.'; },
      tip: function () { return 'Each wave takes one gate: A, then B. The red bar is shut.'; } },
    { id: 'win', name: 'Window light', on: function (m) { return m.win; }, tw: ['lamp', 'mirror'],
      text: function () { return 'Build squares by the Attic walls. A Lamp or Mirror here has +' + pc(BP().WIN_X - 1) + ' range. No base on it.'; },
      tip: function () { return 'A Lamp or Mirror here has ' + pc(BP().WIN_X - 1) + ' more range.'; },
      fx: function (k, s) { return BP().WIN_T[k] ? '+' + pc((BP().WIN_X - 1) * px(s)) + ' range' : ''; } },
    { id: 'bridge', name: 'Bridge', road: 1, on: function (m) { return m.bridges; }, tw: [],
      text: function () { return 'The road passes under itself. The first time through, a bug is out of sight under the planks for 1 square: nothing hits it there.'; },
      tip: function () { return 'The first time under the planks, nothing hits a bug.'; } },
    { id: 'vent', name: 'Wind vent', on: function (m) { return m.vent; }, tw: ['fan'],
      text: function () { return 'Build squares on the Roof. A Fan here pushes ' + E().ventPush + ' more; a Bellows reaches ' + E().ventBel + ' further. No base on it.'; },
      tip: function () { return 'A Fan here pushes ' + E().ventPush + ' further.'; },
      fx: function (k, s) { return k === 'fan' ? '+' + r2(E().ventPush * px(s)) + ' push' : ''; } },
    { id: 'wind', name: 'Turning wind', road: 1, on: function (m) { return m.wind; }, tw: ['fan'],
      text: function () { return 'The Roof. Every ' + E().windEvery + ' s the wind turns: every flyer is blown ' + E().windPush + ' back, the next time ' + E().windPush + ' on (bosses half). Not part of the 3-push cap.'; },
      tip: function () { return 'Every ' + E().windEvery + ' s the wind blows flyers ' + E().windPush + ' back, then on.'; } },
    // v1.158.1 (bug-path-2/rain-marks) the Roof's rain: last in the list, so the first-time card bits (save.pt) of
    // the places before it keep their index
    { id: 'rain', name: 'Rain', road: 1, on: function (m) { return m.rain; }, tw: ['lamp', 'mirror', 'rod', 'sling', 'barrel'],
      text: function () { var B = BP(), C = B.COMBO, sr = B.BUGS.strider && B.BUGS.strider.rainSp;
        return 'The blue squares on the Roof, and the road by the gutter. A bug there is Wet ' + B.STATUS.wet + ' s (a water drop under it). Wet bugs take x' + C.wetSpark + ' from sparks and bolts (Lamp, Mirror, Storm Rod), fire x' + mul(C.wetFire) + '. Every tower sees a Wet hidden bug. A Wet boss\u2019s aura ring is x' + mul(C.rainAura) + '. A Slingshot hit drops a Wet flyer for ' + C.wetDrop + ' s.' +
          (sr ? ' Striders never get Wet and run x' + sr + ' in the rain.' : '') + ' The gutter (the bottom row) takes only a Sprinkler, Rain Barrel or Storm Rod, or any tower on a Bottle Cap.'; },
      tip: function () { var C = BP().COMBO; return 'Bugs here get Wet ' + BP().STATUS.wet + ' s: sparks and bolts hit them x' + C.wetSpark + ', fire x' + mul(C.wetFire) + '.'; } }
  ];
  function mul(v) { return v === 0.5 ? '\u00bd' : String(v); }
  function placeOf(id) { return PLACES.filter(function (p) { return p.id === id; })[0] || null; }
  function has(v) { return Array.isArray(v) ? v.length > 0 : !!v; }
  // the places a stage has, in list order
  function placesOn(mapId) { var m = BP().MAPS[mapId]; return m ? PLACES.filter(function (p) { return has(p.on(m)); }) : []; }
  // the place on square c,r of run s ('' none): a build square (stove top, shelf, vent, window, a water square) or a
  // road square (ink, stove ring, tall grass, a puddle, a bridge, Roof rain)
  function placeAt(s, c, r) {
    var k = c + ',' + r, B = BP();
    if (s.pathTiles[k]) {
      if (s.ink && s.ink[k]) return 'ink';
      if (s.ring && s.ring[k]) return 'ring';
      if (s.grass && s.grass[k]) return 'grass';
      if (s.water && s.water[k]) return 'water';
      var br = B.MAPS[s.map].bridges || []; for (var i = 0; i < br.length; i++) if (br[i][0] === c && br[i][1] === r) return 'bridge';
      if (s.wetSq && s.wetSq[k]) return 'rain';   // v1.158.1 Roof rain, and the road by the gutter
      return '';
    }
    var sq = B.sqOf(s, c, r); if (sq) return sq;
    if (s.win && s.win[k]) return 'win';
    if (B.waterSq(s, c, r)) return 'water';
    if (s.wetSq && s.wetSq[k]) return 'rain';   // v1.158.1 a build square in the rain: the ring says what rain does to bugs
    return '';
  }
  DATA.PLACES = PLACES; DATA.placeOf = placeOf; DATA.placesOn = placesOn; DATA.placeAt = placeAt;
})(typeof window !== 'undefined' ? window : globalThis);
