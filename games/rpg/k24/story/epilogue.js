// Pip Knights24 epilogue cards (K3, DESIGN 8): one card per lit seat, plus the guest and Odrec's side. Many pay off a cast
// pair ending (cast/bonds.json "Ending:"). D.epilogue[id] = { text, pair? }. The ending screen shows the cards of lit seats
// (all 24 on the Full Table); guest and foe cards show when their flag is set (when).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var E = function (text, pair, when) { var o = { text: text }; if (pair) o.pair = pair; if (when) o.when = when; return o; };
  RPG.k24Add('epilogue', {
    aled: E('Aled runs the Low Ferry again. Wat\'s house, Wat\'s door. Seven trips a day, and the goat rides free.'),
    hedda: E('Hedda opens a rune school in the Rune Hall. Her mother\'s book is back on the shelf.', 'hedda_corve'),
    ewan: E('Ewan and Tansy have a picnic under the Round Oak. He finally says it was him with the firewood.', 'ewan_tansy'),
    tansy: E('Tansy\'s kitchen feeds the castle, the town and one pie stall. She still packs Rook\'s lunch.', 'tansy_rook'),
    rook: E('Rook gives every plume back to Brask, in a box with a bow. He keeps one. Borrowed.', 'rook_brask'),
    ottilie: E('Ottilie and Ned shoe Turnip together. Only four shoes this time.', 'ottilie_ned'),
    wat: E('Wat builds a door for every knight, measured to fit. Marta spells "door" on each one.', 'wat_marta'),
    wyn: E('Wyn hunts the fen with Sorrel, as they always did. She keeps every song Iolo wrote her.', 'wyn_iolo'),
    clem: E('Clem rings the bell each dawn. Kit runs the castle post. Somehow every message gets there.', 'clem_kit'),
    marta: E('Marta reads Horne\'s letter under the Round Oak. She files it under H. For Horne.', 'marta_horne'),
    dunstan: E('Dunstan and Banwick spar in the Training Yard every morning. Lunch second.', 'dunstan_banwick'),
    bee: E('Bee keeps a hive on the Downs. Tam stands very still beside it. Warden Hask keeps hives too, now.', 'bee_tam'),
    kit: E('Kit gets a real red scarf of his own. He keeps the sock, for backup.', 'aled_kit'),
    mags: E('Mags and Sedge finish the boat race at the Gull Rocks. Thirty years late. A tie.', 'mags_sedge'),
    iolo: E('Iolo\'s ballad of the 24 is sung in every town. It is mostly true. Marta stamps it "PAID (mostly)".', 'marta_iolo'),
    rosamund: E('Rosamund rebuilds Tallowmarket. Her doorman is the best in the land.', 'rosamund_horne'),
    ned: E('Ned breeds horses on the Downs. Turnip has a foal. Ned names it Rook. Rook is honoured.', 'rook_ned'),
    sorrel: E('Sorrel and Bee sell honey salve. It tastes like boots and honey. It sells out.', 'bee_sorrel'),
    nell: E('Nell runs the Mine Shaft with Uncle Harl. He hums. She makes doors.', 'nell_harl'),
    anselm: E('Anselm visits Gallowcrag every spring. He and Odrec water the oak. Then they nap.', 'anselm_odrec'),
    horne: E('Horne signs Brask\'s pie licence. Then he salutes the pie.', 'horne_brask'),
    wilda: E('Wilda maps all of Brindmarch. She still asks Kit the way to the kitchen.', 'wat_wilda'),
    tam: E('Tam counts his flock on the castle fields. Three hundred and five. He counts himself too.', 'ned_tam'),
    saffi: E('Saffi and Corve share ink at the Gull Rocks. His circles are still wonky.', 'saffi_corve'),
    linnet: E('Linnet visits Odrec\'s oak each year. Score: one oak, one friend. She keeps notes.', 'linnet_odrec'),
    gloamwell: E('Sir Gloamwell keeps the night watch, and sits seat 24 on Tuesdays.', 'linnet_gloamwell', 'joined_gloamwell'),
    brask: E('Brask\'s Pies opens in the Ringmoot courtyard. Tansy\'s recipe. A new plume every week.', 'tansy_brask', 'c9_done'),
    corve: E('Corve returns the rune book to Hedda. He tries a speech. Hedda says "Not now." He laughs.', 'hedda_corve', 'c9_done'),
    odrec: E('Odrec tends a small oak at Gallowcrag. He learns, slowly, to say goodbye. And hello.', null, 'c9_done')
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
