# Exploding Kittens

- **Slug:** `exploding-kittens`
- **Engine:** `cards`
- **Players:** 2–5 (native)
- **Section:** 15

## Official Rules
1. Deal every player **7 action/cat cards + 1 Defuse** (`8` cards starting hand; `sanitizeHandsForViewer` hides all opponents' hands).
2. Insert **`(players − 1)` Exploding Kittens** (plus remaining Defuses) into the shared Draw Pile.
3. On your turn, play any number of cards before drawing 1 card from the Draw Pile to end your turn:
   - `Skip` (end turn without drawing), `Attack` (end turn & add 2 forced turns to next player), `Shuffle` (reshuffle Draw Pile), `See the Future` (secretly peek top 3 cards visible only to you), `Favor` (target gives 1 card), `Cat Pairs / Triples` (steal random / requested card), and `Nope` (interrupt window cancelling last action).
4. **Exploding Kitten:** If you hold a `Defuse`, discard it and **secretly reinsert** the Kitten at any depth in the Draw Pile (`view()` hides chosen depth from opponents). Without a `Defuse`, you explode and are eliminated. Last survivor wins.

## Setup
- Supports 2–5 players on the authoritative `cards` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/exploding-kittens/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
