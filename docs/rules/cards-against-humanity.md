# Cards Against Humanity

- **Slug:** `cards-against-humanity`
- **Engine:** `cards`
- **Players:** 3–5 (native)
- **Section:** 21

## Official Rules
1. Respects the room's Veg / Non-veg opt-in gate (`70%` non-veg / `30%` veg draw share in Non-veg mode, 100% Veg if any player opts out; no repeated Black Cards per account via `card_seen`).
2. Each player starts with **10 secret White Cards** (`CAH_WHITE_CARDS_PACK`). One **Card Czar** rotates clockwise each round and draws 1 Black Card prompt (`Pick 1` or `Pick 2`).
3. All non-Czar players secretly submit White Card(s) in answer order (`view()` strictly anonymizes submissions — zero author attribution leaks before judging!).
4. Card Czar reads the anonymized combinations and chooses the funniest winner (`+1` Awesome Point to that author, revealing attribution). Hands refill to 10; first to `5` Awesome Points (configurable) wins.

## Setup
- Supports 3–5 players on the authoritative `cards` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/cards-against-humanity/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
