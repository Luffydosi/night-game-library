# Sequence

- **Players**: 2–4
- **Board**: 10×10 grid with 4 free corners and 96 card spaces (two 52-card decks minus Jacks).
- **Turn**: Play a card from hand and draw a replacement:
  - Normal card: place a chip on an empty matching board space.
  - Two-eyed Jack (♣/♦): wild — place a chip on any empty space.
  - One-eyed Jack (♠/♥): remove an opponent's chip not part of a completed sequence.
- **Win**: First player to complete 2 sequences of 5 chips (1 sequence in 3–4p).

## Setup
- Supports 2–4 players on the authoritative `cards` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/sequence/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
