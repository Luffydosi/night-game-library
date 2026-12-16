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
- Shells bounce crisply off all interior & boundary maze walls (`stepPhysicsWorld`-style segment reflections) for up to `7` seconds before expiring.
- **5 Weapon Pickups:** Crates spawn periodically on maze tiles equipping `laser` (ultra-fast ray beam), `gatling` (rapid 10-round spread burst), `mine` (armed proximity landmine), `missile` (homing guided rocket), or `frag` (splits into 6 radial shrapnel shells).
- A brief self-grace period (`250 ms` after muzzle exit) prevents instant self-hit at spawn, after which **any shell can destroy ANY tank—including your own**!
- When `<= 1` tank remains alive in the round, the last survivor earns **+1 round win** (or draw if simultaneous mutual kill) and the next maze round begins. First player to target round wins takes the match!

## Setup
- Supports 2–5 players on the authoritative `physics` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Runs as an active real-time / physics simulation (`tick` at 20 Hz on server) responding to player inputs and direct actions.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/tank-trouble/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** Real-time / physics rounds pause cleanly via `match_pause` and recover safely across idle drops. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
