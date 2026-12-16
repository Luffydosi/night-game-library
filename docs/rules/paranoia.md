# Paranoia

- **Slug**: `paranoia`
- **Players**: 2–5 (`native`)
- **Engine**: `prompts` + `questionBank`

## Official Rules
1. The active **Whisperer** triggers a secret `"Who in this room..."` prompt drawn for the **Responder** (next player clockwise).
2. **Strict Secrecy**: Only the Whisperer and the Responder can see the secret question text. Other players NEVER see the prompt while answering.
3. The Responder publicly points to any player in the room who fits the secret question.
4. Next, a server **Coin Flip** decides whether the truth comes out:
   - **Heads**: The secret question is revealed aloud to the entire room!
   - **Tails**: The question stays secret forever — leaving the chosen player wondering why they were picked!
5. Both participants gain points for resolved turns (+1, +2 on dramatic Heads reveal). After 2 full cycles around the table, highest score wins.

## Setup
- Supports 3–5 players on the authoritative `prompts` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/paranoia/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
