# Mini Golf — Official Rules & Physics Adaptation

## Players
- **2–5 players**, taking stroke-by-stroke turns (furthest/rotating order) across a multi-hole course (**3 Holes** on Easy, **6 Holes** on Medium/Hard).

## Course Hazards & Server Physics (`stepPhysicsWorld`)
- Each hole is an `800 × 440` green featuring:
  - Solid wooden bumper walls (`PhysicsWall` segments, including angled bank corners and center dividers).
  - **Sand Traps / Rough:** Higher friction/damping zones that slow the ball rapidly.
  - **Water Hazards:** Resets the ball to its pre-stroke lie with a **+1 Penalty Stroke**.
  - **Hole Cup:** Capture zone (`radius = 18`); rolling across or settling into the cup at reasonable speed sinks the putt!
- **Stroke Limit:** Official Mini Golf **Par + 6 (max 8 strokes)** cap per hole ensures fast group pace; picking up on stroke limit scores `8`.

## Scoring & End Condition
- Standard Golf stroke-play scoring: **lowest total strokes** across all holes wins (`rankOrder: 'asc'`).

## Setup
- Supports 2–5 players on the authoritative `physics` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/mini-golf/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
