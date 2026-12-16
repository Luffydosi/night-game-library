# Chrome Dino — Multiplayer Survival Race Rules

## Players
- **2–5 players**, running side-by-side through the same deterministic endless desert obstacle course (`20 Hz` server tick).

## Controls & Obstacles
- **Jump (`fire`, `Space`, `W`, `Up`):** Launches your Dino upward into a parabolic gravity arc (`vy = -460`, `g = 1150 px/s²`).
- **Duck (`dy > 0`, `S`, `Down`):** Crouches hitbox low to clear mid-air **Pterodactyl** flyers!
- **Ground Cacti** (small, tall, cluster) & **Flying Pterodactyls** scroll left at gradually accelerating speed (`290 -> 540 px/s`).

## End Condition
- Colliding with an obstacle eliminates your Dino while survivors continue racking up distance score (`meters`).
- Last Dino running wins! (Simultaneous collision breaks ties by distance score; target 1,500m marathon cap).
