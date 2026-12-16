# Cheat

- **Slug:** `cheat`
- **Engine:** `cards`
- **Players:** 2–5 (native)
- **Section:** 6

## Official Rules
1. Deal the entire 52-card deck evenly across all players (hidden hands via `sanitizeHandsForViewer`).
2. Rank sequence cycles `A → 2 → 3 → ... → K → A`. On your turn, select **1 to 4 cards** from your hand and play them face-down (`play_claim`), declaring them to be the current target rank.
3. Any opponent may challenge `"Cheat!"` (`call_cheat`) during the challenge window, or pass (`accept_claim`):
   - **Lying (any card in the last claim differs from the declared rank):** The claimer picks up the entire discard pile.
   - **Truthful (all played cards match the declared rank):** The challenger picks up the entire discard pile.
4. If the claimer now holds `0` cards after challenge resolution (either unchallenged or challenger proved wrong), they win immediately.

## Setup
- Supports 2–5 players on the authoritative `cards` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/cheat/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
