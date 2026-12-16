# ★ Zombie Last Stand

## Setup
- Co-op top-down live survival shooter (`800×500` arena, 2–5 players) across `ZLS_MAX_WAVES = 10` (`packages/games/src/zombie-last-stand/rules.ts`).
- Survivors spawn at fixed defensive positions with full HP, ammo, distinct `SURV_COLORS`, and `walker`/`runner`/`brute` wave queues scaling cleanly by `playerCount`.

## Turn Structure & Controls
- Real-time 20 Hz server simulation (`tick`):
  - **Input (`live_input`):** `dx`, `dy` movement, optional manual `aimX/aimY`, `fire`, and `ability` (interact/revive).
  - **Downed & Revive:** At 0 HP, a survivor becomes `downed` with a countdown window (`downedTimerTicks`); healthy teammates standing close charge `reviveProgressTicks` to revive them before death!
  - **Between Waves:** Each cleared wave enters a brief between-wave shop where players can select `{ type: 'upgrade', choice: 'heal' | 'fast-reload' | 'spread' }`.

## Legal & Illegal Moves
- Dead or spectators cannot move/shoot/choose upgrades; `upgrade` is legal only during `betweenWaveTicks > 0`; `{ type: 'forfeit' }` ends the run gracefully.

## Scoring
- `kills * 10 + (coopWin ? 100 : 0)`, returning `coopWin: true` if Wave 10 is cleared or `coopWin: false` if all survivors die (`buildScoreResult`).

## End Condition
- **Win:** All 10 waves cleared (`wave === 10` with 0 zombies and 0 pending spawns).
- **Loss:** Every survivor `dead === true`, or all active players forfeit.

## Tie-Breakers
- Pure cooperative outcome (`coopWin` awards shared team Night Points; kills act as individual mvp stat).

## Player Counts & Adaptation
- 2–5 co-op native (`buildWaveQueue` scales zombie counts with `playerCount / 2`).

## Disconnects, Timeouts & Edge Cases
- Live loop pauses automatically on `match_pause` or zero WebSockets and marks aborted matches `aborted_eviction` if DO evicts mid-live match.
- Individual player drops trigger 2-minute disconnect hold while surviving teammates hold the line.
