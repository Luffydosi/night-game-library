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
- First player to **5 points** (or opponent forfeit) wins the match (`scores`: `1` vs `0`, plus points scored).
