# Night Game Library — Session Handoff

**Last updated:** 2026-12-17
**Progress:** **100 `ready`** / **0 `beta`** / **17 `todo`** (out of 117 playable slugs / 112 canonical bible entries)

## Done
- **M0 (`cd94590`)**: Monorepo scaffolding (`apps/web`, `apps/worker`, `packages/{content,engines,games}`, `migrations/`), D1 schema (`0001_init.sql`), `cards.json` 418-card import & seed (`0002_seed_cards.sql`), `docs/status.md`.
- **M1 & M2 / Phase (a) (`1f5786f`)**: 8 shared engines (`turn`, `cards`, `prompts`, `secret`, `draw`, `word`, `physics`, `live`), Cloudflare Worker passphrase auth, `RoomDO` SQLite + WebSocket Hibernation, responsive PWA shell, Lobby, Chat, Card Editor, Custom Games, Physical Score Pad, Time Capsules, Report a Problem, and 21-viewport `phase-a.spec.ts`.
- **M3 / Phase (b) (`b26b82b`..`be3a5bf`) — 36/36 slugs `ready`**
- **M4 / Phase (c) (`d345f27`) — 35/35 slugs `ready`**
- **M5 / Phase (d) (`daadf0b`) — 24/24 slugs `ready`**
- **M6 / Phase (e) Batch A (verified & ready, 5 slugs)**: `pong`, `three-sided-pong`, `air-hockey`, `darts`, `bowling`. Passing `m6a.test.ts` (5/5, 1k sims), `m6a.leaks.test.ts`, `test:worker`, and `phase-e-m6a.spec.ts` (3 sessions + 21-viewport matrix + reload/reconnect).

## In Progress
- Building **Batch M6-B (5 slugs)**: `tank-trouble`, `carrom`, `8-ball-pool`, `mini-golf`, `jenga` (rules docs + `tank-trouble` & `jenga` written; writing `carrom`, `8-ball-pool`, `mini-golf` next).

## Next Step
1. Complete, verify, and commit **Batch M6-B** (`tank-trouble`, `carrom`, `8-ball-pool`, `mini-golf`, `jenga`).
2. Build, verify, and commit **Batches M6-C & M6-D** (12 remaining slugs).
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
