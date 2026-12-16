# King's Cup (Without Drinks)

- **Slug:** `kings-cup`
- **Engine:** `cards`
- **Players:** 2–5 (native)
- **Section:** 21

## Official Non-Drink Party Rules
1. Shuffle a standard 52-card deck face-down into a circular ring surrounding the central **Golden King's Cup** (`view()` strips identity of undrawn ring slots).
2. Players take turns drawing any remaining card from the ring (`draw_card`).
3. Each rank triggers its official party prompt from `KINGS_CUP_RULES_PACK`:
   - `2` You, `3` Me, `4` Floor, `5` Guys, `6` Chicks, `7` Heaven, `8` Mate, `9` Rhyme, `10` Categories, `A` Waterfall, `J` NHIE / Thumb Master, `Q` Question Master, `K` King's Cup Rule.
4. Players resolve the prompt (`resolve_turn`, marking who picked up a playful dare/penalty token if applicable — `You`, `Me`, `Floor`, `Heaven`, or custom) and advance clockwise.
5. Drawing the **4th King** fills and spills the Grand King's Cup Dare (+3 Cup tokens) and ends the match; lowest total Cup tokens wins (`rankOrder: 'asc'`).

## Setup
- Supports 2–5 players on the authoritative `cards` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/kings-cup/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
