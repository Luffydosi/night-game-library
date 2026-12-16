# Minesweeper Race

## Overview
An invented 2–5 player simultaneous race variant of classic Minesweeper. Every player solves an identical 9×9 minefield with 10 hidden mines in parallel, starting from the same pre-opened safe patch.

## Setup
- Board: 9 rows × 9 columns (`81` total cells) containing `10` hidden mines (`71` safe cells).
- Players: 2–5 simultaneous competitors, each with their own independent board state over the shared mine layout.
- Starting patch: On setup, one guaranteed `0`-neighbor safe cell and its flood-filled safe region are pre-opened identically for every player so no player gains an advantage from a lucky blind first click.

## Legal Moves
Any unfinished player (neither busted nor forfeited) may submit moves simultaneously at any time:
- **`reveal` (`{ row, col }`)**: Reveals a `'hidden'` cell.
  - Illegal if `row` or `col` is out of bounds (`0..8`), or if the cell is already revealed or currently `'flagged'`.
  - If the cell contains a mine, the player busts (`busted = true`) and cannot make further moves.
  - If the cell is safe, it opens to show its adjacent mine count (`0..8`); if the count is `0`, adjacent unflagged safe cells flood-fill open automatically.
- **`toggle_flag` (`{ row, col }`)**: Places or removes a flag on a `'hidden'` or `'flagged'` cell.
  - Illegal on already revealed cells.
- **`chord` (`{ row, col }`)**: Clicks an already-revealed numbered cell (`1..8`) whose adjacent `'flagged'` count equals its adjacent mine count, and which has at least one unflagged `'hidden'` neighbor.
  - Reveals all unflagged `'hidden'` neighbors (flood-filling any `0`-count safe cells, or busting the player if a flag was placed incorrectly and an unflagged neighbor holds a mine).
- **`forfeit`**: Voluntarily ends the player's run (`forfeited = true`).

## Hidden Information
- Mine positions are strictly server-only while the match is active.
- A player's view contains only their own grid (`'hidden' | 'flagged' | 0..8`, plus `'mine'` **only** if that player has busted or the match is finished) and summary progress counts for opponents.

## End Condition & Scoring
- **Immediate win**: The first player to reveal all `71` safe cells wins immediately (`done = true`, score `100`; other players score their `revealedCount`).
- **All busted / forfeited**: If every player either busts on a mine or forfeits, the match ends (`done = true`) and the highest `revealedCount` wins (ties share top placement).
- **Turn timeout**: Unfinished players advance by revealing a safe hidden cell (or forfeit if none remain) so timeouts always make deterministic progress.
