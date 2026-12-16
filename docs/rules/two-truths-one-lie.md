# Two Truths, One Lie

- **Slug**: `two-truths-one-lie`
- **Players**: 2–5 (`native`)
- **Engine**: `secret` + `questionBank`

## Official Rules
1. Players take turns as the **Storyteller**.
2. Each round draws an unseen theme prompt from `two-truths-one-lie` (group `card_seen`).
3. **Compose**: The Storyteller submits 3 statements (`Statement 1`, `Statement 2`, `Statement 3`) and secretly marks which one (`0`, `1`, or `2`) is the **Lie**. The lie index stays strictly hidden on the server until all other players have voted.
4. **Secret Hunt**: Each other player secretly votes for which statement they believe is the Lie. Votes stay hidden from each other until all votes are cast.
5. **Reveal & Score**: Every guesser who picks the Lie earns **+2 points**. The Storyteller earns **+1 point** for every player they fool.
6. After all turns conclude, highest score wins.

## Setup
- Supports 2–5 players on the authoritative `secret` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/two-truths-one-lie/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
