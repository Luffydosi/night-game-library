# Connect Four-Way

## Overview
An invented 3–4 player variant of Connect Four played on a larger 9-column, 7-row vertical grid.

## Setup
- Board: 7 rows × 9 columns, initially empty.
- Players: 3–4 (`winner-stays` queue for 5 players in room). Each player has a distinct disc color.

## Turn Order & Legal Moves
- Players take turns in seat order dropping one disc into any non-full column `0..8`.
- Disc falls to the lowest unoccupied row in that column.
- Illegal moves: out-of-bounds column, full column, or moving out of turn.

## End Condition & Scoring
- First player to connect 4 consecutive discs horizontally, vertically, or diagonally wins immediately.
- If all 63 cells are filled with no winner, the game ends in a draw.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** Stalled matches can be paused or cleanly exited via `match_abort`. `match_abort` lets seated players leave/end cleanly.
