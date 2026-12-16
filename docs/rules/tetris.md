# Tetris — Official 7-Bag & Multiplayer Attack Rules

## Players
- **2–5 players**, each playing on an official **10 × 20** matrix simultaneously (`20 Hz` server tick).

## Official Mechanics & Controls
- **7-Bag Randomizer:** Fair shuffled permutations of `[I, O, T, S, Z, J, L]` so every piece arrives regularly without starvation.
- **Controls (`dx`, `dy`, `fire`, `ability`):**
  - `dx`: Shift tetromino left/right (`Left`/`Right` or `A`/`D`).
  - `dy > 0`: Soft drop faster; `dy < 0` or `ability` (`Shift`): Rotate clockwise cleanly with horizontal wall-kick.
  - `fire` (`Space`): **Hard Drop** immediately to ghost landing row!
- **Scoring & Multiplayer Garbage:**
  - 1 line = `100 pts`, 2 lines = `300 pts` (**+1 garbage line** sent to next opponent), 3 lines = `500 pts` (**+2 garbage lines**), 4-line **Tetris** = `800 pts` (**+4 garbage lines** with random gap column).

## End Condition
- Topping out above row 0 eliminates the player; last survivor (or highest score at target cap) wins!
