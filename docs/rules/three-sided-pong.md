# Three-Sided Pong — Rules (Invented Variant)

## Concept & Players
- **Active:** 3 players defending the three edges of an equilateral triangle arena.
- **Group Size 4–5:** Uses **Winner-Stays** rotation with 3 active seats (`maxPlayers: 3`, `winnerStaysCap: 3`).

## Arena Geometry
- **Stage:** `800 × 700` square/landscape canvas containing a regular triangle centered at `(400, 380)` with circumradius `295`.
- Corner triangular bumpers close the vertices so the ball never glitches out through corners; the three flat segments between bumpers are defended by Players 0, 1, and 2:
  - **Player 0 (Coral):** Bottom horizontal edge.
  - **Player 1 (Teal):** Upper-right edge.
  - **Player 2 (Amber):** Upper-left edge.

## Controls & Lives
- Move your paddle sideways along your assigned edge using virtual thumbstick (`dx`/`dy`), keyboard (`A`/`D` or `Left`/`Right`), or pointer/touch projection (`aimX`, `aimY`).
- Each player starts with **5 Lives** and tracks goals conceded/scored.

## Ball & Win Condition
- The ball bounces elastically off the 3 corner bumpers and players' paddles (with spin/angle kick based on hit offset along the paddle).
- When the ball exits across a player's baseline outside their paddle, that player loses **1 life** and the last hitter (if any) earns **+1 rally point**.
- When a player hits `0` lives, a shield closes their baseline and play continues between survivors (or match ends immediately when only **1 survivor** remains!).
- **Winner:** Last survivor wins (with points/lives remaining used for Night Points ranking).

## Setup
- Supports 3–3 players on the authoritative `live` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Runs as an active real-time / physics simulation (`tick` at 20 Hz on server) responding to player inputs and direct actions.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/three-sided-pong/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** Real-time / physics rounds pause cleanly via `match_pause` and recover safely across idle drops. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
