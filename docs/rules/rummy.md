# Rummy (Indian 13-Card)

- **Slug:** `rummy`
- **Engine:** `cards`
- **Players:** 2–5 (native)
- **Section:** 6

## Official Rules
1. Two standard 52-card decks + 2 printed Jokers (`106` cards total). Deal **13 cards** to each player; turn 1 open card face-up as the **Cut Wild Joker** (all cards sharing its rank act as wild jokers alongside printed Jokers) and flip 1 starter discard.
2. On your turn: **Draw 1** card from the stock pile (or top of discard pile), then either **Discard 1** card OR **Declare** a winning 13-card meld arrangement alongside your 14th discard.
3. **Valid Declaration:** All 13 remaining cards arranged into valid sequences (runs of 3+ same-suit consecutive cards, `A-2-3` or `Q-K-A`) and sets (3–4 same-rank cards of distinct suits), containing **at least 2 sequences**, of which **at least 1 is a Pure Sequence** (zero Jokers/wilds).
4. **Scoring:** Valid declarer scores `0`; each opponent scores unmelded deadwood (`A/K/Q/J = 10`, `2–10 = face`, Jokers = `0`), **capped at 80 pts** (invalid Show penalty = `80`). Lowest total score wins.

## Setup
- Supports 2–5 players on the authoritative `cards` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/rummy/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
