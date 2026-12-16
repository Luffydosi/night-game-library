# Air Hockey — Official Rules & Physics Adaptation

## Players & Seat Rotation
- **Native / Active:** 2 players (Left Red Mallet vs Right Teal Mallet).
- **Group Size 3–5:** Winner-Stays rotation.

## Rink & Server Physics (`20 Hz` Live Simulation)
- **Rink:** `800 × 480` low-friction table powered by `@ngl/engines` 2D rigid-body physics (`createPhysicsWorld` + `stepPhysicsWorld`).
- **Goals:** Centered `150 px` wide goal slots on the Left and Right end walls; top/bottom end-wall shoulders rebound the puck back into play.
- **Center Line:** Each mallet (`radius = 28`) is strictly confined to its own half of the table (`puck radius = 16`).

## Controls
- Drag/tap anywhere in your half (`aimX`, `aimY`) or use the virtual thumbstick / `WASD` / Arrow keys (`dx`, `dy`) to skate your mallet at up to `480 px/s`.
- Fast strikes impart momentum transfer into the puck for bank shots and ricochets.
- **Anti-Stall Reset:** If the puck settles motionless or out of reach for >4 seconds, a soft center faceoff nudge / reset keeps play moving.

## Scoring & End Condition
- Knocking the puck fully into the opponent's goal slot scores **1 point** (own-goals also award the opponent 1 point).
- First player to **5 goals** wins!
