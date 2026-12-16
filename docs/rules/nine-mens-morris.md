# Nine Men's Morris

- **Players**: 2
- **Board**: 24-point concentric-squares grid with 16 mills (lines of 3).
- **Phases**:
  1. **Placing**: Players alternate placing 9 pieces each on empty points.
  2. **Moving**: Players alternate sliding one piece to an adjacent empty point.
  3. **Flying**: A player reduced to 3 pieces may move any piece to any empty point.
- **Mills**: Forming a line of 3 own pieces lets the player remove one opponent piece (cannot remove a piece in an opponent's mill unless all opponent pieces are in mills).
- **Win**: Opponent is reduced to fewer than 3 pieces or has no legal moves.

## Setup
- Supports 2–2 players on the authoritative `turn` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
