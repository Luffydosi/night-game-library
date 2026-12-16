# Night Game Library — Session Handoff

**Last updated:** 2026-12-17
**Quality Audit Status:** **0 `ready`** / **117 `beta`** / **0 `todo`** under [docs/QUALITY.md](./QUALITY.md) (baseline functional engines existed at `4322d20`).

## Done
- **M0–M6 Functional Baseline (`4322d20`)**: All 117 playable slugs (112 canonical bible entries), D1/DO Room, 11,900 question cards.
- **Step 1 (`5027f3e`)**: Honest `docs/audit.md` (117 rows), `docs/assets.md`, updated `docs/status.md`.
- **Step 2 (`31b48c5`)**: Lazy code splitting (115 chunks, `149.66 kB` gzip main), procedural Web Audio SFX + separate Sound/Vibration toggles, `GameShell` Pause/Resume/Quit/Rematch/How-to-Play, `.play-surface` zoom/scroll lock, Security/Origin/`noindex`/Restore/`logout-all`/Quota/Telemetry hardening.
- **Step 3 (Verified Network, Security, Restore & 4G Performance)**:
  - Fixed static-asset security headers via `apps/web/public/_headers` + optimized `AudioContext` lazy init (`154ms` -> **`5.8ms`** tap-to-paint latency!).
  - `pnpm test:worker`: **14/14 passed** (security/noindex headers, log redaction, quota, full D1 DB export->clear->restore round-trip, `logout-all`, WS Origin 403, WS 64 KiB payload cap, Pause/Resume/Abort, DO turn eviction).
  - `network-resilience.spec.ts`: **passed** (`1,353 ms` 4G 300ms-latency load, `5.8 ms` tap latency, 2-device supersede, 30.2s offline + `visibilitychange` + mid-turn reload, Pause/Quit/Rematch).
  - Recorded evidence in `docs/evidence/network-and-reliability.md`.

## In Progress
- **Step 4 — Rule Docs (`7 ★` missing + 110 partial docs) & Code Line-by-Line / Edge-Case Parity Fixes (`pong` 11, `air-hockey` 7, missing `onTimeout`/`forfeit`, edge-case tests)**.

## Next Step
1. Write missing `docs/rules/*.md` for the 7 `★` originals and enrich all 110 docs with explicit `Setup`, `Turn`, `Legal Moves`, `Scoring`, `End Condition`, `Tie-Breakers`, `Player Counts`, `Disconnects / Reconnect`, and `Edge Cases`; re-run `node scripts/sync-rules-summary.mjs`.
2. Fix rule bugs & edge-case coverage across engines/games (`pong` first-to-11, `air-hockey` first-to-7, missing `onTimeout` / `forfeit` support in M4/M6 games where appropriate, edge-case unit tests for empty deck, no legal move, simultaneous finish, last player leaving, timer ending mid-move).
3. Move to Step 5 (fix all 24 Tailwind-broken views + emoji-in-view replacements + card/board SVG polish) and Step 6 (video-game fidelity: characters, artwork, levels, sounds).

## Commands to Run
```bash
pnpm typecheck
pnpm test:unit
pnpm test:leaks
pnpm test:sim
pnpm test:worker
pnpm build
node scripts/run-e2e.mjs tests/e2e/network-resilience.spec.ts
```

## Known Problems / Notes
- All 117 games remain `beta` until Rules Docs (`Step 4`), Visual/Video-Game Fidelity fixes (`Steps 5–6`), and 5-viewport screenshots in `docs/evidence/` (`Step 7`) are completed and inspected.
