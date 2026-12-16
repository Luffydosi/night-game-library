# Hot Seat

- **Slug**: `hot-seat`
- **Players**: 2–5 (`native`)
- **Engine**: `prompts` + `questionBank`

## Official Rules
1. Players take turns sitting in the **Hot Seat**.
2. Each Hot Seat turn consists of a rapid streak of **3 unseen prompt cards** drawn for the seated player (single-target `card_seen`).
3. The Hot Seat player answers (**+1 point**), passes (**0 points**), or requests a group-approved skip (`skip_accepted`, draws replacement).
4. Everyone takes turns in the Hot Seat (`targetSeats`: 2 rounds per player at 2–3p, 1–2 rounds at 4–5p). Highest points wins.

## Setup
- Supports 2–5 players on the authoritative `prompts` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/hot-seat/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
