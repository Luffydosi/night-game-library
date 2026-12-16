# Azul — Official Rules

- **Players:** 2–4 native (winner-stays rotation at 5 online).
- **Components:** 100 resin-style tiles (20 each of Blue, Yellow, Red, Black, Teal), 5 / 7 / 9 Factory Displays (for 2 / 3 / 4 players) holding 4 tiles each, 1 Starting Player (`-1`) marker, and per-player boards with 5 Pattern Lines (sizes 1–5), a 5×5 staggered Wall, and a 7-slot Floor Line (`-1, -1, -2, -2, -2, -3, -3`).
- **Factory Offer Phase:**
  - On your turn, either pick **all tiles of 1 color** from a Factory Display (pushing the remaining tiles to the Center) OR pick **all tiles of 1 color** from the Center (first player to pick from Center each round takes the `-1` marker onto their Floor Line and goes first next round).
  - Place picked tiles into one Pattern Line (right-to-left) that has no conflicting color and whose Wall row does not already contain that color; excess tiles (or all tiles if placed directly) drop to the Floor Line.
- **Wall Tiling & Scoring:**
  - When all Factories and Center are empty, any full Pattern Line moves its rightmost tile onto its matching color slot on the 5×5 Wall, scoring `1` point (or sum of contiguous horizontal + vertical connected line lengths); leftover tiles go to the discard lid.
  - Subtract Floor Line penalties (score never drops below 0).
  - Refill Factories from the bag (reshuffling lid if needed).
- **End & Bonuses:** Game ends after a round in which at least one player completes a horizontal row of 5 Wall tiles. Add `+2` per complete row, `+7` per complete column, and `+10` per complete color (all 5). Tie-breaker: most complete horizontal rows.

## Setup
- Supports 2–4 players on the authoritative `turn` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/azul/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
