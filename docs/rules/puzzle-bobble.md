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

## Setup
- Supports 2–5 players on the authoritative `physics` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Runs as an active real-time / physics simulation (`tick` at 20 Hz on server) responding to player inputs and direct actions.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/puzzle-bobble/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** Real-time / physics rounds pause cleanly via `match_pause` and recover safely across idle drops. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
