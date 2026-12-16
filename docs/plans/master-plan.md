# Night Game Library Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build "Night Game Library", a private multiplayer web game platform for one permanent group of up to 5 accounts (2–5 online players) covering all 112 canonical bible entries (117 playable game slugs across 8 shared engines, including all 6 listed invented variants) on Cloudflare Workers static assets, D1, and one SQLite-backed Durable Object room.

**Architecture:** A `pnpm` TypeScript monorepo (`apps/web`, `apps/worker`, `packages/engines`, `packages/content`, `packages/games`, `migrations/`, `tests/`) where every game implements a pure synchronous `Game<State, Move, Settings>` contract over 8 shared engines (`turn`, `cards`, `prompts`, `secret`, `draw`, `word`, `physics`, `live`). Cloudflare Worker handles passphrase auth, D1 persistence, and static SPA asset serving; a single SQLite-backed Durable Object (`RoomDO`) using the WebSocket Hibernation API acts as authoritative referee, timer scheduler, and chat hub while stripping hidden information via `game.view(state, player)` before broadcast.

**Tech Stack:** TypeScript 7, React 19 + Vite PWA, Cloudflare Workers + D1 + Durable Objects (SQLite + WebSocket Hibernation), Wrangler / Miniflare, Vitest + `@cloudflare/vitest-pool-workers`, Playwright (21-viewport device matrix), `chess.js`, `matter-js`.

---

## Precedence & Guardrails

1. **Precedence:** `AGENTS.md` > later `docs/game-bible.md` > earlier `docs/game-bible.md`. All remaining conflicts (product name `"Night Game Library"`, `(a)–(e)` phases mapped to `M0–M6`, 112 canonical entries / 117 playable slugs, SVG/JSON free-plan assets, `cards.json` 418-card seed first, local verification before live deploy) are documented in `docs/status.md`.
2. **Short-Rule Games:** Write `docs/rules/<slug>.md` before implementing any non-`★` game whose bible entry is short. The 7 `★` originals use Sec 22 rules.
3. **Never Weaken Tests:** Every game becomes `ready` in `docs/status.md` only after passing unit tests, hidden-info leak tests, 1,000-match simulations, Playwright 21-viewport E2E, and mid-turn disconnect/reconnect.
4. **Free Plan Budget:** Stay within Cloudflare Workers Free Plan limits (100k Worker/DO reqs/day, 10 ms CPU/req, 20k static files, <15 MiB total static bundle). Never ask the user except for Cloudflare login, secrets, spending money, or deleting data.

---

## Risks & Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| **PBKDF2 CPU > 10 ms in `workerd`** | Auth requests fail on Free Plan CPU cap | Benchmark PBKDF2 iteration count in Miniflare/`workerd` during M2; use salted SHA-256/HMAC-SHA-256 for high-entropy `recoveryCode` so no request runs two PBKDF2 derivations. |
| **DO Single-Alarm Overwrite** | Dropped turn timeouts or 2-min disconnect forfeits | Multiplex all deadlines (`turnDeadline`, `disconnected_at + 120_000`, `phaseDeadline`) via `scheduleNextAlarm()` taking `min(deadlines)` and processing every expired deadline in `alarm()`. |
| **DO Write Quota Exhaustion in Live Games** | Exceeds 100k/day DO writes on `Pong`/`Mario Kart`/`Among Us` | Persist turn/card/prompt/secret/word/draw games per move; run `live`/`physics` ticks in DO memory at 15–20 Hz, keep an in-memory 300-frame ring buffer for Problem Reports, and persist only round start/end + eviction recovery cleanup. |
| **Hidden Information Leaks** | Clients inspect DevTools/WS frames to see rival hands or secret roles | Server calls `game.view(state, recipientUserId)` per socket and strips all rival private fields; automated `pnpm test:leaks` validates every game across all states. |
| **Phone Landscape Board Squish** | Rotating a 393×852 or 360×640 phone crushes the board under sidebars | Dedicated `@media (orientation: landscape) and (max-height: 500px)` 3-column layout, SVG `viewBox`, `ResizeObserver` DPR canvases, `100dvh`/`100dvw`, `visualViewport`, and automated Playwright 21-viewport audit. |
| **D1 Migration Drift on Card Bank Expansion** | Newly added cards fail to seed into existing local/remote D1 | `scripts/sync-card-migrations.mjs` generates idempotent `INSERT OR IGNORE` migrations (`0002_seed_cards.sql`, `0003_sync_cards.sql`, ...) and `--check` verifies parity. |

---

## Phased Implementation Roadmap (M0 – M6)

