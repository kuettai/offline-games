// Writes games/{calcudoku,futoshiki,skyscrapers}/index.html from one template,
// so the three pages stay the same apart from their own words. Not shipped.
// Run: node tools/latin-pages.js
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const ICON = {
  exit: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M9 8l-4 4 4 4M5 12h10"/></svg>',
  pause: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>',
  play: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>',
  undo: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
  erase: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 5H9l-7 7 7 7h12z"/><path d="m18 9-6 6M12 9l6 6"/></svg>',
  notes: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg>',
  daily: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  share: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4M12 2v13"/></svg>',
  chev: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>'
};

const GAMES = [
  {
    id: 'calcudoku', name: 'CalcuDoku', letter: 'C',
    howto: [
      'Fill the grid so each row and each column has every number once (1 to 4 on a 4 × 4 grid, and so on).',
      'Thick lines mark cages. The numbers in a cage must make the target with its sign: + add, − take away, × multiply, ÷ divide. A cage with no sign is just that number.',
      '− and ÷ cages have two cells, in either order: 1− can be 2 and 3, or 3 and 2.'
    ],
    exNote: 'Solved 3 × 3 example.'
  },
  {
    id: 'futoshiki', name: 'Futoshiki', letter: 'F',
    howto: [
      'Fill the grid so each row and each column has every number once (1 to 4 on a 4 × 4 grid, and so on).',
      'A sign between two cells says which is smaller. The point faces the smaller number: 1 < 3, and the same up and down.',
      'Printed numbers are given and stay.'
    ],
    exNote: 'Solved 3 × 3 example.'
  },
  {
    id: 'skyscrapers', name: 'Skyscrapers', letter: 'T',
    // Own How to play: one row of towers drawn by skyscrapers-ui.js (#sky-ex), seen from each end.
    howtoBody: `        <div class="sky-how">
          <p class="lead"><b>The number is the tower's height in floors. Bigger number = taller tower.</b></p>
          <p>Every row and column has each height once (1 to 4 on a 4 × 4 grid, and so on).</p>
          <p>A clue sits in a small circle outside the grid, with an arrow into its row or column. It says how many towers you see looking in along the arrow. A taller tower hides every shorter one behind it.</p>
          <div class="sky-fig">
            <div id="sky-ex" class="sky-row" aria-hidden="true"></div>
            <div class="sky-steps" role="group" aria-label="Look from">
              <button class="btn" type="button" data-look="3" aria-pressed="true">From the left</button>
              <button class="btn" type="button" data-look="1" aria-pressed="false">From the right</button>
            </div>
            <p id="sky-ex-say" class="sky-say" aria-live="polite"></p>
          </div>
          <p>So a 1 means the tallest tower stands right next to it.</p>
          <p class="muted">Tap a clue in the game to see how many towers it sees so far.</p>
        </div>`,
    afterBoard: `    <p id="clue-read" class="clue-read" aria-live="polite"></p>`,
    settings: `      <button id="tower-view" class="btn" type="button" aria-pressed="true" title="Draw each height as a tower of floors next to its number">Tower view</button>`
  }
];

