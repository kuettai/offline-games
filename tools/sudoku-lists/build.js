// Builds the Sudoku puzzle lists for the list levels (Hard K, Expert X, Master S,
// Extreme Z). Runs on a dev machine only; the grader never ships to the phone.
//
// Run: node tools/sudoku-lists/build.js [size]      (default 300 per level)
//
// How: walk seeds 1, 2, 3, ...; each seed makes one minimal unique puzzle
// (every clue that can go is removed); the grader buckets it by the hardest
// technique needed; each level keeps the first puzzles it gets.
//
// APPEND-ONLY. A puzzle code is an index into a list, so index i must always
// mean the same puzzle. This script keeps every existing entry as it is and
// only appends: it carries on the seed walk after the last seed it used
// (seeds.json). Never reorder, remove or edit entries by hand.
'use strict';
var fs = require('fs');
var path = require('path');
var S = require('../../games/sudoku/sudoku.js');
var G = require('./grader.js');

var SIZE = +process.argv[2] || 300;
var ROOT = path.join(__dirname, '..', '..');
var LIST_DIR = path.join(ROOT, 'games', 'sudoku', 'lists');
var SEEDS = path.join(__dirname, 'seeds.json');
// list name (grader level name) -> code letter and label
var LEVELS = { hard: ['K', 'Hard'], expert: ['X', 'Expert'], master: ['S', 'Master'], extreme: ['Z', 'Extreme'] };
var NAMES = Object.keys(LEVELS);

function shuffle(arr, rng) {
  for (var i = arr.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}

// Same as offline-apps-research/gen.js generateMinimal(), so the lists match the study.
function generateMinimal(rng) {
  var full = S.solve(new Array(81).fill(0), { rng: rng }).solution;
  var puzzle = full.slice();
  var order = shuffle(Array.from({ length: 81 }, function (_, i) { return i; }), rng);
  for (var k = 0; k < 81; k++) {
    var i = order[k], keep = puzzle[i];
    puzzle[i] = 0;
    if (S.countSolutions(puzzle, 2) !== 1) puzzle[i] = keep;
  }
  return puzzle;
}

function loadExisting(name) {
  var file = path.join(LIST_DIR, name + '.js');
  if (!fs.existsSync(file)) return [];
  delete globalThis.SudokuLists;
  require(file);
  var list = globalThis.SudokuLists[name].slice();
  delete require.cache[require.resolve(file)];
  return list;
}

function writeList(name, list) {
  var L = LEVELS[name];
  var src = '// Sudoku puzzle list: ' + L[1] + ' (codes ' + L[0] + '-0000 to ' + L[0] + '-' +
    String(list.length - 1).padStart(4, '0') + '). Format v1: 81 digits per puzzle, 0 = empty.\n' +
    '// APPEND-ONLY: never reorder, remove or edit an entry. A code is the index into this list,\n' +
    '// so changing an entry breaks every shared code and the daily. Add puzzles only at the end,\n' +
    '// with tools/sudoku-lists/build.js. Each entry is checked: one solution, graded ' + L[1] + '.\n' +
    '(globalThis.SudokuLists = globalThis.SudokuLists || {}).' + name + ' = [\n' +
    list.map(function (p) { return '"' + p + '"'; }).join(',\n') + '\n];\n';
  fs.writeFileSync(path.join(LIST_DIR, name + '.js'), src);
}

fs.mkdirSync(LIST_DIR, { recursive: true });
var seeds = fs.existsSync(SEEDS) ? JSON.parse(fs.readFileSync(SEEDS, 'utf8')) : { lastSeed: 0 };
var lists = {}, added = {};
NAMES.forEach(function (n) {
  lists[n] = loadExisting(n);
  seeds[n] = seeds[n] || [];
  added[n] = 0;
  if (seeds[n].length !== lists[n].length) throw new Error(n + ': seeds.json does not match the list file');
});

var t0 = Date.now();
var seed = seeds.lastSeed;
while (NAMES.some(function (n) { return lists[n].length < SIZE; })) {
  seed++;
  var p = generateMinimal(S.mulberry32(seed));
  var name = G.grade(p).name;
  if (lists[name] && lists[name].length < SIZE) {
    lists[name].push(p.join(''));
    seeds[name].push(seed);
    added[name]++;
  }
}
seeds.lastSeed = seed;

// Verify every entry (old and new): 81 digits, exactly one solution, graded to its level.
NAMES.forEach(function (n) {
  lists[n].forEach(function (s, i) {
    var q = s.split('').map(Number);
    if (!/^[0-9]{81}$/.test(s)) throw new Error(n + ' #' + i + ' bad format');
    if (S.countSolutions(q, 2) !== 1) throw new Error(n + ' #' + i + ' not unique');
    if (G.grade(q).name !== n) throw new Error(n + ' #' + i + ' grades ' + G.grade(q).name);
  });
  writeList(n, lists[n]);
});
fs.writeFileSync(SEEDS, JSON.stringify(seeds) + '\n');
console.log('seeds walked to', seed, 'in', ((Date.now() - t0) / 1000).toFixed(1), 's');
NAMES.forEach(function (n) { console.log(n, lists[n].length, 'puzzles (+' + added[n] + '), all verified'); });
