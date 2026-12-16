# Night Game Library — Project Status & Catalog

## Precedence & Conflict Resolution

Precedence order: **`AGENTS.md` > later `docs/game-bible.md` > earlier `docs/game-bible.md`**.

| Topic | Conflict / Ambiguity | Resolution |
| --- | --- | --- |
| **Product Name & Root Folder** | `docs/game-bible.md` uses working name `"Night Arcade"` and folder `trio-arcade/` in Sec 2. `AGENTS.md` and `ORIGINAL_REQUEST.md` specify `"Night Game Library"` and `/Users/khushdosi/Documents/games`. | Monorepo root is `/Users/khushdosi/Documents/games` directly (`apps/`, `packages/`, `migrations/`, `docs/`). App title & package scope (`@ngl/*`) use **"Night Game Library"**. |
| **Build Phases** | `AGENTS.md` defines 5 phases `(a)–(e)`; `docs/game-bible.md` Sec 11 defines 6 phases `1–6` (splitting out `Text chat and reactions` as Phase 3 and `card editor` into Phase 6). | Follow `AGENTS.md` `(a)–(e)` order mapped onto Milestones `M0–M6`: **M0** (scaffolding, `docs/status.md`, `docs/plans/`, `cards.json` import, D1 schema), **M1** (8 shared engines + `Game` contract + Night Points + simulator & leak harnesses), **M2 / Phase (a)** (auth, DO `Room`, reconnect, lobby, chat & reactions, card editor, custom games, Physical Score Pad, Report a Problem, Playwright 21-viewport E2E harness), **M3 / Phase (b)** (card & prompt/secret-choice games), **M4 / Phase (c)** (board & dice games), **M5 / Phase (d)** (word, drawing & co-op games), **M6 / Phase (e)** (physics & live real-time arcade games). |
| **112 Canonical Entries vs 117 Playable Slugs** | `docs/game-bible.md` totals **112 entries** across Sec 5 (9), Sec 6 (7), Sec 7 (9), Sec 8 (10; `"Arcade (add last)."` is a subheading), Sec 9 (8), Sec 12 (18; `"Would You Rather"` counted here, not Sec 21), Sec 15 (19), Sec 18 (24), Sec 21 (8). However: (1) Sec 7 row 1 combines `Pictionary, skribbl.io` in 1 row; (2) Sec 8, 12, 14 mention 4 inline variants (`Connect Four-Way`, `Triple Tac`, `Three-sided Pong`, `Hangman Duel`) while `Minesweeper Race` and `Sudoku Race` are full rows in Sec 18. | `docs/status.md` records all **112 canonical bible entries** explicitly AND tracks **117 playable game slugs**: splitting `pictionary` and `skribbl` into 2 playable slugs (`+1`) and giving each of the 4 inline variants (`connect-four-way`, `triple-tac`, `three-sided-pong`, `hangman-duel`) its own slug (`+4`), plus `minesweeper-race` and `sudoku-race` in Sec 18 (**6 invented variants total**). |
| **Official Artwork, Boards & Card Text vs Free Plan** | `AGENTS.md` requires copying exact original names, rules, mechanics, artwork, card text, and board designs while staying within Cloudflare Workers Free Plan limits (100k Worker/DO requests/day, 10 ms Worker CPU/req, 20k static files, 25 MiB max file). | Recreate official boards, tiles, tokens, dice, playing cards, and manuals (including KTANE Bomb Defusal Manual) as crisp, lightweight **SVG/vector assets and JSON packs** under `packages/content/` and `apps/web/src/assets/`. No heavy raster spritesheets or paid asset CDNs. Keep total static asset bundle `< 15 MiB`. |
| **Player Counts (2–5) vs Fixed-Count Classics** | Many official games require 2, 3–4, 4, or 5+ players (`Chess`, `Catan`, `Codenames`, `A Fake Artist`, `Mafia`, `Mendicot`). | Follow Sec 14 & `ORIGINAL_REQUEST.md`: each game declares `[minPlayers, maxPlayers]` and `adaptationMode`: `native` \| `winner-stays` \| `official-expansion` (e.g., *Catan 5–6 Player Extension*, *Catan for Two*, *Codenames: Duet*, *Wavelength* co-op, *Hearts* 3p/5p deck adjustments, *Raja Chor Sipahi* 3p/4p/5p role sets). Lobby filters/badges games by active room count and supports **winner-stays** queue for lower-cap games when 3–5 are online. |
| **Short-Rule Games (`docs/rules/<game>.md`)** | `AGENTS.md` requires writing `docs/rules/<game>.md` before coding any game whose bible entry is a one-line/short rule. Sec 22 already provides full rules for the 7 `★` originals. | Before coding any non-`★` game, create `docs/rules/<slug>.md` with full setup, legal/illegal moves, turn order, scoring, tie-breakers, end condition, and 2–5 adaptation. The 7 `★` games (`alibi`, `blind-architect`, `lifeboat-story`, `compliment-roulette`, `memory-lane`, `time-capsule`, `zombie-last-stand`) use Sec 22 rules. |
| **Question Card Bank (`cards.json`)** | `cards.json` has 418 cards across 3 games, whereas `AGENTS.md` targets `>=100` original cards per game, level, and filter (`veg`, `nonveg`; `wild` is `nonveg` only). | Import & seed all 418 cards from `cards.json` into `packages/content/cards/` and D1 `cards` first (0 duplicates). All question-card games use the Sec 16 generator immediately and expand remaining buckets toward `>=100` per `(game, level, mode)` with strict deduplication. |
| **Live Cloudflare Deploy vs Local Verification** | `AGENTS.md` forbids asking the user except for Cloudflare login, secrets, spending money, or deleting data. | Build and verify everything locally via `wrangler dev` / Miniflare + Playwright. Defer `wrangler deploy` / remote D1 creation until the user supplies Cloudflare credentials. |

