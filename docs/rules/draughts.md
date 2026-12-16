# Draughts (Checkers)

- **Players:** 2 (12 pieces each on dark squares of an 8×8 board)
- **Movement:** Men move diagonally forward 1 square; kings move diagonally forward or backward 1 square.
- **Captures:** Diagonal jumps over an adjacent opponent piece to an empty square beyond. Captures are mandatory when available; multi-jump chains are supported.
- **Promotion:** Reaching the far back rank crowns a man as a king.
- **Win:** Capture all opponent pieces or leave the opponent with no legal moves.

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
