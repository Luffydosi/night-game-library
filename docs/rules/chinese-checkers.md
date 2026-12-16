# Chinese Checkers

- **Players:** 2–5
- **Board:** 121-hole 6-pointed star. Each player starts with 10 pegs in one corner triangle and aims to move all 10 into the opposite corner triangle.
- **Turn:** Move one peg either 1 step to an adjacent empty hole, or by a chain of 1 or more hops over single adjacent pegs (own or opponent's) into empty holes.
- **Win:** First player to occupy all 10 holes of their target corner triangle wins.

## Setup
- Supports 2–5 players on the authoritative `turn` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/chinese-checkers/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
