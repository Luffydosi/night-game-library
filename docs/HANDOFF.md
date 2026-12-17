# Night Game Library — Session Handoff

**Last updated:** 2026-12-17
**Quality Audit Status:** **0 `ready`** / **117 `beta`** / **0 `todo`** under [docs/QUALITY.md](./QUALITY.md) (Step 5 complete & E2E verified; Step 6 Video-Game & Physics Fidelity + Step 7 5-Viewport Screenshots in progress).

## Done
- **M0–M6 Functional Baseline (`4322d20`)**: All 117 playable slugs, D1/DO Room, 11,900 cards.
- **Step 1 (`5027f3e`)**: Honest `docs/audit.md` (117 rows), `docs/assets.md`, updated `docs/status.md`.
- **Step 2 (`31b48c5`)**: 115 lazy Vite chunks (`149.66 kB` gzip main), procedural Web Audio SFX + separate Sound/Vibration toggles, `GameShell` Pause/Resume/Quit/Rematch/How-to-Play, security/noindex/restore/quota/telemetry hardening.
- **Step 3 (`d5841a3`)**: Worker `14/14` + `network-resilience.spec.ts` verified (`1,353 ms` 4G 300ms-RTT load, `5.8 ms` tap feedback, 30.2s offline reconnect, DB restore round-trip, DO eviction, `docs/evidence/network-and-reliability.md`).
- **Step 4 (`fbeae12`)**: All 7 `★` + 117/117 `docs/rules/*.md` complete; rules parity (`pong`, `air-hockey`, `tetris`, `tank-trouble`, `agar-io`, `mario-kart`); 100% non-live `onTimeout` + M4-A `forfeit`; `edgeCases.test.ts` (6/6).
- **Step 5A–5D (`13d142f`)**: Rewrote all 24 broken Tailwind views with `<svg viewBox>`, `>=44px` controls, `getDisplayName`, SFX cues, and atomic `preloadGameView` chunk preloading; verified `m4a`, `m4b`, `m4c`, `m3d3`, `network-resilience`.
- **Step 5.5 (Non-Riddle UI Icon Upgrades & M4-E2 Viewport Fix)**:
  - Added shared crisp vector icons (`UiIcon`, `SuitIcon`) in `packages/games/src/shared/BoardArt.tsx` and replaced non-riddle UI emojis across `atlas`, `carcassonne`, `catan`, `codenames`, `compliment-roulette`, `crazy-eights`, `fake-artist`, `fibbage`, `gartic-phone`, `hearts`, `kings-cup`, `ktane`, `lifeboat-story`, `memory-lane`, `mendicot`, `minesweeper-race`, `monopoly`, `most-likely-to`, `name-place-animal-thing`, `risk`, `rummy`, `satte-pe-satta`, `scrabble`, `sequence`, `skribbl`, `splendor`, `sudoku-race`, `time-capsule`, `two-truths-one-lie`, `word-chain`, `zombie-last-stand`.
  - Fixed `carcassonne`, `risk`, and `monopoly` display-name badges and `minHeight: 0` SVG wrappers; verified `pnpm typecheck`, `pnpm build`, `phase-c-m4e2.spec.ts`, `phase-d-m5d.spec.ts`, and `phase-c-m4d.spec.ts` (`exit 0`).

## In Progress
- **Step 6 — Video-Game & Physics Arcade Fidelity Upgrades (`view.tsx` + synthesized `playGameSfx` cues)**.

## Next Step
1. Upgrade Batch 6A (`mario-kart`, `among-us`, `splatoon`), Batch 6B (`chrome-dino`, `asteroids`, `bomberman`, `tetris`), and Batch 6C (`puzzle-bobble`, `tank-trouble`, `worms`, `agar-io`, `slither-io`, plus SFX & visual polish on `pong`, `three-sided-pong`, `air-hockey`, `darts`, `bowling`, `carrom`, `8-ball-pool`, `mini-golf`, `jenga`), then verify `phase-e-m6a..m6d` & commit.
2. Step 7: Capture & inspect 5-viewport screenshots (`320x568`, `390x844`, `844x390`, `768x1024`, `1440x900`) for all 117 games into `docs/evidence/`, fix any visual defects, run full test & bundle/FPS metrics, and update `docs/audit.md` + `docs/status.md` + `packages/games/src/registry.ts` truthfully.

## Commands to Run
```bash
pnpm typecheck
pnpm build
node scripts/run-e2e.mjs tests/e2e/phase-e-m6a.spec.ts tests/e2e/phase-e-m6b.spec.ts tests/e2e/phase-e-m6c.spec.ts tests/e2e/phase-e-m6d.spec.ts
```
