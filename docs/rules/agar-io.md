# Agar.io — Official Cell Absorption & Split Rules

## Players & Arena
- **2–5 human players** plus AI roaming cells inside a `1200 × 900` petri dish stocked with colorful nutrient pellets (`20 Hz` server tick).

## Controls & Mechanics
- **Move (`dx, dy` or pointer `aimX, aimY`):** Larger cells move gradually slower (`speed ~ 230 / sqrt(mass / 25)`).
- **Absorb:** A cell absorbs any pellet or rival cell whose radius is strictly smaller (`r_attacker > r_victim * 1.15`), gaining full mass!
- **Split (`fire` / `Space`):** Splits your main cell (when mass `>= 40`) in half, lunging one daughter cell rapidly toward your aim vector; split pieces re-merge after 8 seconds.
- **Eject Mass (`ability` / `Shift`):** Launches a small nutrient mass pellet forward.
- **Spiky Green Viruses:** Cells larger than a Virus burst into 4 smaller daughter cells on collision; smaller cells safely shelter underneath Viruses.

## Win Condition
- Largest total mass across alive cells at round end (`900` ticks / `45s` or last giant survivor) wins!

## Setup
- Supports 2–5 players on the authoritative `live` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Runs as an active real-time / physics simulation (`tick` at 20 Hz on server) responding to player inputs and direct actions.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/agar-io/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** Real-time / physics rounds pause cleanly via `match_pause` and recover safely across idle drops. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
