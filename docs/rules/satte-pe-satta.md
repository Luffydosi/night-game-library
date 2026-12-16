# Satte pe Satta

- **Slug:** `satte-pe-satta`
- **Engine:** `cards`
- **Players:** 3–5 (native)
- **Section:** 15

## Official Rules
1. Shuffle a standard 52-card deck (`A=1` low to `K=13` high) and deal all 52 cards evenly across players.
2. The holder of **`7♥`** starts the first turn and must lead **`7♥`** to open the Hearts suit (`7`–`7`).
3. Clockwise, players play 1 legal card per turn:
   - Any **`7`** from hand to open that suit row (`[7, 7]`), OR
   - Extending any already-open suit row by **`low − 1`** (down toward `Ace`) or **`high + 1`** (up toward `King`).
4. Passing is legal **only when holding zero legal plays**. First player to empty their hand wins (remaining card counts rank other seats).

## Setup
- Supports 3–5 players on the authoritative `cards` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
