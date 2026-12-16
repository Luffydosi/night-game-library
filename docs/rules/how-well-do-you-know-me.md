# How Well Do You Know Me

- **Slug**: `how-well-do-you-know-me`
- **Players**: 2–5 (`native`)
- **Engine**: `secret` + `questionBank`

## Official Rules
1. Players rotate into the **Spotlight** seat (`1` cycle at 4–5p, `2` cycles at 2–3p).
2. Each round draws an unseen personal question from the `how-well-do-you-know-me` bank (group `card_seen`).
3. **Secret Answer**: Only the Spotlight player submits their true personal answer. It stays hidden from all other players until reveal.
4. **Secret Guesses**: Every other player privately submits their guess of what the Spotlight player answered. Guesses remain hidden from each other until all guessers submit.
5. **Judge & Score**: All answers reveal simultaneously. Fuzzy/exact matches automatically award **+2 points** to the guesser and **+1 point** to the Spotlight player. The Spotlight player may also toggle credit on close phrasings before confirming the round.
6. Highest total score after all rounds wins.

## Setup
- Supports 2–5 players on the authoritative `secret` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/how-well-do-you-know-me/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
