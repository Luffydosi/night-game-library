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

## Setup
- Supports 2–5 players on the authoritative `live` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Runs as an active real-time / physics simulation (`tick` at 20 Hz on server) responding to player inputs and direct actions.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/bomberman/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** Real-time / physics rounds pause cleanly via `match_pause` and recover safely across idle drops. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
