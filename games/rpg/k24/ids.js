// Pip Knights24: every shared id, in one place (FROZEN by the contract step, 2027-01-01).
// Each line defines only ids listed here for its tables and refers to others only by these ids.
// tests/logic-k24-contract.test.js fails on an id that is listed twice, or defined in a table but not listed.
// The lines' ids-more.js lists were folded in here by the integrator (2027-01-01). A new id goes in this file;
// RPG.k24IdsMore stays for later lines.
// Ids a later chapter adds follow a /* chN */ mark. Names (words shown to the player) live in K3's story/text*.js.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./k24.js') : root.RPG;
  var IDS = {
    chapters: ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8', 'ch9', 'void'],
    // the lead (no seat), then the 24 seats in DESIGN 3.1 order, then the night recruit (15.11; cast may rename)
    heroes: ['aled',
      'hedda', 'ewan', 'tansy', 'rook', 'ottilie', 'wat', 'wyn', 'clem', 'marta', 'dunstan', 'bee', 'kit',
      'mags', 'iolo', 'rosamund', 'ned', 'sorrel', 'nell', 'anselm', 'horne', 'wilda', 'tam', 'saffi', 'linnet',
      'gloamwell'],
    // the 24 seats of the Round Oak (seat no = index + 1). Sir Gloamwell (gloamwell) is a guest recruit, not a seat.
    seats: ['hedda', 'ewan', 'tansy', 'rook', 'ottilie', 'wat', 'wyn', 'clem', 'marta', 'dunstan', 'bee', 'kit',
      'mags', 'iolo', 'rosamund', 'ned', 'sorrel', 'nell', 'anselm', 'horne', 'wilda', 'tam', 'saffi', 'linnet'],
    // fighters (can join the party of 5); the rest are castle / army seats only
    fighters: ['aled', 'hedda', 'ewan', 'tansy', 'rook', 'ottilie', 'wyn', 'dunstan', 'iolo', 'ned', 'sorrel', 'nell',
      'anselm', 'horne', 'tam', 'saffi', 'linnet', 'gloamwell'],
    // key foes and people who talk (not party members)
    people: ['odrec', 'corve', 'brask', 'banwick', 'sedge', 'hask', 'oldsquire', 'swordmaster', 'pedlar', 'deserters',
      'ferryfolk', 'nightwatch',
      /* folded from ids-more */ 'harl', 'granghost', 'sailor', 'miller', 'innkeep', 'sickminer', 'clasper', 'guildwife',
      'feastcook'],
    places: [
      /* ch1 */ 'lowferry', 'fenedge',
      /* ch2 */ 'mistfen', 'ringmoot',
      /* ch3 */ 'coppersteps', 'fencauseway', 'foghollow',
      /* ch4 */ 'millwhistle', 'milldowns',
      /* ch5 */ 'tallowmarket', 'harbourroad', 'gullrocks', 'sealskerry',
      /* ch6 */ 'mineroad', 'bindmines', 'smelteryard',
      /* ch8 */ 'northroad', 'cragpass',
      /* ch9 */ 'gallowcrag',
      /* void */ 'voidland',
      /* folded from ids-more */ 'bramblewick', 'reedwick', 'brindmarch'],
    // route boards: A linked, B strip, C parchment (DESIGN 2.3). Preview: ch4-9 build only the first one listed.
    boards: [
      /* ch1 */ 'b_lowferry', 'b_fenedge',
      /* ch2 */ 'b_mistfen', 'b_ringmoot',
      /* ch3 */ 'b_coppersteps', 'b_fencauseway', 'b_foghollow',
      /* ch4 */ 'b_milldowns', 'b_milltown',
      /* ch5 */ 'b_tallowmarket', 'b_harbourroad', 'b_gullrocks',
      /* ch6 */ 'b_mineroad', 'b_smelteryard',
      /* ch7 */ 'b_ringmootsiege',
      /* ch8 */ 'b_northroad', 'b_cragpass',
      /* ch9 */ 'b_gallowcrag',
      /* void */ 'b_void',
      /* all */ 'b_landmap'],
    dungeons: ['d_reedden', 'd_ringmootruin', 'd_stepsmine', 'd_millrace', 'd_undermarket', 'd_bindmines', 'd_ringmootwalls',
      'd_cragcaves', 'd_gallowkeep', 'd_voidedge'],
    // stops that exist only by night (15.11: phone clock 20:00-04:00), and towns that fall (15.9)
    nightStops: ['n_gloamcrypt', 'n_curemoss',
      /* folded from ids-more */ 'n_nightmarket'],
    fallen: ['f_lowferry_burnt', 'f_reedwick',
      /* folded from ids-more */ 'f_bramblewick'],
    duels: ['du_brask', 'du_rook', 'du_banwick', 'du_dunstan', 'du_linnet1', 'du_sedge', 'du_horne', 'du_linnet2', 'du_hask',
      'du_linnet3', 'du_odrec'],
    bosses: [
      /* ch1 */ 'bogwarden',
      /* ch2 */ 'mirewyrm', 'gatehulk',
      /* ch3 */ 'fogstag', 'brassram',
      /* ch4 */ 'millgrinder', 'houndpack',
      /* ch5 */ 'tallowgolem', 'sedgegun',
      /* ch6 */ 'runesmelter', 'claspforeman',
      /* ch7 */ 'siegetower', 'hask',
      /* ch8 */ 'ironwolves', 'chainbell',
      /* ch9 */ 'boundmarshal', 'claspheart',
      /* void */ 'corve'],
    // plain foes; foe groups are '<place>_g<N>' and free-keyed (K4 places them, K5 fills them)
    foes: [
      /* ch1 */ 'reedrat', 'fenEel', 'claspfoot', 'claspbow',
      /* ch2 */ 'fogwisp', 'mudcrab', 'gatebat',
      /* ch3 */ 'orebeetle', 'claspspear', 'claspmage',
      /* ch4 */ 'millwolf', 'hivewasp',
      /* ch5 */ 'dockthug', 'claspgunner',
      /* ch6 */ 'minebound', 'smeltimp',
      /* ch7 */ 'siegeram', 'claspknight',
      /* ch8 */ 'ironhound', 'crageagle',
      /* ch9 */ 'chainguard', 'gallowshade',
      /* void */ 'inkblot', 'greytile',
      /* folded from ids-more */ 'mudtoad', 'bogling', 'drownedguard', 'stepsbandit', 'fogdeer', 'brassdrone', 'millhand',
      'gullraider', 'cartcrusher', 'claspslinger', 'claspwarden', 'bellchainl', 'bellchainr',
      'claspcaptain', 'speckswarm', 'grainhound'],
    // shared runes (any free slot), fixed runes (one hero, cannot be removed), attached runes (weapon / body, % effects)
    runes: ['ember', 'brook', 'gust', 'stone', 'thorn', 'lamp',
      'heartwood', 'kilnmark', 'inkmoon', 'pathmark', 'oathsteel', 'nightblood', 'ironclasp',
      'counter', 'fury', 'drain', 'swift', 'guard', 'clasp',
      /* void */ 'inksight',
      /* folded from ids-more */ 'voidknot', 'burnedge', 'venomedge', 'stunedge', 'wardskin', 'thornskin'],
    items: ['herb', 'salve', 'tonic', 'downfeather', 'antidote', 'eyewash', 'fenbread', 'honeycake', 'smokebomb',
      'bellTongue', 'lostLedger', 'mineMap', 'seedlamp',
      /* folded from ids-more */ 'oakdew', 'elixir', 'cureall', 'bigsalve', 'mintleaf'],
    armor: ['cap', 'helm', 'hood', 'tunic', 'mail', 'robe', 'buckler', 'kite',
      /* folded from ids-more */ 'owlhood', 'barbute', 'crownhelm', 'scalecoat', 'brigandine', 'platecoat', 'starrobe',
      'towershield', 'oakshield'],
    accs: ['boots', 'gloves', 'cape', 'ring', 'amulet',
      /* folded from ids-more */ 'swiftboots', 'ironband', 'luckcharm', 'wardcharm', 'oakring', 'owlfeather'],
    mats: ['iron', 'fenwood', 'wyrmscale', 'blueore', 'greyoak', 'claspiron', 'gullfeather', 'honeycomb', 'runeshard',
      /* folded from ids-more */ 'cragsteel', 'oakheart', 'inkstone'],
    // Unite moves (UNITE.md sec 3); a bond has the same id as its Unite
    unites: ['ferry', 'kindled', 'oath', 'snatch', 'orebreak', 'shieldwall', 'downscharge', 'briar', 'hearth', 'ballad',
      'duskvigil', 'twobanners'],
    armyBattles: ['ab_causeway', 'ab_marketgate', 'ab_mineroad', 'ab_siege', 'ab_cragpass', 'ab_gallowfield'],
    armyPowers: ['emberVolley', 'thunderCharge', 'shieldBreaker', 'ironWall', 'fieldKitchen', 'arrowStorm', 'stoneRain'],
    rooms: ['runehall', 'warroom', 'kitchen', 'backstall', 'smithy', 'workshop', 'lodge', 'belltower', 'library', 'yard',
      'farm', 'postroom', 'docks', 'musichall', 'treasury', 'stables', 'apothecary', 'mineshaft', 'chapel', 'barracks',
      'maproom', 'watchwall', 'starloft', 'roundoak', 'inn', 'market', 'storeroom'],
    // story flags: 'cN_<word>' (N = chapter no, 'v_' for the Void). Listed flags are the ones two lines share.
    flags: ['c1_start', 'c1_seed', 'c1_brask', 'c1_done',
      'c2_fen1', 'c2_fen2', 'c2_fen3', 'c2_rook', 'c2_gate', 'c2_done',
      'c3_causeway', 'c3_bell', 'c3_done',
      'c4_linnet1', 'c4_done', 'c5_docks', 'c5_done', 'c6_mines', 'c6_done', 'c7_siege', 'c7_done', 'c8_linnet3', 'c8_done',
      'c9_lastcall', 'c9_done', 'v_enter', 'v_done']
  };
  RPG.k24Ids = IDS;
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
