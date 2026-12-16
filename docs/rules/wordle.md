# Wordle — Official Rules

## Overview
- **Players:** 2–5 players competing simultaneously on the **exact same secret 5-letter English word**.
- **Word Pool:** Secret target words are drawn uniformly at random from `WORDLE_ANSWER_WORDS` (normalized 5-letter uppercase English words).
- **Guess Limit:** Up to **6 tries** (`WORDLE_MAX_GUESSES = 6`) per player.

---

## Setup & Hidden Information
- On match start, the server selects one secret 5-letter word (`secretWord`) from `WORDLE_ANSWER_WORDS`.
- All players start with `0` guesses used and status `playing`.
- **Strict Hidden Information:**
  - `secretWord` remains `null` for **all** clients (players and spectators) until the entire match finishes (`done === true`).
  - Each player sees only their own guessed words and letter evaluations (`myGuesses`), plus their own personal keyboard color map (`myKeyboard`).
  - Opponents and spectators see only each player's **colored evaluation grid** (`green` / `yellow` / `grey` tiles per guess, like the classic Wordle share grid) and solve/loss status — never opponent guessed letters (`words: null`) — until `done === true`.

---

## Submitting Guesses & Tile Evaluation
- Any unfinished player (`status === 'playing'`) may submit `{ type: 'submit_guess', word }` at any time (simultaneous play).
- **Validation:**
  - Input is normalized by trimming whitespace, uppercasing, and stripping non-`A-Z` characters (`normalizeWord`).
  - Must have length **5** and belong to `WORDLE_VALID_GUESSES` (all `WORDLE_ANSWER_WORDS` plus all 5-letter words in `ENGLISH_WORD_SET`).
- **Exact Two-Pass Evaluation (`evaluateWordleGuess`):**
  1. **Pass 1 (`green`):** Any letter in the exact matching position is marked `green` and consumes that occurrence from the target word's letter budget.
  2. **Pass 2 (`yellow` / `grey`):** Remaining positions are scanned left-to-right. If the guessed letter still has remaining unused occurrences in the target word's budget, it is marked `yellow` and decrements that letter's budget by `1`; otherwise it is marked `grey`.
  - Duplicate letters in a guess never produce more `green` + `yellow` tiles than the number of times that letter appears in `secretWord`.

---

## Winning, Match End & Scoring
- **Solving:** If all 5 tiles are `green`, the player's status becomes `won` and they are recorded in `solveOrder` (and `finishOrder`).
- **Running Out of Tries:** If a player's 6th guess does not solve the word, their status becomes `lost` and they are recorded in `finishOrder` with `0` points.
- **Match End:** The match ends (`done === true`) as soon as every player has finished (`won` or `lost`). At that moment `secretWord` and all players' guessed words are revealed.
- **Scoring:**
  - Failed (`lost`): **`0` points**.
  - Solved in `k` guesses (`1 ≤ k ≤ 6`, efficiency `7 - k`):
    - Base score: **`100 - (k - 1) * 15`** (`100` for 1 guess, `85` for 2, `70` for 3, `55` for 4, `40` for 5, `25` for 6).
    - **Speed / Finish-Order Tiebreak (`rankBonus`):** `Math.max(0, (players.length - 1 - solveRank) * 2)`, where `solveRank` (`0`-indexed) is the player's position in `solveOrder`. Because `rankBonus` is at most `8` points (`< 15`), **fewer guesses always outscores more guesses**, and among players who solve in the **same number of guesses**, the **first finisher wins the tie**.
- **Timeout:** If a match timer expires (`onTimeout`), any unfinished player automatically fills remaining guesses (with `'CRANE'`, or `'AUDIO'` if the secret word is `'CRANE'`) until every player finishes and the match concludes cleanly.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/wordle/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
