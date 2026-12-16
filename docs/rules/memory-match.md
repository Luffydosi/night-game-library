# Memory Match

- **Slug:** `memory-match`
- **Engine:** `cards`
- **Players:** 2–5 (native)
- **Section:** 6

## Official Rules
1. Grid of matching rank-and-color card pairs from a standard deck:
   - **Easy:** 8 pairs (16 cards, 4×4)
   - **Medium:** 15 pairs (30 cards, 6×5)
   - **Hard:** 24 pairs (48 cards, 8×6)
2. Server masks all face-down card identities (`view()` sends `null` for unflipped slots).
3. Active player flips 2 face-down cards (`flip`).
   - **Matching pair (same rank & suit color):** Active player claims the pair (+1 point) and **keeps their turn** to flip again.
   - **Mismatch:** Cards remain briefly visible for all players to memorize before `ack_mismatch` hides them and passes the turn clockwise.
4. Most pairs claimed when all pairs are matched wins.
