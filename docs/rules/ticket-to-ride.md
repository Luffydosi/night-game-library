# Ticket to Ride — Official Rules

- **Players:** 2–5 players.
- **Components:**
  - 45 colored train cars per player.
  - 110 Train Cards (12 each of Pink, White, Blue, Yellow, Orange, Black, Red, Green + 14 Rainbow Locomotives), 5 face-up display cards (auto-reset if ≥3 face-up cards are Locomotives).
  - Rail network map of 27 cities, 38 routes (lengths 1–6), and 30 Destination Tickets.
- **Setup:** Each player gets 45 trains, 4 Train Cards, and 3 Destination Tickets (must keep at least 2 before play starts).
- **Turn Actions (pick 1):**
  1. **Draw Train Cards:** Take 2 cards total (any face-up non-Locomotive or blind deck draw; taking a face-up Locomotive counts as your entire 1-card draw).
  2. **Claim a Route:** Spend matching colored Train Cards (Locomotives act as wild) equal to route length (grey routes accept any single color + Locomotives). Score route points immediately: `1→1, 2→2, 3→4, 4→7, 5→10, 6→15`. (With 2–3 players, only 1 track of a double-route may be claimed.)
  3. **Draw Destination Tickets:** Draw 3 tickets and keep at least 1.
- **End & Scoring:** When any player ends a turn with `≤ 2` trains, every player (including the trigger player) gets **1 final turn**. Add points for completed Destination Tickets (connected path between both cities using your claimed routes), subtract points for incomplete tickets, and award **`+10` Longest Continuous Path** bonus. Highest score wins.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/ticket-to-ride/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
