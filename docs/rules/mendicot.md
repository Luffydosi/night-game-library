# Mendicot

- **Slug:** `mendicot`
- **Engine:** `cards`
- **Players:** 4 (2v2 partnerships: Seats 0+2 vs Seats 1+3; 5 online via Winner Stays)
- **Section:** 15

## Official Rules
1. Standard 52-card deck (`A` high), 13 cards dealt to each of the 4 players.
2. **Hukum (Trump):** No trump is set initially. The **first time any player is void in the led suit** and plays an off-suit card, that card's suit immediately becomes **Trump (`Hukum`)** for the rest of the deal!
3. Players must follow the led suit if able. Highest Trump wins the trick; otherwise highest card of the led suit wins. The trick winner leads next and claims any **`10`s (Mendis)** captured in the trick.
4. **Winning the Deal:**
   - **3 or 4 Mendis** wins (`4/4` = **Mendikot!**).
   - **2–2 tie in Mendis:** Team with **majority tricks (`7+`)** wins!

## Setup
- Supports 4–4 players on the authoritative `cards` engine (winner-stays mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/mendicot/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
