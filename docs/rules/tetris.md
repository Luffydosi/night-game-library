# Tetris — Official 7-Bag & Multiplayer Attack Rules

## Players
- **2–5 players**, each playing on an official **10 × 20** matrix simultaneously (`20 Hz` server tick).

## Official Mechanics & Controls
- **7-Bag Randomizer:** Fair shuffled permutations of `[I, O, T, S, Z, J, L]` so every piece arrives regularly without starvation.
- **Controls (`dx`, `dy`, `fire`, `ability`, `hold`):**
  - `dx`: Shift tetromino left/right (`Left`/`Right` or `A`/`D`).
  - `dy > 0`: Soft drop faster; `dy < 0` or `ability`: Rotate clockwise cleanly with horizontal wall-kick.
  - `fire` (`Space`): **Hard Drop** immediately to the **Ghost Piece** landing row!
  - `hold` (`C` / `Shift` / Hold button): Swap current piece with **Hold** slot once per lock, visible alongside the **3-Next** piece preview queue (`nextQueue`).
- **Scoring & Multiplayer Garbage:**
  - 1 line = `100 pts`, 2 lines = `300 pts` (**+1 garbage line** sent to next opponent), 3 lines = `500 pts` (**+2 garbage lines**), 4-line **Tetris** = `800 pts` (**+4 garbage lines** with random gap column).

## End Condition
- Topping out above row 0 eliminates the player; last survivor (or highest score at target cap) wins!

## Setup
- Supports 2–5 players on the authoritative `live` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Runs as an active real-time / physics simulation (`tick` at 20 Hz on server) responding to player inputs and direct actions.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/tetris/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** Real-time / physics rounds pause cleanly via `match_pause` and recover safely across idle drops. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
