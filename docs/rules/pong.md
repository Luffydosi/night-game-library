# Pong — Official Rules & Match Adaptations

## Players & Seat Rotation
- **Native / Active:** 2 players (Left Paddle vs Right Paddle).
- **Group Size 3–5:** Uses the room's **Winner-Stays** rotation so the winner keeps their paddle and challengers rotate in cleanly.

## Arena & Controls
- **Arena:** `800 × 480` rectangular court with solid top and bottom walls, center dashed line, and open left/right goal baselines.
- **Controls (20 Hz server tick):**
  - Move paddle vertically up/down via virtual thumbstick (`dy`), arrow keys / `W`/`S`, or pointer/touch vertical aim (`aimY`).
  - **Concede / Forfeit** button allows ending a live match cleanly at any time.

## Official Mechanics
- Each paddle begins centered vertically (`y = 240`, height `84`, width `16`).
- The ball launches from center after a short serve pause with randomized vertical angle.
- **Paddle Deflection:** Hitting off-center alters the vertical rebound angle (center = shallow horizontal return; edges = steep angle) and increases ball speed slightly up to a capped maximum (`760 px/s`).
- **Wall Bounce:** Perfectly elastic bounce off top and bottom walls.

## Scoring & End Condition
- Passing a paddle's baseline awards **1 point** to the opposing player and resets the serve toward center.
- First player to **11 points** on standard (`medium`/`hard`) or **3 points** on quick `easy` mode (or opponent forfeit) wins the match (`scores`: points scored, winner `1`).

## Setup
- Supports 2–2 players on the authoritative `live` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/pong/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.
