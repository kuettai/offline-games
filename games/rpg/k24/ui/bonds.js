// Pip Knights24 screens (K6): the Bonds tab of the Seat Board. OWNER: K6-B castle.
// The relationship graph from rpg3-knights/cast (bonds.json + graph.html layout) is the PICTURE; every tap target is a
// 44 px button beside or below it (owner rule: graph faces are ~17 px at 320 wide). Tap a name chip to light its bonds,
// filter by type, read the bond cards. Lit bonds (RPG.k24BondsLit) show "Unite ready"; others "not yet".
// Only people the player has met show by name; the rest are dark '?' tokens. D.cast (K3, bonds.json shape) wins when present.
// Pure helpers: K24UI.bondData(D), K24UI.metPeople(D, st), K24UI.bondList(D, st, who), K24UI.bondGraph(D, st, sel, on).
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var h = function () { return K24UI.h.apply(null, arguments); }, btn = function () { return K24UI.btn.apply(null, arguments); };
  function RPG() { return root.RPG || (typeof module !== 'undefined' && module.exports ? require('../k24.js') : null); }
  // Bond graph data (from rpg3-knights/cast/bonds.json + graph layout). D.cast / D.bonds win when K3 lands them.
  var TYPES = {"rival":["Beef / rivals","#b8392c"],"jokers":["Always joking","#d8a43a"],"family":["Family","#5f8a3a"],"romance":["Slow romance","#d46a8c"],"sworn":["Sworn kin","#4b6b8c"],"jealous":["Friendly jealousy","#e8762c"],"mentor":["Mentor and student","#7a5aa0"],"debt":["Old debt","#8a5a3b"],"odd":["Unlikely friends","#2e9a8e"]};
  var LAYOUT = { w: 490, h: 496, cx: 245, cy: 248, R: 158, pos: {"aled":[245,248,19],"hedda":[245,90,14],"iolo":[284.3,95,14],"mags":[321.1,109.5,14],"wilda":[353.2,132.8,14],"rosamund":[378.4,163.3,14],"marta":[395.3,199.2,14],"wat":[402.7,238.1,14],"horne":[400.2,277.6,14],"nell":[388,315.3,14],"ottilie":[366.7,348.7,14],"dunstan":[337.9,375.8,14],"linnet":[303.2,394.9,14],"ned":[264.8,404.8,14],"ewan":[225.2,404.8,14],"tam":[186.8,394.9,14],"gloamwell":[152.1,375.8,14],"tansy":[123.3,348.7,14],"rook":[102,315.3,14],"anselm":[89.8,277.6,14],"bee":[87.3,238.1,14],"kit":[94.7,199.2,14],"clem":[111.6,163.3,14],"sorrel":[136.8,132.8,14],"saffi":[168.9,109.5,14],"wyn":[205.7,95,14],"corve":[189.8,33,13],"sedge":[351.9,53.5,13],"harl":[445.9,342.5,13],"banwick":[375.5,427.6,13],"odrec":[168,456.2,13],"brask":[109.9,424.1,13],"hask":[57.6,367,13]} };
  // [a, b, type, label, beat, unlock words]
  var BONDS = [
    ["aled","ewan","mentor","Set your feet","Ewan drills the ferry boy in the flooded War Room: \"A pole is a spear that learned manners.\"",["Unite: Ferry Crossing","Room: War Room, ch2","Unite: Low Ferry Oath (with Hedda)"]],
    ["aled","linnet","rival","Three duels, one road","They meet as foes three times. Each duel she wins on points, until he wins by only guarding.",["Duel: Linnet #1, #2, #3","Unite: Two Banners (ch8)","Room: Round Oak, her glove on the table"]],
    ["aled","rook","jokers","The scarf thief","Rook stole the seed once, and now steals Aled's scarf every morning \"to keep it warm\".",["Unite: Low Water Snatch","Room: Back Stall, ch3","Banter: when Rook steals an item"]],
    ["aled","hedda","sworn","First friends","The first night by the fen, Hedda carves a tiny ferry into the seed's bark. She calls him \"little brother\" ever after.",["Unite: Low Ferry Oath (with Ewan)","Room: Rune Hall, ch2","Banter: when Aled is low on HP"]],
    ["aled","kit","jealous","Copycat scarf","Kit wants to be the hero. He ties a red sock round his neck like Aled's scarf.",["Room: Post Room, ch4","Banter: Kit cheers from the squad screen","Ending: Kit gets his own real scarf"]],
    ["aled","wat","debt","The ferry house","Aled's father once pulled Wat out of the flood. Wat has owed the family ever since, and repays it by rebuilding their burned ferry house.",["Recruit: Wat joins at Low Ferry (back-visit)","Room: Workshop, ch3"]],
    ["hedda","wyn","odd","Chatter and hush","The chattiest knight and the quietest one share a fire. Hedda talks for an hour; Wyn nods twice. Both call it a great chat.",["Unite: Kindled Shafts","Power: Ember Volley","Room: Rune Hall, ch3"]],
    ["hedda","corve","debt","The stolen rune book","Corve was her mother's apprentice. He left in the night with the family rune book. Hedda wants it back, and an answer.",["Duel: Void edge (framing D)","Ending: Corve returns the book","Banter: when Corve appears"]],
    ["hedda","saffi","rival","Stone versus ink","A rune carver and an ink witch argue whose runes are \"real\". Every rune they make together is better than either alone.",["Room: Star Loft, ch6 (rune ranks 3-4)","Banter: when both cast in one round"]],
    ["hedda","iolo","jokers","The hat song","Iolo writes \"The Hat That Ate a Carver\", a song about Hedda's hat full of tools. She sings along anyway.",["Power: Stone Rain","Room: Music Hall, ch5"]],
    ["ewan","gloamwell","rival","I was THERE","Ewan retells his grandad's stories of the old table. Gloamwell actually sat at it, and corrects every detail.",["Room: Library, after the night recruit","Banter: every time Ewan says \"my grandad\""]],
    ["ewan","dunstan","sworn","Shields together","Two proud old guards argue who stands first, then stand side by side forever.",["Unite: Shield Wall (with Tam)","Power: Iron Wall","Room: Training Yard, ch7"]],
    ["ewan","tansy","romance","Firewood every morning","Each dawn a stack of firewood waits by Tansy's kitchen. Ewan never says it's him. Everyone knows.",["Room: Kitchen, ch3 to ch7 (one small scene a chapter)","Ending: a picnic under the Round Oak"]],
    ["ewan","tam","jokers","Lad and Grandad","Ewan calls the giant shepherd \"lad\". Tam calls the old squire \"Grandad\". Neither will stop.",["Power: Shield Breaker","Banter: when both Defend"]],
    ["tansy","anselm","sworn","Soup and prayer","In the Bind Mines the cook and the monk nurse the sick miners all night, side by side.",["Unite: Hearth and Hymn","Room: Chapel, ch6"]],
    ["tansy","rook","family","Mum is here","Rook ran off to be a fen thief. His mum Tansy turned up at the castle with a ladle. She still packs his lunch.",["Power: Field Kitchen","Recruit: Rook's late path stop names \"your mum's soup\"","Banter: Tansy calls him by his full name"]],
    ["tansy","gloamwell","jokers","The garlic test","Everyone hides the garlic from the vampire. He loves garlic soup. Tansy keeps \"testing\" him anyway.",["Room: Kitchen at night (20:00-04:00 only)","Banter: after a Kitchen meal buff"]],
    ["tansy","brask","odd","Pie for the foe","Every time Sergeant Brask loses, Tansy hands him a pie. In the end he opens a pie stall with her recipe.",["Ending: Brask's Pies opens at Ringmoot","Banter: after each Brask fight"]],
    ["rook","ned","debt","Turnip came home","Years ago Rook stole Ned's best horse, Turnip, and sold it. Turnip walked home on her own. Rook still owes Ned a horse.",["Recruit: Ned's job is faster with Rook in the party (he knows the horse thieves)","Room: Stables, ch5"]],
    ["rook","kit","mentor","Lessons in sneaking","Rook teaches Kit to sneak. Tansy finds out. Lessons move to \"being quiet in the library\".",["Room: Back Stall, ch4","Banter: when Kit's scout squad moves"]],
    ["rook","brask","rival","The plume war","Rook steals Brask's helmet plume in ch1. Brask hunts him every chapter, with a new plume each time.",["Duel: a joke rematch in ch5","Banter: whenever Brask shows up","Ending: Rook gives every plume back, in a box"]],
    ["ottilie","nell","mentor","Little hammer","Nell idolises the smith. Ottilie makes her a small hammer and lets her keep the forge fire.",["Unite: Ore Breaker","Room: Smithy, ch6 (weapon max level +1)"]],
    ["ottilie","ned","romance","Notes in the horseshoes","Shy Ned cannot talk to Ottilie. He leaves notes tucked in horseshoes he brings to be fixed. Far too many horseshoes.",["Power: Thunder Charge","Room: Stables, then Smithy, ch5 to ch8","Ending: they shoe Turnip together"]],
    ["ottilie","wat","rival","Nails or pegs","The smith and the carpenter fight over every room: metal or wood? The castle ends up with both.",["Room: Workshop, each castle stage (a 3-line argument per stage)","Banter: when a castle room is built"]],
    ["ottilie","dunstan","jokers","The dented knight","Dunstan brings his armour to be fixed after every fight. Ottilie keeps finding snacks in the dents.",["Room: Smithy, ch4","Banter: when Dunstan takes a big hit"]],
    ["wat","marta","family","Twins, ruler and quill","Twin siblings. Wat measures it, Marta writes it down. They have bickered for 40 years and finish each other's lists.",["Room: Library, ch4","Recruit: Marta hints where Wat went (back-visit)"]],
    ["wat","wilda","jokers","Doors to nowhere","Wilda draws a door on the castle map. Wat builds it. It opens onto a wall. They laugh about it for a week.",["Room: Map Room, ch6","Banter: on the castle board"]],
    ["wyn","iolo","romance","Songs she pretends to hate","Iolo writes love songs about Wyn's hunts, badly. She says \"no\" to each one. She keeps every sheet in her quiver.",["Unite: Hunter's Ballad","Room: Music Hall, ch5"]],
    ["wyn","sorrel","sworn","Fen sisters","They grew up in the reeds together: one picks the herbs, one guards the picker. Still do.",["Power: Arrow Storm","Recruit: Sorrel's back-visit stop shows Wyn's arrow sign","Room: Apothecary, ch6"]],
    ["clem","kit","family","Grandad and the runner","Kit is Clem's grandson. Kit runs messages, Clem mishears them. Somehow it all works.",["Recruit: Kit turns up at the gate because Grandad lives there","Room: Bell Tower, ch4"]],
    ["clem","gloamwell","odd","The tower lodger","Gloamwell sleeps upside down in the bell tower. Clem does not notice for three weeks. Now they share tea at midnight.",["Recruit: a rumour in the Bell Tower: \"only seen after dark\"","Room: Bell Tower at night"]],
    ["clem","iolo","rival","Loudest in the castle","The bell ringer and the bard fight over who owns the castle's noise. The bell wins. Mostly.",["Room: Music Hall vs Bell Tower, ch5","Banter: when Iolo sings a buff"]],
    ["marta","iolo","debt","The ledger of Iolo","Marta keeps a full ledger of what Iolo owes the castle. It is the thickest book in the Library.",["Recruit: pay Iolo's 300 gold debt; Marta stamps it \"PAID (mostly)\"","Room: Library, ch5"]],
    ["marta","rosamund","jealous","Curly capitals","Marta is quietly jealous of Rosamund's handwriting. Rosamund is jealous of Marta's speed. They swap lessons.",["Room: Treasury, ch5"]],
    ["marta","horne","romance","Filing his feelings","Marta helps Horne write his first letter of \"no\" to the Clasp. Then his second letter, which is for her.",["Room: Library, ch6 to ch9","Ending: the letter is read under the Round Oak"]],
    ["dunstan","linnet","mentor","Who teaches whom","Linnet teaches the slow proud axe knight footwork. Dunstan insists he is the one teaching her.",["Room: Training Yard, ch8 (practice duel with Linnet's tells)"]],
    ["dunstan","banwick","family","Brothers on two banners","Dunstan's big brother Banwick holds the Clasp fort. He took a Clasp rune \"to keep the family safe\".",["Recruit: put Dunstan in the squad facing Banwick and he is freed, not beaten","Ending: two brothers at the Training Yard"]],
    ["bee","tam","romance","Standing very still","Tam stands still for an hour in the hive zone so the bees will not sting him. Bee notices. She brings him honey.",["Room: Farm, ch7","Ending: a hive on the Downs"]],
    ["bee","sorrel","jealous","Honey beats herbs","Sorrel is jealous that Bee's honey heals better than her bitter herbs. Then they mix them.",["Room: Farm + Apothecary, ch6 (the honey salve item)"]],
    ["bee","kit","jokers","Who is that bee","Bee names her bees after the knights. Kit reports what \"Bee Dunstan\" and \"Bee Horne\" did today.",["Room: Farm, ch4","Banter: when Bee's supply squad heals"]],
    ["bee","hask","odd","Hounds love honey","Warden Hask's hounds desert him for Bee's honey. He keeps coming back, \"for the hounds\". He likes the honey too.",["Recruit: save the hives, and Hask's hounds turn on the wolves","Ending: Hask keeps hives"]],
    ["mags","sedge","family","The boat race","Mags and her little sister Sedge never finished a boat race 30 years ago. Sedge joined the Clasp; the race is still on.",["Recruit: with Mags in the party, Sedge stands down after the fight","Ending: the race at the Gull Rocks"]],
    ["mags","rosamund","odd","Cards on the dock","A salty boat captain and a fine lady play cards every night. Both cheat. Both know.",["Room: Docks, ch5","Banter: after an army win (Treasury gold)"]],
    ["mags","wilda","sworn","The coast crew","Long ago they sailed the whole coast together: Mags steered, Wilda drew. Half the sea charts are theirs.",["Room: Map Room + Docks, ch6 (opens one parchment trip stop)"]],
    ["iolo","wilda","jealous","Songs on the map","Wilda is jealous: Iolo's songs make places famous, her maps do not. He writes one about her maps. It's a hit.",["Room: Map Room, ch6"]],
    ["rosamund","horne","debt","The doorman captain","Horne's soldiers held her city. To pay it back, she makes him her doorman. He is great at it.",["Room: Treasury, ch6","Banter: when Horne Defends"]],
    ["ned","tam","sworn","Downs boys","Tam's sheep and Ned's horses grew up on the same hills. So did they.",["Unite: Downs Charge","Room: Stables, ch7"]],
    ["sorrel","saffi","jokers","Witch gossip","Two cackling brewers trade thorn moss for ink and gossip about everyone.",["Unite: Witch Briar","Room: Apothecary, ch6"]],
    ["nell","harl","family","Uncle under the rune","Nell's uncle Harl runs the Bind Mines with a Clasp rune on his chest. She will hit the rune, not him.",["Recruit: Nell in the party = Harl is freed, keeps the Mine Shaft","Banter: in the Foreman fight"]],
    ["nell","horne","rival","The pick on his helmet","Nell once hit guard Horne with her pick. He still salutes her. She still glares. Then one day she salutes back.",["Duel: Horne (ch6), Nell watches; spare him and she nods","Room: Barracks, ch7"]],
    ["anselm","gloamwell","mentor","Learning to rest","A hundred-year-old vampire asks a monk how to rest. They keep watch together every night.",["Unite: Dusk Vigil","Room: Inn, night only (20:00-04:00)"]],
    ["anselm","odrec","debt","The fever-year boy","In the last fever year, young Anselm nursed a boy who lost his whole town. The boy was Odrec.",["Ending: Odrec kneels to Anselm, not to the sword","Banter: in the Gallowcrag fight"]],
    ["horne","brask","mentor","His worst student","Horne trained Sgt Brask. Brask has lost to Aled six times. Horne is still proud of him.",["Banter: when Brask appears with Horne in the party","Ending: Horne signs Brask's pie licence"]],
    ["tam","hask","rival","Wolves on the Downs","Hask's hounds chased Tam's flock. Tam has a big crook and a long memory.",["Duel: Warden Hask, ch7 (Tam in party: +1 Guard tell)","Banter: vs hound foes"]],
    ["saffi","corve","family","Big sister of the Void","Corve is Saffi's little brother. She taught him his first rune. She knows every trick in his Void.",["Duel: Void edge, Saffi in party = Corve's tells are shown","Ending: they share ink at the Gull Rocks"]],
    ["linnet","odrec","family","His ward, her choice","Odrec raised Linnet and taught her the sword. She loves him. That is why she stands up to him.",["Duel: Linnet #3 (she takes her own rune off)","Ending: she visits his Gallowcrag oak"]],
    ["linnet","gloamwell","jealous","Seat 24, twice","Gloamwell sat seat 24 of the old table. Its grey oak was cut into Clasp runes. Now Linnet takes the new seat 24. He is jealous, then proud.",["Room: Round Oak, ch8+ at night","Banter: both in the front row"]],
    ["odrec","corve","jokers","The interrupted speech","Corve loves grand speeches. Odrec cuts every one off with one word.",["Banter: every Corve entrance","Cut-scene: the Void cast (framing D)"]]
  ];
  // Unite words in a bond's unlocks -> unite id (ids.js unites).
  var UNITE_ID = { 'Ferry Crossing': 'ferry', 'Kindled Shafts': 'kindled', 'Low Ferry Oath': 'oath', 'Low Water Snatch': 'snatch',
    'Ore Breaker': 'orebreak', 'Shield Wall': 'shieldwall', 'Downs Charge': 'downscharge', 'Witch Briar': 'briar',
    'Hearth and Hymn': 'hearth', 'Hunter\'s Ballad': 'ballad', 'Dusk Vigil': 'duskvigil', 'Two Banners': 'twobanners' };
  // bondData(D) -> { types: { id: [name, colour] }, bonds: [{ i, a, b, type, label, beat, unite }] }.
  // K3's D.pairs (58 pairs from cast bonds.json, with unite) + D.types colours + D.text.pairTypes words win;
  // the copy above is the fallback while a table is missing (D.cast in the bonds.json shape also works).
  K24UI.bondData = function (D) {
    var P = D && D.pairs, C = D && D.cast, src;
    if (P && Object.keys(P).length) src = Object.keys(P).map(function (k) { var x = P[k]; return [x.a, x.b, x.type, x.label, x.beat, x.unlocks || [], x.unite || null]; });
    else if (C && Array.isArray(C.bonds)) src = C.bonds.map(function (b) { return [b.a, b.b, b.type, b.label, b.beat, b.unlocks || []]; });
    else src = BONDS;
    var types = {}, TT = D && D.types, TW = D && D.text && D.text.pairTypes;
    Object.keys(TT || TYPES).forEach(function (k) {
      var t = (TT && TT[k]) || {}, f = TYPES[k] || [k, '#7a6656'];
      types[k] = [(TW && TW[k]) || t.name || f[0], t.col || f[1]];
    });
    return { types: types, bonds: src.map(function (x, i) {
      var u = x[6] || null;
      if (!u) (x[5] || []).forEach(function (w) { var mm = /^Unite: ([^(]+?)\s*(\(|$)/.exec(w); if (mm && !u && UNITE_ID[mm[1].trim()]) u = UNITE_ID[mm[1].trim()]; });
      return { i: i, a: x[0], b: x[1], type: x[2], label: x[3], beat: x[4], unite: u };
    }) };
  };
  function chNo(c) { return c === 'void' ? 10 : +String(c || 'ch1').replace('ch', '') || 1; }
  // metPeople(D, st) -> { id: true }: Aled, lit seats, recruited heroes, and foes of chapters reached.
  K24UI.metPeople = function (D, st) {
    var met = { aled: true }, now = chNo(st.ch);
    var AL = (D.text && D.text.heroAlias) || {};
    Object.keys(st.seats || {}).forEach(function (s) { met[AL[s] || s] = true; });
    Object.keys(st.heroes || {}).forEach(function (s) { met[AL[s] || s] = true; });
    if (st.flags && st.flags.joined_gloamwell) met.gloamwell = true;
    Object.keys(LAYOUT.pos).forEach(function (id) { var c = K24UI.castInfo(id); if (c && c.foe && c.ch <= now) met[id] = true; });
    return met;
  };
  // bondList(D, st, who) -> bonds where both ends are met (who: only theirs), each with lit / unite; plus hidden count.
  K24UI.bondList = function (D, st, who) {
    var R = RPG(), lit = R.k24BondsLit ? R.k24BondsLit(D, st) : [], met = K24UI.metPeople(D, st), all = K24UI.bondData(D).bonds, hidden = 0;
    var out = all.filter(function (b) {
      if (who && b.a !== who && b.b !== who) return false;
      if (!met[b.a] || !met[b.b]) { hidden++; return false; }
      return true;
    }).map(function (b) { return Object.assign({ lit: !!b.unite && lit.indexOf(b.unite) >= 0 }, b); });
    return { bonds: out, hidden: hidden, lit: lit };
  };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
  function inner(svg, x, y, s) { return svg.replace('<svg ', '<svg x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" ').replace(/width="\d+" height="\d+"/, 'width="' + s + '" height="' + s + '"'); }
  // bondGraph(D, st, sel, on) -> SVG string: the picture (aria-hidden; the chips and cards carry the words).
  K24UI.bondGraph = function (D, st, sel, on) {
    var P = LAYOUT.pos, met = K24UI.metPeople(D, st), data = K24UI.bondData(D), L = K24UI.bondList(D, st, null);
    var s = '<svg class="k24-graph" viewBox="0 0 ' + LAYOUT.w + ' ' + LAYOUT.h + '" aria-hidden="true" focusable="false">';
    s += '<circle cx="' + LAYOUT.cx + '" cy="' + LAYOUT.cy + '" r="' + LAYOUT.R + '" fill="none" stroke="#c9a77a" stroke-width="20" opacity=".45"/>' +
      '<circle cx="' + LAYOUT.cx + '" cy="' + LAYOUT.cy + '" r="34" fill="#f3d488" opacity=".55"/>';
    L.bonds.forEach(function (b) {
      if (on && !on[b.type]) return;
      var A = P[b.a], B = P[b.b]; if (!A || !B) return;
      var mine = !sel || b.a === sel || b.b === sel, mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, k = b.a === 'aled' || b.b === 'aled' ? 0 : 0.42;
      var qx = mx + (LAYOUT.cx - mx) * k, qy = my + (LAYOUT.cy - my) * k, col = (data.types[b.type] || ['', '#7a6656'])[1];
      var foe = (K24UI.castInfo(b.a) || {}).foe || (K24UI.castInfo(b.b) || {}).foe;
      s += '<path class="k24-edge' + (mine ? (sel ? ' lit' : '') : ' dim') + (b.lit ? ' unite' : '') + '" d="M' + A[0] + ' ' + A[1] + ' Q' + qx.toFixed(1) + ' ' + qy.toFixed(1) + ' ' + B[0] + ' ' + B[1] +
        '" fill="none" stroke="' + col + '" stroke-width="' + (sel && mine ? 4 : 2.4) + '" stroke-linecap="round"' + (foe ? ' stroke-dasharray="5 4"' : '') + (sel && !mine ? ' opacity=".08"' : '') + '/>';
    });
    Object.keys(P).forEach(function (id) {
      var p = P[id], r = p[2], known = met[id], dim = sel && known && id !== sel && !L.bonds.some(function (b) { return (!on || on[b.type]) && ((b.a === sel && b.b === id) || (b.b === sel && b.a === id)); });
      s += '<g class="k24-node' + (dim ? ' dim' : '') + (id === sel ? ' me' : '') + '"' + (dim ? ' opacity=".25"' : '') + '>';
      if (id === sel) s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (r + 4) + '" fill="none" stroke="#d8a43a" stroke-width="3.5"/>';
      s += inner(known ? K24UI.face(id, 60) : K24UI.faceDark(60), p[0] - r, p[1] - r, 2 * r);
      if (known) s += '<text class="k24-gname" x="' + p[0] + '" y="' + (p[1] + r + 10) + '" text-anchor="middle">' + esc(K24UI.who(id).replace(/^(Sir|Sgt\.|Captain|Warden|Foreman|Marshal) /, '')) + '</text>';
      s += '</g>';
    });
    return s + '</svg>';
  };
  K24UI.BOND_TYPES = Object.keys(TYPES);

  // ---- DOM: the Bonds tab ----
  K24UI.bondsView = function (host, a) {
    var D = K24UI.D(), st = K24UI.st, data = K24UI.bondData(D), met = K24UI.metPeople(D, st), on = {}, sel = a.who || null;
    Object.keys(data.types).forEach(function (k) { on[k] = true; });
    var all = K24UI.bondList(D, st, null);
    host.appendChild(h('p', { class: 'k24-note', text: all.bonds.length + ' bonds known · ' + all.lit.length + ' lit (Unite ready)' + (all.hidden ? ' · ' + all.hidden + ' with people not met yet' : '') }));
    var legend = h('div', { class: 'k24-legend', role: 'group', 'aria-label': 'Show bond types' });
    var pic = h('div', { class: 'k24-graphwrap' }), chips = h('div', { class: 'k24-namechips', role: 'group', 'aria-label': 'Pick a person' }), panel = h('section', { class: 'k24-bondpanel', 'aria-live': 'polite' });
    var allBtn = btn('All', function () { Object.keys(on).forEach(function (k) { on[k] = true; }); draw(); }, 'k24-lg all');
    legend.appendChild(allBtn);
    Object.keys(data.types).forEach(function (k) {
      legend.appendChild(h('button', { type: 'button', class: 'k24-lg', 'data-t': k, 'aria-pressed': 'true', on: { click: function () {
        var every = Object.keys(on).every(function (q) { return on[q]; });
        if (every) Object.keys(on).forEach(function (q) { on[q] = q === k; }); else on[k] = !on[k];
        if (!Object.keys(on).some(function (q) { return on[q]; })) Object.keys(on).forEach(function (q) { on[q] = true; });
        draw();
      } } }, [h('i', { style: 'background:' + data.types[k][1] }), data.types[k][0]]));
    });
    Object.keys(LAYOUT.pos).filter(function (id) { return met[id]; }).forEach(function (id) {
      chips.appendChild(h('button', { type: 'button', class: 'k24-namechip' + ((K24UI.castInfo(id) || {}).foe ? ' foe' : ''), 'data-who': id, 'aria-pressed': 'false',
        on: { click: function () { sel = sel === id ? null : id; draw(); } } }, [h('span', { html: K24UI.face(id, 28) }), h('span', { text: K24UI.who(id).replace(/^(Sir|Sgt\.|Captain|Warden|Foreman|Marshal) /, '') })]));
    });
    function card(b) {
      var other = sel ? (b.a === sel ? b.b : b.a) : null, t = data.types[b.type] || [b.type, '#7a6656'];
      return h('article', { class: 'k24-bondcard', style: '--c:' + t[1] }, [
        h('div', { class: 'k24-bc-top' }, [h('span', { class: 'k24-tchip', text: t[0] }), b.unite ? h('span', { class: 'k24-unite ' + (b.lit ? 'on' : 'off'), text: b.lit ? 'Unite ready' : 'Unite: not yet' }) : null]),
        h('h3', { text: b.label }),
        other ? btn('with ' + K24UI.who(other), function () { sel = other; draw(); }, 'k24-ghost k24-jump') : h('p', { class: 'k24-pair', text: K24UI.who(b.a) + ' + ' + K24UI.who(b.b) }),
        h('p', { class: 'k24-beat', text: b.beat })]);
    }
    function draw() {
      pic.innerHTML = K24UI.bondGraph(D, st, sel, on);
      [].forEach.call(legend.querySelectorAll('[data-t]'), function (b) { b.setAttribute('aria-pressed', String(on[b.getAttribute('data-t')])); });
      [].forEach.call(chips.querySelectorAll('[data-who]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-who') === sel)); });
      panel.innerHTML = '';
      if (!sel) { panel.appendChild(h('p', { class: 'k24-note', text: 'Tap a name to light their bonds. Tap a type to show only that kind.' })); return; }
      var L = K24UI.bondList(D, st, sel), vis = L.bonds.filter(function (b) { return on[b.type]; }), ci = K24UI.castInfo(sel) || {};
      panel.appendChild(h('div', { class: 'k24-ph' }, [h('span', { html: K24UI.face(sel, 56) }), h('div', {}, [h('h2', { class: 'k24-h2', text: K24UI.who(sel) }),
        h('p', { class: 'k24-note', text: (ci.role || '') + (ci.line ? ' · "' + ci.line + '"' : '') })])]));
      panel.appendChild(h('p', { class: 'k24-note', text: L.bonds.length + ' bonds known' + (vis.length < L.bonds.length ? ', ' + (L.bonds.length - vis.length) + ' hidden by the filter' : '') + (L.hidden ? ', ' + L.hidden + ' with people not met yet' : '') }));
      vis.forEach(function (b) { panel.appendChild(card(b)); });
      K24UI.say(K24UI.who(sel) + ': ' + vis.length + ' bonds shown.');
    }
    host.appendChild(legend); host.appendChild(pic); host.appendChild(chips); host.appendChild(panel);
    draw();
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
