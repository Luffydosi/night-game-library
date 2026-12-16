# Go (9×9)

- **Players:** 2 (Black and White on a 9×9 intersection grid)
- **Turn:** Place a stone on an empty intersection or pass.
- **Capture & Ko:** Adjacent opponent groups with 0 liberties are captured. Suicide is illegal unless it captures; simple Ko (immediate board-state repetition) is forbidden.
- **Win:** Game ends after two consecutive passes; area scoring (stones + surrounded empty territory + 5.5 komi for White) determines the winner.

## Setup
- Supports 2–2 players on the authoritative `turn` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
