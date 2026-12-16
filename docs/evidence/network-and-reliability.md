# Network, Security, Privacy, Reliability & Performance Evidence

**Recorded:** 2026-12-17  
**Target Standard:** [docs/QUALITY.md](../QUALITY.md)

## 1. Automated Verification Suites Run & Observed Results

| Area | Verification Test | Observed Outcome |
| --- | --- | --- |
| **Security Headers & `robots.txt`** | `apps/worker/src/routes/routes.test.ts` + `tests/e2e/network-resilience.spec.ts` | Verified `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Content-Security-Policy` on both Worker API/HTTP and static Cloudflare Assets (`apps/web/public/_headers` + `robots.txt` `Disallow: /`), plus `<meta name="robots" content="noindex, nofollow" />`. |
| **WebSocket Security** | `apps/worker/src/room/room.test.ts` | Verified cross-origin `/ws` upgrade returns `403 FORBIDDEN_ORIGIN`, payloads `> 65,536` bytes return `PAYLOAD_TOO_LARGE`, and older sessions on the same account receive `session_superseded` (view-only). |
| **Logout All Devices** | `routes.test.ts` + `network-resilience.spec.ts` | Verified `POST /api/auth/logout-all` deletes all sessions for `user_id`, revoking second device tabs immediately (`401` on `/api/auth/me`) without logging out other players. |
| **Error Log Redaction** | `routes.test.ts` | Verified `POST /api/reports` strips raw chat bodies / user answers (`[redacted]`) while preserving `{ game, clientVersion, viewport, device, seq }`. |
| **DB Backup & Restore** | `routes.test.ts` (`GET /api/admin/export` + `POST /api/admin/restore`) | Exported populated D1 tables (with `users` secrets excluded and locked capsules redacted), wiped dynamic tables, ran `POST /api/admin/restore`, and verified restored `matches`, `custom_games`, `cards`, `problem_reports`, `time_capsules`, and `memory_album`. |
| **Quota Monitoring** | `routes.test.ts` + `room.test.ts` + `LobbyScreen` | `GET /api/admin/quota` exposes `requestsToday / 90,000` (`nearLimit` threshold at 80%), surfaced in Lobby alongside `503 QUOTA_EXCEEDED` protection at `90,000`. |
| **300ms Latency 4G Load** | `network-resilience.spec.ts` (Playwright CDP `Network.emulateNetworkConditions`) | Loaded Lobby cleanly with 300ms RTT + 4G bandwidth in **`1,353 ms`** (< 3,000 ms target). |
| **30s Offline + Screen Lock + Reload** | `network-resilience.spec.ts` (`setOffline(true)` for 30.2s + `visibilitychange` + `reload`) | Resumed WebSocket connection automatically and restored live Crazy Eights match state seamlessly across 30.2s offline hold and mid-turn page reload. |
| **DO Eviction & Pause/Resume/Abort** | `room.test.ts` + `network-resilience.spec.ts` | Verified `match_pause` freezes `turn_deadline` and blocks moves with `MATCH_PAUSED`, resume restores remaining deadline, `match_abort` ends match cleanly, and DO eviction mid-turn restores exact SQLite `match_state` + `seq`. |
| **Tap Feedback Latency** | `network-resilience.spec.ts` (in-page `click -> requestAnimationFrame`) | Measured **`5.8 ms`** tap-to-paint latency (< 100 ms target) after moving `AudioContext` setup off the synchronous click frame. |
| **Code Splitting / Bundle Size** | `pnpm --filter @ngl/web build` | Split 117 game views into 115 lazy Vite chunks (`1 kB–36 kB` each); main entry reduced from `1,022.69 kB` eager to **`488.51 kB`** (`149.66 kB` gzipped). |
| **Production Dependency Audit** | `pnpm audit --prod --json` | **0 vulnerabilities** (`info: 0, low: 0, moderate: 0, high: 0, critical: 0` across 5 production dependencies). |
