# Triple Tac

## Overview
An invented 3–5 player Tic-Tac-Toe variant on a 5×5 grid.

## Setup
- Board: 5×5 grid (`0..24`), initially empty.
- Players: 3–5. Each player has a distinct symbol (`X`, `O`, `△`, `□`, `◇`).

## Turn Order & Legal Moves
- Players take turns in seat order placing their symbol on any empty cell `0..24`.
- Illegal moves: occupied cell, out-of-bounds cell, or moving out of turn.

## End Condition & Scoring
- First player to get 3 in a row (horizontal, vertical, or diagonal) wins.
- If all 25 cells are filled with no winner, the game is a draw.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** Stalled matches can be paused or cleanly exited via `match_abort`. `match_abort` lets seated players leave/end cleanly.
