# Othello (Reversi)

- **Players:** 2 (Black and White on an 8×8 board, starting with 4 center discs)
- **Turn:** Place a disc on an empty square that flanks one or more contiguous opponent discs in any of the 8 directions, flipping them to your color.
- **Pass:** If a player has no legal flanking move, their turn passes automatically.
- **Win:** Game ends when neither player can move or the board is full; most discs wins.

## Setup
- Supports 2–2 players on the authoritative `turn` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
