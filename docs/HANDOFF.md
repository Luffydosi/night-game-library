# Night Game Library — Session Handoff

**Last updated:** 2026-12-17
**Quality Audit Status:** **0 \`ready\`** / **117 \`beta\`** / **0 \`todo\`** under [docs/QUALITY.md](./QUALITY.md) (Step 6 committed & verified; Step 7 117×5 Visual Screenshot Audit, Perf/FPS check & Truthful Status Promotion in progress).

## Done
- **M0–M6 Functional Baseline (\`4322d20\`)**: All 117 playable slugs, D1/DO Room, 11,900 cards.
- **Step 1 (\`5027f3e\`)**: Honest \`docs/audit.md\` (117 rows), \`docs/assets.md\`, updated \`docs/status.md\`.
- **Step 2 (\`31b48c5\`)**: 115 lazy Vite chunks (\`149.66 kB\` gzip main), procedural Web Audio SFX + separate Sound/Vibration toggles, \`GameShell\` Pause/Resume/Quit/Rematch/How-to-Play, security/noindex/restore/quota/telemetry hardening.
- **Step 3 (\`d5841a3\`)**: Worker \`14/14\` + \`network-resilience.spec.ts\` verified (\`1,353 ms\` 4G 300ms-RTT load, \`5.8 ms\` tap feedback, 30.2s offline reconnect, DB restore round-trip, DO eviction, \`docs/evidence/network-and-reliability.md\`).
- **Step 4 (\`fbeae12\`)**: All 7 \`★\` + 117/117 \`docs/rules/*.md\` complete; rules parity (\`pong\`, \`air-hockey\`, \`tetris\`, \`tank-trouble\`, \`agar-io\`, \`mario-kart\`); 100% non-live \`onTimeout\` + M4-A \`forfeit\`; \`edgeCases.test.ts\` (6/6).
- **Step 5A–5D (\`13d142f\`)**: Rewrote all 24 broken Tailwind views with \`<svg viewBox>\`, \`>=44px\` controls, \`getDisplayName\`, SFX cues, and atomic \`preloadGameView\` chunk preloading; verified \`m4a\`, \`m4b\`, \`m4c\`, \`m3d3\`, \`network-resilience\`.
- **Step 5.5 (\`8af7e2d\`)**: Added shared crisp vector icons (\`UiIcon\`, \`SuitIcon\`) in \`BoardArt.tsx\` and replaced non-riddle UI emojis across 30 views; verified \`m4e2\`, \`m5d\`, \`m4d\`.
- **Step 6 (Video-Game & Physics Arcade Fidelity Upgrades)**:
  - Batch 6A: \`mario-kart\` (4 tracks \`MK_TRACKS\`, 50cc/100cc/150cc, named drivers \`MK_CHARACTERS\`, coins, bananas/shells, item box spin), \`among-us\` (connected Skeld corridors, starfield, emergency button, corner vents, \`!\` task consoles, dead bone body, visored beans), \`splatoon\` (Turf share bar, ink splat highlights, oriented Squid-Kid sprites).
  - Batch 6B: \`chrome-dino\` (pixel T-Rex stand/run/duck, cacti/pterodactyls, day/night cycle every 700 pts), \`asteroids\` (CRT phosphor, jagged polygon rocks, thrust plume, `<UiIcon name="heart">`), \`bomberman\` (stone walls, terracotta bricks, visored bomber sprites, pulsing fuse bombs, \`+B\`/\`+F\` powerups), \`tetris\` (\`HOLD\` box + `KeyC` input/button, 3-piece \`NEXT\` queue, dashed \`computeGhostY\` ghost, beveled blocks).
  - Batch 6C: Upgraded \`puzzle-bobble\`, \`tank-trouble\` (5 weapon crates + mines + `<UiIcon name="star">`), \`worms\` (banded worms + crater halo), \`agar-io\` (petri grid + 16-tooth green \`s.viruses\`), \`slither-io\` (hex grid + glowing orbs + striped snakes + tracking eyes), \`pong\`, \`three-sided-pong\` (`<UiIcon name="heart">`), \`air-hockey\`, \`darts\`, \`bowling\`, \`carrom\`, \`8-ball-pool\`, \`mini-golf\`, \`jenga\` (woodgrain blocks + SFX), and \`zombie-last-stand\` (grid/flashlight arena + visored survivors + SFX).
  - Verified \`pnpm typecheck\`, \`pnpm build\`, parallel \`edgeCases + m6a..m6d\` unit/sim tests (5 files, 28/28 tests), and \`phase-e-m6a..m6d.spec.ts\` E2E suites.

## In Progress
- **Step 7 — Automated 117-Game × 5-Viewport Visual Evidence Capture (`320x568`, `390x844`, `844x390`, `768x1024`, `1440x900`), FPS/Load Perf Benchmark, Screenshot Inspection, and Truthful Promotion.**

## Next Step
1. Write & run Playwright 117-game × 5-viewport capture & perf audit script (`docs/evidence/screenshots/<slug>/` + `docs/evidence/visual-metrics.json` + `docs/evidence/visual-audit-report.md`).
2. Visually inspect captured PNG screenshots using \`read_file\`, fix any clipped SVG, contrast, overflow, or layout issues, and re-capture fixed screens.
3. Update `docs/assets.md`, `docs/audit.md`, `docs/status.md`, and `packages/games/src/registry.ts` truthfully (`ready` only with evidence), run full final test suite (`typecheck`, `cards`, `unit`, `leaks`, `sim`, `worker`, `build`, `audit --prod`, E2E), commit, and deliver final report.

## Commands to Run
\`\`\`bash
pnpm typecheck && pnpm build
pnpm test:cards && pnpm test:unit && pnpm test:leaks && pnpm test:sim && pnpm test:worker
node scripts/run-e2e.mjs
\`\`\`
