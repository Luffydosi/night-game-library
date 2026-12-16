# Night Game Library — Session Handoff

**Last updated:** 2026-12-16
**Progress:** **63 `ready`** / **0 `beta`** / **54 `todo`** (out of 117 playable slugs / 112 canonical bible entries)

## Done
- **M0 (`cd94590`)**: Monorepo scaffolding (`apps/web`, `apps/worker`, `packages/{content,engines,games}`, `migrations/`), D1 schema (`0001_init.sql`), `cards.json` 418-card import & seed (`0002_seed_cards.sql`), `docs/status.md`.
- **M1 & M2 / Phase (a) (`1f5786f`)**: 8 shared engines (`turn`, `cards`, `prompts`, `secret`, `draw`, `word`, `physics`, `live`), Cloudflare Worker passphrase auth, `RoomDO` SQLite + WebSocket Hibernation, responsive PWA shell, Lobby, Chat, Card Editor, Custom Games, Physical Score Pad, Time Capsules, Report a Problem, and 21-viewport `phase-a.spec.ts`.
- **M3 / Phase (b) (`b26b82b`..`be3a5bf`) — 36/36 slugs `ready`**:
  - Expanded 17 question-card banks to 11,900 cards (`0003_sync_cards.sql`).
  - All 36 card, prompt, and secret-choice games implemented, leak-checked, 1,000-match simulated, and Playwright 21-viewport + reconnect verified.
- **M4 / Phase (c) Batches A–D (27/35 slugs `ready`)**:
  - **M4-A (`04c2b33`)**: `connect-four`, `connect-four-way`, `tic-tac-toe`, `triple-tac`, `dots-and-boxes`, `nim` (6 slugs).
  - **M4-B (`dfc2765`)**: `snakes-and-ladders`, `ludo`, `pig-dice`, `liars-dice`, `tambola`, `book-cricket` (6 slugs).
  - **M4-C (`32d6be0`)**: `chinese-checkers`, `battleship`, `chess` (`chess.js`), `draughts`, `othello`, `backgammon`, `mancala`, `go` (8 slugs).
  - **M4-D (verified & ready)**: `gomoku`, `nine-mens-morris`, `hex`, `quoridor`, `blokus`, `dominoes`, `sequence` (7 slugs). All 7 updated to crisp SVG `viewBox` / explicit flexbox UI and passing `m4d.test.ts` (7/7) + `phase-c-m4d.spec.ts` (21-viewport matrix + reload/reconnect).

## In Progress
- Completing **Milestone M4 / Phase (c)** by building **Batch M4-E (remaining 8 board/strategy slugs)**:
  - `catan` (2p *Catan for Two* + 3–4p base + 5p *5–6 Player Extension*)
  - `monopoly` (official rules, auctions, houses/hotels, mortgage, jail)
  - `ticket-to-ride` (45 trains, destination tickets, routes, longest path)
  - `carcassonne` (72 tiles, meeples, roads/cities/monasteries/farmers)
  - `splendor` (gem tokens, 3 tiers, reserve + gold, nobles)
  - `azul` (factories, center pot, pattern lines, 5×5 wall + bonuses)
  - `cluedo` (6 suspects, 6 weapons, 9 rooms, Case File hidden from views, suggestion refutation, accusation)
  - `risk` (42 territories, 6 continents, reinforce/attack/fortify, Risk cards)

## Next Step
1. Write `docs/rules/<slug>.md` for any M4-E game needing expanded rules, then implement Batch M4-E (`catan`, `monopoly`, `ticket-to-ride`, `carcassonne`, `splendor`, `azul`, `cluedo`, `risk`) in small committed sub-batches (e.g., M4-E1: `splendor`, `azul`, `cluedo`, `ticket-to-ride`; M4-E2: `catan`, `monopoly`, `carcassonne`, `risk`) with SVG `viewBox` boards, `m4e1`/`m4e2` unit + leak + 1,000-match sims, and Playwright 21-viewport + reconnect E2E. Update `packages/games/src/registry.ts`, `docs/status.md`, and `docs/HANDOFF.md` after each verified batch.
2. **Milestone M5 / Phase (d) (24 slugs)**:
   - Drawing/word/co-op: `pictionary`, `skribbl`, `gartic-phone`, `fake-artist`, `name-place-animal-thing`, `word-chain`, `antakshari`, `emoji-riddle`, `alibi`, `ktane` (with bundled Bomb Defusal Manual), `codenames` (4–5 teams + 2–3 *Codenames: Duet*), `wavelength`, `blind-architect`, `mind-meld`, `hangman`, `hangman-duel`, `scrabble`, `dumb-charades`, `taboo`, `20-questions`, `atlas`, `wordle`, `minesweeper-race`, `sudoku-race`.
3. **Milestone M6 / Phase (e) (22 slugs)**:
   - Physics & live real-time (`matter-js` / JSON-serializable 20 Hz loops + `ResizeObserver` DPR canvas + virtual thumbstick): `pong`, `three-sided-pong`, `tank-trouble`, `slither-io`, `carrom`, `mario-kart`, `chrome-dino`, `splatoon`, `worms`, `asteroids`, `bomberman`, `zombie-last-stand`, `jenga`, `air-hockey`, `puzzle-bobble`, `8-ball-pool`, `mini-golf`, `darts`, `bowling`, `tetris`, `agar-io`, `among-us`.
4. Final full-repo verification gate (`pnpm typecheck`, `pnpm test:cards`, `pnpm test:unit`, `pnpm test:leaks`, `pnpm test:sim`, `pnpm test:worker`, `pnpm build`, and `node scripts/run-e2e.mjs`).

## Commands to Run
```bash
pnpm typecheck
pnpm test:cards
pnpm test:unit
pnpm test:leaks
pnpm test:sim
pnpm test:worker
pnpm build
node scripts/run-e2e.mjs tests/e2e/phase-c-m4d.spec.ts
```

## Known Problems / Notes
- `apps/web` does **not** use Tailwind CSS (`tokens.css` + `layout.css` only). Always build game views with `<SvgBoard viewBox="...">`, `<ResponsiveCanvas>`, or explicit inline CSS (`display: grid` / `display: flex`)—never Tailwind utility classes.
- `layout.css` enforces `min-width: 44px; min-height: 44px` on `<button>` elements, which `auditDeviceMatrix` also checks (`>= 44px`). Use `<SvgBoard>` SVG elements for dense grids (9×9, 10×10, 15×15, 20×20) and keep `<button>` elements for >=44px controls.
- Card question banks: D1 migrations (`0001_init.sql`..`0003_sync_cards.sql`) are synced (`11,900` cards); check `pnpm test:cards` if editing card JSONs.
- Earlier game views in M4-A/B/C used Tailwind utility classes in JSX strings before this note—consider auditing or keeping them working cleanly on final full-E2E pass (their E2E specs already pass `auditDeviceMatrix`).
