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
