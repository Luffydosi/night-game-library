# Night Game Library — Session Handoff

**Last updated:** 2026-12-17
**Quality Audit Status:** **0 `ready`** / **117 `beta`** / **0 `todo`** under [docs/QUALITY.md](./QUALITY.md) (Step 4 Rule Docs & Engine Parity complete; Step 5–7 Visual/Video-Game Fidelity & 5-Viewport Screenshots in progress).

## Done
- **M0–M6 Functional Baseline (`4322d20`)**: All 117 playable slugs, D1/DO Room, 11,900 cards.
- **Step 1 (`5027f3e`)**: Honest `docs/audit.md` (117 rows), `docs/assets.md`, updated `docs/status.md`.
- **Step 2 (`31b48c5`)**: 115 lazy Vite chunks (`149.66 kB` gzip main), procedural Web Audio SFX + separate Sound/Vibration toggles, `GameShell` Pause/Resume/Quit/Rematch/How-to-Play, security/noindex/restore/quota/telemetry hardening.
- **Step 3 (`d5841a3`)**: Worker `14/14` + `network-resilience.spec.ts` verified (`1,353 ms` 4G 300ms-RTT load, `5.8 ms` tap feedback, 30.2s offline reconnect, DB restore round-trip, DO eviction, `docs/evidence/network-and-reliability.md`).
- **Step 4 (Rule Docs, Rule Parity, Timeouts, Forfeits & Edge-Case Tests)**:
  - Wrote all **7 missing `★` rule docs** (`alibi`, `blind-architect`, `lifeboat-story`, `compliment-roulette`, `memory-lane`, `time-capsule`, `zombie-last-stand`) and standardized all **117/117 `docs/rules/*.md`** files with `Setup`, `Turn Structure`, `Legal & Illegal Moves`, `Scoring`, `End Condition`, `Tie-Breakers`, `Player Counts`, and `Disconnects/Timeouts/Edge Cases`; synced `packages/games/src/rulesSummary.ts`.
  - Upgraded game rules to match official/bible specs: `pong` (first to 11), `air-hockey` (first to 7), `tetris` (Hold + Ghost Y + 3-Next queue), `tank-trouble` (5 weapon pickups: Laser, Gatling, Mine, Homing Missile, Frag), `agar-io` (Spiky Green Viruses), `mario-kart` (4 circuits, 50cc/100cc/150cc, 6 characters, Track Coins, Drift turbo, 6 items).
  - Implemented `onTimeout` across ALL 32 missing turn/card/board games (100% non-live timeout coverage across 117 games) + `{ type: 'forfeit' }` in M4-A board games.
  - Added `packages/games/src/edgeCases.test.ts` (6/6 passing) + restored tracked `cards.json`; verified `pnpm typecheck`, `test:cards` (24/24), `test:leaks` (57/57), `test:worker` (14/14), `m6a..m6d` (22/22), and `m3d3,m4a,m4b,m4d` (23/23).

## In Progress
- **Step 5 — Rewrite All 24 Tailwind-Broken Views + Remove Emoji Artwork + Upgrade Card/Board Visuals (Sub-batch 5A: 17 M4 Board/Dice Views; Sub-batch 5B: 7 Card/Game Views + Emoji Replacements)**.

## Next Step
1. Rewrite all broken Tailwind views using crisp responsive `<svg viewBox>` + `layout.css`/inline styles + Web Audio SFX (`playGameSfx` / `vibrateGame`):
   - Sub-batch 5A (`M4-A/B/C`): `connect-four` (+`connect-four-way`), `tic-tac-toe` (+`triple-tac`), `dots-and-boxes`, `nim`, `snakes-and-ladders`, `ludo`, `pig-dice`, `liars-dice`, `tambola`, `book-cricket`, `chinese-checkers`, `battleship`, `chess`, `draughts`, `othello`, `backgammon`, `mancala`, `go`.
   - Sub-batch 5B (`Cards & Icons`): `set`, `uno` (authentic SVG cards + Call UNO / Challenge +4 controls), `exploding-kittens` (illustrated SVG cards + SFX), `cards-against-humanity` (authentic Black/White Helvetica layout), plus replace UI emojis with crisp SVG badges across `catan`, `splendor`, `monopoly`, `risk`, `sequence`, `minesweeper-race`, `sudoku-race`, `word-chain`, `atlas`, `compliment-roulette`, etc.
2. Step 6: Upgrade video-game fidelity (`mario-kart`, `among-us`, `splatoon`, `chrome-dino`, `asteroids`, `bomberman`, `tetris`, `puzzle-bobble`, `tank-trouble`, `worms`, `agar-io`, `slither-io`, `pong`, `three-sided-pong`, `air-hockey`, `darts`, `bowling`, `carrom`, `8-ball-pool`, `mini-golf`, `jenga`).
3. Step 7: Capture & inspect 5-viewport screenshots (`320x568`, `390x844`, `844x390`, `768x1024`, `1440x900`) for all 117 games into `docs/evidence/`, fix any visual defects, and promote verified games cleanly.

## Commands to Run
```bash
pnpm typecheck
pnpm test:cards
pnpm test:unit
pnpm test:leaks
pnpm test:worker
pnpm build
```