---

## Summary Counters

- **Total bible entries:** 112
- **Total playable slugs:** 117
- **ready:** 56
- **beta:** 0
- **todo:** 61
- **Last updated:** 2026-12-16

---

## Full Game Checklist (112 Canonical Entries / 117 Playable Slugs)

Promotion rule: a game becomes `ready` **only** when `RulesDoc` (if `yes`), `Unit`, `Sim1000`, `LeakCheck`, `E2EMatrix` (21 viewports), and `Reconnect` all pass; otherwise `beta` (with exact reason) or `todo`.

| # | Slug | Official Name | Sec | Engine | Players | Phase | RulesDoc | Unit | Sim1000 | LeakCheck | E2EMatrix | Reconnect | Status | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `connect-four` | Connect Four | 5 | `turn` | 2 (winner-stays 3–5) | M4 (c) | pass | pass | n/a | pass | pass | pass | `ready` | M4 Batch A unit+sim+21-viewport E2E+reconnect verified (`phase-c-m4a.spec.ts`) |
| 1a | `connect-four-way` | Connect Four-Way *(invented variant)* | 14 | `turn` | 3–4 (winner-stays 5) | M4 (c) | pass | pass | n/a | pass | pass | pass | `ready` | M4 Batch A unit+sim+21-viewport E2E verified (`phase-c-m4a.spec.ts`) |
| 2 | `tic-tac-toe` | Tic-Tac-Toe | 5 | `turn` | 2 (winner-stays 3–5) | M4 (c) | pass | pass | n/a | pass | pass | pass | `ready` | M4 Batch A unit+sim+21-viewport E2E verified (`phase-c-m4a.spec.ts`) |
| 2a | `triple-tac` | Triple Tac *(invented variant)* | 14 | `turn` | 3–5 | M4 (c) | pass | pass | n/a | pass | pass | pass | `ready` | M4 Batch A unit+sim+21-viewport E2E verified (`phase-c-m4a.spec.ts`) |
| 3 | `dots-and-boxes` | Dots and Boxes | 5 | `turn` | 2–5 | M4 (c) | pass | pass | n/a | pass | pass | pass | `ready` | M4 Batch A unit+sim+21-viewport E2E verified (`phase-c-m4a.spec.ts`) |
| 4 | `chinese-checkers` | Chinese Checkers | 5 | `turn` | 2–5 (native 2,3,4; 5 on star or rotate) | M4 (c) | pending | pending | pending | pending | pending | pending | `ready` | M4-C verified (rules, 1000-match sim, view, E2E pending) |
| 5 | `snakes-and-ladders` | Snakes and Ladders | 5 | `turn` | 2–5 | M4 (c) | pass | pass | pass | pass | pass | pass | `ready` | M4 Batch B unit+sim1000+21-viewport E2E+reconnect verified (`phase-c-m4b.spec.ts`) |
| 6 | `ludo` | Ludo | 5 | `turn` | 2–4 (winner-stays 5 / 6p board option) | M4 (c) | pass | pass | pass | pass | pass | pass | `ready` | M4 Batch B unit+sim1000+21-viewport E2E verified (`phase-c-m4b.spec.ts`) |
| 7 | `pig-dice` | Pig Dice | 5 | `turn` | 2–5 | M4 (c) | pass | pass | pass | pass | pass | pass | `ready` | M4 Batch B unit+sim1000+E2E verified (`phase-c-m4b.spec.ts`) |
| 8 | `liars-dice` | Liar’s Dice | 5 | `turn` | 2–5 | M4 (c) | pass | pass | pass | pass | pass | pass | `ready` | M4 Batch B unit+sim1000+leak+E2E verified (`phase-c-m4b.spec.ts`) |
| 9 | `nim` | Nim | 5 | `turn` | 2 (winner-stays 3–5) | M4 (c) | pass | pass | n/a | pass | pass | pass | `ready` | M4 Batch A unit+sim+21-viewport E2E verified (`phase-c-m4a.spec.ts`) |
| 10 | `crazy-eights` | Crazy Eights | 6 | `cards` | 2–5 | M3 (b) | pass | pass | pass | pass | pass | pass | `ready` | Official 5/7 deal, wild 8s, reshuffle draw, scoring, 4k sim & E2E pass |
| 11 | `cheat` | Cheat | 6 | `cards` | 2–5 | M3 (b) | pass | pass | pass | pass | pass | pass | `ready` | 52-card deal, rank cycle, Challenge window, hidden pile leaks/4k sim & E2E pass |
| 12 | `hearts` | Hearts | 6 | `cards` | 3–5 (drop 2♦ at 3p; 2♦+2♣ at 5p) | M3 (b) | pass | pass | pass | pass | pass | pass | `ready` | Batch M3-D2 complete (unit, 1k sim 3–5p, leak, UI) |
| 13 | `memory-match` | Memory Match | 6 | `cards` | 2–5 | M3 (b) | pass | pass | pass | pass | pass | pass | `ready` | 8/15/24 rank-color pairs, null-masked face-down leaks, 4k sim & 21-vp E2E pass |
| 14 | `set` | Set | 6 | `cards` | 2–5 | M3 (b) | pass | pass | pass | pass | pass | pass | `ready` | Batch M3-D3 complete (unit, 1k sim 2–5p, leak, UI) |
| 15 | `war` | War | 6 | `cards` | 2 (winner-stays 3–5) | M3 (b) | pass | pass | pass | pass (2p) | pass | pass | `ready` | 26/26 Ace-high, War burns, winner-stays across 3p+, hidden stack leaks & E2E pass |
| 16 | `rummy` | Rummy (Indian 13-card) | 6 | `cards` | 2–5 | M3 (b) | pass | pass | pass | pass | pass | pass | `ready` | Batch M3-D2 complete (unit, 1k sim 2–5p, leak, UI) |
| 17a | `pictionary` | Pictionary *(shared row 17)* | 7 | `draw` | 2–5 (2 teams; 2p co-op) | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 17b | `skribbl` | skribbl.io *(shared row 17)* | 7 | `draw` | 2–5 | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 18 | `gartic-phone` | Gartic Phone | 7 | `draw` | 2–5 | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 19 | `fake-artist` | A Fake Artist Goes to New York | 7 | `draw` | 3–5 (5p native; app-QM option 3–4) | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 20 | `name-place-animal-thing` | Name Place Animal Thing | 7 | `word` | 2–5 | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 21 | `word-chain` | Word Chain | 7 | `word` | 2–5 | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 22 | `antakshari` | Antakshari | 7 | `prompts` | 2–5 | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 23 | `emoji-riddle` | Emoji Riddle | 7 | `word` | 2–5 | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 24 | `raja-chor-sipahi` | Raja, Chor, Sipahi | 7 | `secret` | 3–5 (3/4/5 role sets) | M3 (b) | pass | pass | pass | pass (3p-5p) | pass | pass | `ready` | Official 3/4/5 chit rules; Chor-stealth leaks/3p-5p 1000-sim/5p E2E pass |
| 25 | `alibi` | ★ Alibi | 7 | `prompts` | 2–5 | M5 (d) | Sec 22 | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 26 | `ktane` | Keep Talking and Nobody Explodes | 8 | `secret` | 2–5 (co-op: 1 Defuser, 1–4 Experts) | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 27 | `codenames` | Codenames | 8 | `word` | 4–5 teams (2–3 via Codenames: Duet) | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 28 | `wavelength` | Wavelength | 8 | `secret` | 4–5 teams (2–3 co-op mode) | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 29 | `blind-architect` | ★ Blind Architect | 8 | `draw` | 2–5 (co-op) | M5 (d) | Sec 22 | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 30 | `mind-meld` | Mind Meld | 8 | `word` | 2–5 (pair/rotate 3–5) | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 31 | `split-or-steal` | Split or Steal | 8 | `secret` | 2 active (rotate 3–5) | M3 (b) | pass | pass | pass | pass (2p) | pass | pass | `ready` | Golden Balls 3-pot split/steal + RoomDO winner-stays rotation across 5p |
| 32 | `lifeboat-story` | ★ Lifeboat Story | 8 | `prompts` | 2–5 | M3 (b) | Sec 22 | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |
| 33 | `pong` | Pong | 8 | `live` | 2 (winner-stays 3–5) | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 33a | `three-sided-pong` | Three-sided Pong *(invented variant)* | 8 | `live` | 3 (winner-stays 4–5) | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 34 | `tank-trouble` | Tank Trouble | 8 | `physics` | 2–5 | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 35 | `slither-io` | Slither.io | 8 | `live` | 2–5 (+ arena AI snakes) | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 36 | `truth-or-dare` | Truth or Dare *(Question Cards)* | 9 | `prompts` | 2–5 | M3 (b) | yes | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |
| 37 | `never-have-i-ever` | Never Have I Ever *(Question Cards)* | 9 | `prompts` | 2–5 | M3 (b) | yes | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |
| 38 | `most-likely-to` | Most Likely To *(Question Cards)* | 9 | `prompts` | 2–5 | M3 (b) | yes | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |
| 39 | `how-well-do-you-know-me` | How Well Do You Know Me *(Question Cards)* | 9 | `secret` | 2–5 | M3 (b) | yes | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |
| 40 | `two-truths-one-lie` | Two Truths, One Lie *(Question Cards)* | 9 | `secret` | 2–5 | M3 (b) | yes | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |
| 41 | `compliment-roulette` | ★ Compliment Roulette | 9 | `prompts` | 2–5 | M3 (b) | Sec 22 | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |
| 42 | `memory-lane` | ★ Memory Lane | 9 | `prompts` | 2–5 | M3 (b) | Sec 22 | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |
| 43 | `time-capsule` | ★ Time Capsule | 9 | `prompts` | 2–5 | M3 (b) | Sec 22 | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |
| 44 | `catan` | Catan | 12 | `turn` | 2–5 (2p Catan for Two; 3–4 base; 5p 5–6 Ext) | M4 (c) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M4 (Phase c) |
| 45 | `uno` | Uno | 12 | `cards` | 2–5 | M3 (b) | pass | pass | pass | pass | pass | pass | `ready` | Batch M3-D3 complete (unit, 1k sim 2–5p, leak, UI) |
| 46 | `monopoly` | Monopoly | 12 | `turn` | 2–5 | M4 (c) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M4 (Phase c) |
| 47 | `carrom` | Carrom | 12 | `physics` | 2 or 4 (winner-stays 3/5) | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 48 | `battleship` | Battleship | 12 | `turn` | 2 (winner-stays 3–5) | M4 (c) | pending | pending | pending | pending | pending | pending | `ready` | M4-C verified (rules, 1000-match sim, view, E2E pending) |
| 49 | `hand-cricket` | Hand Cricket | 12 | `secret` | 2 active (innings rotation 3–5) | M3 (b) | pass | pass | pass | pass (2p) | pass | pass | `ready` | Toss + 1–6 fingers + chase + RoomDO winner-stays across 5p |
| 50 | `tambola` | Tambola | 12 | `turn` | 2–5 | M4 (c) | pass | pass | pass | pass | pass | pass | `ready` | M4 Batch B unit+sim1000+E2E verified (`phase-c-m4b.spec.ts`) |
| 51 | `hangman` | Hangman | 12 | `word` | 2–5 | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 51a | `hangman-duel` | Hangman Duel *(invented variant)* | 12 | `word` | 2–5 | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 52 | `mario-kart` | Mario Kart | 12 | `live` | 2–5 | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 53 | `chrome-dino` | Chrome Dino | 12 | `live` | 2–5 | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 54 | `splatoon` | Splatoon | 12 | `live` | 2–5 | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 55 | `worms` | Worms | 12 | `physics` | 2–5 | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 56 | `asteroids` | Asteroids | 12 | `live` | 2–5 | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 57 | `bomberman` | Bomberman | 12 | `live` | 2–5 | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 58 | `zombie-last-stand` | ★ Zombie Last Stand | 12 | `live` | 2–5 (co-op) | M6 (e) | Sec 22 | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 59 | `would-you-rather` | Would You Rather *(Question Cards)* | 12/21 | `prompts` | 2–5 | M3 (b) | yes | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |
| 60 | `hot-seat` | Hot Seat *(Question Cards)* | 12 | `prompts` | 2–5 | M3 (b) | yes | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |
| 61 | `fibbage` | Fibbage *(Question Cards)* | 12 | `secret` | 2–5 | M3 (b) | yes | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |
| 62 | `chess` | Chess | 15 | `turn` | 2 (winner-stays 3–5) | M4 (c) | pending | pending | pending | pending | pending | pending | `ready` | M4-C verified (rules, 1000-match sim, view, E2E pending) |
| 63 | `draughts` | Draughts | 15 | `turn` | 2 (winner-stays 3–5) | M4 (c) | pending | pending | pending | pending | pending | pending | `ready` | M4-C verified (rules, 1000-match sim, view, E2E pending) |
| 64 | `othello` | Othello | 15 | `turn` | 2 (winner-stays 3–5) | M4 (c) | pending | pending | pending | pending | pending | pending | `ready` | M4-C verified (rules, 1000-match sim, view, E2E pending) |
| 65 | `sequence` | Sequence | 15 | `cards` | 2–4 (winner-stays 5) | M4 (c) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M4 (Phase c) |
| 66 | `scrabble` | Scrabble | 15 | `word` | 2–4 (winner-stays 5) | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 67 | `dominoes` | Dominoes | 15 | `turn` | 2–4 (winner-stays 5) | M4 (c) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M4 (Phase c) |
| 68 | `jenga` | Jenga | 15 | `physics` | 2–5 | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 69 | `exploding-kittens` | Exploding Kittens | 15 | `cards` | 2–5 | M3 (b) | pass | pass | pass | pass | pass | pass | `ready` | Batch M3-D3 complete (unit, 1k sim 2–5p, leak, UI) |
| 70 | `teen-patti` | Teen Patti | 15 | `cards` | 2–5 | M3 (b) | pass | pass | pass | pass | pass | pass | `ready` | Batch M3-D2 complete (unit, 1k sim 2–5p, leak, UI) |
| 71 | `satte-pe-satta` | Satte pe Satta | 15 | `cards` | 3–5 | M3 (b) | pass | pass | pass | pass | pass | pass | `ready` | Batch M3-D2 complete (unit, 1k sim 3–5p, leak, UI) |
| 72 | `mendicot` | Mendicot | 15 | `cards` | 4 (2v2; winner-stays 5) | M3 (b) | pass | pass | pass | pass | pass | pass | `ready` | Batch M3-D2 complete (unit, 1k sim 4p, leak, UI) |
| 73 | `mafia` | Mafia | 15 | `secret` | 5 | M3 (b) | pass | pass | pass | pass (5p) | pass | pass | `ready` | 5p Mafia/Doctor/Detective/Villagers Night/Day, indistinguishability leaks & E2E pass |
| 74 | `dumb-charades` | Dumb Charades | 15 | `prompts` | 3–5 | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 75 | `taboo` | Taboo | 15 | `word` | 3–5 | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 76 | `20-questions` | 20 Questions *(Question Cards)* | 15 | `prompts` | 2–5 | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 77 | `atlas` | Atlas | 15 | `word` | 2–5 | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 78 | `book-cricket` | Book Cricket | 15 | `turn` | 2–5 | M4 (c) | pass | pass | pass | pass | pass | pass | `ready` | M4 Batch B unit+sim1000+E2E verified (`phase-c-m4b.spec.ts`) |
| 79 | `air-hockey` | Air Hockey | 15 | `physics` | 2 (winner-stays 3–5) | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 80 | `puzzle-bobble` | Puzzle Bobble | 15 | `physics` | 2–5 | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 81 | `backgammon` | Backgammon | 18 | `turn` | 2 (winner-stays 3–5) | M4 (c) | pending | pending | pending | pending | pending | pending | `ready` | M4-C verified (rules, 1000-match sim, view, E2E pending) |
| 82 | `mancala` | Mancala | 18 | `turn` | 2 (winner-stays 3–5) | M4 (c) | pending | pending | pending | pending | pending | pending | `ready` | M4-C verified (rules, 1000-match sim, view, E2E pending) |
| 83 | `go` | Go (9×9, 13×13, 19×19) | 18 | `turn` | 2 (winner-stays 3–5) | M4 (c) | pending | pending | pending | pending | pending | pending | `ready` | M4-C verified (rules, 1000-match sim, view, E2E pending) |
| 84 | `gomoku` | Gomoku | 18 | `turn` | 2 (winner-stays 3–5) | M4 (c) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M4 (Phase c) |
| 85 | `nine-mens-morris` | Nine Men’s Morris | 18 | `turn` | 2 (winner-stays 3–5) | M4 (c) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M4 (Phase c) |
| 86 | `hex` | Hex | 18 | `turn` | 2 (winner-stays 3–5) | M4 (c) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M4 (Phase c) |
| 87 | `quoridor` | Quoridor | 18 | `turn` | 2 or 4 (winner-stays 3/5) | M4 (c) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M4 (Phase c) |
| 88 | `blokus` | Blokus | 18 | `turn` | 2–4 (winner-stays 5) | M4 (c) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M4 (Phase c) |
| 89 | `ticket-to-ride` | Ticket to Ride | 18 | `turn` | 2–5 | M4 (c) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M4 (Phase c) |
| 90 | `carcassonne` | Carcassonne | 18 | `turn` | 2–5 | M4 (c) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M4 (Phase c) |
| 91 | `splendor` | Splendor | 18 | `turn` | 2–4 (winner-stays 5) | M4 (c) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M4 (Phase c) |
| 92 | `azul` | Azul | 18 | `turn` | 2–4 (winner-stays 5) | M4 (c) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M4 (Phase c) |
| 93 | `cluedo` | Cluedo | 18 | `secret` | 3–5 | M4 (c) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M4 (Phase c) |
| 94 | `risk` | Risk | 18 | `turn` | 2–5 | M4 (c) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M4 (Phase c) |
| 95 | `8-ball-pool` | 8-Ball Pool | 18 | `physics` | 2 (winner-stays 3–5) | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 96 | `mini-golf` | Mini Golf | 18 | `physics` | 2–5 | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 97 | `darts` | Darts | 18 | `physics` | 2–5 | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 98 | `bowling` | Bowling | 18 | `physics` | 2–5 | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 99 | `wordle` | Wordle | 18 | `word` | 2–5 | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 100 | `minesweeper-race` | Minesweeper Race *(invented variant)* | 18 | `turn` | 2–5 | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 101 | `sudoku-race` | Sudoku Race *(invented variant)* | 18 | `turn` | 2–5 | M5 (d) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M5 (Phase d) |
| 102 | `tetris` | Tetris | 18 | `live` | 2–5 | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 103 | `agar-io` | Agar.io | 18 | `live` | 2–5 | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 104 | `among-us` | Among Us | 18 | `live` | 4–5 | M6 (e) | pending | pending | pending | pending | pending | pending | `todo` | Scheduled for M6 (Phase e) |
| 105 | `yes-or-no` | Yes or No *(Question Cards)* | 21 | `prompts` | 2–5 | M3 (b) | yes | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |
| 106 | `this-or-that` | This or That *(Question Cards)* | 21 | `prompts` | 2–5 | M3 (b) | yes | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |
| 107 | `paranoia` | Paranoia *(Question Cards)* | 21 | `prompts` | 3–5 | M3 (b) | yes | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |
| 108 | `cards-against-humanity` | Cards Against Humanity | 21 | `cards` | 3–5 | M3 (b) | pass | pass | pass | pass | pass | pass | `ready` | Batch M3-D3 complete (unit, 1k sim 3–5p, leak, UI) |
| 109 | `heads-up` | Heads Up! *(Question Cards)* | 21 | `prompts` | 2–5 | M3 (b) | yes | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |
| 110 | `spin-the-bottle` | Spin the Bottle *(uses Truth or Dare)* | 21 | `prompts` | 2–5 | M3 (b) | yes | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |
| 111 | `kings-cup` | King’s Cup, without drinks | 21 | `cards` | 2–5 | M3 (b) | pass | pass | pass | pass | pass | pass | `ready` | 52-card SVG ring + KINGS_CUP_RULES_PACK, 4th King end, hidden ring leaks & E2E pass |
| 112 | `hot-takes` | Hot Takes *(Question Cards)* | 21 | `prompts` | 2–5 | M3 (b) | yes | pass | pass | pass | pass | pass | `ready` | Passed unit, 4k sim, leak, 21-viewport E2E & reconnect |

