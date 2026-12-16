# ★ Blind Architect

## Setup
- Co-op game for 2–5 players (`describer` + `builder`(s)).
- Grid & difficulty settings from `ARCHITECT_LEVELS`: `easy` (4×4, 5 shapes, 180s), `normal` (5×5, 8 shapes, 150s), `hard` (6×6, 12 shapes, 120s).
- Server places `shapeCount` `(shape, color)` blueprint cells (`circle`, `square`, `triangle`, `diamond`, `star`; `red`, `blue`, `gold`, `green`, `purple`) onto `targetGrid`; `builtGrid` starts empty (`packages/games/src/blind-architect/rules.ts`).

## Turn Structure
1. **Building:** Describer views `targetGrid` privately and describes coordinates (`set_cell`, `clear_cell`) while Builders construct `builtGrid`. Note: only Builders (`!describer`) modify `builtGrid`, or when done tap `finish_round`.
2. **Reveal:** Server reveals `diffGrid` (`match`, `wrong`, `extra`, `missing`, `empty`), computes `roundScore` vs threshold, and updates `roundHistory`.
3. **Next Round:** Advances describer rotation until `maxRounds` completes.

## Legal & Illegal Moves
- Out-of-bounds `(row, col)` or invalid shape/color tokens or non-builder edits outside `building` phase are rejected.
- `targetGrid` is redacted (`null`) from non-describers during `building`!

## Scoring
- Exact cell matches gain points minus extra/wrong penalties; achieving `totalScore >= roundWinThreshold` awards `coopWin = true`.

## End Condition
- Completes when final round transitions to `phase = 'finished'` (`done = true`).

## Tie-Breakers
- Pure cooperative victory (`winnerIds = players` on `coopWin`, else `[]` in `buildScoreResult`).

## Player Counts & Adaptation
- 2–5 co-op native; describer rotates across rounds.

## Disconnects, Timeouts & Edge Cases
- `onTimeout` finalizes `building` via diff scoring or advances `reveal`.
- Reconnecting restores exact `targetGrid` for Describer and `builtGrid` for Builders without leak. `match_abort` exits cleanly.
