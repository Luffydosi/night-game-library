# Night Game Library: build rules

## Source of truth
The full spec is `docs/game-bible.md`. Read all of it before planning.
Where it conflicts with itself, the later section wins. Where it conflicts with this file, this file wins.

## Product
- Private web app, one permanent group, at most 5 accounts. Any 2 to 5 online can play.
- Login: username + passphrase. No OTP, no QR code. One-time invite code to register.
- No audio or video features. Players use their own phone or WhatsApp call. Include text chat and reactions.
- Hosting: Cloudflare Workers static assets, D1, one SQLite-backed Durable Object room. Stay within the free plan.
- React + TypeScript, mobile first, 320 px and up, portrait and landscape across all phone, tablet, MacBook and Windows/Linux laptop aspect ratios (4:3, 16:9, 16:10, 19.5:9, 20:9, 21:9), including compact phone-landscape heights (<=500 px) and safe-area insets.
- Server decides all moves, shuffles and timers. Hidden information never reaches other clients.

## Games
- 112 games across sections 5–9, 12, 15, 18 and 21 (plus the listed invented variants in section 14). First list them all in `docs/status.md` and confirm the count.
- Keep the rules and mechanics of well-known games same as the original game.
- All artwork, card text and board designs must be same as the original game. Do copy the publisher assets.
- Build shared engines first (turn board, cards, prompts, secret choice, drawing, word, real-time). Each game is a rules file, a view and tests.
- Each game declares its supported player counts; the lobby shows only those that fit.
- Where the spec gives only a one-line rule, write the full rules to `docs/rules/<game>.md` before coding it.
- Use vetted open-source libraries for hard parts (chess rules, physics, word lists).

## Question cards
- Levels Easy, Medium, Hard, Wild. Filters Veg and Non-veg. Wild is Non-veg only.
- Non-veg needs every player in the room to opt in privately; if anyone opts out, fall back to Veg.
- All players are adults. A player may ask to skip a truth or dare; if the others accept, they get a replacement and still take their turn (nobody is ever forced). Dares stay clothed with no nudity or sexual acts; harmless photo dares and quick, safe prank calls to people outside the group are allowed (nothing sexual to outsiders, reveal quickly, stop if anyone is upset, and emergency, official or strangers’ numbers are off limits).
- At least 100 original cards per game, level and filter, stored as JSON, with an in-app editor. No duplicates.

## How to work
1. Start with a plan: task list, architecture and risks. Then continue through the phases without waiting for me.
2. Phases: (a) login, room, reconnect, lobby; (b) card and prompt games; (c) board and dice games; (d) word, drawing and co-op; (e) real-time games.
3. Commit after every game that passes. Never weaken or delete a test to make it pass.
4. Ask me only for: Cloudflare login, secrets, anything that costs money, or deleting data.
5. If you hit a limit or stop, update `docs/status.md` so a new session can continue from it.

## Done means (per game)
- Unit tests cover setup, legal moves, illegal moves, scoring and the end condition.
- Simulated random matches at every supported player count finish without errors or stuck states (1,000 for turn games).
- No client view leaks hidden information (automated test).
- A browser test plays one full match with separate player sessions across the device matrix: compact/old phones (320×568, 360×640, 375×667), mid/modern phones (360×780 for Galaxy F41/M31/A16, 393×852 for iPhone 15, 412×915, 430×932) in both portrait and landscape, tablets (768×1024 / 1024×768), and laptops/desktops (1366×768, 1470×956 & 1512×982 MacBooks, 1920×1080, 2560×1440).
- Disconnect and reconnect mid-turn works.

## Status and release
`docs/status.md` marks every game `ready`, `beta` or `todo`, with the reason.
The lobby shows `ready` by default, `beta` behind a toggle, and hides `todo`.
Never mark a game `ready` if any check above was skipped. Each game screen has a "Report a problem" button that saves the match log.