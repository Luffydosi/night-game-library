# Most Likely To

- **Slug**: `most-likely-to`
- **Players**: 2–5 (`native`)
- **Engine**: `prompts` + `questionBank`

## Official Rules
1. Each round draws an unseen `"Who is most likely to..."` prompt (group-wide `card_seen`).
2. All players secretly vote for the player in the room who fits best. Votes remain hidden until everyone has voted.
3. Once all votes are cast, votes reveal simultaneously. Every player tied for the highest vote count in that round scores **+1 point**.
4. After the target number of rounds (default 10), highest points wins.

## Setup
- Supports 2–5 players on the authoritative `prompts` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/most-likely-to/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
