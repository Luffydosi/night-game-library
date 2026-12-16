# Hot Takes

- **Slug**: `hot-takes`
- **Players**: 2–5 (`native`)
- **Engine**: `prompts` + `questionBank`

## Official Rules
1. Each round puts one player forward as the Round Champion with an unseen unpopular/spicy opinion card (group `card_seen`).
2. Players privately vote **Agree**, **Spicy / Neutral**, or **Disagree** until all votes reveal together.
3. Each ally who agrees awards **+1** to voters who predicted the room trend, and the Round Champion earns **+1** when sparking split debate (both Agree and Disagree votes) or **+2** for winning majority backing.
4. Highest score after 8 rounds wins.

## Setup
- Supports 2–5 players on the authoritative `prompts` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/hot-takes/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
