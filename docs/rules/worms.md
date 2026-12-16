# Worms — Official Rules & Ballistic Terrain Physics

## Players
- **2–5 players**, each commanding a squad worm (100 HP) standing on a **destructible 1D heightmap island terrain** (`800 × 440`).

## Turn Mechanics & Controls
- **Wind & Gravity:** Randomized wind shifts each turn (`-40..+40`); constant gravity (`420 px/s²`).
- Each turn, the active player moves left/right along the terrain slope (`moveStep`), selects a weapon (`bazooka` affected by wind, `grenade` bouncing off slopes before exploding, or `shotgun` direct line fire), sets aim angle (`-160°..+20°`) and shot power (`0.25..1.0`), and fires!
- Explosions carve circular **craters** out of the terrain heightmap, deal splash damage (`max 45` by distance) + knockback, and award points for damage dealt.
- Falling into the water below (`y >= 415`) is fatal (`0 HP`).

## End Condition
- Last worm standing wins (or highest remaining HP + damage dealt after 25-round sudden death water rise).

## Setup
- Supports 2–5 players on the authoritative `physics` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/worms/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