function page(g) {
  const sizes = [4, 5, 6, 7].map((n) => `      <option value="${n}">${n} × ${n}</option>`).join('\n');
  const howto = (g.howto || []).map((t) => `          <p>${t}</p>`).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${g.name} · Offline Games</title>
  <meta name="theme-color" content="#ebebe8" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#121212" media="(prefers-color-scheme: dark)">
  <script src="../../js/theme.js"></script>
  <meta name="apple-mobile-web-app-capable" content="yes">
  <link rel="manifest" href="../../manifest.webmanifest">
  <link rel="icon" href="../../icons/icon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="../../icons/icon-192.png">
  <link rel="stylesheet" href="../../css/common.css">
  <link rel="stylesheet" href="../../css/latin.css">
</head>
<body>
  <!-- Made by tools/latin-pages.js: edit there, then run it. -->
  <header class="bar">
    <a class="btn back exit" href="../../" aria-label="Exit to menu" data-exit>${ICON.exit} Exit</a>
    <h1>${g.name}</h1>
    <select id="level" class="btn end" aria-label="Grid size">
${sizes}
    </select>
  </header>
  <main class="lgame ${g.id}">
    <div class="info">
      <span class="code-wrap"><span class="lbl">Puzzle <span id="daily-tag" class="tag" hidden>Daily</span></span><b id="code" class="code">&ndash;</b></span>
      <span class="timer-wrap"><span id="timer" class="timer" aria-label="Time">00:00</span><button id="pause" class="btn pause-btn" type="button" aria-pressed="false" aria-label="Pause" title="Pause (P)">${ICON.pause}</button></span>
      <span id="mistakes">Mistakes: 0</span>
    </div>
    <div class="board-wrap">
      <div id="board" class="board" role="grid" aria-label="${g.name} board"></div>
      <div id="pause-ov" class="pause-ov" role="region" aria-labelledby="pause-title" hidden>
        <h2 id="pause-title">Paused</h2>
        <dl class="result">
          <dt>Puzzle</dt><dd id="pz-code" class="code"></dd>
          <dt>Size</dt><dd id="pz-level"></dd>
          <dt>Time</dt><dd id="pz-time"></dd>
          <dt>Mistakes</dt><dd id="pz-mistakes"></dd>
        </dl>
        <button id="resume" class="btn primary resume" type="button">${ICON.play} Resume</button>
      </div>
    </div>
${g.afterBoard ? g.afterBoard + '\n' : ''}    <div class="tools">
      <button id="undo" class="btn" type="button" title="Undo (U or Ctrl+Z)">${ICON.undo} Undo</button>
      <button id="erase" class="btn" type="button" title="Erase (Backspace)">${ICON.erase} Erase</button>
      <button id="notes" class="btn" type="button" aria-pressed="false" title="Notes (N)">${ICON.notes} Notes</button>
      <button id="new" class="btn" type="button">New</button>
    </div>
    <div id="pad" class="pad" aria-label="Number pad"></div>
    <div class="tools tools-3">
      <button id="daily" class="btn" type="button" title="Today's puzzle, same for everyone">${ICON.daily} Daily</button>
      <button id="enter" class="btn" type="button" title="Play a puzzle code">Enter puzzle #</button>
      <button id="share" class="btn" type="button" title="Share this puzzle">${ICON.share} Share</button>
    </div>
    <details class="howto">
      <summary>${ICON.chev} How to play</summary>
      <div class="howto-body">
${g.howtoBody || `        <div>
${howto}
          <p class="muted">${g.exNote}</p>
        </div>
        <div id="howto-board" class="board ex" aria-hidden="true"></div>`}
      </div>
    </details>
    <div class="settings">
      <button class="btn" type="button" data-fx-toggle aria-pressed="true" title="Small celebrations when you do well (all games)">Effects</button>
${g.settings ? g.settings + '\n' : ''}    </div>
    <p class="hint">Keys: arrows move, numbers enter, Backspace erases, N notes, U undo, P pause, Esc resume. Timer pauses when you leave.</p>
  </main>
  <div id="overlay" class="overlay" role="dialog" aria-modal="true" aria-labelledby="ov-title">
    <div class="panel">
      <h2 id="ov-title">Solved!</h2>
      <p id="ov-text"></p>
      <dl class="result">
        <dt>Time</dt><dd id="ov-time"></dd>
        <dt>Mistakes</dt><dd id="ov-mistakes"></dd>
        <dt>Puzzle</dt><dd id="ov-code" class="code"></dd>
        <dt>Best</dt><dd id="ov-best"></dd>
      </dl>
      <div class="row">
        <button id="ov-new" class="btn primary" type="button">New game</button>
        <button id="ov-share" class="btn" type="button">Share result</button>
        <button id="ov-close" class="btn" type="button">Close</button>
      </div>
    </div>
  </div>
  <div id="code-ov" class="overlay" role="dialog" aria-modal="true" aria-labelledby="code-title">
    <form id="code-form" class="panel" novalidate>
      <h2 id="code-title">Enter puzzle #</h2>
      <p>Type the code your friend sees, like <b class="code">${g.letter}5-01234</b>.</p>
      <label class="sr-only" for="code-input">Puzzle code</label>
      <input id="code-input" class="code-input" type="text" autocomplete="off" autocapitalize="characters"
        spellcheck="false" maxlength="12" placeholder="${g.letter}5-01234" aria-describedby="code-err">
      <p id="code-err" class="err" role="alert"></p>
      <div class="row">
        <button id="code-go" class="btn primary" type="submit">Play</button>
        <button id="code-cancel" class="btn" type="button">Cancel</button>
      </div>
    </form>
  </div>
  <p id="pause-live" class="sr-only" aria-live="polite"></p>
  <p id="status" class="toast" role="status" aria-live="polite"></p>
  <script src="../../js/stats.js"></script>
  <script src="../../js/fx.js"></script>
  <script src="../../js/latin.js"></script>
  <script src="${g.id}.js"></script>
  <script src="../../js/latin-ui.js"></script>
  <script src="${g.id}-ui.js"></script>
  <script src="../../js/app.js" data-root="../../"></script>
</body>
</html>
`;
}

for (const g of GAMES) fs.writeFileSync(path.join(ROOT, 'games', g.id, 'index.html'), page(g));
console.log('wrote', GAMES.map((g) => g.id).join(', '));
