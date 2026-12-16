# Slither.io — Official Live Arena Rules

## Players & Arena
- **2–5 human players** plus roving AI arena snakes inside an enclosed `1200 × 900` glowing pellet field (`20 Hz` server tick).

## Controls & Mechanics
- **Steer (`dx` / pointer `aimX, aimY`):** Smooth angular steering; your head leaves a glowing polyline body trail of segments spaced by `10 px`.
- **Boost (`fire` / `ability` / `Space`):** Increases cruise speed from `155` to `260 px/s` while shedding small glowing tail pellets (requires length `> 10`).
- Eating ambient or dropped pellets increases your snake's mass/segment count (`+1` to `+3`).
- Crashing your head into any other snake's body segments or the arena border bursts your snake into valuable pellets (`death`)! Eliminated snakes may respawn once cleanly or spectate; after round timer (`45s` / 900 ticks) or last survivor, highest total score (`length + eliminations * 25`) wins.
