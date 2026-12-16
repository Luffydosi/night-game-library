# Heads Up!

- **Slug**: `heads-up`
- **Players**: 2–5 (`native`)
- **Engine**: `prompts` + `questionBank`

## Official Rules
1. Players take turns as the **Holder** (`2` cycles at 2–3p, `1` cycle at 4–5p).
2. Each Holder plays a sprint of **5 unseen prompt cards** drawn from `heads-up` (group `card_seen`).
3. **Strict Forehead Secrecy**: On the server's player view, `currentCard.text` is **redacted (`null`) for the Holder** and visible **ONLY to the Clue-Givers** (`viewer !== holderId`)!
4. Clue-Givers give verbal clues (on voice/in-room) or short typed hints (without saying words in the answer) while the Holder guesses.
5. Once guessed or skipped by the Holder: **Got It (+1 point)** scores and draws the next card; **Pass (0 points)** draws the next card; group skip (`skip_accepted`) swaps the card without incrementing the sprint counter.
6. Highest score after all Holder rounds wins.

## Setup
- Supports 2–5 players on the authoritative `prompts` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/heads-up/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