### Milestone M0: Workspace, Status, Schema & `cards.json` Seed
**Files:**
- `.gitignore`, `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `vitest.config.ts`, `wrangler.toml`
- `docs/status.md`, `docs/plans/master-plan.md`
- `migrations/0001_init.sql`, `migrations/0002_seed_cards.sql`, `scripts/sync-card-migrations.mjs`
- `packages/content/package.json`, `packages/content/tsconfig.json`, `packages/content/src/index.ts`, `packages/content/cards/*.json`

**Verification Gate:**
- `pnpm install` and `pnpm typecheck` succeed cleanly.
- `pnpm db:sync:cards --check` confirms 418 cards, 0 duplicate IDs, 0 duplicate `(game, level, mode, kind, norm_text)` keys.
- `pnpm db:migrate:local` applies `0001_init.sql` and `0002_seed_cards.sql` to local D1 and `SELECT COUNT(*) FROM cards` returns `418`.

---

### Milestone M1: 8 Shared Engines, Core Contracts & Test Harnesses (`packages/engines`, `tests/harness`)
**Tasks:**
1. **Core Contract & RNG (`packages/engines/src/core/`):** Define `Game<State, Move, Settings>`, `GameResult` (`desc`/`asc`/`coopWin`/`nonCompetitive`/`placements`), deterministic seedable `Rng` + Fisher-Yates shuffle, and `calculateNightPoints()` with tie-sharing.
2. **Question Card Generator (`packages/engines/src/prompts/questionBank.ts`):** Implement Sec 16 `draw()`, room-wide `nonvegOk` privacy gate, `wild` -> `hard` (`veg`) downgrade, 70/30 nonveg/veg split, `<30` unseen warning, single-target vs group-wide `card_seen` scoping, and kind-aware reserve release (`is_reserve = 0`).
3. **8 Shared Engines (`packages/engines/src/{turn,cards,prompts,secret,draw,word,physics,live}/`):**
   - `turn`: Turn queue, phase FSM, grid/graph helpers, dice, resource ledger, winner-stays queue.
   - `cards`: 52-card / 108-Uno / 81-Set / Double-6 Dominoes / custom deck builders, stock/discard, private hand masking.
   - `prompts`: Question-card flow, skip-vote state machine, group answer/vote collection.
   - `secret`: Simultaneous hidden submission buffer (`{ submitted: boolean }` until reveal), asymmetric role assignment.
   - `draw`: Normalized `[0..1]` polyline strokes, undo/clear, 1-stroke-per-turn, telephone chain, fuzzy guess matcher.
   - `word`: Bundled dictionary lookup, Wordle feedback, Scrabble tile bag & crossword validator, Codenames/Duet key generator, Taboo checker, Hangman reveal.
   - `physics`: Fixed-timestep (`1000/60` ms) 2D rigid-body & ballistic physics (`matter-js` / deterministic TS solver) with **100% plain JSON-serializable `State`**.
   - `live`: Fixed-tick (`50` ms / 20 Hz) server-authoritative loop, input buffer, wave/collision helpers.
4. **Shared Registry & Harnesses (`packages/games/src/registry.ts`, `tests/harness/`):** Game metadata registry contract, 1,000-match simulator harness (`pnpm test:sim`), hidden-info leak verifier (`pnpm test:leaks`), and unit test runner (`pnpm test:unit`).

**Verification Gate:**
- `pnpm typecheck`, `pnpm test:cards`, `pnpm test:unit`, `pnpm test:leaks`, `pnpm test:sim` pass.

---

### Milestone M2 (Phase a): Worker Auth, `RoomDO`, Web PWA Shell, Lobby & 21-Viewport E2E (`apps/worker`, `apps/web`, `tests/e2e`)
**Tasks:**
1. **Worker HTTP & Auth (`apps/worker/src/`):**
   - Atomic bootstrap (`POST /api/auth/setup`, `409 ALREADY_INITIALIZED`), invite registration (`POST /api/auth/register`, `403 GROUP_FULL` at 5 accounts), invite generation (`POST /api/invites`), login (`POST /api/auth/login`), recovery reset (`POST /api/auth/reset-passphrase`), 5-attempt 15-min lockout on both login & reset (resetting counter after cooldown), 90-day `HttpOnly; SameSite=Lax` cookie, PBKDF2 (`<10 ms` CPU benchmarked in `workerd`) + salted SHA-256 recovery hash.
   - D1 endpoints: `/api/cards`, `/api/custom-games`, `/api/capsules` (server-clock unlock gate + all-contributor delete vote), `/api/memory-album`, `/api/stats/leaderboard` (avg Night Points + 5-game champion), `/api/reports`, `/api/admin/export`.
2. **Durable Object `RoomDO` (`apps/worker/src/room.ts`):**
   - DO SQLite tables (`room_kv`, `room_players`, `match_state`, `match_moves`, `chat_messages`).
   - WebSocket Hibernation API (`ctx.acceptWebSocket`), `setWebSocketAutoResponse('ping', 'pong')`, version handshake check, newest-device-active + older view-only (`403 VIEW_ONLY_DEVICE`).
   - Single multiplexed `alarm()` scheduler for turn deadlines, phase timers, and 2-min disconnect hold; immediate host transfer on host drop.
   - Move `seq` + `moveId` idempotency, turn persistence before broadcast, live 20 Hz in-memory loop + 300-frame ring buffer + `aborted_eviction` recovery, undo-by-vote, quota tracker + `quota_exceeded` message.
3. **React PWA Shell (`apps/web/src/`):**
   - Responsive CSS (`320px+`, `100dvh`/`100dvw`, `clamp()`, `env(safe-area-inset-*)`, dedicated 3-column `@media (orientation: landscape) and (max-height: 500px)` layout, `visualViewport` keyboard offset, `>=44px` touch targets, color+shape player badges, `<300ms` reduced-motion-safe transitions).
   - Auth screens (with 4-word passphrase generator & printed recovery code modal), Lobby (`ready`/`beta` toggle, player-count filter, private Non-veg opt-in, leaderboard, 5-game champion), Chat + Reactions drawer, Card Editor, Custom Games builder, Physical Score Pad & House Rules, 3-card visual tutorial + offline practice turn, Wake Lock + `visibilitychange` resync, Report a Problem.
4. **Playwright 21-Viewport Device Matrix E2E (`tests/e2e/`):** Separate browser sessions per player, mid-turn disconnect/reconnect test, and automated 21-viewport overflow/clipping/touch-target audit.

**Verification Gate:**
- `pnpm typecheck`, `pnpm build`, `pnpm test:worker`, `pnpm test:e2e` pass.

---

### Milestone M3 (Phase b): Card, Prompt & Secret-Choice Games (36 Slugs)
**Slugs:** `crazy-eights`, `cheat`, `hearts`, `memory-match`, `set`, `war`, `rummy`, `raja-chor-sipahi`, `split-or-steal`, `lifeboat-story`, `truth-or-dare`, `never-have-i-ever`, `most-likely-to`, `how-well-do-you-know-me`, `two-truths-one-lie`, `compliment-roulette`, `memory-lane`, `time-capsule`, `uno`, `hand-cricket`, `would-you-rather`, `hot-seat`, `fibbage`, `exploding-kittens`, `teen-patti`, `satte-pe-satta`, `mendicot`, `mafia`, `yes-or-no`, `this-or-that`, `paranoia`, `cards-against-humanity`, `heads-up`, `spin-the-bottle`, `kings-cup`, `hot-takes`.
- Write `docs/rules/<slug>.md` for non-`★` games, implement `rules.ts` + SVG `view.tsx` + tests + structured packs (`packages/content/packs/*.json`) + expand question card JSON banks toward `>=100` cards per `(game, level, mode)` bucket, run `pnpm db:sync:cards`, promote passing games in `docs/status.md`, and commit after each passing game/batch.

---

### Milestone M4 (Phase c): Board, Dice & Strategy Games (35 Slugs)
**Slugs:** `connect-four`, `connect-four-way`, `tic-tac-toe`, `triple-tac`, `dots-and-boxes`, `chinese-checkers`, `snakes-and-ladders`, `ludo`, `pig-dice`, `liars-dice`, `nim`, `catan`, `monopoly`, `battleship`, `tambola`, `chess` (`chess.js`), `draughts`, `othello`, `sequence`, `dominoes`, `book-cricket`, `backgammon`, `mancala`, `go`, `gomoku`, `nine-mens-morris`, `hex`, `quoridor`, `blokus`, `ticket-to-ride`, `carcassonne`, `splendor`, `azul`, `cluedo`, `risk`.
- Write `docs/rules/<slug>.md`, bundle faithful SVG boards (`packages/content/boards/*.svg`), implement rules + SVG views + full test/sim/leak/E2E gates, promote in `docs/status.md`, commit per passing game/batch.

---

### Milestone M5 (Phase d): Word, Drawing & Co-op Games (24 Slugs)
**Slugs:** `pictionary`, `skribbl`, `gartic-phone`, `fake-artist`, `name-place-animal-thing`, `word-chain`, `antakshari`, `emoji-riddle`, `alibi`, `ktane`, `codenames`, `wavelength`, `blind-architect`, `mind-meld`, `hangman`, `hangman-duel`, `scrabble`, `dumb-charades`, `taboo`, `20-questions`, `atlas`, `wordle`, `minesweeper-race`, `sudoku-race`.
- Write `docs/rules/<slug>.md`, bundle word lists (`packages/content/words/*`) and KTANE Bomb Defusal Manual (`packages/content/ktane-manual/*`), implement rules + SVG/Canvas views + full gates, promote in `docs/status.md`, commit per passing game/batch.

---

### Milestone M6 (Phase e): Physics & Live Real-Time Arcade Games (22 Slugs)
**Slugs:** `pong`, `three-sided-pong`, `tank-trouble`, `slither-io`, `carrom`, `mario-kart`, `chrome-dino`, `splatoon`, `worms`, `asteroids`, `bomberman`, `zombie-last-stand`, `jenga`, `air-hockey`, `puzzle-bobble`, `8-ball-pool`, `mini-golf`, `darts`, `bowling`, `tetris`, `agar-io`, `among-us`.
- Write `docs/rules/<slug>.md`, implement JSON-serializable `physics`/`live` rules + `ResizeObserver` DPR canvas views with mobile dual thumbsticks & keyboard controls + full gates, promote in `docs/status.md`, commit per passing game/batch.
