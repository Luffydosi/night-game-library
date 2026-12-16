# Bowling (Official 10-Pin) — Rules & Physics Adaptation

## Players
- **2–5 players**, taking turns frame-by-frame across **10 official frames**.

## Server Rigid-Body Physics (`@ngl/engines`)
- Each throw rolls a heavy bowling ball (`radius = 12`, `mass = 10`) up a `160 × 520` oiled wooden lane into the standard triangular **10-pin** formation (Rows 1–4: pin 1 headpin, pins 2–3, pins 4–6, pins 7–10).
- Player configures:
  - **Lane Offset (`laneX`):** `-52..+52` from center.
  - **Aim Angle (`angleDeg`):** `-14..+14` degrees.
  - **Hook / Spin (`spin`):** `-1..+1` lateral curve applied down the lane.
  - **Power (`power`):** `0.55..1.0`.
- The server integrates `stepPhysicsWorld` (`createPhysicsWorld` + ball-pin & pin-pin domino collisions + slight RNG lane micro-variance) and marks any pin knocked past the deck threshold or displaced/accelerated above knockover threshold (`speed >= 38` or displacement `>= 14 px`) as **fallen**.

## Official 10-Frame Scoring
- **Frames 1–9:** Up to 2 deliveries per frame.
  - **Strike (`X`):** All 10 pins on ball 1 -> `10 + next 2 rolls`. Turn passes immediately.
  - **Spare (`/`):** All remaining pins cleared on ball 2 -> `10 + next 1 roll`.
  - **Open Frame:** Sum of pins knocked in ball 1 + ball 2.
- **Frame 10:**
  - Ball 1 Strike awards 2 bonus fill balls (racking fresh 10 pins whenever cleared).
  - Ball 1 + Ball 2 Spare awards 1 bonus fill ball (on a fresh rack).
  - Open frame ends after Ball 2.
- Maximum official score: **300** (12 strikes). Highest score after Frame 10 wins!

## Setup
- Supports 2–5 players on the authoritative `physics` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/bowling/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
