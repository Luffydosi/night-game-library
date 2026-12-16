# Spin the Bottle

- **Slug**: `spin-the-bottle`
- **Players**: 2–5 (`native`)
- **Engine**: `prompts` + `questionBank`

## Official Rules
1. Players sit evenly spaced around a circular virtual table.
2. On your turn as the spinner, optionally pick **Truth**, **Dare**, or **Random**, then spin the bottle.
3. The server picks a target player (never the spinner themselves) and animates the bottle pointer smoothly to that player's sector.
4. The targeted player draws an unseen prompt card from the `spin-the-bottle` bank (single-target `card_seen`, room content-mode gated).
5. Group-approved skips (`skip_accepted`) deal a replacement card to the same target player.
6. Completing the prompt earns **+1 point**; passing forfeits the point. After the configured cycles of spins (default 3 rounds), highest score wins.

## Setup
- Supports 2–5 players on the authoritative `prompts` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/spin-the-bottle/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.
