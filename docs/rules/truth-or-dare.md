# Truth or Dare

- **Slug**: `truth-or-dare`
- **Players**: 2–5 (`native`)
- **Engine**: `prompts` + `questionBank`

## Official Rules
1. Players take turns clockwise around the table.
2. On your turn, choose either **Truth** (answer honestly) or **Dare** (perform the dare).
3. The server draws an unseen card matching your chosen kind (`truth` or `dare`), current difficulty level (`easy`, `medium`, `hard`, or `wild`), and room content gate (`veg` vs `70% nonveg / 30% veg` in opted-in adult mode). Cards never repeat for that player (`card_seen`, single-target scope).
4. **Safety & Skips**: Dares involve no nudity, no sexual acts, and no harm. Any player may propose a group skip; if accepted by the room (`skip_accepted`), the server deals a replacement card of the same kind and the player still takes their turn.
5. Completing a Truth or Dare scores **+1 point**; forfeiting scores **0 points**.
6. Match lasts a set number of full cycles around the group (default 3 rounds). Highest total points wins.

## Setup
- Supports 2–5 players on the authoritative `prompts` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/truth-or-dare/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.
