// The ONE service worker for the whole app.
// Bump CACHE_VERSION whenever any file changes, so users get the new files.
// Semver v<MAJOR>.<MINOR>.<BUG_FIX>: see README "Ship an update" and CHANGELOG.md.
// It is only ever compared as a whole string (cache name), never as a number.
// A new worker installs and WAITS; pages show a "New version ready" banner and
// the user's tap sends SKIP_WAITING (see js/app.js). No switch mid-game.
const CACHE_VERSION = 'v1.135.0';
const CACHE_PREFIX = 'offline-games-';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

// Every file the app needs. Paths are relative to this file, so the app
// works from a subfolder host (for example GitHub Pages /<repo>/).
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/common.css',
  './css/facetoface.css',
  './js/app.js',
  './js/stats.js',
  './js/fx.js',
  './js/facetoface.js',
  './js/theme.js',
  './js/menu.js',
  './whatsnew/',
  './whatsnew/index.html',
  './whatsnew/whatsnew.js',
  './credits.html',
  './js/changelog.js',
  './js/changelog-old.js',
  './js/whatsnew-card.js',
  './stats/',
  './stats/index.html',
  './stats/stats.css',
  './stats/stats-page.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './games/sudoku/',
  './games/sudoku/index.html',
  './games/sudoku/sudoku.css',
  './games/sudoku/sudoku.js',
  './games/sudoku/sudoku-ui.js',
  './games/sudoku/lists/hard.js',
  './games/sudoku/lists/expert.js',
  './games/sudoku/lists/master.js',
  './games/sudoku/lists/extreme.js',
  './games/2048/',
  './games/2048/index.html',
  './games/2048/2048.css',
  './games/2048/game2048.js',
  './games/2048/2048-ui.js',
  './games/word/',
  './games/word/index.html',
  './games/word/word.css',
  './games/word/words.js',
  './games/word/word.js',
  './games/word/word-ui.js',
  './games/snake/',
  './games/snake/index.html',
  './games/snake/snake.css',
  './games/snake/snake.js',
  './games/snake/snake-ui.js',
  './games/tackwheel/',
  './games/tackwheel/index.html',
  './games/tackwheel/tackwheel.css',
  './games/tackwheel/tackwheel.js',
  './games/tackwheel/tackwheel-ui.js',
  './games/rollbrick/',
  './games/rollbrick/index.html',
  './games/rollbrick/rollbrick.css',
  './games/rollbrick/rollbrick-levels.js',
  './games/rollbrick/rollbrick.js',
  './games/rollbrick/rollbrick-ui.js',
  './games/chess/',
  './games/chess/index.html',
  './games/chess/chess.css',
  './games/chess/chess.js',
  './games/chess/chess-ui.js',
  './games/chess/chess-worker.js',
  './games/xiangqi/',
  './games/xiangqi/index.html',
  './games/xiangqi/xiangqi.css',
  './games/xiangqi/xiangqi.js',
  './games/xiangqi/xiangqi-ui.js',
  './games/xiangqi/xiangqi-worker.js',
  './games/animalchess/',
  './games/animalchess/index.html',
  './games/animalchess/animalchess.css',
  './games/animalchess/animalchess.js',
  './games/animalchess/animalchess-draw.js',
  './games/animalchess/animalchess-ui.js',
  './games/animalchess/animalchess-worker.js',
  './games/stacktac/',
  './games/stacktac/index.html',
  './games/stacktac/stacktac.css',
  './games/stacktac/stacktac.js',
  './games/stacktac/stacktac-ui.js',
  './games/fivemoves/',
  './games/fivemoves/index.html',
  './games/fivemoves/fivemoves.css',
  './games/fivemoves/fivemoves.js',
  './games/fivemoves/fivemoves-ui.js',
  './games/seabattle/',
  './games/seabattle/index.html',
  './games/seabattle/seabattle.css',
  './games/seabattle/seabattle.js',
  './games/seabattle/seabattle-ui.js',
  './games/seabattle/sketch.js',
  './js/vendor/rough.min.js',
  './games/spotdiff/',
  './games/spotdiff/index.html',
  './games/spotdiff/spotdiff.css',
  './games/spotdiff/spotdiff.js',
  './games/spotdiff/spotdiff-art.js',
  './games/spotdiff/spotdiff-ui.js',
  './games/kingdoms/',
  './games/kingdoms/index.html',
  './games/kingdoms/kingdoms.css',
  './games/kingdoms/kingdoms.js',
  './games/kingdoms/art.js',
  './games/kingdoms/kingdoms-ui.js',
  './games/mancala/',
  './games/mancala/index.html',
  './games/mancala/mancala.css',
  './games/mancala/mancala.js',
  './games/mancala/mancala-ui.js',
  './js/run.js',
  './games/dice/',
  './games/dice/index.html',
  './games/dice/dice.css',
  './games/dice/dice.js',
  './games/dice/dice-meta.js',
  './games/dice/dice-lib.js',
  './games/dice/art.js',
  './games/dice/map-art.js',
  './games/dice/dice-stats.js',
  './games/dice/dice-ui.js',
  './games/dice/dice-fx.js',
  './games/carpark/',
  './games/carpark/index.html',
  './games/carpark/carpark.css',
  './games/carpark/levels.js',
  './games/carpark/carpark.js',
  './games/carpark/carpark-ui.js',
  './games/pipfarm/',
  './games/pipfarm/index.html',
  './games/pipfarm/pipfarm.css',
  './games/pipfarm/pipfarm.js',
  './games/pipfarm/pipfarm-ui.js',
  './games/fence/',
  './games/fence/index.html',
  './games/fence/fence.css',
  './games/fence/fence.js',
  './games/fence/fence-ui.js',
  './games/bugpath/',
  './games/bugpath/index.html',
  './games/bugpath/bugpath.css',
  './games/bugpath/data/towers.js',
  './games/bugpath/data/effects.js',
  './games/bugpath/data/bugs.js',
  './games/bugpath/data/worlds.js',
  './games/bugpath/data/tree.js',
  './games/bugpath/bugpath.js',
  './games/bugpath/save.js',
  './games/bugpath/data/words.js',
  './games/bugpath/ui/icons.js',
  './games/bugpath/ui/place.js',
  './games/bugpath/ui/state.js',
  './games/bugpath/ui/fx.js',
  './games/bugpath/ui/board.js',
  './games/bugpath/ui/screens.js',
  './games/bugpath/ui/home.js',
  './games/bugpath/ui/main.js',
  './games/bugpath/ui/library.js',
  './games/tile/',
  './games/tile/index.html',
  './games/tile/tile.css',
  './games/tile/tile.js',
  './games/tile/tile-ui.js',
  './games/suitsort/',
  './games/suitsort/index.html',
  './games/suitsort/suitsort.css',
  './games/suitsort/suitsort.js',
  './games/suitsort/suitsort-ui.js',
  './games/eights/',
  './games/eights/index.html',
  './games/eights/eights.css',
  './games/eights/eights.js',
  './games/eights/eights-ui.js',
  './games/golf/',
  './games/golf/index.html',
  './games/golf/golf.css',
  './games/golf/golf.js',
  './games/golf/golf-ui.js',
  './games/spider/',
  './games/spider/index.html',
  './games/spider/spider.css',
  './games/spider/spider.js',
  './games/spider/spider-ui.js',
  './games/klondike/',
  './games/klondike/index.html',
  './games/klondike/klondike.css',
  './games/klondike/klondike.js',
  './games/klondike/klondike-ui.js',
  './games/gin/',
  './games/gin/index.html',
  './games/gin/gin.css',
  './games/gin/gin.js',
  './games/gin/gin-ui.js',
  './games/gin/gin-worker.js',
  './games/pipdefenders/',
  './games/pipdefenders/index.html',
  './games/pipdefenders/pipdefenders.css',
  './games/pipdefenders/data/cards.js',
  './games/pipdefenders/pipdefenders.js',
  './games/pipdefenders/art.js',
  './games/pipdefenders/ui.js',
  './games/target/',
  './games/target/index.html',
  './games/target/target.css',
  './games/target/target.js',
  './games/target/target-ui.js',
  './games/barmodels/',
  './games/barmodels/index.html',
  './games/barmodels/barmodels.css',
  './games/barmodels/barmodels.js',
  './games/barmodels/barmodels-ui.js',
  './games/anglehunt/',
  './games/anglehunt/index.html',
  './games/anglehunt/anglehunt.css',
  './games/anglehunt/anglehunt.js',
  './games/anglehunt/anglehunt-ui.js',
  './games/shapearea/',
  './games/shapearea/index.html',
  './games/shapearea/shapearea.css',
  './games/shapearea/shapearea.js',
  './games/shapearea/shapearea-ui.js',
  './games/fractions/',
  './games/fractions/index.html',
  './games/fractions/fractions.css',
  './games/fractions/fractions.js',
  './games/fractions/fractions-ui.js',
  './games/letters/',
  './games/letters/index.html',
  './games/letters/letters.css',
  './games/letters/letters.js',
  './games/letters/letters-ui.js',
  './games/hidden/',
  './games/hidden/index.html',
  './games/hidden/hidden.css',
  './games/hidden/hidden.js',
  './games/hidden/hidden-ui.js',
  './css/latin.css',
  './js/latin.js',
  './js/latin-ui.js',
  './games/calcudoku/',
  './games/calcudoku/index.html',
  './games/calcudoku/calcudoku.js',
  './games/calcudoku/calcudoku-ui.js',
  './games/futoshiki/',
  './games/futoshiki/index.html',
  './games/futoshiki/futoshiki.js',
  './games/futoshiki/futoshiki-ui.js',
  './games/skyscrapers/',
  './games/skyscrapers/index.html',
  './games/skyscrapers/skyscrapers.js',
  './games/skyscrapers/skyscrapers-ui.js',
  './games/tiptoe/',
  './games/tiptoe/index.html',
  './games/tiptoe/tiptoe.css',
  './games/tiptoe/tiptoe.js',
  './games/tiptoe/tiptoe-ui.js',
  './games/nonogram/',
  './games/nonogram/index.html',
  './games/nonogram/nonogram.css',
  './games/nonogram/nonogram.js',
  './games/nonogram/pictures.js',
  './games/nonogram/nonogram-ui.js',
  './games/dotlanes/',
  './games/dotlanes/index.html',
  './games/dotlanes/dotlanes.css',
  './games/dotlanes/dotlanes-levels.js',
  './games/dotlanes/dotlanes.js',
  './games/dotlanes/dotlanes-ui.js',
  './css/wordgames.css',
  './js/words/words-data.js',
  './js/words/dict.js',
  './js/words/kit.js',
  './games/hive/',
  './games/hive/index.html',
  './games/hive/hive.css',
  './games/hive/common.js',
  './games/hive/hive.js',
  './games/hive/hive-ui.js',
  './games/codewords/',
  './games/codewords/index.html',
  './games/codewords/codewords.css',
  './games/codewords/lists.js',
  './games/codewords/clues.js',
  './games/codewords/codewords.js',
  './games/codewords/codewords-ui.js',
  './games/wordhunt/',
  './games/wordhunt/index.html',
  './games/wordhunt/wordhunt.css',
  './games/wordhunt/wordhunt.js',
  './games/wordhunt/wordhunt-ui.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' }))))
  );
});

// SKIP_WAITING: the page asks for this only when the user taps "Reload" on the banner.
// GET_VERSION: the menu footer shows which version is really cached.
self.addEventListener('message', (event) => {
  const type = event.data && event.data.type;
  if (type === 'SKIP_WAITING') self.skipWaiting();
  if (type === 'GET_VERSION' && event.ports[0]) event.ports[0].postMessage({ version: CACHE_VERSION });
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(handle(req, url));
});

async function handle(req, url) {
  const cache = await caches.open(CACHE_NAME);
  // Cache-first. ignoreSearch so "?x=1" still hits the precached page.
  const cached = await cache.match(req, { ignoreSearch: true });
  if (cached) return cached;

  try {
    const res = await fetch(req);
    if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
    return res;
  } catch (err) {
    if (req.mode === 'navigate') {
      // Offline navigation fallback: try "<dir>/index.html", then the menu.
      const dirIndex = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname + '/';
      const fallback = await cache.match(dirIndex, { ignoreSearch: true });
      if (fallback) return fallback;
      // Send the page to the menu's own address, so its relative scripts (which draw the menu) load.
      if (await cache.match('./')) return Response.redirect(new URL('./', self.registration.scope).href, 302);
    }
    throw err;
  }
}
