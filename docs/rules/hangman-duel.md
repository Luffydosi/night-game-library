# Hangman Duel — Rules (Invented Variant)

## Overview
- **Players:** 2–5 players.
- **Format:** 3-round head-to-head race (`round 1..3`).
- **Objective:** Race opponents on independent gallows boards against the same secret target word to be the first to solve it with as few mistakes as possible.

## Setup
- Every player starts at `0` points.
- Each round deals a fresh, unused secret A–Z word (`3–12` letters) from the shared dictionary.
- Every player receives their own independent `HangmanState` (`maxWrong = 6`) initialized to the same round target word.
- **Hidden Information:** During `guessing`, the `secretWord` is hidden from all players and spectators, and each player's `guessedLetters` and `maskedWord` remain private—rivals see only `maskedLength`, `revealedCount`, `wrongGuesses`, and `status`.

## Round Flow
1. **Guessing Phase (`guessing`)**
   - All active players (`status === 'playing'`) play simultaneously on their own private board:
     - `guess_letter`: Guess a single unguessed A–Z letter on your own board.
     - `guess_word`: Attempt to solve the full secret word on your own board.
   - **Correct Full Solve:** The first player whose board reaches `status === 'won'` (either by revealing the final letter or matching `secretWord` with `guess_word`) wins the round immediately!
   - **Wrong Guess:** An incorrect letter or incorrect full-word guess increments that player's `wrongGuesses` by `1`. Reaching `6` wrong guesses marks that player's board as `lost`, eliminating them from further guesses in the current round.
   - **All Eliminated:** If every player reaches `status === 'lost'`, the round ends with no round winner.
   - **Timeout (`onTimeout`):** Picks an active player and guesses an unguessed letter on their board.

2. **Reveal Phase (`reveal`)**
   - The secret word is revealed to all players.
   - **Scoring:**
     - **Round Winner:** Earns **+5 points** plus a mistake-margin bonus of **(6 − wrongGuesses)** points (`+5` to `+11` total).
     - **All Lost:** `0` points awarded.
   - Any player may advance (`next_round`), or `onTimeout` advances automatically.

## End of Match
- After **3 rounds** complete and the final reveal advances, the match transitions to `finished`.
- The player(s) with the highest total score win.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/hangman-duel/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
