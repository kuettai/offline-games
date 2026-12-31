// Pip Knights24 bonds (K3): the 12 Unite bonds (UNITE.md sec 3), fed by cast pairs (cast/bonds.json -> story/pairs.js).
// bonds[uniteId] = { heroes, room, flag, night, scene, pair, seats? }; lit = st.flags['bond_' + id] (k24BondsLit).
// The bond event plays in its castle room when RPG.k24BondReady says so; its scene ends with the Unite burst (K6 plays it).
// Numbers (mult, cooldown, rows) are K5's data/unites.js; the rules are K1's engine/unite.js. Same id in all three.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var B = function (heroes, room, flag, scene, pair, more) {
    var o = { heroes: heroes, room: room, flag: flag, night: false, scene: scene, pair: pair };
    Object.keys(more || {}).forEach(function (k) { o[k] = more[k]; });
    return o;
  };
  RPG.k24Add('bonds', {
    ferry: B(['aled', 'ewan'], 'warroom', 'c2_gate', 'bond_ferry', 'aled_ewan'),
    kindled: B(['hedda', 'wyn'], 'runehall', 'c2_done', 'bond_kindled', 'hedda_wyn'),
    oath: B(['aled', 'hedda', 'ewan'], 'roundoak', 'c3_causeway', 'bond_oath', 'aled_hedda', { seats: 6 }),
    snatch: B(['rook', 'aled'], 'backstall', 'c2_done', 'bond_snatch', 'aled_rook'),
    orebreak: B(['ottilie', 'nell'], 'smithy', 'c6_nell', 'bond_orebreak', 'ottilie_nell'),
    shieldwall: B(['ewan', 'dunstan', 'tam'], 'yard', 'c7_siege', 'bond_shieldwall', 'ewan_dunstan'),
    downscharge: B(['ned', 'tam'], 'stables', 'c7_siege', 'bond_downscharge', 'ned_tam'),
    briar: B(['sorrel', 'saffi'], 'apothecary', 'c6_mines', 'bond_briar', 'sorrel_saffi'),
    hearth: B(['tansy', 'anselm'], 'chapel', 'c6_done', 'bond_hearth', 'tansy_anselm'),
    ballad: B(['iolo', 'wyn'], 'musichall', 'c5_done', 'bond_ballad', 'wyn_iolo'),
    duskvigil: B(['gloamwell', 'anselm'], 'inn', 'c6_done', 'bond_duskvigil', 'anselm_gloamwell', { night: true }),
    twobanners: B(['aled', 'linnet'], 'roundoak', 'c8_linnet3', 'bond_twobanners', 'aled_linnet')
  });
  var L = function (who, text, pose) { var o = { who: who, text: text }; if (pose) o.pose = pose; return o; };
  var S = function (title, room, a, b, lines, id, c) {
    var actors = {}; actors[a] = { at: 0.28, enter: 'slide-l' }; actors[b] = { at: 0.72, enter: 'slide-r' };
    if (c) { actors[a].at = 0.2; actors[b].at = 0.5; actors[c] = { at: 0.8, enter: 'slide-r' }; }
    return { bg: room, title: title, room: room, actors: actors, lines: lines, unite: id, gives: { flags: ['bond_' + id] } };
  };
  RPG.k24Add('scenes', {
    bond_ferry: S('Set your feet', 'warroom', 'aled', 'ewan', [
      L('say', 'The War Room. Water to the ankles. One old map.'),
      L('ewan', 'Feet wider, lad. My grandad said a knight stands like a table.', 'flat'),
      L('aled', 'A table with four legs? I only have two!', 'open'),
      L('ewan', 'A pole is a spear that learned manners. Again.'),
      L('say', 'Again. And again. The water slops. Aled stays up.'),
      L('ewan', 'Now. Pole low, I go high. Cross the river together.', 'smile'),
      L('aled', 'Like the ferry! Everyone aboard? Then we go!', 'smile'),
      L('say', 'New Unite: Ferry Crossing. Aled and Ewan, both in the front row.')], 'ferry'),
    bond_kindled: S('Chatter and hush', 'runehall', 'hedda', 'wyn', [
      L('say', 'Night in the Rune Hall. A fire. Two friends.'),
      L('hedda', 'So I said to the rune, "Burn properly!", and it did, and then...', 'open'),
      L('wyn', '...Hm.'),
      L('hedda', 'Hold still. Give me an arrow. It only stings a bit.'),
      L('say', 'She notches a tiny ember rune into each arrow head.'),
      L('wyn', '...Warm.', 'smile'),
      L('hedda', 'Great chat. Best chat.', 'smile'),
      L('say', 'New Unite: Kindled Shafts. Fire arrows into the back row.')], 'kindled'),
    bond_oath: S('Low Ferry Oath', 'roundoak', 'aled', 'hedda', [
      L('say', 'The Round Oak. Six crests glow. Three friends at an empty table.'),
      L('ewan', 'This is where the first three always sat. Grandad said so.'),
      L('hedda', 'For once he is right. Look. The old bark has three marks.'),
      L('aled', 'Then we say it. Like they did.'),
      L('aled', 'I sit by choice. And I may stand by choice.', 'flat'),
      L('hedda', 'I sit by choice.', 'smile'),
      L('ewan', '...And I may stand by choice. But I won\'t, lad.', 'smile'),
      L('say', 'The seed glows. Roots run under the floor.'),
      L('say', 'New Unite: Low Ferry Oath. Once a battle. All three.')], 'oath', 'ewan'),
    bond_snatch: S('The scarf thief', 'backstall', 'rook', 'aled', [
      L('say', 'The Back Stall. Rook is wearing Aled\'s scarf.'),
      L('rook', 'Lovely scarf. Mine now. Borrowed, I mean.', 'smile'),
      L('aled', 'You are wearing it AND my boots.', 'open'),
      L('rook', 'Want to see how I nearly got the seed? You look left...'),
      L('say', 'Aled looks left. His scarf is back on him. His boots too.'),
      L('aled', 'How did you...'),
      L('rook', 'Low water, quick hands. Your pole, my knives. We snatch it.', 'smile'),
      L('say', 'New Unite: Low Water Snatch. Takes the foe\'s loot, for sure.')], 'snatch'),
    bond_orebreak: S('Little hammer', 'smithy', 'ottilie', 'nell', [
      L('say', 'The Smithy. Nell drags in a sack of Blue Ore.'),
      L('nell', 'Found it. Through three walls. My own doors.', 'smile'),
      L('ottilie', 'Three walls! *tap* Hello, little miner.'),
      L('nell', 'When I grow up I want arms like yours.'),
      L('ottilie', 'Eat your crusts and hit rocks. That\'s the secret.', 'smile'),
      L('say', 'Ottilie hands her a small hammer. Brand new.'),
      L('ottilie', 'Now. You crack it, I smash it. Together.'),
      L('say', 'New Unite: Ore Breaker. Breaks a foe\'s guard.')], 'orebreak'),
    bond_shieldwall: S('Who stands first', 'yard', 'ewan', 'dunstan', [
      L('say', 'The Training Yard. Three big guards. One front line.'),
      L('dunstan', 'I shall stand in front, for honour.', 'flat'),
      L('ewan', 'You stand in front because you\'re too slow to get behind.'),
      L('tam', 'I\'ll stand in front. I\'m taller than the door.'),
      L('ewan', 'Duck, lad!'),
      L('tam', 'Grandad, ducking IS my life.', 'smile'),
      L('say', 'They argue for an hour. Then they lock shields. Side by side.'),
      L('dunstan', 'Honour first. All three of us.', 'smile'),
      L('say', 'New Unite: Shield Wall. The whole front row guards the party.')], 'shieldwall', 'tam'),
    bond_downscharge: S('Downs boys', 'stables', 'ned', 'tam', [
      L('say', 'The Stables. Sheep in every stall. And Turnip.'),
      L('tam', 'Nobody gets left in the field.', 'flat'),
      L('ned', 'Not even the sheep. Not even Turnip.'),
      L('tam', 'Remember the Downs? Your horses, my flock, one big hill.'),
      L('ned', 'Easy now. We ran it every summer.', 'smile'),
      L('tam', 'Then we run it again. You charge. I open the gap.'),
      L('say', 'New Unite: Downs Charge. The foe front row falls back.')], 'downscharge'),
    bond_briar: S('Witch gossip', 'apothecary', 'sorrel', 'saffi', [
      L('say', 'The Apothecary. Two pots bubble. Two witches cackle.'),
      L('saffi', 'The ink says... soup.', 'smile'),
      L('sorrel', 'The moss says you just want lunch.'),
      L('saffi', 'Thorn moss for my ink? Fair trade.'),
      L('sorrel', 'Mix it in. Probably not poison.'),
      L('say', 'The pot turns black and green. Little thorns float up.'),
      L('saffi', 'Oh, that is nasty. For foes. I love it.', 'smile'),
      L('say', 'New Unite: Witch Briar. Poison and Blind on every foe.')], 'briar'),
    bond_hearth: S('Soup and prayer', 'chapel', 'tansy', 'anselm', [
      L('say', 'The Chapel. The miners came home sick. Two people stay up.'),
      L('anselm', 'Breathe. Then again.', 'flat'),
      L('tansy', 'And EAT. Then again.'),
      L('say', 'All night: a bowl, a blessing, a bowl, a blessing.'),
      L('anselm', 'You are tired, Tansy.'),
      L('tansy', 'You fell asleep mid-blessing twice, dear.', 'smile'),
      L('say', 'Dawn. Every miner sleeps easy.'),
      L('say', 'New Unite: Hearth and Hymn. A big heal, and every status cured.')], 'hearth'),
    bond_ballad: S('Songs she pretends to hate', 'musichall', 'iolo', 'wyn', [
      L('say', 'The Music Hall. Iolo has a new song.'),
      L('iolo', 'O Wyn, whose arrows fly like... flying arrows!', 'open'),
      L('wyn', '...No.'),
      L('iolo', 'Verse two! The stag! The fog! The hunter!'),
      L('say', 'Wyn says nothing. She taps her bow. In time.'),
      L('iolo', 'You\'re keeping the beat. You LIKE it.', 'smile'),
      L('wyn', '...Again. Faster.', 'smile'),
      L('say', 'New Unite: Hunter\'s Ballad. The whole party goes first.')], 'ballad'),
    bond_duskvigil: S('Learning to rest', 'inn', 'gloamwell', 'anselm', [
      L('say', 'The Inn, past midnight. A monk and a vampire keep watch.'),
      L('gloamwell', 'Teach me again, brother. How does one... nap?', 'flat'),
      L('anselm', 'Breathe. Then again. Then... zzz.'),
      L('gloamwell', 'He is asleep. Standing up. Remarkable.'),
      L('anselm', '...mm. I heard that. Your turn.'),
      L('say', 'Gloamwell breathes. Once. Twice. A hundred years of watch, let go.'),
      L('gloamwell', 'Good evening, rest. We have not met.', 'smile'),
      L('say', 'New Unite: Dusk Vigil. The party heals from the hit.')], 'duskvigil'),
    bond_twobanners: S('Three duels, one road', 'roundoak', 'aled', 'linnet', [
      L('say', 'The Round Oak. Linnet lays her old Clasp glove on the table.'),
      L('linnet', 'Score: Linnet 2, Aled 1. I keep notes.', 'flat'),
      L('aled', 'I keep a ferry. It gets people across.'),
      L('linnet', 'You did not hit me once, last time. You only guarded.'),
      L('aled', 'I didn\'t want to win. I wanted you across.'),
      L('linnet', '...Then we fight side by side. Properly, this time.', 'smile'),
      L('say', 'Two banners. One road.'),
      L('say', 'New Unite: Two Banners. Breaks a Clasp rune: the foe is freed.')], 'twobanners')
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
