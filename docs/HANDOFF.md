# Night Game Library — Session Handoff

**Last updated:** 2026-12-17
**Quality Audit Status:** **0 `ready`** / **117 `beta`** / **0 `todo`** under [docs/QUALITY.md](./QUALITY.md) (Batch 5.1–5.4 complete & E2E verified; Batch 5.5 Icon/Board Polish + Step 6 Video-Game Fidelity + Step 7 5-Viewport Screenshots in progress).

## Done
- **M0–M6 Functional Baseline (`4322d20`)**: All 117 playable slugs, D1/DO Room, 11,900 cards.
- **Step 1 (`5027f3e`)**: Honest `docs/audit.md` (117 rows), `docs/assets.md`, updated `docs/status.md`.
- **Step 2 (`31b48c5`)**: 115 lazy Vite chunks (`149.66 kB` gzip main), procedural Web Audio SFX + separate Sound/Vibration toggles, `GameShell` Pause/Resume/Quit/Rematch/How-to-Play, security/noindex/restore/quota/telemetry hardening.
- **Step 3 (`d5841a3`)**: Worker `14/14` + `network-resilience.spec.ts` verified (`1,353 ms` 4G 300ms-RTT load, `5.8 ms` tap feedback, 30.2s offline reconnect, DB restore round-trip, DO eviction, `docs/evidence/network-and-reliability.md`).
- **Step 4 (`fbeae12`)**: All 7 `★` + 117/117 `docs/rules/*.md` complete; rules parity (`pong`, `air-hockey`, `tetris`, `tank-trouble`, `agar-io`, `mario-kart`); 100% non-live `onTimeout` + M4-A `forfeit`; `edgeCases.test.ts` (6/6).
- **Step 5 (Batch 5.1–5.4) — Rewrote ALL 24 Broken Tailwind Views + Lazy-Chunk Preload**:
  - Replaced Tailwind utility classes across all M4-A (`connect-four`, `tic-tac-toe`, `dots-and-boxes`, `nim`), M4-B (`snakes-and-ladders`, `ludo`, `pig-dice`, `liars-dice`, `tambola`, `book-cricket`), M4-C (`chinese-checkers`, `battleship` SVG radar + fleet harbor, `chess`, `draughts`, `othello`, `backgammon`, `mancala`, `go`), and M3-D3 (`set`, `uno` with `UnoCardSvg`, `exploding-kittens`, `cards-against-humanity`) with responsive `<svg viewBox>`, `>=44px` controls (`.board-tile-btn`, `.wrap-controls`, `.set-grid`, `.playing-card-btn`), display-name resolution (`getDisplayName`), and `playGameSfx` audio feedback.
  - Added `preloadGameView` in `packages/games/src/views.ts`, `apps/web/src/games/registry.ts`, and `apps/web/src/App.tsx` (atomic board mount without Suspense flash on reconnect/reload), and moved match-end `Rematch`/`Back to Lobby` actions cleanly into `GameShell` `.gs-actions`.
  - **Verified E2E**: `pnpm typecheck`, `pnpm build`, `phase-c-m4a.spec.ts` (`22.1s`), `phase-c-m4b.spec.ts` (`21.2s`), `phase-c-m4c.spec.ts` (`27.8s`), `phase-b-m3d3.spec.ts`, and `network-resilience.spec.ts` (`39.3s`, `1355 ms` 4G load, `3.0 ms` tap feedback).

## In Progress
- **Batch 5.5 (Non-Riddle UI Emoji Replacement with Crisp SVG Icons) & Step 6 (Video-Game & Arcade Fidelity Upgrades)**.

## Next Step
1. Replace non-riddle UI emojis across remaining views (`catan`, `monopoly`, `risk`, `splendor`, `sequence`, `minesweeper-race`, `sudoku-race`, `codenames`, `scrabble`, `crazy-eights`, `hearts`, `mendicot`, `satte-pe-satta`, `rummy`, `kings-cup`, `atlas`, `word-chain`, `compliment-roulette`, etc.) with crisp shared `<UiIcon>` / `<SuitIcon>` SVGs in `packages/games/src/shared/BoardArt.tsx`.
2. Step 6: Upgrade video-game & physics views (`mario-kart`, `among-us`, `splatoon`, `chrome-dino`, `asteroids`, `bomberman`, `tetris`, `puzzle-bobble`, `tank-trouble`, `worms`, `agar-io`, `slither-io`, `pong`, `three-sided-pong`, `air-hockey`, `darts`, `bowling`, `carrom`, `8-ball-pool`, `mini-golf`, `jenga`) + add authentic `playGameSfx` cues and verify `phase-e-m6a..m6d`.
3. Step 7: Capture & visually inspect 5-viewport screenshots (`320x568`, `390x844`, `844x390`, `768x1024`, `1440x900`) for all 117 games into `docs/evidence/`, fix any visual defects, and update `docs/audit.md` + `docs/status.md` + `packages/games/src/registry.ts` truthfully.

## Commands to Run
```bash
pnpm typecheck
pnpm test:cards
pnpm test:unit
pnpm test:leaks
pnpm test:worker
pnpm build
node scripts/run-e2e.mjs tests/e2e/phase-e-m6a.spec.ts tests/e2e/phase-e-m6b.spec.ts tests/e2e/phase-e-m6c.spec.ts tests/e2e/phase-e-m6d.spec.ts
```
