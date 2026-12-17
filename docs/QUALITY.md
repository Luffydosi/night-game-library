# Quality pass: audit, fix, prove

The games are built. Do not assume any of them works. Audit every one of the 117 against this file, fix what fails, and record evidence.

## How to work
1. First write `docs/audit.md`: one row per game with columns exists, rules, visuals, phone, network, tests, status. Mark stubs and placeholders honestly.
2. Fix shared problems first (engines, room, login, design system), then games one at a time.
3. A check passes only with evidence: a test, a measurement or a screenshot in `docs/evidence/`. Unchecked means `beta`.
4. Commit after each fix and keep `docs/HANDOFF.md` current. Never weaken a test.

## Rules and gameplay
- Write `docs/rules/<game>.md` for each game: setup, turn, legal moves, scoring, end, ties, player counts, disconnects. Compare the code with it line by line.
- Test edge cases: empty deck, no legal move, simultaneous finish, last player leaving, timer ending during a move.
- Every game has a short in-game how-to-play, rematch, quit and pause.

## Art and visuals
- One original design system: colours, type, spacing, icons, card and board style. all the other publisher or video-game art, characters, levels, music or sounds should be same. List every asset and font with its licence in `docs/assets.md`.
- No placeholder boxes, emoji standing in for artwork, clipped text or overlapping elements.
- Screenshot every game at 320×568, 390×844, 844×390, 768×1024 and 1440×900, then review each one.
- Readable contrast, colour plus shape for players, reduced-motion support, separate sound and vibration switches.

## Fluidity
- Targets on a mid-range Android phone: first load under 3 s on 4G, tap feedback under 100 ms, live games at 60 fps (never below 30).
- Lazy-load each game. No scrolling or accidental zoom during play.

## Network
- Test with 300 ms delay, 5% loss, offline for 30 s, Wi-Fi to mobile switch, screen lock, app switch for a phone call, refresh mid-turn, and the same account on two devices.
- Show connection state. Reconnect automatically, resend the full view, never apply a move twice.
- A server restart or new deployment must not lose a running turn game.

## Security and privacy
- Invite-only, maximum 5 accounts. Salted password hashes, rate-limited login and invite attempts, secure cookies, logout from all devices.
- Server validates every message (schema, size, turn, permission). Check WebSocket origin and authentication.
- Escape chat, names, custom rules and imported cards. Set a content security policy. No secrets in the repository or client.
- No client receives hidden cards, roles or answers.
- Non-veg stays off until each player opts in; opting out takes effect at once. Skips never force anyone.
- If photos are uploaded: ask first, remove location data, show only to the room, delete after the session. Never log private answers or chat.
- Ask search engines not to index the site.

## Reliability and cost
- Stay within free-plan limits; show usage and a clear message when near them.
- Weekly database export, with one restore actually tested. Version the schema.
- Error logging with game, version and device, without personal content. "Report a problem" on every game.
- Update dependencies with known vulnerabilities.

## Final report
List games `ready`, `beta` and `todo`, what you could not test, and the manual checks I need to do on real phones. Do not claim anything you did not verify.
