# 2048

Swipe or arrow keys, best score, undo once.

Folder `games/2048/`, menu group **Quick play**. Back to the [main README](../../README.md).

## Notes

Effects (`js/fx.js`, see the main README): merged tile: glow (the pop was already there). First 512, 1024, 2048 tile in a game: "512!" banner + flecks (2048 also confetti). Passing the best you started with: Best flashes once.

Older builds kept the best score in `og.2048.best`. The game still writes it, and Stats merges it in on every read (best of both).

## Files

```
games/2048/             index.html, 2048.css, game2048.js (logic), 2048-ui.js
```

## Tests

Run from the repo root.

```sh
NODE_PATH=/path/to/node_modules node tests/e2e.js /tmp/e2e-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```
