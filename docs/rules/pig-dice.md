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
