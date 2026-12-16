# Night Game Library — Session Handoff

**Last updated:** 2026-12-17
**Quality Audit Status:** **0 `ready`** / **117 `beta`** / **0 `todo`** under [docs/QUALITY.md](./QUALITY.md) (baseline functional engines existed at `4322d20`).

## Done
- **M0–M6 Functional Baseline (`4322d20`)**: All 117 playable slugs (112 canonical bible entries), D1/DO Room, 11,900 question cards, unit/leak/sim/worker/21-viewport E2E baseline.
- **Step 1 — Honest Audit & Asset Inventory (`docs/audit.md`, `docs/assets.md`)**:
  - Audited all 117 games honestly row-by-row (`exists, rules, visuals, phone, network, tests, status`).
  - Identified 24 Tailwind-broken slugs (`22` view files using Tailwind classes without Tailwind installed), `35` views with emoji characters, `7` missing `docs/rules/<slug>.md` files (`★` originals), incomplete rule sections, missing `onTimeout`/`forfeit` handlers, missing lazy-loading (`1,022.69 kB` eager bundle), missing shell Pause/Rematch/Quit/How-to-Play/Sound/Vibration controls, Worker security/noindex/quota/restore gaps, and `0` screenshot evidence.
  - Created `docs/assets.md` documenting runtime dependencies (`react` MIT, `chess.js` BSD-2-Clause, `matter-js` MIT; `pnpm audit --prod` = 0 vulns), fonts, content packs, and vectors.

## In Progress
- **Step 2 — Shared Platform Hardening (`lazy loading`, `GameShell` Pause/Rematch/Quit/How-to-Play, Web Audio SFX + Vibration toggles, Zoom/Scroll lock, Worker security/Origin/CSP/robots/logout-all/quota/restore)**.

## Next Step
1. Refactor `packages/games/src/views.ts` / `apps/web/src/games/registry.ts` to per-game `React.lazy()` code splitting.
2. Add procedural Web Audio SFX (`apps/web/src/utils/audio.ts`) with separate Sound & Vibration switches, zoom/scroll lock during active play, reduced-motion styling, and per-game How-to-Play + Pause/Resume + Rematch + Quit in `GameShell` + `RoomDO`.
3. Add Worker/web security (`Origin` check on `/ws`, 64 KiB WS payload cap, CSP/`X-Robots-Tag`, `robots.txt`, `POST /api/auth/logout-all`, quota indicator + DB restore test) and network-fault tests.

## Commands to Run
```bash
pnpm typecheck
pnpm test:cards
pnpm test:unit
pnpm test:leaks
pnpm test:sim
pnpm test:worker
pnpm build
pnpm audit --prod
```

## Known Problems / Notes
- **Pre-existing repo state:** `cards.json` was removed in working tree earlier (`D cards.json`) after migrating into `packages/content/cards/*.json`; do not commit unrelated deletion without verifying, keep staging explicit (`git add docs/...`).
- **Case sensitivity:** 15 M4 views in `packages/games/src/*/View.tsx` have capital `V`; preserve exact casing in imports for Linux compatibility.
- **Dev advisories:** `pnpm audit --prod` reports 0 vulnerabilities; devDependencies (`@cloudflare/vitest-pool-workers` / `wrangler`) report 22 `undici`/`sharp`/`zod`/`ws` advisories.
