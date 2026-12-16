# Would You Rather

- **Slug**: `would-you-rather`
- **Players**: 2–5 (`native`)
- **Engine**: `prompts` + `questionBank`

## Official Rules
1. Each round presents an unseen two-choice dilemma (`Option A` vs `Option B`) from the `would-you-rather` bank (group `card_seen`).
2. Every player secretly picks **Option A** or **Option B**. Choices stay hidden until everyone chooses.
3. Choices reveal with the room split. Matching the majority choice scores **+1 point** (unanimous room agreement scores **+2**). Ties award **+1** to everyone.
4. Highest total score after 10 rounds wins.

## Setup
- Supports 2–5 players on the authoritative `prompts` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/would-you-rather/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
