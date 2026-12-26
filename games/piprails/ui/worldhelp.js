// Pip Rails UI, part 3b: each world's rule in plain words. The world banner shows "How it works" (a picture and 3
// short lines); its (?) button opens a help sheet: how it works, how it scores, one example turn. Malaysia's sheet is
// the classic rules. Every number is read from the map table (or the score rules), so the words never drift.
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, A = U.A, $ = U.$;
  function bridgeNames(M) { return (M.extra || []).filter(function (e) { return e.tag === 'bridge'; }).map(function (e) { return e.name; }); }
  function gateNames(M) { return M.landmarks.filter(function (m) { return m.excl; }).map(function (m) { return m.name; }); }
  // { how: 3 banner lines, works: [...], scores: [...], example: words for the picture }
  U.worldHow = function (id) {
    var M = R.MAPS[id], K = U.esc(M.names.K), J = R.JUNCTION || [0, 0, 2, 5, 9], F = R.FLY || [0, 2, 6];
    var line = 'A line: districts it visits \u00d7 the most stops it has in one district, + 2 a landmark.';
    if (!M.rule) return {
      how: ['Draw 4 lines, one a round.', 'Each card: one stretch to a stop with its shape.', 'Tracks cross only at a flyover.'],
      works: ['The host flips a card. Draw one stretch of track for it, or skip.',
        'A stretch leaves an end of this round\u2019s line, runs along a dotted guide in a straight line, and stops at the next stop with the card\u2019s shape. It runs straight through gaps.',
        'Landmarks and ' + K + ' take any card.',
        '<b>Flyover</b> (the teal bridge): the only place two tracks may cross.',
        '<b>' + M.wildName + '</b>: one stretch to any stop, or a landmark tour: to a landmark, then one more stretch.',
        '<b>' + M.switchName + '</b>: the next stretch may start from any stop on the line.',
        'The round ends after the 5th Express card (red roof).'],
      scores: [line, '<b>Flyovers</b>: ' + F[1] + ' when one track uses it, ' + F[2] + ' when both do.',
        '<b>Junctions</b>: a stop on 2 of your lines: ' + J[2] + '. On 3: ' + J[3] + '. On 4: ' + J[4] + '.', 'Goals: +10 each one you meet.'],
      example: 'The card is ' + M.shapeNames.d + '. Your blue line ends at a ' + M.shapeNames.w + ' stop. Go along the guide, straight through the gap, to the next ' + M.shapeNames.d + ' stop.'
    };
    if (M.rule === 'gyms') return {
      how: ['The 8 landmarks are arenas, 1 to 8.', 'Put arenas with numbers in a row on one line, in any order.', '+' + M.chainPts + ' for each arena in that run.'],
      works: ['The 8 landmarks are arenas, numbered 1 to 8. Like any landmark, any card goes there.',
        'A <b>run</b>: arenas with numbers in a row on the same line, like 3-4 or 6-7-8. The order you visit them does not matter.',
        'Only the longest run of each line counts.', 'Everything else is the classic rules.'],
      scores: ['<b>Arena run</b>: +' + M.chainPts + ' for each arena in the line\u2019s longest run (a run of 2 or more).', line, 'Flyovers, junctions and goals score as usual.'],
      example: 'Green visits arenas 2, 3, 7 and 8. That is two runs of 2. Only one counts: +' + 2 * M.chainPts + '. Add arena 4 for a run of 3: +' + 3 * M.chainPts + '.'
    };
    if (M.rule === 'bridges') {
      var bn = bridgeNames(M);
      return {
        how: ['Water splits the map.', 'Cross only on a bridge or through ' + K + '.', 'A bridge holds one line all game: +' + M.tollPts + '.'],
        works: ['The Strait splits the north from the south.', 'Track crosses it only on the ' + bn.length + ' bridges (' + U.esc(bn.join(', ')) + ') or through ' + K + '.',
          'The first line to take a bridge keeps it. No other line may use it, all game.', 'Everything else is the classic rules.'],
        scores: ['<b>Bridge toll</b>: +' + M.tollPts + ' to a line for each bridge on it.', line, 'Flyovers, junctions and goals score as usual.'],
        example: 'Round 1: blue takes a bridge, +' + M.tollPts + '. Round 2: orange wants the other bridge, but an earlier line took it. Orange must cross another way.'
      };
    }
    if (M.rule === 'gates') {
      var gn = gateNames(M);
      return {
        how: ['An ice wall splits the map.', 'Only ' + gn.length + ' gates cross it.', 'Each gate holds one line all game.'],
        works: ['The Rimewall runs across the north. No track crosses it, except at a gate.', 'The gates (' + U.esc(gn.join(', ')) + ') are landmarks in the wall: any card goes there.',
          'Each gate holds one line for the whole game. So only ' + gn.length + ' of your 4 lines can go north.', 'Everything else is the classic rules.'],
        scores: ['No extra points: the gates are the puzzle.', 'A gate scores +2 like any landmark.', line, 'Flyovers, junctions and goals score as usual.'],
        example: 'Blue goes north through ' + U.esc(gn[0]) + '. Orange takes ' + U.esc(gn[1]) + '. Green cannot cross: both gates are held.'
      };
    }
    if (M.rule === 'stairs') return {
      how: ['3 sets of stairs cross the lake.', 'Each round only one set is open.', 'A stair pays +' + M.stairPts + ' to its line.'],
      works: ['Glasswater Lake fills the middle. Track crosses it only on stairs.', 'There are 3 sets: Sun, Moon and Star.',
        'Each round one set is open: Sun, then Moon, then Star, then Sun. If the host picks random stairs, the host shows the open set and you tap the same.',
        'Everything else is the classic rules.'],
      scores: ['<b>Stairs</b>: +' + M.stairPts + ' to a line for each stair on it.', line, 'Flyovers, junctions and goals score as usual.'],
      example: 'Round 2: the Moon stairs are open. Green crosses the lake on one: +' + M.stairPts + '. The Sun and Star stairs are shut this round.'
    };
    return { how: [], works: [], scores: [], example: '' };
  };
  U.ruleName = function (id) { return U.MAPINFO[id][0]; };
  // The banner's How it works block (inside the banner button) and its (?) bar (a button of its own, outside it).
  U.worldHowHTML = function (id) {
    var h = U.worldHow(id);
    return '<span class="whow">' + A.rulePic(R.MAPS[id]) + '<span class="whow-t"><span class="whow-h">How it works</span>' +
      h.how.map(function (s) { return '<span class="whow-l">' + s + '</span>'; }).join('') + '</span></span>';
  };
  U.worldHelpBtn = function (id) {
    return '<button class="whelp nopick" type="button" data-help="' + id + '" aria-haspopup="dialog"><span class="whelp-q" aria-hidden="true">?</span>' +
      (id === 'my' ? 'The classic rules' : 'How ' + U.esc(U.ruleName(id)) + ' works') + '</button>';
  };
  function list(a) { return '<ul class="hl-ul">' + a.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ul>'; }
  U.openWorldHelp = function (id) {
    var M = R.MAPS[id], h = U.worldHow(id), was = R.MAP_ID;
    R.use(id);   // the pictures draw the world's own shapes
    var pic = A.ruleExample(M);
    R.use(was);
    $('whelp-h').textContent = M.name + ': ' + (id === 'my' ? 'the classic rules' : U.ruleName(id));
    $('whelp-body').innerHTML = '<h3>How it works</h3>' + list(h.works) + '<h3>How it scores</h3>' + list(h.scores) +
      '<h3>One example turn</h3><div class="hl-ex">' + pic + '<p>' + h.example + '</p></div>';
    U.open('whelp');
  };
  var opener = null;
  U.closeWorldHelp = function () { U.close('whelp'); if (opener && opener.offsetParent) opener.focus(); opener = null; };
  U.wireWorldHelp = function () {
    $('car-map').addEventListener('click', function (e) { var b = e.target.closest('[data-help]'); if (b) { opener = b; U.openWorldHelp(b.getAttribute('data-help')); } });
    $('whelp-x').addEventListener('click', U.closeWorldHelp);
    $('whelp').addEventListener('click', function (e) { if (e.target === $('whelp')) U.closeWorldHelp(); });
  };
})(typeof window !== 'undefined' ? window : globalThis);
