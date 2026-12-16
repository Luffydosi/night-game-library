# War

- **Slug:** `war`
- **Engine:** `cards`
- **Players:** 2 active players (3–5 supported via Winner Stays rotation in RoomDO)
- **Section:** 6

## Official Rules
1. Standard 52-card deck (`Ace` high: `2 < 3 < ... < K < A`), shuffled on the server and split 26 cards face-down to each player.
2. Each battle, both players simultaneously reveal their top card (`flip`).
   - Higher rank wins both cards (shuffled into the bottom of the winner's stack to prevent infinite cycles).
   - **Tie ("War!"):** Each player places **3 cards face-down** plus **1 card face-up** onto the battle pile (or all remaining cards if holding fewer than 4, keeping the last card face-up). Higher face-up card takes the entire War pot. Consecutive ties chain additional Wars.
3. First player to hold all 52 cards (or force opponent to 0 cards) wins. (Safety round limit 250 battles: highest card count wins.)

## Setup
- Supports 2–2 players on the authoritative `cards` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/war/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
