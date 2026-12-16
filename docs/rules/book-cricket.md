# Book Cricket (`book-cricket`)

- **Players:** 2–5 (`native`)
- **Engine:** `turn`

## Setup
- Each player bats 1 innings of up to 2 wickets (or 10 overs / 60 balls max, whichever comes first).
- Batting order is player index `0..N-1`.

## Turn & Moves
- Active batter sends `{ type: 'bat' }`.
- Server opens a random even-numbered page (`2, 4, 6, ..., 200`) and takes `lastDigit = page % 10`:
  - `2, 4, 6`: runs scored (`2`, `4`, or `6`).
  - `8`: `1` run scored (or `0`? Classic Book Cricket: `8` = 1 run, `0` = OUT!).
  - `0`: **OUT!** (wickets lost +1).
- When a batter loses 2 wickets (or faces 60 balls), their innings ends and the next player bats.

## End Condition & Scoring
- Game ends when all players have completed their innings.
- Highest total runs wins (tie-break: fewer wickets lost, then fewer balls faced).

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/book-cricket/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
