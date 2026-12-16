# Uno

- **Slug:** `uno`
- **Engine:** `cards`
- **Players:** 2–5 (native)
- **Section:** 12

## Official Rules
1. Standard 108-card deck (`createUnoDeck()`: four `0`s, two each `1–9`, `Skip`, `Reverse`, `Draw Two` per color, plus four `Wild` and four `Wild Draw Four`). Deal 7 cards each and flip a valid starter discard.
2. On your turn, play 1 card matching the active color, value, or any Wild — or draw 1 card (and play it immediately if playable, otherwise pass).
   - `Reverse` switches direction (and acts as `Skip` in 2-player matches per official rules).
   - `Wild Draw Four` is playable legally only without a matching active-color card and is **challengeable** by the next player (`challenge_wild4`: illegal bluff -> player draws 4; legal -> challenger draws 6 and loses turn).
   - Call `"Uno!"` when down to 1 card; opponents may tap `"Catch Uno!"` before the next play to force a `+2` penalty.
3. First player to empty their hand scores opponents' remaining cards (`0–9 = face`, `Skip/Reverse/Draw2 = 20`, `Wild/Wild+4 = 50`). First to `500` pts (configurable) wins.

## Setup
- Supports 2–5 players on the authoritative `cards` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
