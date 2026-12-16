# Quoridor

- **Players**: 2 or 4
- **Board**: 9×9 grid. Each player starts with 10 walls (2p) or 5 walls (4p).
- **Turn**: Either move your pawn 1 step orthogonally (jumping over an adjacent pawn, or diagonally if blocked behind), or place a 2-cell wall between squares.
- **Wall rule**: Walls cannot overlap, cross, or completely block any player's path to their goal edge.
- **Win**: First player to reach any square on their opposite goal edge wins.

## Setup
- Supports 2–4 players on the authoritative `turn` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/quoridor/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
