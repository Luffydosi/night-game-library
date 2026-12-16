# Slither.io — Official Live Arena Rules

## Players & Arena
- **2–5 human players** plus roving AI arena snakes inside an enclosed `1200 × 900` glowing pellet field (`20 Hz` server tick).

## Controls & Mechanics
- **Steer (`dx` / pointer `aimX, aimY`):** Smooth angular steering; your head leaves a glowing polyline body trail of segments spaced by `10 px`.
- **Boost (`fire` / `ability` / `Space`):** Increases cruise speed from `155` to `260 px/s` while shedding small glowing tail pellets (requires length `> 10`).
- Eating ambient or dropped pellets increases your snake's mass/segment count (`+1` to `+3`).
- Crashing your head into any other snake's body segments or the arena border bursts your snake into valuable pellets (`death`)! Eliminated snakes may respawn once cleanly or spectate; after round timer (`45s` / 900 ticks) or last survivor, highest total score (`length + eliminations * 25`) wins.

## Setup
- Supports 2–5 players on the authoritative `live` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Runs as an active real-time / physics simulation (`tick` at 20 Hz on server) responding to player inputs and direct actions.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/slither-io/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** Real-time / physics rounds pause cleanly via `match_pause` and recover safely across idle drops. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
