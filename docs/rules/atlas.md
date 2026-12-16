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

## Setup
- Supports 2–5 players on the authoritative `word` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/atlas/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
