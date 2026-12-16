# Bomberman — Official Grid Arena Rules

## Players
- **2–5 players** spawning in corners/edges of a **13 × 11** arena (`W×H`) populated with indestructible pillars (at even coordinates) and breakable brick crates.

## Controls & Mechanics (`20 Hz` Server Tick)
- **Move (`dx`, `dy`, pointer tap):** Grid-assisted smooth tile sliding (`A`/`D`/`W`/`S` or Arrows or virtual buttons).
- **Place Bomb (`fire`, `Space`):** Drops a bomb on your current tile (starts at `1` max concurrent bomb, blast radius `2`). Bombs detonate after `36` ticks (`1.8s`), or chain-detonate when hit by another explosion!
- **Powerups:** Destroyed brick crates drop **+Bomb** (extra simultaneous bomb) and **+Fire** (+1 blast radius).
- **Blast Waves:** Cross-shaped flames travel N/S/E/W up to `range` tiles, stopped by concrete pillars or breaking brick crates, and eliminating any bomber caught inside.

## End Condition
- Last Bomberman standing wins (or simultaneous wipe resolves by crate/survival score).
