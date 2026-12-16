# Pig Dice (`pig-dice`)

- **Players:** 2–5 (`native`)
- **Engine:** `turn`

## Setup
- Each player starts with `score = 0`.
- Target score: `100` points.

## Turn & Moves
- On their turn, the active player has `turnTotal = 0`.
- Player may `{ type: 'roll' }`:
  - Die rolls `1–6`.
  - If `1`: `turnTotal` is lost (`0`), turn immediately passes to the next player.
  - If `2–6`: `turnTotal += roll`, player continues their turn.
- Player may `{ type: 'hold' }` (if `turnTotal > 0` or anytime):
  - `score += turnTotal`, `turnTotal = 0`, turn passes to next player.

## End Condition & Scoring
- If a player's `score >= 100` after holding (or if `score + turnTotal >= 100`? Classic Pig: on `hold`, `score >= 100` wins immediately).
- Players are ranked by `score` descending.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/pig-dice/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
