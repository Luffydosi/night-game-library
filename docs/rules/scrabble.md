# Scrabble

- **Slug**: `scrabble`
- **Players**: 2–4 (`native`)
- **Engine**: `word`

## Official Rules
1. **Board & Tiles**:
   - Standard **15×15** symmetric Scrabble grid with **Triple Word (`TW`)**, **Double Word (`DW`)**, **Triple Letter (`TL`)**, **Double Letter (`DL`)**, and **Center Star (`CENTER`, acts as `DW`)** bonus squares.
   - Official **100-tile English distribution** (`A`–`Z` with official point values plus **2 blank `_` tiles** worth 0 points).
   - Each player starts with a private **7-tile rack** drawn from the shuffled bag.
2. **Valid Placements (`play_word`)**:
   - **First Word**: Must cover the center star `(7, 7)` and be at least **2 letters** long.
   - **Subsequent Words**: All tiles placed in a turn must lie in a single row or single column, form a contiguous sequence (with existing board tiles filling any gaps between the first and last placed tile), and connect orthogonally to at least one tile already on the board.
   - **Blank Tiles**: Any blank `_` tile must be assigned a letter `A`–`Z` when placed; its point value remains **0**.
   - **Dictionary**: The primary word and every perpendicular cross-word formed must exist in `SCRABBLE_DICTIONARY_SET`.
3. **Scoring**:
   - Each newly placed tile earns its face value multiplied by any `DL` (`×2`) or `TL` (`×3`) square it lands on.
   - Each word formed (main word plus any cross-words) is multiplied by any `DW`/`CENTER` (`×2`) or `TW` (`×3`) squares covered by newly placed tiles this turn. Premium squares apply **only on the turn a tile is placed**.
   - **Bingo Bonus**: Placing all **7 tiles** from your rack in one turn awards **+50 bonus points**.
   - After a play, the player draws back up to 7 tiles from the bag (while tiles remain).
4. **Exchange & Pass**:
   - **Exchange (`exchange_tiles`)**: When at least **7 tiles remain in the bag**, a player may swap 1–7 rack tiles with the bag and end their turn.
   - **Pass (`pass_turn`)**: A player may pass their turn without playing or exchanging.
5. **Game End & Final Adjustments**:
   - Play ends immediately when a player empties their rack and the tile bag is empty, OR when `consecutivePasses >= players.length * 2` (or `players.length * 3` consecutive scoreless turns).
   - **End-of-Game Tile Deduction**: Every player with remaining tiles loses the sum of their unplayed tile values; if a player went out (`rack.length === 0 && bag.length === 0`), they receive the sum of all opponents' unplayed tile points as a bonus.
   - Highest final score wins.

## Setup
- Supports 2–4 players on the authoritative `word` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/scrabble/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
