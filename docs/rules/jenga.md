# Jenga — Official Rules & Stability Simulation

## Players
- **2–5 players** sharing a single 3D-layered wooden tower (**18 initial layers**, `3` blocks per layer = `54` blocks).

## Tower Geometry & Stability Mechanics
- Each layer `L` alternates orientation (`Even`: North–South `cols 0,1,2`; `Odd`: East–West `cols 0,1,2`).
- **Legal Moves:** On your turn, choose any block `(layer, slot)` strictly **below the highest completed layer** (i.e. if the current top layer has `3` blocks, you may pull from layers `0 .. topLayer - 1`; if the top layer is incomplete with `1` or `2` blocks, you may pull from layers `0 .. topLayer - 2`), plus a slight placement alignment offset (`offsetX`: `-0.2..+0.2`).
- **Structural Collapse Model:**
  - Removing a center block when only 1 edge block remains (`[left, empty, empty]` or `[empty, empty, right]`), or leaving `0` blocks in a layer, collapses immediately!
  - Cumulative center-of-mass eccentricity across supported upper layers + slight deterministic RNG tremor checks stability (`maxSupportOffset` check on left/center/right support spans). If the upper stack's center of mass exceeds the remaining support polygon on that layer, the tower topples!

## Win Condition
- Whoever causes the tower to collapse loses; the **last player to complete a clean placement before the collapse** (or highest points across non-collapsing players) wins!

## Setup
- Supports 2–5 players on the authoritative `physics` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
