# Set

- **Slug:** `set`
- **Engine:** `cards`
- **Players:** 2–5 (native)
- **Section:** 6

## Official Rules
1. Full 81-card deck (`createSetDeck()`): every unique combination of 4 attributes (`count`: 1/2/3, `shape`: oval/squiggle/diamond, `color`: red/green/purple, `shading`: solid/striped/open).
2. Deal 12 cards face-up onto the table (server automatically deals +3 extra cards whenever the visible table contains zero valid Sets and cards remain in stock).
3. Any player may claim a **Set** of 3 visible cards where, for each of the 4 attributes independently, all 3 cards are **all the same** OR **all different** (`isValidSet`).
   - **Valid Set:** Claimant scores `+1` point, removes the 3 cards, and table replenishes back to 12+ cards.
   - **Invalid Set:** Claimant loses `1` point (`wrong call penalty`).
4. Play ends when the stock is empty and zero valid Sets remain on the table. Highest score wins.

## Setup
- Supports 2–5 players on the authoritative `cards` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/set/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
