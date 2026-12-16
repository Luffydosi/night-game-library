# Carrom — Official Rules & Physics Adaptation

## Players & Seating
- **2 players** (White vs Black) or **4 players** (2v2 cross-table partnerships). Groups of 3 or 5 use Winner-Stays rotation.

## Official Board & Pieces
- `600 × 600` square wooden board with **4 corner pockets** (`radius = 22`).
- Pieces placed in official center rosette: **9 White** Carrom men, **9 Black** Carrom men, and **1 Red Queen**.
- Active player positions their **Striker** (`radius = 18`, heavier mass `2.8`) along their baseline (`xOffset -150..+150`), picks aim angle & strike power (`0.3..1.0`), and shoots.

## Official Rules & Scoring
- **`@ngl/engines` 2D Physics (`createPhysicsWorld` + `stepPhysicsWorld`):** Integrates elastic coin collisions, corner pocket captures, and wooden board friction until all coins stop.
- Pocketing one or more of **your own pieces** without fouling awards an extra turn.
- **Queen Rule:** Pocketing the Red **Queen** (`3 pts`) requires **covering** it on the immediate subsequent pocket of your own coin (or same shot); otherwise the Queen returns to the center!
- **Striker Foul:** Pocketing the Striker returns 1 of your previously pocketed coins to center (if any) and passes the turn.
- **Win Condition:** First side to sink all 9 of its Carrom men (once Queen is covered or off-table) wins the board (`9 pts + 3 Queen bonus`). Max 40 shots safety cap ends with current piece counts.

## Setup
- Supports 2–4 players on the authoritative `physics` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/carrom/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
