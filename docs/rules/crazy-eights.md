# Crazy Eights

- **Slug:** `crazy-eights`
- **Engine:** `cards`
- **Players:** 2–5 (native)
- **Section:** 6

## Official Rules
1. Standard 52-card deck: deal **7 cards** each for 2 players, **5 cards** each for 3–5 players. Flip 1 non-8 starter card to begin the discard pile.
2. On your turn:
   - Play 1 card matching the active suit or top discard rank, OR play any **8** (wild) and declare the next active suit (`spades`, `hearts`, `diamonds`, `clubs`).
   - If unable to play, draw from the stock (`draw_card`, reshuffling all discard cards except the top card when stock empties) until a playable card is drawn or both stock and recyclable discard are exhausted, then pass (`pass_turn`).
3. First player to empty their hand wins the deal and scores opponents' remaining cards (`8 = 50`, `K/Q/J/10 = 10`, `A = 1`, `2–9 = face value`). Play deals until a player reaches the target score (`100` pts default).
