# Night Game Library — Session Handoff

**Last updated:** 2026-12-17
**Quality Audit Status:** **0 `ready`** / **117 `beta`** / **0 `todo`** under [docs/QUALITY.md](./QUALITY.md) (baseline functional engines existed at `4322d20`).

## Done
- **M0–M6 Functional Baseline (`4322d20`)**: All 117 playable slugs (112 canonical bible entries), D1/DO Room, 11,900 question cards.
- **Step 1 (`5027f3e`)**: Honest `docs/audit.md` (117 rows), `docs/assets.md`, updated `docs/status.md`.
- **Step 2 (Shared Platform Hardening & UX)**:
  - Converted all 117 views in `packages/games/src/views.ts` into **115 lazy Vite code-split chunks** (`488.51 kB` main bundle / `149.66 kB` gzipped, down from `1,022.69 kB` eager).
  - Created procedural Web Audio SFX engine (`apps/web/src/utils/audio.ts`, `packages/games/src/shared/sfx.ts`) with separate **Sound** and **Vibration** toggles in `GameShell`.
  - Added server-synced **Pause/Resume** (`match_pause` in `RoomDO`, freezing `turn_deadline` & `liveLoop`), **Quit** confirmation (`match_abort`), **Rematch** button, and game-specific **How to Play** rules (`packages/games/src/rulesSummary.ts` + `scripts/sync-rules-summary.mjs`).
  - Enforced `.play-surface` touch-action/overscroll lock + `prefers-reduced-motion` CSS rules.
  - Added Worker security hardening: `/ws` `Origin` validation, `64 KiB` WebSocket payload cap, `CSP` + `X-Robots-Tag: noindex, nofollow` + `X-Frame-Options` + `Referrer-Policy` headers, `apps/web/public/robots.txt`, `POST /api/auth/logout-all` + Lobby button, `GET /api/admin/quota` + Lobby quota meter, `POST /api/admin/restore`, and redacted error telemetry in `reports.ts`.

## In Progress
- **Step 3 — Network Fault, Duplicate Move, Same-Account, DO Restart, Security & DB Restore Tests**.

## Next Step
1. Add automated Worker tests in `apps/worker/src/routes/routes.test.ts` and `room.test.ts` verifying: `Origin` 403 rejection, security & `noindex` HTTP headers, `robots.txt`, `POST /api/auth/logout-all`, `GET /api/admin/quota`, `POST /api/admin/restore` full round-trip after D1 clear, report telemetry redaction, `PAYLOAD_TOO_LARGE`, `match_pause`/`resume` deadline freezing, and `match_abort`.
2. Add `tests/e2e/network-resilience.spec.ts` verifying: 300ms latency, 5% network drop simulation, 30s offline + auto-reconnect, page reload mid-turn, `visibilitychange` screen-lock resume, two devices on the same account (older device cleanly superseded/view-only), initial load timing on throttled network, and interactive tap latency (<100ms).
3. Check `pnpm.overrides` / `pnpm audit --prod`.

## Commands to Run
```bash
pnpm typecheck
pnpm build
pnpm test:worker
node scripts/run-e2e.mjs tests/e2e/network-resilience.spec.ts
```

## Known Problems / Notes
- All 117 games remain `beta` until Rules Docs (`Step 4`), Tailwind/Visual/Video-Game Fidelity fixes (`Step 5-6`), and 5-viewport screenshots in `docs/evidence/` (`Step 7`) are completed and inspected.
