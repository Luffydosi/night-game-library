# Night Game Library — Asset, Font, Content & Library Inventory (`docs/assets.md`)

Last updated: 2026-12-17

Every runtime library, font stack, content pack, visual generator, and audio synthesizer bundled in Night Game Library is tracked here with its source and license.

## 1. Runtime Dependencies (`pnpm audit --prod`: 0 known vulnerabilities)

| Package | Version | Purpose | License | Source / Notes |
| --- | --- | --- | --- | --- |
| `react` | `^19.0.0` | UI component framework & lazy code splitting | MIT | npm registry (React Team) |
| `react-dom` | `^19.0.0` | DOM renderer | MIT | npm registry (React Team) |
| `chess.js` | `^1.4.0` | Official Chess rules, legal move generation, checkmate/stalemate/repetition | BSD-2-Clause | npm registry (jhlywa/chess.js) |
| `matter-js` | `^0.20.0` | 2D rigid-body physics helper | MIT | npm registry (liabru/matter-js) |

## 2. Fonts & Typography

| Asset | Implementation | License | Notes |
| --- | --- | --- | --- |
| System Sans Stack | `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif` | OS built-in (zero external font CDN requests) | Keeps mobile 4G load tiny and offline PWA functional without font FOIT/FOUT or third-party tracking. |
| System Monospace Stack | `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` | OS built-in | Used for timers, chess notation, Bomb Defusal codes, CRT Arcade scores, and room codes. |

## 3. Content Packs (`packages/content/`)

| Asset | Location | Count / Scope | Source / License | Notes |
| --- | --- | --- | --- | --- |
| 17 Question Card JSON Packs | `packages/content/cards/*.json` | 700 cards per file (**11,900 total** across Veg/Non-veg/Wild buckets) | Seeded from project `cards.json` + project-original authored expansions (Project Own) | Validated by `packages/content/src/cards.test.ts` (0 duplicates). |
| CAH White Card Pack | `packages/content/packs/cards-against-humanity-white.json` | Veg + Non-veg response cards | Project-original pack (Veg + Non-veg) | Used by `cards-against-humanity`. |
| King’s Cup Rules Pack | `packages/content/packs/kings-cup.json` | 13 drink-free party rules (Ace–King) | Project-original non-alcoholic adaptation | Per `AGENTS.md` & `docs/game-bible.md`. |
| Lifeboat Story Pack | `packages/content/packs/lifeboat-story.json` | Disasters + survival item deck | Project-original (`★` original) | Used by `lifeboat-story`. |
| KTANE Bomb Defusal Manual | `packages/games/src/ktane/view.tsx` + `docs/rules/ktane.md` | 5 module manuals (Wires, Button, Keypad, Simon, Morse) | Project-implemented SVG & text manual inspired by Keep Talking and Nobody Explodes | Rendered inline inside KTANE Expert view cleanly. |

## 4. Visual Vectors, Icons & Artwork

| Asset Group | Format | License | Notes |
| --- | --- | --- | --- |
| App Icon & PWA Manifest | `apps/web/public/icon.svg`, `apps/web/public/manifest.webmanifest` | Project Original | Vector SVG, zero external trackers. |
| Shared Vector UI & Icons | `packages/games/src/shared/BoardArt.tsx` (`UiIcon`, `SuitIcon`, `DieSvg`, `TokenBadge`, `BOARD_PLAYER_HEX`) | Project Original | Crisp inline SVG icons (zero platform emoji inconsistency outside `emoji-riddle`). |
| Playing Cards & Game Boards | `packages/games/src/shared/CardSvg.tsx` (`CardSvg`, `UnoCardSvg`) + per-game `<svg viewBox>` views | Project Original | Lightweight vector boards & authentic Uno/EK/CAH/Chess/Catan/Monopoly/Among Us/Mario Kart/Dino/Asteroids/Splatoon/Tetris artwork. Zero raster bloat or third-party hotlinks. |

## 5. Audio & Haptics (Active)

| Asset | Implementation | License | Notes |
| --- | --- | --- | --- |
| Procedural Web Audio SFX & Haptics Bridge | `apps/web/src/utils/audio.ts` + `packages/games/src/shared/sfx.ts` (`playGameSfx`, `vibrateGame`) | Project Original (Web Audio API oscillators/noise buffers + `navigator.vibrate`) | Zero MP3/WAV bloat; crisp retro/arcade/board SFX and haptics controlled independently by **Sound** and **Vibration** toggles in `GameShell` (`ngl.soundEnabled`, `ngl.vibrationEnabled`). |
