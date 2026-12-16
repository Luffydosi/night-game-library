# Blokus

- **Players**: 2–4
- **Board**: 20×20 grid. Each player has 21 polyomino pieces (1–5 squares).
- **Turn**: Place one remaining piece on the board or pass.
  - First piece must cover the player's assigned corner.
  - Subsequent pieces must touch at least one own piece diagonally at a corner and never share an edge with an own piece.
- **End & Scoring**: Game ends when all players pass. Highest total squares placed (fewest remaining) wins.

## Setup
- Supports 2–4 players on the authoritative `turn` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/blokus/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
