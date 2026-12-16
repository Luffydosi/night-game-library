# Night Game Library — Session Handoff

**Last updated:** 2026-12-17
**Progress:** **117 `ready`** / **0 `beta`** / **0 `todo`** (100% of all 117 playable slugs / 112 canonical bible entries!)

## Done
- **M0 (`cd94590`)**: Monorepo scaffolding, D1 schema, `cards.json` 418-card import, `docs/status.md`.
- **M1 & M2 / Phase (a) (`1f5786f`)**: 8 shared engines, auth, `RoomDO` SQLite + WebSocket Hibernation, Lobby/Chat/Editors.
- **M3 / Phase (b) (`b26b82b`..`be3a5bf`) — 36/36 `ready`**: All card, prompt, and secret-choice games + 11,900 question cards (`0003_sync_cards.sql`).
- **M4 / Phase (c) (`d345f27`) — 35/35 `ready`**: All board, strategy, and dice games.
- **M5 / Phase (d) (`daadf0b`) — 24/24 `ready`**: All drawing, word, and co-op puzzle/party games.
- **M6 / Phase (e) COMPLETE — 22/22 `ready`**:
  - Batch A (`66bd73a`, 5): `pong`, `three-sided-pong`, `air-hockey`, `darts`, `bowling`.
  - Batch B (`7e2feca`, 5): `tank-trouble`, `carrom`, `8-ball-pool`, `mini-golf`, `jenga`.
  - Batch C (`275a75d`, 6): `worms`, `puzzle-bobble`, `tetris`, `chrome-dino`, `asteroids`, `bomberman`.
  - Batch D (verified & ready, 6): `slither-io`, `agar-io`, `mario-kart`, `splatoon`, `zombie-last-stand` (`★`), `among-us`. Passing `m6d.test.ts` (6/6, 1k sims), `m6d.leaks.test.ts` (role/task leak & JSON serialization), and `phase-e-m6d.spec.ts` (4 sessions + 21-viewport matrix + reload/reconnect).

## In Progress
- Running full-repo verification gate across all packages, workers, simulations, leaks, cards, and build before final handoff.

## Next Step
1. Complete full-repo verification (`pnpm typecheck`, `pnpm test:cards`, `pnpm test:unit`, `pnpm test:leaks`, `pnpm test:sim`, `pnpm test:worker`, `pnpm build`) and commit **Batch M6-D**.
2. Live Cloudflare production deploy remains ready for GitHub-connected Cloudflare Workers deployment (user configured GitHub integration directly).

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
