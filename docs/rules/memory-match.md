# Memory Match

- **Slug:** `memory-match`
- **Engine:** `cards`
- **Players:** 2–5 (native)
- **Section:** 6

## Official Rules
1. Grid of matching rank-and-color card pairs from a standard deck:
   - **Easy:** 8 pairs (16 cards, 4×4)
   - **Medium:** 15 pairs (30 cards, 6×5)
   - **Hard:** 24 pairs (48 cards, 8×6)
2. Server masks all face-down card identities (`view()` sends `null` for unflipped slots).
3. Active player flips 2 face-down cards (`flip`).
   - **Matching pair (same rank & suit color):** Active player claims the pair (+1 point) and **keeps their turn** to flip again.
   - **Mismatch:** Cards remain briefly visible for all players to memorize before `ack_mismatch` hides them and passes the turn clockwise.
4. Most pairs claimed when all pairs are matched wins.

## Setup
- Supports 2–5 players on the authoritative `cards` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/memory-match/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