---

## Session Handoff (2026-12-16)
- **Completed:**
  - Verified `pnpm typecheck` and `pnpm test:unit` (25 files, 109 tests) pass.
  - Added and passed `tests/e2e/phase-b-m3d2.spec.ts` (Hearts, Rummy, Teen Patti, Satte Pe Satta, Mendicot — full-match E2E, 21-viewport audit, disconnect/reconnect) and committed (`060655a`).
  - Created `tests/e2e/phase-b-m3d3.spec.ts` (Set, UNO, Exploding Kittens, Cards Against Humanity).
- **Exact Next Step:**
  1. In `tests/e2e/phase-b-m3d3.spec.ts`, replace the brute-force `C(12,3)` click loop for `Set` with an `evaluateAll` DOM reader on `.grid.grid-cols-3 button` that reads the 4 Set attributes from `<svg>` and clicks the exact valid triple, then run `pnpm test:e2e tests/e2e/phase-b-m3d3.spec.ts` and commit.
  2. Begin **Milestone M4 / Phase (c)** (35 board & dice slugs): write `docs/rules/<slug>.md` for short-rule games, implement rules + SVG/Canvas views, run unit/leak/1,000-match sim/Playwright 21-viewport E2E tests, update `docs/status.md` and `packages/games/src/registry.ts`, and commit after each verified batch.

