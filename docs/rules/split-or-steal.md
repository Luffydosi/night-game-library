# Split or Steal

- **Slug:** `split-or-steal`
- **Engine:** `secret`
- **Players:** 2 active players (3–5 supported via Winner Stays rotation in RoomDO)
- **Section:** 8, 14

## Official Rules (*Golden Balls* Format)
1. Two active players compete across **3 escalating jackpot rounds** (`100`, `200`, `400` points; configurable via `targetRounds`). Spectators see round progress and locked statuses but never secret ball choices.
2. Each round opens in the `decide` phase. Players may negotiate in chat or voice call before secretly choosing their Golden Ball: **Split** or **Steal**.
3. Server keeps both choices strictly hidden (`ownChoice` shown only to the chooser; opponents and spectators see only whether each player has locked in).
4. Once both players lock in, both balls open simultaneously (`reveal` phase):
   - **Both Split:** Each player wins `50%` of the round pot.
   - **One Steals, One Splits:** The stealer wins `100%` of the round pot; the splitter wins `0`.
   - **Both Steal:** Both walk away with `0` for that round.
5. After the final round, highest total winnings wins (ties share top placement).

## Setup
- Supports 2–2 players on the authoritative `secret` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/split-or-steal/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
