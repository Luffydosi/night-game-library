# Teen Patti

- **Slug:** `teen-patti`
- **Engine:** `cards`
- **Players:** 2–5 (native)
- **Section:** 15

## Official Rules (Play Chips Only)
1. Everyone starts with `1,000` play chips (no real money). Each round opens with a `10`-chip **Boot** ante and deals 3 face-down cards each.
2. Players start **Blind** (`view()` keeps their own cards face-down until they tap **See Cards**!). Blind bets cost `1×` current stake (`Chaal` bets cost `2×` stake when Seen).
3. **Hand Rankings (High → Low):** Trail (`AAA` highest), Pure Sequence (`AKQ` > `A23` > ... > `432`), Sequence, Color (Flush), Pair, High Card.
4. Players may **Bet/Call**, **Pack** (fold), request a **Sideshow** (Seen vs previous Seen player; equal/lower hand folds), or **Show** when only 2 active players remain (or auto-Show at the `32×` pot cap). Highest chips after 6 deals wins!

## Setup
- Supports 2–5 players on the authoritative `cards` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/teen-patti/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
