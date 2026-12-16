# Mancala (Kalah)

- **Players:** 2 (6 pits each with 4 seeds + 1 store each)
- **Turn:** Pick a non-empty pit on your side and sow seeds counter-clockwise one per pit, including your own store (skipping opponent's store).
- **Extra Turn:** Landing the last seed in your own store grants another turn.
- **Capture:** Landing the last seed in an empty pit on your side captures that seed plus all seeds in the opposite pit into your store.
- **Win:** When one side's 6 pits are empty, the other player collects their remaining seeds; highest store count wins.

## Setup
- Supports 2–2 players on the authoritative `turn` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/mancala/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
