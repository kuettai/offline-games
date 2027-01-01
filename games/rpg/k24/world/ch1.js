// Pip Knights24 ch1 world (K4): Low Ferry (A, linked, bottom-up) and Fen Edge (B strip, sideways), their foe groups.
// One file per chapter: world/chN.js (+ void.js, landmap.js). Shapes: world/world.js header and CONTRACT.md sec 4.
// Stop names here are board labels; K3's story/text*.js may override them by stop id.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.RPG, G = RPG.k24Group;

  RPG.k24Add('boards', {
    // Low Ferry: home. The Clasp burns the ferry house (c1_brask); Wat rebuilds it after the Causeway (back-visit, ch3);
    // a Clasp deserter family turns up after the mines (ch6); from ch3 a dock edge runs the ferry to the Causeway.
    b_lowferry: { style: 'A', shape: 'braid', shape: 'braid', shape: 'braid', shape: 'braid', dir: 'up', place: 'lowferry', chapter: 'ch1', name: 'Low Ferry', start: 'landing', end: 'fenroad', travel: 'landing',
      stops: {
        landing: { x: 50, y: 90, kind: 'camp', name: 'Ferry Landing' },
        ferryhouse: { x: 20, y: 78, kind: 'town', name: 'Ferry House' },   // burns at c1_brask: gone f_lowferry_burnt
        reeds: { x: 80, y: 78, kind: 'fight', name: 'Reed Shallows', group: 'lowferry_g1' },
        traps: { x: 92, y: 62, kind: 'chest', name: 'Eel Traps', loot: { items: ['herb', 'herb'], gold: 20 } },
        lane: { x: 50, y: 62, kind: 'road', name: 'Willow Lane' },
        reedbank: { x: 20, y: 44, kind: 'event', name: 'Reed Bank', scene: 'ch1_eeltrap', seat: 'hedda', sets: 'c1_seed', main: true, when: 'c1_brask' },   // KI: after the Brask duel (story order)
        patrol: { x: 80, y: 44, kind: 'fight', name: 'Clasp Patrol', group: 'lowferry_g2' },
        willow: { x: 28, y: 28, kind: 'shrine', name: 'Willow Stone', loot: { items: ['salve'] } },
        brask: { x: 56, y: 20, kind: 'event', name: 'Ferry Road', duel: 'du_brask', people: 'brask', scene: 'ch1_brask', sets: 'c1_brask', main: true },
        oldroot: { x: 6, y: 14, kind: 'chest', name: 'Old Oak Root', hidden: true, loot: { items: ['seedlamp'], gold: 50 } },
        fenroad: { x: 50, y: 4, kind: 'edge', name: 'Fen Edge', to: { board: 'b_fenedge', stop: 'reedgate' }, main: true },
        // later visits
        hammering: { x: 6, y: 62, kind: 'npc', name: 'Hammering', seat: 'wat', when: 'c3_causeway' },
        deserters: { x: 20, y: 97, kind: 'npc', name: 'Deserter Family', people: 'deserters', when: 'c6_done', gives: { runes: ['stone'] } },
        dock: { x: 80, y: 97, kind: 'edge', name: 'Ferry Dock', when: 'c3_causeway', to: { board: 'b_fencauseway', stop: 'ferrypost' } }
      },
      edges: [['landing', 'ferryhouse'], ['landing', 'reeds'], ['ferryhouse', 'lane'], ['reeds', 'lane'], ['reeds', 'traps'],
        ['lane', 'reedbank'], ['lane', 'patrol'], ['reedbank', 'willow'], ['patrol', 'brask'], ['willow', 'brask'], ['willow', 'oldroot', { hidden: true }],
        ['brask', 'fenroad', { need: { flag: 'c1_seed', hint: 'Find what glows in the reeds first.', who: 'hedda' } }],
        ['ferryhouse', 'hammering'], ['landing', 'deserters'], ['landing', 'dock']],
      looks: [['c1_brask', 'burnt'], ['c3_causeway', 'rebuilding'], [{ seat: 'wat' }, 'rebuilt']] },

    // Fen Edge: a strip with two zones, each with its own fixed foes; only the eel zone's eels drop Fen Eel.
    // Night (20:00-04:00): the reeds glow, night foes walk, and the Old Crypt (the night knight) and Sorrel's
    // Cure Moss (after the mines) show.
    b_fenedge: { style: 'B', shape: 'strip', shape: 'strip', shape: 'strip', shape: 'strip', dir: 'side', place: 'fenedge', chapter: 'ch1', name: 'Fen Edge', start: 'reedgate', end: 'denmouth', travel: 'reedcamp',
      nightLook: 'night',
      zones: [{ id: 'reed', name: 'Reed Zone', groups: ['fenedge_g1', 'fenedge_g2'], drops: ['fenwood'] },
        { id: 'eel', name: 'Eel Zone', groups: ['fenedge_g3', 'fenedge_g4'], drops: ['fenwood'], only: 'Fen Eels bite only here.' }],
      stops: {
        reedgate: { x: 4, y: 60, kind: 'edge', name: 'Low Ferry', to: { board: 'b_lowferry', stop: 'fenroad' } },
        reed1: { x: 16, y: 50, zone: 'reed', kind: 'fight', name: 'Rat Run', group: 'fenedge_g1', nightGroup: 'fenedge_gn1' },
        reedcamp: { x: 28, y: 66, zone: 'reed', kind: 'camp', name: 'Reed Camp' },
        reed2: { x: 38, y: 44, zone: 'reed', kind: 'fight', name: 'Tall Reeds', group: 'fenedge_g2', nightGroup: 'fenedge_gn1' },
        reedchest: { x: 34, y: 22, zone: 'reed', kind: 'chest', name: 'Sunk Crate', loot: { items: ['tonic'], gold: 30 } },
        curemoss: { x: 46, y: 80, zone: 'reed', kind: 'npc', name: 'Cure Moss', seat: 'sorrel', night: true, when: 'c6_mines' },
        eel1: { x: 56, y: 54, zone: 'eel', kind: 'fight', name: 'Eel Pool', group: 'fenedge_g3' },
        eel2: { x: 70, y: 40, zone: 'eel', kind: 'fight', name: 'Deep Pool', group: 'fenedge_g4', nightGroup: 'fenedge_gn2' },
        crypt: { x: 72, y: 14, zone: 'eel', kind: 'crypt', name: 'Old Crypt', seat: 'gloamwell', night: true, when: 'c2_done', hours: '20:00-04:00' },
        mistroad: { x: 96, y: 82, zone: 'eel', kind: 'edge', name: 'Mist Fen', when: 'c1_done', to: { board: 'b_mistfen', stop: 'fenmouth' } },
        mudbank: { x: 82, y: 66, zone: 'eel', kind: 'road', name: 'Mud Bank' },
        denmouth: { x: 94, y: 50, zone: 'eel', kind: 'dungeon', name: 'Reed Den', dungeon: 'd_reedden', main: true }
      },
      edges: [['reedgate', 'reed1'], ['reed1', 'reedcamp'], ['reed1', 'reed2'], ['reedcamp', 'reed2'], ['reed2', 'reedchest'],
        ['reedcamp', 'curemoss'], ['reed2', 'eel1'], ['eel1', 'eel2'], ['eel1', 'mudbank'], ['eel2', 'crypt'], ['eel2', 'denmouth'],
        ['mudbank', 'denmouth'], ['mudbank', 'mistroad'], ['denmouth', 'mistroad']],
      looks: [['c1_done', 'calm']] }
  });

  RPG.k24Add('groups', {
    lowferry_g1: G(['reedrat'], ['claspbow']),   // as the contract stub had it (K1's stub test reads it)
    lowferry_g2: G(['claspfoot', 'claspfoot'], ['claspbow']),
    fenedge_g1: G(['reedrat', 'reedrat', 'reedrat']),
    fenedge_g2: G(['reedrat', 'fenEel'], ['reedrat']),
    fenedge_g3: G(['fenEel', 'fenEel']),
    fenedge_g4: G(['fenEel', 'fenEel'], ['fenEel']),
    fenedge_gn1: G(['reedrat', 'reedrat'], ['fogwisp']),   // night only (KI fix round 1: one Fog Wisp, not two, so a ch1 party can win)
    fenedge_gn2: G(['fenEel', 'reedrat'], ['fogwisp'])
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
