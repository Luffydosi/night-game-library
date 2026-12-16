# Tank Trouble — Official Rules & Physics Adaptation

## Players
- **2–5 players** fighting simultaneously inside a procedurally generated top-down maze (`800 × 520`), over a **First to 3 Round Wins** match (2 on Easy).

## Arena & Controls (`20 Hz` Server Tick)
- Each round builds a connected grid maze with horizontal and vertical wall segments (`wallRestitution = 1.0`).
- **Controls (`dx, dy, aimX, aimY, fire`):**
  - `Left`/`Right` (`dx`) rotates your tank turret/hull; `Up`/`Down` (`dy`) drives forward or reverses along tank heading (with wall sliding).
  - Touch / Pointer tap sets desired heading toward pointer.
  - **Fire (`Space` / `Fire` button):** Launches a bouncing cannon shell (up to 4 active shells per tank).

## Ricochet & Elimination
- Shells bounce crisply off all interior & boundary maze walls (`stepPhysicsWorld`-style segment reflections) for up to `7` seconds / `12` wall bounces before expiring.
- A brief self-grace period (`250 ms` after muzzle exit) prevents instant self-hit at spawn, after which **any shell can destroy ANY tank—including your own**!
- When `<= 1` tank remains alive in the round, the last survivor earns **+1 round win** (or draw if simultaneous mutual kill) and the next maze round begins. First player to target round wins takes the match!
