# Hand Cricket

- **Slug:** `hand-cricket`
- **Engine:** `secret`
- **Players:** 2 active players (3–5 supported via Winner Stays rotation in RoomDO)
- **Section:** 12

## Official Rules
1. **Toss:** Player 1 calls `Odd` or `Even`, and both players secretly throw `1–6` fingers. If `(p1 + p2) % 2` matches the call, Player 1 wins the toss; otherwise Player 2 wins. Toss winner chooses to **Bat** or **Bowl** first (`choose_role`).
2. **Innings 1:** On each ball, Batter and Bowler secretly choose `1–6` fingers simultaneously (`view()` hides the opponent's pending finger throw until both lock in).
   - **Same finger number (`batter === bowler`):** **OUT!** 1 wicket falls; `0` runs scored.
   - **Different finger numbers:** Batter scores runs equal to their chosen finger value (`1`–`6`).
   - Innings ends at **2 wickets** (configurable via `wickets`) or after **30 balls** (5 overs cap).
3. **Innings 2 (Chase):** Roles swap. Chasing Batter tries to reach `innings1Runs + 1` before losing all wickets or exhausting 30 balls. Reaching the target ends the match immediately with a victory for the chaser.
4. **Match End:** Higher runs wins (equal runs after both innings ends in a draw).

## Setup
- Supports 2–2 players on the authoritative `secret` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/hand-cricket/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
