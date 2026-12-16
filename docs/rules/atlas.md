# Atlas

- **Slug**: `atlas`
- **Players**: 2–5 (`native`)
- **Engine**: `word`

## Official Rules
1. Each player starts with **2 lives** (`❤️`). A random geographical seed place (such as `INDIA`) opens the chain and sets the starting target letter to its last letter.
2. On your turn, submit a real geographical place from the curated Atlas dictionary (`ATLAS_PLACES`: Countries, Capitals, Major World Cities, Rivers, Mountains, and Continents) that:
   - Starts with the current **required letter** (the last letter of the previous named place), and
   - Has **not** already been named in the current match.
3. Naming a valid place adds it to the chain, updates the required letter to its last letter, and advances the turn to the next active player.
4. If a player cannot name a valid place, they may **Pass** (`pass_turn`) — or time out — which costs **1 life** and advances the turn without changing the required letter. A player with `0` lives is eliminated.
5. **End Condition**: The match ends when only **1 survivor** remains OR `turnsPlayed >= players.length * 6`.
6. **Scoring**: Each player scores `(places named × 10) + (remaining lives × 15)`. Highest points wins.
