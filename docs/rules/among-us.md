# Among Us — Live Ship Deduction & Tasks Rules

## Players & Secret Roles
- **4–5 players** onboard **The Skeld** (6 connected ship bays: *Cafeteria*, *MedBay*, *Reactor*, *Electrical*, *Storage*, *Navigation*, on an `800 × 500` map with walls and corridors).
- Server secretly deals **1 Impostor** and **3–4 Crewmates** (`view()` **never leaks** who the Impostor is to Crewmates or spectators!).

## Live Mechanics (`20 Hz` Tick + Meetings)
- **Crewmates (`dx, dy`, pointer tap):** Navigate to your 3 assigned Task stations and press **Task / Use (`ability` / button)** to charge the shared Crew Task Bar (`100%`). If killed, Crewmates drop a body and continue as Ghosts (can finish tasks, cannot vote).
- **Impostor (`fire` / `Kill` button):** Eliminates an adjacent living Crewmate (12s cooldown) and can trigger Sabotage/Vents.
- **Report Body / Emergency Meeting:** Pressing **Report / Meeting (`fire` for Crewmates or Emergency Button in Cafeteria)** pauses live ship movement into a quick **Vote Phase** where alive players pick a suspect (or `Skip`); plurality ejects that player and reveals role if eject ends the game.

## Win Conditions
- **Crewmates win** if all tasks reach `100%` OR the Impostor is ejected!
- **Impostor wins** if living Crewmates drop to `<= living Impostors` (`1v1`).

## Setup
- Supports 4–5 players on the authoritative `live` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Runs as an active real-time / physics simulation (`tick` at 20 Hz on server) responding to player inputs and direct actions.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/among-us/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** Real-time / physics rounds pause cleanly via `match_pause` and recover safely across idle drops. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
