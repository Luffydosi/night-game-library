# Fibbage

- **Slug**: `fibbage`
- **Players**: 2–5 (`native`)
- **Engine**: `secret` + `questionBank`

## Official Rules
1. Matches span **3 escalating rounds**: Round 1 (**500 pts**), Round 2 (**1,000 pts**), and Final Fibbage Round 3 (**1,500 pts**).
2. Each round draws an unseen blank-fill weird-fact prompt from `fibbage` (group `card_seen`). The real answer stays strictly hidden on the server until reveal.
3. **Write a Lie**: Every player secretly submits a plausible bluff to fill the blank. The server rejects any submission that matches the true answer (`Too close to the truth!`). Lies stay hidden from other players.
4. **Fool & Find**: The server shuffles all submitted lies together with the real Truth (with attribution hidden). Each player secretly picks an option — **you cannot vote for your own lie**.
5. **Reveal & Score**: Guessing the real Truth awards round points (`500` / `1,000` / `1,500`). Fooling any opponent into picking your lie awards you that same round point value **per fooled opponent**.
6. Highest score after Round 3 wins.

## Setup
- Supports 2–5 players on the authoritative `secret` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/fibbage/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
