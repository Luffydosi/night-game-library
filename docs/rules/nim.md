# Nim

## Overview
Classic mathematical strategy game where players take turns removing objects from heaps.

## Setup
- Heaps: 4 heaps with `[1, 3, 5, 7]` stones.
- Players: 2–5.

## Turn Order & Legal Moves
- On your turn, choose one non-empty heap `heapIndex` (`0..3`) and remove `count` (`1..heapSize`) stones from it.
- Illegal moves: invalid heap, empty heap, `count < 1` or `count > heapSize`, or moving out of turn.

## End Condition & Scoring
- Normal play: the player who takes the **last** stone wins.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
