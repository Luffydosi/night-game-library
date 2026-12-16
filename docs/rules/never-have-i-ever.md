# Never Have I Ever

- **Slug**: `never-have-i-ever`
- **Players**: 2–5 (`native`)
- **Engine**: `prompts` + `questionBank`

## Official Rules
1. Every player starts with **10 fingers** up.
2. Each round draws an unseen `"Never have I ever..."` prompt (group-wide `card_seen`, so nobody sees a repeat).
3. Every player secretly selects **I Have** (put 1 finger down) or **Never** (keep fingers up). Choices stay hidden until everyone submits.
4. All answers reveal together and anyone who answered **I Have** loses 1 finger. Group-approved skips deal a replacement prompt before locking answers.
5. Play ends immediately when any player drops to **0 fingers** (or after 25 rounds if capped). Players are ranked by fingers remaining (most fingers remaining wins).

## Setup
- Supports 2–5 players on the authoritative `prompts` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/never-have-i-ever/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
