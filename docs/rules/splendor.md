# Splendor — Official Rules

- **Players:** 2–4 native (winner-stays rotation at 5 online).
- **Components:**
  - Gem tokens: 4 per color (Emerald, Sapphire, Ruby, Diamond, Onyx) for 2p, 5 per color for 3p, 7 per color for 4p, plus 5 Gold (wild) tokens.
  - 90 Development Cards in 3 Tiers (40 Level 1, 30 Level 2, 20 Level 3), 4 face-up per tier.
  - 10 Noble Tiles (`players + 1` revealed at start; each worth 3 Prestige).
- **Turn Actions (pick 1):**
  1. Take **3 gem tokens of different colors** (or fewer if fewer than 3 colors remain in supply).
  2. Take **2 gem tokens of the same color** (only if at least 4 of that color are in the supply).
  3. **Reserve 1 Development Card** (face-up or top of a tier deck; max 3 reserved in hand) and gain **1 Gold token** if available.
  4. **Purchase 1 face-up or reserved Development Card** by paying its cost in tokens (minus permanent gem discounts from owned cards; Gold tokens cover any shortage).
- **10-Token Limit:** If a player ends a take/reserve with more than 10 tokens, they return excess tokens to the supply until holding 10.
- **Noble Visit:** At the end of a turn, if permanent card bonuses meet or exceed a revealed Noble's requirements, 1 Noble automatically visits (+3 Prestige).
- **End & Scoring:** When any player reaches **15+ Prestige**, finish the current round so every player has equal turns. Highest Prestige wins; tie-breaker is fewest purchased Development Cards.

## Setup
- Supports 2–4 players on the authoritative `turn` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/splendor/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
