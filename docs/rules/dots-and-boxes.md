# Dots and Boxes

## Overview
Players take turns drawing horizontal or vertical edges between dots on a 4×4 box grid (5×5 dots).

## Setup
- Grid: 4×4 boxes (5×5 dots).
- Edges: 20 horizontal edges (`h:0..19`) and 20 vertical edges (`v:0..19`), initially unclaimed.
- Players: 2–5.

## Turn Order & Legal Moves
- On your turn, claim any unclaimed edge (`kind: 'h' | 'v'`, `index: 0..19`).
- If claiming that edge completes 1 or 2 boxes (all 4 surrounding edges claimed), you score +1 point per completed box and **take another turn**.
- Otherwise, turn passes to the next player.
- Illegal moves: claiming an already-claimed edge, out-of-bounds index, or moving out of turn.

## End Condition & Scoring
- Game ends when all 16 boxes are claimed.
- Highest score wins; ties are shared.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `{ type: "forfeit" }` concessions are supported cleanly alongside `match_abort`.
