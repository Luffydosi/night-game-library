# Night Game Library — Session Handoff

**Last updated:** 2026-12-17
**Progress:** **105 `ready`** / **0 `beta`** / **12 `todo`** (out of 117 playable slugs / 112 canonical bible entries)

## Done
- **M0 (`cd94590`)**: Monorepo scaffolding, D1 schema, `cards.json` 418-card import, `docs/status.md`.
- **M1 & M2 / Phase (a) (`1f5786f`)**: 8 engines, auth, `RoomDO` SQLite + WebSocket Hibernation, Lobby/Chat/Editors.
- **M3 / Phase (b) (`b26b82b`..`be3a5bf`)**: 36/36 slugs `ready` + 11,900 question cards (`0003_sync_cards.sql`).
- **M4 / Phase (c) (`d345f27`)**: 35/35 slugs `ready`.
- **M5 / Phase (d) (`daadf0b`)**: 24/24 slugs `ready`.
- **M6 / Phase (e) Batch A (`66bd73a`, 5 slugs)**: `pong`, `three-sided-pong`, `air-hockey`, `darts`, `bowling`.
- **M6 / Phase (e) Batch B (verified & ready, 5 slugs)**: `tank-trouble`, `carrom`, `8-ball-pool`, `mini-golf`, `jenga`. Passing `m6b.test.ts` (5/5, 1k sims), `m6b.leaks.test.ts`, and `phase-e-m6b.spec.ts` (3 sessions + 21-viewport matrix + reload/reconnect).

## In Progress
- Wiring & verifying **Batch M6-C (6 slugs)**: `worms`, `puzzle-bobble`, `tetris`, `chrome-dino`, `asteroids`, `bomberman` (implementations & rules docs written).
- Writing tests for **Batch M6-D (6 slugs)**: `slither-io`, `agar-io`, `mario-kart`, `splatoon`, `zombie-last-stand` (`★`), `among-us` (implementations & rules docs written).

## Next Step
1. Verify and commit **Batch M6-C** (`worms`, `puzzle-bobble`, `tetris`, `chrome-dino`, `asteroids`, `bomberman`).
2. Verify and commit **Batch M6-D** (`slither-io`, `agar-io`, `mario-kart`, `splatoon`, `zombie-last-stand`, `among-us`) -> **117/117 `ready`**!
3. Run final full-repo verification gate (`pnpm typecheck`, `pnpm test:cards`, `pnpm test:unit`, `pnpm test:leaks`, `pnpm test:sim`, `pnpm test:worker`, `pnpm build`, and full Playwright suite).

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
