# Cheat

- **Slug:** `cheat`
- **Engine:** `cards`
- **Players:** 2–5 (native)
- **Section:** 6

## Official Rules
1. Deal the entire 52-card deck evenly across all players (hidden hands via `sanitizeHandsForViewer`).
2. Rank sequence cycles `A → 2 → 3 → ... → K → A`. On your turn, select **1 to 4 cards** from your hand and play them face-down (`play_claim`), declaring them to be the current target rank.
3. Any opponent may challenge `"Cheat!"` (`call_cheat`) during the challenge window, or pass (`accept_claim`):
   - **Lying (any card in the last claim differs from the declared rank):** The claimer picks up the entire discard pile.
   - **Truthful (all played cards match the declared rank):** The challenger picks up the entire discard pile.
4. If the claimer now holds `0` cards after challenge resolution (either unchallenged or challenger proved wrong), they win immediately.
