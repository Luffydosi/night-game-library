# Hearts

- **Slug:** `hearts`
- **Engine:** `cards`
- **Players:** 3–5 (native)
- **Section:** 6, 14

## Official Rules
1. **Deck Adaptation:**
   - **4 players:** Standard 52 cards (13 each).
   - **3 players:** Remove `2♦` (51 cards, 17 each).
   - **5 players:** Remove `2♦` and `2♣` (50 cards, 10 each).
2. **Card Passing:** Before play on each deal, players secretly pass 3 cards (`Left`, `Right`, `Across`/skip-2, `Hold` on 4th deal). `view()` masks opponents' hands and incoming passed cards until all players pass.
3. **Trick Play:** Holder of the lowest remaining Club (`2♣`, or `3♣` in 5-player mode) leads Trick 1. Players must follow led suit if able. Point cards (`Hearts` and `Q♠`) cannot be discarded on Trick 1 unless holding only point cards; `Hearts` cannot be led until broken (unless leader holds only `Hearts`).
4. **Scoring & Shoot the Moon:** Each `Heart = 1`, `Q♠ = 13`. Capturing all `26` points **Shoots the Moon** (`0` to shooter, `+26` to every opponent). Deals continue until a player hits `100` pts (configurable via `targetScore`); **lowest score wins**.

## Setup
- Supports 3–5 players on the authoritative `cards` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/hearts/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
