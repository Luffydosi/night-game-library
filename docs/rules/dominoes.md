# Dominoes

- **Players**: 2–4
- **Deck**: Standard double-6 set (28 tiles). Deal 7 tiles each (2–3p) or 5 tiles each (4p); remaining tiles form the boneyard.
- **Turn**: Play a tile matching either open end of the chain, draw from the boneyard if unable to play, or pass if the boneyard is empty.
- **End & Scoring**: First player to empty their hand wins; if all players pass consecutively (blocked), lowest total pips remaining in hand wins.

## Setup
- Supports 2–4 players on the authoritative `turn` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/dominoes/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
