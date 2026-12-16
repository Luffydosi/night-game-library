# Tic-Tac-Toe

## Overview
Classic 3×3 grid game for 2 players.

## Setup
- Board: 3×3 grid (`0..8`), initially empty.
- Players: 2 (`winner-stays` queue for 3–5 players). Player 1 is `X`, Player 2 is `O`.

## Turn Order & Legal Moves
- Players alternate placing their mark in any empty cell `0..8`.
- Illegal moves: occupied cell, out-of-bounds cell, or moving out of turn.

## End Condition & Scoring
- First player to get 3 in a row (horizontal, vertical, or diagonal) wins.
- If all 9 cells are filled with no winner, the game is a draw.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
