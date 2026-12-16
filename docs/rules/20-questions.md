# 20 Questions

- **Slug**: `20-questions`
- **Players**: 2–5 (`native`)
- **Engine**: `prompts` + `questionBank`

## Official Rules
1. Players take turns as the **Answerer (Holder)** for 1 round each (`players.length` rounds total).
2. At the start of each round, the server draws an unseen secret subject card from the `20-questions` question bank (respecting the room's `level` and `veg`/`nonveg` filter).
3. **Strict Secrecy**: While `phase === 'asking'`, `currentCard.text` / `secretThing` is visible **only to the Answerer** and hidden (`null`) from all Guessers and spectators.
4. Guessers have up to **20** Yes/No questions (or direct guesses) to identify the secret subject:
   - Guessers may submit a question (`ask_question`) or a direct guess (`guess_secret`).
   - The Answerer replies with **Yes**, **No**, **Maybe**, or **Close** (`answer_question`), which increments the question counter. (Supports both typed questions and verbal questions on call.)
   - If a guess matches the secret subject (fuzzy match) or the Answerer clicks **Solved by...** (`mark_solved`), the solver earns **+2 points** and the Answerer earns **+1 point**, moving to the `reveal` phase.
   - If all **20** questions are used without solving, the round moves to `reveal` and the Answerer earns **+2 points** for stumping the group.
   - The Answerer may also end the round early (`end_round`), or the group may agree to skip (`skip_accepted`) for a fresh card.
5. In `reveal`, the secret subject is shown to everyone; any player advances with **Next Round** (`next_round`).
6. Highest total score after all players have held a secret subject wins.

## Setup
- Supports 2–5 players on the authoritative `prompts` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/20-questions/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
