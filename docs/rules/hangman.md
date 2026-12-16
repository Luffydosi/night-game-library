# Hangman — Official Rules

## Overview
- **Players:** 2–5 players.
- **Format:** `N` rounds (`N = players.length`), so every player serves as the **Word Setter** exactly once.
- **Objective:** Guess the hidden secret word within **6 wrong guesses** (`head`, `torso`, `left arm`, `right arm`, `left leg`, `right leg`), or stump the guessers when serving as the Word Setter.

## Setup
- Every player starts at `0` points.
- Round 1 begins with `players[0]` as the Word Setter (`setterId`), rotating sequentially through `players[round - 1]` each round.

## Round Flow
1. **Set Word Phase (`set_word`)**
   - The active **Word Setter** chooses a secret A–Z word of **3 to 12 letters** (`set_word`) or requests a random dictionary word (`set_random_word`).
   - Non-alphabetic characters are stripped during normalization; words outside 3–12 A–Z letters are rejected.
   - If the round timer expires (`onTimeout`), the server automatically selects an unused random dictionary word and begins guessing.
   - Secret words are never exposed to guessers or spectators until the round ends (or the match finishes).

2. **Guessing Phase (`guessing`)**
   - All non-setter players (`player !== setterId`) may submit:
     - `guess_letter`: Guess a single A–Z letter (`A`–`Z`) not yet guessed this round.
     - `guess_word`: Attempt to solve the full word at once.
   - **Correct Letter:** All occurrences of that letter are revealed in `maskedWord`. If all letters in the secret word are now revealed, the guesser wins the round immediately.
   - **Incorrect Letter or Incorrect Word:** Increments `wrongGuesses` by `1` (up to `maxWrong = 6`), adding one body part to the gallows figure. Reaching `6` wrong guesses ends the round as a loss for the guessers.
   - If the round timer expires (`onTimeout`), the server automatically guesses an unguessed letter on behalf of a guesser.

3. **Reveal Phase (`reveal`)**
   - The secret word is revealed to all players.
   - **Scoring:**
     - **Solved before 6 wrong guesses:** Winning guesser earns **+3 points**, and the Word Setter earns **+1 point**.
     - **Unsolved (6 wrong guesses reached):** Word Setter earns **+3 points**.
   - Any player may advance (`next_round`), or `onTimeout` advances automatically.

## End of Match
- After all `players.length` rounds complete and the final reveal advances, the match transitions to `finished`.
- The player(s) with the highest total score win.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/hangman/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
