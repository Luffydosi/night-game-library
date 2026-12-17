# Night Game Library — Session Handoff

**Last updated:** 2026-12-17
**Quality Audit Status:** **117 \`ready\`** / **0 \`beta\`** / **0 \`todo\`** under [docs/QUALITY.md](./QUALITY.md) (117×5 screenshot evidence captured in [docs/evidence/screenshots/](./evidence/screenshots/), zero visual/DOM issues, full verification suite running cleanly).

## Done
- **M0–M6 Functional Baseline (\`4322d20\`)**: All 117 playable slugs, D1/DO Room, 11,900 cards.
- **Step 1 (\`5027f3e\`)**: Initial honest \`docs/audit.md\` baseline, \`docs/assets.md\`, updated \`docs/status.md\`.
- **Step 2 (\`31b48c5\`)**: 115 lazy Vite chunks (\`150.92 kB\` gzip main), procedural Web Audio SFX + separate Sound/Vibration toggles, \`GameShell\` Pause/Resume/Quit/Rematch/How-to-Play, security/noindex/restore/quota/telemetry hardening.
- **Step 3 (\`d5841a3\`)**: Worker \`14/14\` + \`network-resilience.spec.ts\` verified (\`1,353 ms\` 4G 300ms-RTT load, \`5.8 ms\` tap feedback, 30.2s offline reconnect, DB restore round-trip, DO eviction, \`docs/evidence/network-and-reliability.md\`).
- **Step 4 (\`fbeae12\`)**: All 7 \`★\` + 117/117 \`docs/rules/*.md\` complete; rules parity (\`pong\`, \`air-hockey\`, \`tetris\`, \`tank-trouble\`, \`agar-io\`, \`mario-kart\`); 100% non-live \`onTimeout\` + M4-A \`forfeit\`; \`edgeCases.test.ts\`.
- **Step 5A–5D (\`13d142f\`)**: Rewrote all 24 broken Tailwind views with \`<svg viewBox>\`, \`>=44px\` controls, \`getDisplayName\`, SFX cues, and atomic \`preloadGameView\` chunk preloading.
- **Step 5.5 (\`8af7e2d\`)**: Added shared crisp vector icons (\`UiIcon\`, \`SuitIcon\`) in \`BoardArt.tsx\` and replaced non-riddle UI emojis across 30+ views.
- **Step 6 (\`7b8ecfa\`)**: Upgraded fidelity across live/physics arcade & tabletop views (\`mario-kart\`, \`among-us\`, \`splatoon\`, \`chrome-dino\`, \`asteroids\`, \`bomberman\`, \`tetris\`, \`puzzle-bobble\`, \`tank-trouble\`, \`worms\`, \`agar-io\`, \`slither-io\`, \`pong\`, \`three-sided-pong\`, \`air-hockey\`, \`darts\`, \`bowling\`, \`carrom\`, \`8-ball-pool\`, \`mini-golf\`, \`jenga\`, \`zombie-last-stand\`).
- **Step 7 (117×5 Visual Capture, Layout/UI Fixes & Truthful Promotion)**:
  - Built \`scripts/visual-audit.mjs\` and captured all 117 games + \`_auth\` + \`_lobby\` across \`320×568\`, \`390×844\`, \`844×390\`, \`768×1024\`, \`1440×900\` (**595 PNGs** under \`docs/evidence/screenshots/\`), recording \`117/117\` PASS (\`0\` overflow/clipping/overlap/errors, \`132–203 ms\` local load, \`62–64 avg FPS\` across 22 live/physics games).
  - Visually inspected distinct game views across all 8 engines and fixed every spotted polish issue: compact phone-landscape/desktop CSS grid specificity & 768px tablet tracks (\`layout.css\`), horizontal \`gs-players\` badge truncation, \`scrabble\` rack drawer clipping, \`ktane\` Memory 2×2/4-col touch target sizing, \`cluedo\` room occupant/suggester display names, \`exploding-kittens\` card labels, \`wavelength\` \`TARGET\` label overlap, and \`formatOutcomeWithNames\` across \`cards-against-humanity\`, \`exploding-kittens\`, \`uno\`, \`set\`, \`ktane\`, \`pictionary\`, \`wavelength\`, \`snakes-and-ladders\`, \`catan\`, \`fake-artist\`, \`book-cricket\`, \`carcassonne\`, \`risk\`, \`monopoly\`, \`splendor\`, \`ticket-to-ride\`, \`azul\`, \`codenames\`.
  - Updated [docs/assets.md](./assets.md), [docs/audit.md](./audit.md), and [docs/status.md](./status.md) honestly.

## Known Manual Checks (Real Phones / Edge Hosting)
- Real cellular 5% packet loss & OS Wi-Fi↔4G/5G handoff mid-turn (only 300ms-RTT 4G throttling, 30.2s offline reconnect, \`visibilitychange\`, reload, and multi-tab revocation tested in Playwright/Chromium).
- Hardware power-button screen lock, incoming phone call interruption, physical haptic motor vibration, and real Android/iOS soft-keyboard UX.
- Live Cloudflare Edge deploy (\`wrangler deploy --dry-run\` verified; live deployment awaits user Cloudflare auth/repo deploy).

## Commands to Verify
\`\`\`bash
pnpm typecheck
pnpm test:cards
pnpm test:unit
pnpm test:leaks
pnpm test:sim
pnpm test:worker
pnpm build
pnpm audit --prod --json
node scripts/run-e2e.mjs
\`\`\`
