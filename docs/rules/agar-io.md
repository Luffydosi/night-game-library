# Agar.io — Official Cell Absorption & Split Rules

## Players & Arena
- **2–5 human players** plus AI roaming cells inside a `1200 × 900` petri dish stocked with colorful nutrient pellets (`20 Hz` server tick).

## Controls & Mechanics
- **Move (`dx, dy` or pointer `aimX, aimY`):** Larger cells move gradually slower (`speed ~ 230 / sqrt(mass / 25)`).
- **Absorb:** A cell absorbs any pellet or rival cell whose radius is strictly smaller (`r_attacker > r_victim * 1.15`), gaining full mass!
- **Split (`fire` / `Space`):** Splits your main cell (when mass `>= 40`) in half, lunging one daughter cell rapidly toward your aim vector; split pieces re-merge after 8 seconds.
- **Eject Mass (`ability` / `Shift`):** Launches a small nutrient mass pellet forward.

## Win Condition
- Largest total mass across alive cells at round end (`900` ticks / `45s` or last giant survivor) wins!
