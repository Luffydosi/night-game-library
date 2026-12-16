# Mind Meld

- **Slug**: `mind-meld`
- **Players**: 2–5 (`native`)
- **Engine**: `word`

## Official Rules
1. A match consists of **3 rounds**. Each round begins with a seed pair of words: **Prompt A** and **Prompt B**.
2. **Simultaneous Bridge (`submitting`)**: Every player secretly submits **1 word** meant to bridge **Prompt A** and **Prompt B**. Other players' words stay hidden until everyone submits (or the attempt timer expires).
3. **Convergence Check (Fuzzy Match)**:
   - Once all players have submitted, the server reveals all words and compares pairs using `isFuzzyGuessMatch`.
   - **MIND MELD!** If **any two (or more) players** converge on the same word, the round immediately enters **Reveal**: matching players earn **+3 points** each and the group earns **+1 group point** (awarded to every player).
   - **No Match:** Two of the revealed words become the new **Prompt A** and **Prompt B** for the next attempt (Attempts `2`–`4`).
4. **Attempt Limit**: Each round allows up to **4 attempts**. If no pair of players converges by Attempt 4, the round ends in **Reveal** with no meld points awarded.
5. **Next Round & Win Condition**: Advancing from **Reveal** (`next_round` or timeout) starts the next round until all **3 rounds** finish. Highest total score wins.

## Setup
- Supports 2–5 players on the authoritative `word` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/mind-meld/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