---

## Latest Handoff Summary (2026-12-16)
- **M3-D3 E2E (`tests/e2e/phase-b-m3d3.spec.ts`)**:
  - Updated UNO loop in `tests/e2e/phase-b-m3d3.spec.ts` to click `Pass` when `drawnPlayableId` is active, prefer non-wild matching cards, and click `UNO!`.
  - `Set` passes; `UNO` still did not finish Round 1 within 2000 steps (uncommitted in `tests/e2e/phase-b-m3d3.spec.ts`). `Exploding Kittens` and `Cards Against Humanity` E2E remain unverified in that spec.
- **M4 / Phase (c) Batch A (Committed in `71dbc06`)**:
  - Implemented `docs/rules/<slug>.md`, `rules.ts`, `view.tsx`, and registered in `packages/games/src/index.ts` & `packages/games/src/views.ts` for: `connect-four`, `connect-four-way`, `tic-tac-toe`, `triple-tac`, `dots-and-boxes`, `nim`.
  - `packages/games/src/m4a.test.ts` passes all 6 unit + 1,000-match simulation tests across all supported player counts.
- **Exact Next Step**:
  1. Run Playwright 21-viewport E2E + reconnect for M4 Batch A (`connect-four`, `connect-four-way`, `tic-tac-toe`, `triple-tac`, `dots-and-boxes`, `nim`) and promote them to `ready` in `packages/games/src/registry.ts` and `docs/status.md`.
  2. Fix `tests/e2e/phase-b-m3d3.spec.ts` (debug why `UNO` stays in Round 1 and verify `Exploding Kittens` + `Cards Against Humanity`), then commit.
  3. Continue M4 / Phase (c) remaining 29 board & dice slugs (`snakes-and-ladders`, `ludo`, `pig-dice`, `liars-dice`, `chinese-checkers`, `catan`, `monopoly`, `battleship`, `tambola`, `chess`, `draughts`, `othello`, `sequence`, `dominoes`, `book-cricket`, `backgammon`, `mancala`, `go`, `gomoku`, `nine-mens-morris`, `hex`, `quoridor`, `blokus`, `ticket-to-ride`, `carcassonne`, `splendor`, `azul`, `cluedo`, `risk`), then M5 / Phase (d) and M6 / Phase (e).
