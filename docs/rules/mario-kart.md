# Mario Kart — Top-Down Circuit Race & Item Boxes

## Players
- **2–5 racers** driving iconic racers (**Mario, Luigi, Peach, Yoshi, Toad, Bowser**) across **4 circuits** (**Mario Circuit, Koopa Troopa Beach, Bowser's Castle, Rainbow Road**) in **50cc / 100cc / 150cc** speed classes (`800 × 520` banked loop, 3 laps).

## Controls & Items (`20 Hz` Server Tick)
- **Steer (`dx`):** Left/Right steering; sustained hard turns build a **Drift Mini-Turbo**.
- **Accelerate / Brake (`dy`, `fire`):** Forward throttle (`Space` or `W`/`Up`), grass off-track slowdown outside main asphalt track. Collect **Track Coins** (up to 10) to boost top speed.
- **Item Boxes & Use (`ability`, `Shift`):** Driving through glowing `?` item boxes grants **Mushroom**, **Triple Mushroom**, **Banana Peel**, **Green Shell**, homing **Red Shell**, or invincible **Super Star**!

## End Condition
- First racer to clear all checkpoints for **3 laps** wins (with podium rankings by `(lap * 4 + checkpoint)` + finish order).

## Setup
- Supports 2–5 players on the authoritative `live` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Runs as an active real-time / physics simulation (`tick` at 20 Hz on server) responding to player inputs and direct actions.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/mario-kart/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** Real-time / physics rounds pause cleanly via `match_pause` and recover safely across idle drops. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
