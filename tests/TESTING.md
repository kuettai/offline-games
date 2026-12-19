# Testing Pip Climb fast

Run from the repo root. These are the commands every build should use. They print little: failures and totals.

## Logic tests

```sh
node --test --test-concurrency=4 --test-reporter=./tests/short-reporter.mjs tests/*.test.js
```

- Prints each failing test (file, name, first error lines) and one line: `logic: 409 pass, 0 fail, 15 files, 146.4 s`.
- `--test-concurrency=4` runs 4 files at a time: 2m26s on a quiet machine; 3m05s against 6m07s one file at a time
  with other builds running (16 cores). 8 is no faster (2m42s): `logic-dice.test.js` alone takes about 2.5 min.
- The timing tests passed at 4 and 8 under load. If one fails, rerun that file alone before you trust it:
  `node --test --test-reporter=./tests/short-reporter.mjs tests/logic-words.test.js`.
- The built-in `--test-reporter=dot` is shorter still but prints no totals.

## Browser test (e2e-dice)

```sh
NODE_PATH=<dir>/node_modules E2E_CHROME=<chromium> E2E_PORTS=8780-8799 node tests/e2e-dice.js <outDir> [shotsDir]
```

- 3 shards by default (`--shards N`). Each shard is its own Node process, browser, server port (the `E2E_PORTS` range
  is split between the shards) and storage. Each section starts from its own setup, so any subset runs alone.
- Quiet by default: `FAIL [section] ...` lines, one line a shard, then the total:
  `e2e-dice: 810 pass, 0 fail, 3 shards, 1m37s` (one process: 4m19s, 812 lines). The exit code is 1 on any FAIL.
- `--verbose` prints every PASS line in section order, as the old single run did.
- `--only mage` (or `--only mage:320,offline`) reruns some sections. `--list` shows the sections and their tags.
- `--tags map,tree` runs the sections with those tags. `--changed` picks the tags from `git diff main`
  (`--changed=<base>` for another base): files (dice-meta.js: tree, pacts; map-art.js: map; sw.js: offline ...) and
  words on the changed lines of dice.js, dice-ui.js, dice.css and index.html. Add `--list` to see what it picks.
- Use `--only`, `--tags` or `--changed` while you work. Run the full test (no filter) once before landing a release.
- A new section: add it to `SECTIONS` (id, tags, about how many seconds) and wrap it in `sec('id', async (SEC_W) => { ... })`.
  A section opens its own context, or calls `await main(setup)` for the shared 390 px page. A 390 + 320 loop is
  `for (const W of SEC_W)`, with `w: 1` in `SECTIONS`, so each width can run in its own shard.

## Bot sims

```sh
node tools/dice-sim.js 500 0,3,5 S,AS,MO,GT        # one compact table, a row for each weapon and level
node tools/dice-sim.js 500 3 SN                    # one row: the JSON as before
node tools/dice-wsim.js weapons 200 0,3 --jobs 6 > out.jsonl
node tools/dice-msim.js 200 0,3,5 --jobs 6 > out.jsonl
node tools/dice-journey.js 2 200 --jobs 2           # v1.85.0 pacing: a regular player, runs to buy the trees
```

- The codes of each row are split over `--jobs N` worker threads (default 6; `--jobs 1` runs in one thread). The
  numbers are the same as one thread for the same codes (`tests/logic-dicepar.test.js`).
- Other builds share the machine: keep `--jobs` at 6 or less, and use 200 codes while tuning.

## Ports (v1.132.3)

Every e2e server binds 127.0.0.1 only. Suites without a port range use `tests/e2e-port.js`: `freePortSync()` takes `E2E_PORT` if it is free, else a port the system picks (never 8765 or 8000), so parallel sessions do not collide. Suites with `pickPort()` check each port in their `E2E_PORTS` range before they bind.
