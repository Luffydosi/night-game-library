# Connect Four

## Overview
Two players take turns dropping colored discs into a 7-column, 6-row vertical grid.

## Setup
- Board: 6 rows × 7 columns, initially empty.
- Players: 2 (`winner-stays` queue for 3–5 players in room). Player 1 is Red, Player 2 is Yellow.

## Turn Order & Legal Moves
- On your turn, choose a column `0..6` that is not full (top cell row `0` is empty).
- The disc falls to the lowest unoccupied row in that column.
- Illegal moves: choosing a column `< 0` or `> 6`, choosing a full column, or moving out of turn.

## End Condition & Scoring
- First player to form 4 consecutive discs horizontally, vertically, or diagonally wins (`score: 1` for winner, `0` for loser).
- If all 42 cells are filled with no 4-in-a-row, the game ends in a draw (`0.5` each).
