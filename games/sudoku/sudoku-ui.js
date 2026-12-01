// Sudoku UI: board, number pad, notes, undo, mistakes, keyboard, saving.
(function () {
  'use strict';
  var KEY = 'og.sudoku.v1';
  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $('board'), padEl = $('pad'), notesBtn = $('notes'), undoBtn = $('undo');
  var eraseBtn = $('erase'), newBtn = $('new'), diffSel = $('difficulty');
  var statusEl = $('status'), mistakesEl = $('mistakes');
  var overlay = $('overlay');

  // Row, column and box neighbours of each cell.
  var PEERS = [];
  for (var i = 0; i < 81; i++) {
    var set = [];
    for (var j = 0; j < 81; j++) {
      if (j === i) continue;
      if ((j / 9 | 0) === (i / 9 | 0) || j % 9 === i % 9 || Sudoku.BOX[j] === Sudoku.BOX[i]) set.push(j);
    }
    PEERS.push(set);
  }

  var S = null;      // saved game state
  var sel = 0;       // selected cell
  var notesMode = false;
  var cells = [];
  var padBtns = [];

  // ---- build DOM ----
  for (var k = 0; k < 81; k++) {
    var r = k / 9 | 0, c = k % 9;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'cell' + (c % 3 === 2 && c < 8 ? ' br' : '') + (r % 3 === 2 && r < 8 ? ' bb' : '');
    b.dataset.i = k;
    b.tabIndex = -1;
    b.setAttribute('role', 'gridcell');
    boardEl.appendChild(b);
    cells.push(b);
  }
  for (var n = 1; n <= 9; n++) {
    var pb = document.createElement('button');
    pb.type = 'button';
    pb.className = 'btn';
    pb.textContent = n;
    pb.dataset.n = n;
    pb.setAttribute('aria-label', 'Enter ' + n);
    padEl.appendChild(pb);
    padBtns.push(pb);
  }

  // ---- state ----
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
  }

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.values && s.values.length === 81 && s.solution && s.solution.length === 81 &&
          s.puzzle && s.puzzle.length === 81 && s.notes && s.notes.length === 81) {
        s.history = s.history || [];
        return s;
      }
    } catch (e) { /* corrupt save: start fresh */ }
    return null;
  }

  function firstEmpty() {
    for (var i = 0; i < 81; i++) if (!S.values[i]) return i;
    return 0;
  }

  function newGame(diff) {
    statusEl.textContent = 'Generating…';
    hideOverlay();
    setTimeout(function () {
      var g = Sudoku.generate(diff);
      S = {
        difficulty: diff,
        puzzle: g.puzzle,
        solution: g.solution,
        values: g.puzzle.slice(),
        notes: new Array(81).fill(0),
        history: [],
        mistakes: 0,
        solved: false
      };
      sel = firstEmpty();
      diffSel.value = diff;
      statusEl.textContent = '';
      save();
      render();
    }, 10);
  }

  function inProgress() {
    return S && !S.solved && S.history.length > 0;
  }

  function record(idxs) {
    S.history.push(idxs.map(function (j) { return [j, S.values[j], S.notes[j]]; }));
    if (S.history.length > 300) S.history.shift();
  }

  function input(v) {
    if (!S || S.solved || S.puzzle[sel]) return;
    var i = sel;
    if (notesMode && v) {
      if (S.values[i]) return;
      record([i]);
      S.notes[i] ^= (1 << v);
    } else {
      if (v && S.values[i] === v) return;
      if (!v && !S.values[i] && !S.notes[i]) return;
      var bit = 1 << v;
      var changed = [i];
      if (v) PEERS[i].forEach(function (p) { if (S.notes[p] & bit) changed.push(p); });
      record(changed);
      S.values[i] = v;
      S.notes[i] = 0;
      if (v) {
        PEERS[i].forEach(function (p) { S.notes[p] &= ~bit; });
        if (v !== S.solution[i]) S.mistakes++;
      }
    }
    checkWin();
    save();
    render();
  }

  function undo() {
    if (!S || S.solved) return;
    var h = S.history.pop();
    if (!h) return;
    h.forEach(function (e) { S.values[e[0]] = e[1]; S.notes[e[0]] = e[2]; });
    sel = h[0][0];
    save();
    render();
  }

  function checkWin() {
    for (var i = 0; i < 81; i++) if (S.values[i] !== S.solution[i]) return;
    S.solved = true;
    $('ov-text').textContent = 'You solved a ' + S.difficulty + ' puzzle with ' +
      S.mistakes + (S.mistakes === 1 ? ' mistake.' : ' mistakes.');
    overlay.classList.add('show');
    $('ov-new').focus();
  }

  function hideOverlay() { overlay.classList.remove('show'); }

  // ---- render ----
  function render() {
    var sv = S.values[sel];
    var placed = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    var focused = document.activeElement && document.activeElement.classList.contains('cell');
    for (var i = 0; i < 81; i++) {
      var v = S.values[i];
      if (v && v === S.solution[i]) placed[v]++;
      var cls = 'cell';
      if (i % 9 % 3 === 2 && i % 9 < 8) cls += ' br';
      if ((i / 9 | 0) % 3 === 2 && i < 72) cls += ' bb';
      if (S.puzzle[i]) cls += ' given';
      if (v && v !== S.solution[i]) cls += ' wrong';
      if (i === sel) cls += ' sel';
      else if (sv && v === sv) cls += ' same';
      else if (PEERS[sel].indexOf(i) >= 0) cls += ' rel';
      var el = cells[i];
      el.className = cls;
      el.tabIndex = i === sel ? 0 : -1;
      var label = 'Row ' + ((i / 9 | 0) + 1) + ', column ' + (i % 9 + 1) + ': ';
      if (v) {
        el.textContent = v;
        label += v + (S.puzzle[i] ? ' (given)' : '') + (v !== S.solution[i] ? ' (wrong)' : '');
      } else if (S.notes[i]) {
        var html = '<span class="notes" aria-hidden="true">', list = [];
        for (var d = 1; d <= 9; d++) {
          var on = S.notes[i] & (1 << d);
          html += '<span>' + (on ? d : '') + '</span>';
          if (on) list.push(d);
        }
        el.innerHTML = html + '</span>';
        label += 'notes ' + list.join(' ');
      } else {
        el.textContent = '';
        label += 'empty';
      }
      el.setAttribute('aria-label', label);
    }
    padBtns.forEach(function (b, idx) { b.classList.toggle('done', placed[idx + 1] === 9); });
    mistakesEl.textContent = 'Mistakes: ' + S.mistakes;
    undoBtn.disabled = S.history.length === 0 || S.solved;
    notesBtn.setAttribute('aria-pressed', String(notesMode));
    if (focused) cells[sel].focus();
  }

  function select(i) {
    sel = Math.max(0, Math.min(80, i));
    render();
  }

  function toggleNotes() {
    notesMode = !notesMode;
    render();
  }

  function confirmNew(diff) {
    if (!inProgress() || window.confirm('Start a new ' + diff + ' game? Your current game will be lost.')) {
      newGame(diff);
      return true;
    }
    return false;
  }

  // ---- events ----
  boardEl.addEventListener('click', function (e) {
    var t = e.target.closest('.cell');
    if (t) { select(+t.dataset.i); t.focus(); }
  });
  padEl.addEventListener('click', function (e) {
    var t = e.target.closest('[data-n]');
    if (t) input(+t.dataset.n);
  });
  eraseBtn.addEventListener('click', function () { input(0); });
  undoBtn.addEventListener('click', undo);
  notesBtn.addEventListener('click', toggleNotes);
  newBtn.addEventListener('click', function () { confirmNew(diffSel.value); });
  diffSel.addEventListener('change', function () {
    if (!confirmNew(diffSel.value)) diffSel.value = S.difficulty;
  });
  $('ov-new').addEventListener('click', function () { newGame(diffSel.value); });
  $('ov-close').addEventListener('click', hideOverlay);

  document.addEventListener('keydown', function (e) {
    if (!S) return;
    var tag = e.target.tagName;
    if (tag === 'SELECT' || tag === 'INPUT') return;
    if (overlay.classList.contains('show')) {
      if (e.key === 'Escape') hideOverlay();
      return;
    }
    var k = e.key, handled = true;
    var r = sel / 9 | 0, c = sel % 9;
    if (k === 'ArrowUp') select(((r + 8) % 9) * 9 + c);
    else if (k === 'ArrowDown') select(((r + 1) % 9) * 9 + c);
    else if (k === 'ArrowLeft') select(r * 9 + (c + 8) % 9);
    else if (k === 'ArrowRight') select(r * 9 + (c + 1) % 9);
    else if (/^[1-9]$/.test(k)) input(+k);
    else if (k === 'Backspace' || k === 'Delete' || k === '0') input(0);
    else if (k === 'n' || k === 'N') toggleNotes();
    else if (k === 'u' || k === 'U' || ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z'))) undo();
    else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- start ----
  S = load();
  if (S) {
    diffSel.value = S.difficulty;
    sel = firstEmpty();
    render();
  } else {
    newGame('easy');
  }
})();
