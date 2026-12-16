# Carcassonne — Official Base Game Rules

- **Players:** 2–5 players.
- **Components:**
  - **72 Land Tiles:** 1 starting tile (City north, straight Road west–east, Field south) placed face-up at `(0, 0)`, plus 71 shuffled tiles in the draw stack.
  - **7 Meeples per player** (8th meeple in the physical box is the scoreboard marker; players start with 7 deployable meeples).
- **Exact 72-Tile Distribution (Types A–X):**
  - **A (×2):** Monastery with 1 Road (S).
  - **B (×4):** Monastery without roads.
  - **C (×1):** 4-edge connected City with Pennant.
  - **D (×4, including 1 Starting Tile):** City (N) + straight Road (W–E).
  - **E (×5):** City (N), Field on remaining edges.
  - **F (×2):** Connected City spanning W–E with Pennant (separates N and S fields).
  - **G (×1):** Connected City spanning W–E without Pennant (separates N and S fields).
  - **H (×3):** Two separate Cities on opposite edges (W and E).
  - **I (×2):** Two separate Cities on adjacent edges (N and E).
  - **J (×3):** City (N) + curved Road (E–S).
  - **K (×3):** City (N) + curved Road (S–W).
  - **L (×3):** City (N) + 3-way Crossroads (Roads E, S, W).
  - **M (×2):** Connected corner City (N–W) with Pennant.
  - **N (×3):** Connected corner City (N–W) without Pennant.
  - **O (×2):** Connected corner City (N–W) with Pennant + curved Road (E–S).
  - **P (×3):** Connected corner City (N–W) without Pennant + curved Road (E–S).
  - **Q (×1):** Connected 3-edge City (N–E–W) with Pennant.
  - **R (×3):** Connected 3-edge City (N–E–W) without Pennant.
  - **S (×2):** Connected 3-edge City (N–E–W) with Pennant + Road (S).
  - **T (×1):** Connected 3-edge City (N–E–W) without Pennant + Road (S).
  - **U (×8):** Straight Road (N–S).
  - **V (×9):** Curved Road (S–W).
  - **W (×4):** 3-way Crossroads (Roads E, S, W).
  - **X (×1):** 4-way Crossroads (Roads N, E, S, W).
- **Turn Sequence:**
  1. **Draw & Place a Tile:** The active player draws the top tile. If the drawn tile has zero legal placements anywhere on the board, it is discarded and the player draws again until a legal placement exists (or the stack empties, ending the game). The tile must be placed orthogonally adjacent to at least one existing tile, rotated in 90° steps so every touching edge matches (`City–City`, `Road–Road`, `Field–Field`).
  2. **Deploy a Meeple (Optional):** If the player has at least 1 meeple in supply, they may place 1 meeple onto one feature segment of the **newly placed tile** (`Road` thief, `City` knight, `Monastery` monk, or `Field` farmer) — **only if** no meeple (by any player) already occupies the connected component of that feature. Farmers remain on the board until final scoring.
  3. **Score Completed Features:** Any feature completed by this placement scores immediately, and all meeples on that completed feature return to their owners' supplies. If multiple players tie for the most meeples on a completed Road or City, every tied player receives the full points.
     - **Completed Road** (both ends closed at crossroads, monasteries, city gates, or a loop): **1 point per tile** in the road.
     - **Completed City** (completely enclosed by city walls with no open edges): **2 points per tile + 2 points per Pennant**.
     - **Completed Monastery** (all 8 orthogonal and diagonal surrounding spaces occupied): **9 points** to its owner.
- **Game End & Final Scoring:**
  - The game ends immediately after the turn in which the last tile is placed (or when no placeable tiles remain in the stack).
  - **Incomplete Roads:** **1 point per tile** to majority meeple holder(s).
  - **Incomplete Cities:** **1 point per tile + 1 point per Pennant** to majority meeple holder(s).
  - **Incomplete Monasteries:** **1 point + 1 point per occupied adjacent tile** (orthogonal or diagonal, max 8) to the meeple owner.
  - **Fields (Farmers):** For each connected field component with at least 1 farmer, the player(s) with the most farmers in that field score **3 points per distinct completed City** bordering that field.
  - Highest total score wins (ties share victory).

## Setup
- Supports 2–5 players on the authoritative `turn` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
