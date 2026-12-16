# Night Game Library — Session Handoff

**Last updated:** 2026-12-17
**Progress:** **95 `ready`** / **0 `beta`** / **22 `todo`** (out of 117 playable slugs / 112 canonical bible entries)

## Done
- **M0 (`cd94590`)**: Monorepo scaffolding (`apps/web`, `apps/worker`, `packages/{content,engines,games}`, `migrations/`), D1 schema (`0001_init.sql`), `cards.json` 418-card import & seed (`0002_seed_cards.sql`), `docs/status.md`.
- **M1 & M2 / Phase (a) (`1f5786f`)**: 8 shared engines (`turn`, `cards`, `prompts`, `secret`, `draw`, `word`, `physics`, `live`), Cloudflare Worker passphrase auth, `RoomDO` SQLite + WebSocket Hibernation, responsive PWA shell, Lobby, Chat, Card Editor, Custom Games, Physical Score Pad, Time Capsules, Report a Problem, and 21-viewport `phase-a.spec.ts`.
- **M3 / Phase (b) (`b26b82b`..`be3a5bf`) — 36/36 slugs `ready`**:
  - Expanded 17 question-card banks to 11,900 cards (`0003_sync_cards.sql`).
  - All 36 card, prompt, and secret-choice games implemented, leak-checked, 1,000-match simulated, and Playwright 21-viewport + reconnect verified.
- **M4 / Phase (c) (`d345f27`) COMPLETE — 35/35 slugs `ready`**
- **M5 / Phase (d) COMPLETE — 24/24 slugs `ready`**:
  - Batch M5-A (`218b21c`, 6): `pictionary`, `skribbl`, `gartic-phone`, `fake-artist`, `blind-architect` (`★`), `alibi` (`★`).
  - Batch M5-B (`ba88b14`, 8): `name-place-animal-thing`, `word-chain`, `antakshari`, `emoji-riddle`, `mind-meld`, `dumb-charades`, `20-questions`, `atlas`.
  - Batch M5-C (`9548f27`, 5): `ktane`, `codenames` (Classic + Duet), `wavelength`, `scrabble`, `taboo`.
  - Batch M5-D (verified & ready, 5): `hangman`, `hangman-duel`, `wordle`, `minesweeper-race`, `sudoku-race`. Passing `m5d.test.ts` (5/5, 1k sims at 2–5p), `m5d.leaks.test.ts` (4/4), and `phase-d-m5d.spec.ts` (3 sessions + 21-viewport matrix + reload/reconnect).

## In Progress
- Starting **Milestone M6 / Phase (e)** (22 physics & live real-time slugs) with **Batch M6-A (5 slugs)**:
  - `pong`, `three-sided-pong`, `air-hockey`, `darts`, `bowling`.

## Next Step
1. Build, verify, and commit **Batch M6-A** (`pong`, `three-sided-pong`, `air-hockey`, `darts`, `bowling`).
2. Build, verify, and commit **Batches M6-B..D** (17 remaining physics & live slugs).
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
