# Pip Flip

A push-your-luck card game for 2-4 players on one phone. Each seat is a person or a Pip bot (Easy, Medium, Hard).
Each go you Flip one card or Stay. A number you already have is a Bust: 0 this round. Seven different numbers is a
Seven row: +15, and the round ends for everyone.

Folder `games/pipflip/`, menu group **Card games**. Back to the [main README](../../README.md).
Design, mockups and the deck sim: `offline-apps-design/flip-game/`. Our own name, deck, action cards, rules text and
card art (`pf-cards.js`).

## The deck (62 cards)

| Number | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | All |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Copies | 2 | 1 | 1 | 2 | 2 | 3 | 3 | 4 | 4 | 5 | 5 | 6 | 6 | 44 |

| Card | Copies | What it does |
|---|---|---|
| Spare | 3 | Keep it. Your next bust is saved: the second card and the Spare go away. A second Spare goes to a player still in who has none (you pick; one choice is made for you), or is thrown away |
| Gust | 3 | Pick a player still in (you too). They flip **3** cards now, one by one. A bust stops it |
| Nap | 3 | Pick a player still in (you too). They stay now and keep their points |
| Peek | 3 | See the next card: Take it (as if flipped) or Bury it (to the bottom). Your go ends either way |
| +2 .. +6 | 1 each | Bonus: add the points. Never a duplicate, never a bust, not part of a Seven row |
| ×2 | 1 | Bonus: doubles your numbers (not the + cards). Never a duplicate, never a bust, not part of a Seven row |

## Thorny mode (v1.216.0)

New game: **Cards: Classic | Thorny** (`opts.mean`, saved as `mean` in `og.pipflip.settings`; default Classic, which is
unchanged). Ideas from Flip 7: With a Vengeance, our own names, words and art: `offline-apps-design/pipflip-vengeance/`
(RESEARCH.md, DESIGN.md, mock, sim). Thorny adds 11 cards (73 in all) and one rule: **a Stay is not safe** from the new
cards (a bust row is). Gust and Nap still only hit players still in.

| Card | Copies | What it does |
|---|---|---|
| Pinch | 2 | Pick a player not bust, not you. You take their biggest number you can hold (never a bust, never a Sweep 7) |
| Knock | 2 | Pick a player not bust, not you, with a number. Their biggest number goes to the discard pile |
| Nudge | 2 | Pick a player not bust (you too). They flip 1 card, then stay (a Gust of 1: actions in it wait) |
| Thorn −2, −4, −6, −8 | 1 each | Give it to a player not bust, not you (you keep it only when no one else can). Takes points off |
| Half | 1 | Give it like a Thorn. Halves the numbers, round down |
| Sweep 7 (`'s7'`) | one of the 7s | When it lands: your other numbers and bonus cards go to the discard pile. Never busts as it lands |
| Twin 12 (`'c12'`) | one of the 12s | You may hold two 12s (both count for a Seven row). A third busts |

Points: numbers, ×2, Half, + cards, Thorns, never below 0, then Seven row +15. Bots: Easy picks a random row; Medium
the leader (Pinch: the biggest take, Nudge: the most numbers); Hard weighs points, a near Seven row and the risk. Ties
go to a random row. Words: `pf-thorny.js`; art: `pf-cards.js`.

Sim (`offline-apps-design/pipflip-vengeance/sim.js`, 1000 games, seats turned): seat win % stays even (3 Hard 32/37/32,
4 Hard 25/24/25/26, 3 Medium 34/34/32); rounds to 150 go up by about 1; Hard beats Easy 99%, Medium 69%.

## Rules (`pipflip.js`, no DOM)

| Part | Rule |
|---|---|
| Start of a round | Each player still in gets one card, face up, in turn order (the next player starts each round). Actions work at once |
| Your go | Flip one card, or Stay. Stayed and bust players are skipped. One card per go, round the table |
| Action card | Works at once, then your go ends. Alone in: Gust and Nap hit you |
| In a Gust | A Gust, Nap or Peek flipped in a Gust waits until the 3 flips are done, then works for the one who flipped it |
| Round ends | Nobody still in, or a Seven row (7 different numbers, 0 counts) |
| Points | Numbers, ×2 doubles them, + cards add, Seven row +15. Bust: 0. Stayed and still-in players both score |
| Deck | Not shuffled between rounds. When it runs out, the discard pile is shuffled into a new deck |
| Win | Target 100, 150 (default) or 200: at the end of a round where someone has it, the top total wins; a tie plays one more round |

The state is plain JSON (saved whole in `og.pipflip.v1`, mulberry32 random state inside). `E.count` checks all 62 cards
are somewhere (deck, discard, rows, a Spare waiting to be given). Moves: `step` (an opening card or a Gust flip),
`flip`, `stay`, `pick`, `take`, `bury`, `nextRound`.

## Bots (`botMove`)

