# Gomoku

- **Players**: 2
- **Board**: 15×15 intersection grid.
- **Turn**: Players alternate placing one stone (Black first, White second) on any empty intersection.
- **Win**: First player to form an unbroken line of 5 or more stones horizontally, vertically, or diagonally wins.
- **Draw**: If all 225 intersections are filled with no 5-in-a-row, the game is a draw.

## Setup
- Supports 2–2 players on the authoritative `turn` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/gomoku/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
