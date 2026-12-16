# Emoji Riddle — Official Rules

## Overview
- **Players:** 2–5 players.
- **Format:** 5-round speed guessing game (`round 1..5`).
- **Objective:** Decode emoji clues representing famous movies, songs, phrases, landmarks, food, and pop-culture icons to earn the highest score.

## Setup
- Every player starts at `0` points.
- The deck of 60+ Emoji Riddles is shuffled server-side and dealt 1 riddle per round for 5 rounds.
- Secret answers, accepted aliases, and upcoming riddles in the deck are never sent to clients while a round is in the guessing phase.

## Round Flow
Each round progresses through two phases:

1. **Guessing Phase (`guessing`)**
   - All players simultaneously view the **Category** and the **Emoji Clue**.
   - Any player may submit a text guess (`guess`). Guesses are evaluated server-side using fuzzy matching (`isFuzzyGuessMatch`) against the official answer and any accepted aliases (case-insensitive, punctuation-insensitive, minor typo tolerant).
   - **First Solver Wins:** The first player to submit a matching guess earns **+3 points**, immediately transitioning the round to `reveal`.
   - **Incorrect Guesses:** Non-matching guesses are recorded in the round guess log without revealing the answer.
   - **Hint (`reveal_hint`):** Once per round, any player may reveal a letter-pattern hint showing the first letter and length of each word in the answer.
   - **Skip (`skip_round`) or Timeout (`onTimeout`):** Ends guessing with `0` points awarded and moves to `reveal`.

2. **Reveal Phase (`reveal`)**
   - The official answer is revealed to all players along with who solved it (if anyone).
   - Any player may advance to the next riddle (`next_round`), or `onTimeout` advances automatically.

## End of Match & Scoring
- After **5 rounds** are completed and the final reveal advances, the match transitions to `finished`.
- The player(s) with the highest total score win.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/emoji-riddle/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