| Level | Flip or Stay | Picks |
|---|---|---|
| Easy | Stays at 15+ points, or at random 1 time in 4 | Random |
| Medium | Stays at a 30% bust chance or 25+ points (a Spare: no bust worry) | Gust on the player with the most numbers, Nap on the leader, a Spare to the one furthest behind |
| Hard | Exact cards left in the deck: flips when the expected gain beats the risk, with a margin from the game standing; stays when that wins the game; pushes for the Seven row at 5-6 numbers | Gust on the player with most to lose over 3 flips; Nap on itself when its own flip is risky, else on a low-points threat; Peek buries a bust |

One step every 0.7 s (0.25 s with reduced motion). Seeded 2-player games to 150 (400 each, seats swapped):
Hard beats Easy 96%, Hard beats Medium 68%, Medium beats Easy 94%.
Gust bust chance over its 3 flips, fresh deck: 24% at 1 number, 47% at 3, 66% at 5, 73% at 6.

## Screen

- Top: Exit (Back on How to play), Pip Flip, How to play. A line: Round N · to 150.
- A row per player: colour **and** shape (Fox ● orange, Owl ■ blue, Bun ▲ green, Mole ◆ purple), name, bot tag, state
  (Flipping / Stayed / Bust / Seven row), round points, total; number cards, then the bonus cards and Spare.
- The line (`aria-live`), the bust chip ("Bust 23%", on by default, a switch in New game), the deck, Flip and Stay
  (52 px, kept on screen at the bottom). Peek: Take / Bury. Gust, Nap, Spare: the rows to pick get a dashed border and
  "Tap to pick" (Tab + Enter, or keys 1-4).
- No cover between goes: all cards are face up. A 0.6 s name strip ("Owl's go") in the player's colour.
- Round box: totals sorted with a bar to the target, "Next round: Owl starts". Game end: the winner, New game.
- A turned phone: rows 2 x 2, the line and buttons in a right column. Light and dark (common.css). Doodles in the free space.
- **Table view** (v1.183.0, 2 players only; View: Same side / Table in New game, or the Table view button in a 2-player
  game; saved as `view` in `og.pipflip.settings`, default Same side). The phone lies flat between the players. The far
  half (`#t-far`: Owl's hand, the line, Flip / Stay / Take / Bury / Next round / Scores) is turned 180 deg; the near half
  is Fox's. Only the half whose seat acts has its buttons on (the other is dimmed), with a "Your go" tag and a border in
  the seat's colour; the bust chip and the Peek card sit on that half. The middle band: the deck, and "Round 1 · to 150 ·
  52 cards left" once upright and once turned. No name strip. The far line is an `aria-hidden` copy of the live line.
  Round box: its buttons face Fox; a turned, `aria-hidden` copy of its title, text and score table sits above it (side
  by side on a turned phone). A card for the far hand flies turned. 3-4 players always draw Same side.

## Motion

Only with motion allowed and the app's Effects switch on: a flip leaves the deck in an arc, turns over, lands with a
small overshoot (0.9 s); a bust shakes the row 3 px, the second card wobbles with a red ring and a "Bust!" banner;
a Seven row bounces in a wave with gold flecks, a glow, a banner and the points count up. Otherwise each step lands
at once and the line says it.

## Keys

F flips, S stays, T takes, B buries, 1-4 picks a player. Esc closes a box, or leaves How to play.

## Stats and save

`og.pipflip.v1` (the game), `og.pipflip.settings` (the New game box). Stats `pipflip`: a finished game with a person in
it; vs bots a win is a person winning (level: the hardest bot), all-person games count as table games; Seven rows.

## Tests

`tests/logic-pipflip-thorny.test.js` (Thorny deck, Pinch, Knock, Nudge, Thorns and Half, Sweep 7, Twin 12, Gust never
hits a stayed row, bots legal); `tests/logic-pipflip.test.js` (deck, deal, bust, Spare, Gust incl. nested actions, Nap, Peek, scoring, Seven row, win
and tie, reshuffle, bust chance, save check, bots legal and Hard over Easy); `tests/e2e-pipflip.js` (2/3/4 players at
390 x 844, 320 x 568, 844 x 390, light and dark, a round, bust, Spare, Gust by tap and keys, Nap, Peek, Seven row,
motion on / reduced / Effects off, resume, Continue, bots, stats, New game, How to play, 0 outside requests; Table view
at 390 x 844, 320 x 568, 844 x 390 in light and dark: the far half turned, both button sets, only the acting half on,
F key for the far seat, no text cut off, the round box copy, Next round from either half, switch off and on mid-game,
kept after reload, 2 players only, a turned card flight; Thorny at 390 x 844 and 320 x 568 in light and dark: the Cards
switch, 73 cards, Pinch by tap, Knock by key, Nudge on a stayed row, Gust skips a stayed row, a Thorn, Sweep 7, Twin 12,
reload, How to play, Thorny bots, back to Classic).
