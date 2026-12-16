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

## Setup
- Supports 2–5 players on the authoritative `live` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Runs as an active real-time / physics simulation (`tick` at 20 Hz on server) responding to player inputs and direct actions.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/chrome-dino/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** Real-time / physics rounds pause cleanly via `match_pause` and recover safely across idle drops. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
