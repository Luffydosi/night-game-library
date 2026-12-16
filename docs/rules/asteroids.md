# Asteroids — Multiplayer Arcade Rules

## Players
- **2–5 players**, each piloting a delta starfighter (`3` lives each) in a shared **800 × 520** toroidal wraparound asteroid field (`20 Hz` server tick).

## Controls & Physics
- **Turn (`dx`):** Rotate left/right.
- **Thrust (`dy < 0`, `W`, `Up`):** Forward inertial thruster with gentle drag and edge wraparound (`x mod 800`, `y mod 520`).
- **Fire (`fire`, `Space`):** Shoot plasma bolts (`max 4` active shots per ship).
- **Hyperspace (`ability`, `Shift`):** Emergency teleport jump to a random sector!

## Scoring & End Condition
- Large asteroids (`+20 pts`) split into 2 Medium (`+50 pts`), which split into 2 Small (`+100 pts`). Destroying rival ships grants `+150 pts`.
- Losing all 3 lives eliminates a pilot. Match ends when `<= 1` pilot remains alive or when the wave score cap is cleared — highest score among survivors/pilots wins!

## Setup
- Supports 2–5 players on the authoritative `live` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/asteroids/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** Real-time / physics rounds pause cleanly via `match_pause` and recover safely across idle drops. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
