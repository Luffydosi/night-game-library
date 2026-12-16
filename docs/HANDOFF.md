# Night Game Library — Session Handoff

**Last updated:** 2026-12-16
**Progress:** **71 `ready`** / **0 `beta`** / **46 `todo`** (out of 117 playable slugs / 112 canonical bible entries)

## Done
- **M0 (`cd94590`)**: Monorepo scaffolding (`apps/web`, `apps/worker`, `packages/{content,engines,games}`, `migrations/`), D1 schema (`0001_init.sql`), `cards.json` 418-card import & seed (`0002_seed_cards.sql`), `docs/status.md`.
- **M1 & M2 / Phase (a) (`1f5786f`)**: 8 shared engines (`turn`, `cards`, `prompts`, `secret`, `draw`, `word`, `physics`, `live`), Cloudflare Worker passphrase auth, `RoomDO` SQLite + WebSocket Hibernation, responsive PWA shell, Lobby, Chat, Card Editor, Custom Games, Physical Score Pad, Time Capsules, Report a Problem, and 21-viewport `phase-a.spec.ts`.
- **M3 / Phase (b) (`b26b82b`..`be3a5bf`) — 36/36 slugs `ready`**:
  - Expanded 17 question-card banks to 11,900 cards (`0003_sync_cards.sql`).
  - All 36 card, prompt, and secret-choice games implemented, leak-checked, 1,000-match simulated, and Playwright 21-viewport + reconnect verified.
- **M4 / Phase (c) COMPLETE — 35/35 slugs `ready`**:
  - **M4-A (`04c2b33`)**: `connect-four`, `connect-four-way`, `tic-tac-toe`, `triple-tac`, `dots-and-boxes`, `nim` (6 slugs).
  - **M4-B (`dfc2765`)**: `snakes-and-ladders`, `ludo`, `pig-dice`, `liars-dice`, `tambola`, `book-cricket` (6 slugs).
  - **M4-C (`32d6be0`)**: `chinese-checkers`, `battleship`, `chess` (`chess.js`), `draughts`, `othello`, `backgammon`, `mancala`, `go` (8 slugs).
  - **M4-D (`bba62ce`)**: `gomoku`, `nine-mens-morris`, `hex`, `quoridor`, `blokus`, `dominoes`, `sequence` (7 slugs).
  - **M4-E1 (`4e3bb35`)**: `splendor`, `azul`, `cluedo`, `ticket-to-ride` (4 slugs).
  - **M4-E2 (verified & ready)**: `catan` (19/30 hexes, 2p Catan for Two, 5p SBP), `monopoly` (40 spaces, auctions, even houses/hotels, mortgage, jail), `carcassonne` (72 tiles, meeples + farmers), `risk` (42 territories, 6 continents, card sets, attack/fortify) (4 slugs). Passing `m4e2.test.ts` (4/4 incl. 16k sims across 2–5p), `m4e2.leaks.test.ts` (4/4), and `phase-c-m4e2.spec.ts` (3 sessions + 21-viewport matrix + reload/reconnect).

## In Progress
- Starting **Milestone M5 / Phase (d) (24 word, drawing & co-op slugs)** in verified sub-batches:
  - **Batch M5-A (Drawing & `★` Co-op — 6 slugs)**: `pictionary`, `skribbl`, `gartic-phone`, `fake-artist`, `blind-architect` (`★`), `alibi` (`★`).
  - **Batch M5-B (Party & Word — 7 slugs)**: `name-place-animal-thing`, `word-chain`, `antakshari`, `emoji-riddle`, `mind-meld`, `dumb-charades`, `20-questions`, `atlas`.
  - **Batch M5-C (Classic Word & Deduction — 5 slugs)**: `ktane`, `codenames` (4–5 teams + 2–3 *Codenames: Duet*), `wavelength`, `scrabble`, `taboo`.
  - **Batch M5-D (Puzzle & Word Race — 5 slugs)**: `hangman`, `hangman-duel`, `wordle`, `minesweeper-race`, `sudoku-race`.

## Next Step
1. Build, verify, and commit **Batch M5-A** (`pictionary`, `skribbl`, `gartic-phone`, `fake-artist`, `blind-architect`, `alibi`), followed by M5-B, M5-C, M5-D.
2. Build, verify, and commit **Milestone M6 / Phase (e) (22 physics & live real-time slugs)** in small sub-batches.
3. Final full-repo verification gate (`pnpm typecheck`, `pnpm test:cards`, `pnpm test:unit`, `pnpm test:leaks`, `pnpm test:sim`, `pnpm test:worker`, `pnpm build`, and `node scripts/run-e2e.mjs`).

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
