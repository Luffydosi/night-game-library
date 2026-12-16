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
