# Snake

Swipe or keys, three speeds, walls or wrap, pause.

Folder `games/snake/`, menu group **Quick play**. Back to the [main README](../../README.md).

## How to play and rules

A 17 x 17 board on a canvas. Steer with a swipe (it turns as soon as the
finger has moved 18 px), the arrow keys, WASD or the on-screen pad; two quick turns are queued.
The on-screen pad under the board (`js/pad.js`, v1.313.0): X-Pad (tap a triangle) or 2x2 (four squares), Off on a mouse screen; one setting for the whole app (`og.pad.v1`).
**Speed**: Slow (150 ms a step), Normal (100 ms), Fast (65 ms). **Speeds up**:
each apple makes it 3% faster, down to half the step time. **Edges**: walls end
the game, or wrap around. Settings are saved (`og.snake.settings`); changing
one starts a new game.

The loop is `requestAnimationFrame` with a fixed step: time adds up and the
snake moves once per step time, so the speed is the same at 60 or 120 Hz.
**Pause**: the button, **P** or **Esc**; it also pauses by itself when the page
is hidden or loses focus. A paused game is saved (`og.snake.v1`) and comes back
paused. Stats: played, best score per speed, apples eaten in total.

## Files

```
games/snake/            index.html, snake.css, snake.js (logic), snake-ui.js (canvas, loop, input)
```

## Tests

Run from the repo root.

```sh
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```
