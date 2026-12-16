# Splatoon — Live Turf War Arena Rules

## Players
- **2–5 inklings** competing in a live `24 × 16` Turf War arena (`20 Hz` server tick).

## Controls & Mechanics
- **Move (`dx, dy` or pointer aim):** Moves across tiles; moving over your own ink color grants a `+40%` speed boost.
- **Spray Ink (`fire` / `Space`):** Paints your current tile and ahead cone (`radius 1.5`) in your signature neon color, overwriting rival ink!
- **Ink Bomb / Splashdown (`ability` / `Shift`):** Periodic cooldown burst painting a `3×3` cross around your position and splatting close-range rivals back to spawn!

## Win Condition
- Most tiles painted in your color when the Turf War timer (`600` ticks / `30s`) finishes wins!

## Setup
- Supports 2–5 players on the authoritative `live` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Runs as an active real-time / physics simulation (`tick` at 20 Hz on server) responding to player inputs and direct actions.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/splatoon/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** Real-time / physics rounds pause cleanly via `match_pause` and recover safely across idle drops. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
