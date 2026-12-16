# Sudoku Race

## Overview
An invented 2–5 player simultaneous race variant of classic 9×9 Sudoku. Every player races to complete the exact same valid 9×9 Sudoku puzzle from identical starting givens.

## Setup
- Board: Standard 9×9 Sudoku grid divided into nine 3×3 boxes.
- Puzzle generation: Generated deterministically by applying valid Sudoku symmetries (digit permutation `1..9`, row swaps within bands, column swaps within stacks, band swaps, stack swaps, and optional transpose) to a canonical solved 9×9 grid, then removing `43` cells to leave `38` starting clues (`givens`). Every puzzle has a guaranteed valid solution.
- Players: 2–5 simultaneous competitors, each maintaining their own independent 9×9 board initialized with the `38` givens.

## Legal Moves
Any non-forfeited player may submit moves simultaneously at any time while the match is active:
- **`set_cell` (`{ row, col, value }`)**: Enters digit `1..9` into a non-given cell `(row, col)`.
  - Illegal if `row` or `col` is out of `0..8`, `value` is not an integer `1..9`, or `(row, col)` is a starting `given`.
- **`clear_cell` (`{ row, col }`)**: Clears a non-given cell back to empty (`0`).
  - Illegal on starting `given` cells or out-of-bounds coordinates.
- **`forfeit`**: Voluntarily ends the player's run (`forfeited = true`).

## Hidden Information
- The full `solution` is strictly hidden on the server while `!done`.
- Each player's exact board digits are hidden from opponents while `!done`; opponents see only `progressCounts` (filled cell counts and forfeit status).

## End Condition & Scoring
- **Immediate win**: The first player whose 9×9 board is completely filled (`81/81` cells) and satisfies all Sudoku constraints (`1..9` once per row, column, and 3×3 box) wins immediately (`done = true`, score `100`; other players score their count of correctly filled non-given cells).
- **All forfeited**: If every player forfeits before anyone completes a valid grid, the match ends (`done = true`) and the highest count of correctly filled non-given cells wins.
- **Turn timeout**: Unfinished players forfeit cleanly so timeouts always terminate the match.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.
