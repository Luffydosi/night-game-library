# Snakes and Ladders (`snakes-and-ladders`)

- **Players:** 2–5 (`native`)
- **Engine:** `turn`
- **Board:** Classic 10×10 numbered grid (1 to 100) in boustrophedon (zig-zag) order: row 1 (bottom) 1→10, row 2 20←11, ..., row 10 (top) 100←91.

## Setup
- All players start off-board at position `0`.
- Classic snakes and ladders mapping:
  - **Ladders (bottom → top):** `1→38`, `4→14`, `9→31`, `21→42`, `28→84`, `36→44`, `51→67`, `71→91`, `80→100`.
  - **Snakes (head → tail):** `16→6`, `47→26`, `49→11`, `56→53`, `62→19`, `64→60`, `87→24`, `93→73`, `95→75`, `98→78`.

## Turn & Moves
- On their turn, the active player sends `{ type: 'roll' }`.
- Server rolls a fair 6-sided die (`1–6`).
- Target square = `position + roll`.
  - **Exact bounce-back or stay:** If `target > 100`, the token does not move (stays at `position`) and the turn passes (unless rolled 6, see below).
  - If `target <= 100`, token moves to `target`, then immediately follows any ladder up or snake down to its destination.
- **Rolling a 6:** Grants a bonus roll (up to 3 consecutive 6s; on a 3rd consecutive 6, turn ends after resolving).

## End Condition & Scoring
- First player to land on square `100` wins immediately.
- Remaining players are ranked by their final square position descending.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/snakes-and-ladders/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
