# Tambola (`tambola`)

- **Players:** 2–5 (`native`)
- **Engine:** `turn`

## Setup
- Classic 90-ball Tambola (Housie).
- Each player receives a valid 3×9 Tambola ticket:
  - 3 rows, 9 columns (col 0: 1–9, col 1: 10–19, ..., col 8: 80–90).
  - Each row has exactly 5 numbers and 4 blanks (15 numbers total per ticket).
  - Numbers in each column are sorted ascending top-to-bottom.
- Server shuffles the call bag `1..90`.

## Turn & Moves
- Active player (or host/caller in turn rotation) sends `{ type: 'call' }` to draw the next number from `1..90`.
- All players' tickets automatically mark the called number if present (or players can claim prizes).
- **Prizes (auto-awarded or claimed):**
  - **Early Five** (first to mark 5 numbers): 10 pts
  - **Top Line** (all 5 in row 0): 15 pts
  - **Middle Line** (all 5 in row 1): 15 pts
  - **Bottom Line** (all 5 in row 2): 15 pts
  - **Full House** (all 15 numbers): 30 pts

## End Condition & Scoring
- Game ends when **Full House** is achieved (or all 90 numbers are called).
- Players are ranked by total prize points, then marked count.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/tambola/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
