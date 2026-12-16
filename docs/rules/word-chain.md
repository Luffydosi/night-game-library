# Word Chain — Official Rules

## Overview
- **Players:** 2–5 players.
- **Starting Lives:** Every player begins with **3 lives** (`3 ❤️`).
- **Objective:** Chain real English words together without repeating words or running out of lives.

## Setup
1. A starting **seed word** (such as `APPLE`) is drawn and placed at the head of the chain (`usedWords`).
2. The first **Required Letter** is the last letter of the seed word (e.g., `E` for `APPLE`).
3. Play proceeds clockwise starting with the first seated player.

## Turn Flow
On your turn, you may take one of two actions:
1. **Play a Word (`play_word`):**
   - Must normalize to `A–Z` letters only and be at least **2 letters** long.
   - Must begin with the current **Required Letter**.
   - Must **not** already appear in `usedWords`.
   - Must exist in the bundled English dictionary (`WORD_CHAIN_SET`).
   - Playing a valid word updates the **Required Letter** to the played word's final letter and awards **+10 points**.
2. **Pass Turn (`pass_turn`) / Timeout (`onTimeout`):**
   - You lose **1 life** (`-1 ❤️`). If your lives reach `0`, you are eliminated from taking further turns.
   - The **Required Letter** stays unchanged for the next surviving player.

## End Condition & Scoring
- The match ends immediately when **1 survivor remains**, OR when `turnsPlayed >= players.length * 4`.
- Final score for each player is:
  $$\text{Score} = (\text{valid words played} \times 10) + (\text{remaining lives} \times 15)$$
- If a single survivor remains, that survivor wins; otherwise, the highest-scoring player(s) win.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/word-chain/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
