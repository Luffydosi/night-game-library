# Puzzle Bobble — Official Rules & Match Adaptations

## Players
- **2–5 players**, each operating their own independent `8-column × 12-row` staggered hexagonal bubble board simultaneously (`20 Hz` server tick).

## Live Mechanics (`LIVE_PHYSICS_SLUGS`)
- **Aim & Shoot:** Steer aim cannon angle (`dx` left/right or pointer `aimX/aimY`) and fire (`fire` / `Space` / click) the current colored bubble (`red`, `teal`, `amber`, `violet`, `emerald`).
- Projectiles travel along crisp angled trajectories, bouncing elastically off the left and right walls until contacting the ceiling or an existing bubble, then snapping into the nearest valid hex grid cell.
- **Pop & Drop Chains:**
  - Connecting **3 or more** same-colored bubbles pops them (`+10 pts` each).
  - Any bubbles no longer anchored to row 0 become **floating clusters** and drop off the board (`+15 pts` each)!
  - Every `120` ticks (`6s`), the ceiling lowers 1 danger notch (or every 8 shots).

## Win Condition
- Crossing the bottom deadline eliminates that player's board. Clearing all bubbles or outlasting all opponents (or scoring highest after 120s match cap) wins!
