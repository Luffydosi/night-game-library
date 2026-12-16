# Night Arcade: game bible and build plan

For up to five friends · December 2026 · “Night Arcade” is a working name

## 1. The plan in one page

A private web app for up to five friends. Create the group once, log in from any device, and any 2 to 5 who are online can play, with text chat.

- **Senior developer’s call:** build all 112 games on 8 shared engines (turn board, cards, prompts, secret choice, drawing, word, physics, live action). Each game is a small rule file, a view and tests.
- **Nerd’s call:** 🤓 “Every night needs a warm-up, a main fight and a cool-down where you actually talk.”
- **Assumptions:** phones and laptop first; English interface; no real money; voice is your own WhatsApp or phone call; a truth or dare can be skipped if the others accept, and a new one replaces it.

| Mode | What the app does |
| --- | --- |
| Online | Server holds the game, each player uses their own screen |
| Same room, phones | Same as online |
| Same room, physical | App shows rules, keeps score, draws prompts |

## 2. Architecture

```
Phone / laptop (React + TypeScript, installable PWA)
  |  HTTPS: login, profile, history
  |  WebSocket: moves, state, text chat
  v
Cloudflare Worker (router + static files)
  |-- D1 database: users, sessions, scores, prompt cards
  |-- Durable Object "Room": the referee, one per group
```

**Cost.** The Workers Free plan includes Durable Objects with SQLite storage, with 100,000 requests a day. Incoming WebSocket messages are billed at 20 to 1. Check this again before launch.

**Request math.** Five players sending 2 messages a second each make 36,000 messages an hour, about 1,800 billed requests.

### Folder structure

```
trio-arcade/
  apps/web/        screens, boards, chat bar
  apps/worker/     routes, auth, Room object
  packages/engines/  turn, cards, prompts, secret, draw, word, physics, live
  packages/games/    one folder per game: rules.ts, view.tsx, tests
  packages/content/  prompt and word packs (JSON)
  migrations/      database SQL
```

### The game contract

Every game implements the same five core functions. Timed and live games add two optional ones.

```ts
interface Game<State, Move, Settings> {
  setup(players: string[], s: Settings, rng: Rng): State;
  validate(state: State, player: string, move: Move): string | null;
  apply(state: State, player: string, move: Move, rng: Rng): State;
  view(state: State, player: string): unknown; // hides others' secrets
  result(state: State): { scores: Record<string, number> } | null;
  onTimeout?(state: State, rng: Rng): State; // turn timer expired
  tick?(state: State, dtMs: number, rng: Rng): State; // live and physics games
}
```

The client sends `{moveId, seq, move}`. The room checks sequence and rules, saves, then sends each player only their own view. Repeated `moveId`s are ignored. Shuffles happen on the server using Fisher-Yates with a secure random source. Timers are server deadlines, never phone clocks.

## 3. Easy login and screens

### Login without OTP

1. The first person creates the group and gets an invite code. The group is created once and stays. Only five accounts can ever join.
2. Each friend picks a username and a passphrase. Offer a generated four-word one.
3. A session cookie (HttpOnly, Secure) keeps the device logged in for 90 days.
4. To switch devices, type the same username and passphrase. Nothing else is needed.
5. A printed recovery code resets a forgotten passphrase. Passkeys can be added later for fingerprint login.

Store only salted password hashes (PBKDF2 through Web Crypto). Test hashing time against the free plan’s CPU limit. Lock an account briefly after 5 wrong tries.

```sql
users(id, username UNIQUE, pass_hash, salt, avatar, recovery_hash)
sessions(token_hash, user_id, expires_at, device_name)
invites(code_hash, used_by, created_at)
matches(id, game, settings_json, scores_json, played_at)
cards(id, game, level, mode, kind, text, author_id)
card_history(card_id, played_at)
```

### Screen rules

```
PHONE PORTRAIT          PHONE LANDSCAPE (<=500px H)    TABLET / LAPTOP / DESKTOP
[ turn + timer ]        [turn|scores] [       ] [chat] [ scores ][          ][ chat ]
[ player strip ]        [actions /  ] [ BOARD ] [btn ] [ turn   ][  BOARD   ][      ]
[    BOARD     ]        [hand rail  ] [       ]        [ log    ][          ][      ]
[ hand/actions ]                                       [       hand / action bar    ]
[ chat button  ]
```

- Draw boards in SVG with a `viewBox`, so they scale cleanly to any aspect ratio. Use canvas only for drawing and arcade games, sized dynamically via `ResizeObserver` and DPR scaling.
- Support every viewport from **320 px** upward and any screen ratio (**4:3, 16:9, 16:10, 19.5:9, 20:9, 21:9**) in **both portrait and landscape**:
  - **Old & compact phones:** `320×568` (iPhone SE 1st gen), `360×640` (older 16:9 Android), `375×667` (iPhone SE 2/3) — and landscape (`568×320`, `640×360`, `667×375`).
  - **Mid & modern phones:** `360×780` / `412×892` (Samsung Galaxy F41, M31, A16 — 19.5:9), `393×852` (iPhone 15 — 19.5:9 + Dynamic Island), `412×915` (20:9 Android), `430×932` (Pro Max / Ultra) — in **both portrait and landscape** (`780×360`, `852×393`, `915×412`, `932×430`).
  - **Tablets:** `768×1024` / `1024×768`, `820×1180` / `1180×820`.
  - **Laptops & desktops:** `1280×800` / `1440×900` / `1470×956` / `1512×982` / `1728×1117` (MacBook Air & Pro 16:10 / notched ratios), `1366×768` / `1536×864` / `1920×1080` (16:9 Windows/Linux laptops), `1920×1200`, and `2560×1440+`.
- Use `dvh`/`dvw`, `clamp()`, CSS Grid/Flexbox with `min-h-0`, and `viewport-fit=cover` with `env(safe-area-inset-*)` padding rather than fixed pixel heights or `100vh`.
- Separate **phone landscape** (`orientation: landscape` with `max-height: 500px`) from tablet/laptop layouts so rotating a phone never triggers desktop-height sidebars or crushes the board. Keep text inputs usable when the mobile software keyboard opens (`dvh` / `visualViewport`).
- Touch targets at least 44 px. Tap to select, tap to place; dragging is optional.
- Never show meaning by colour alone: give each player a colour and a shape (coral circle, teal triangle, gold square).
- Keep animations under 300 ms and respect reduced-motion settings.

## 4. Host controls and difficulty

The host picks game, level and length in the lobby; the others tap “Ready”. Settings lock when the round starts, and the host role passes on if the host drops.

| Setting | Easy | Medium | Hard |
| --- | --- | --- | --- |
| Turn timer | 60 s | 30 s | 12 s |
| Word games | common words | mixed | rare words, banned letters |
| Memory games | 8 pairs | 15 pairs | 24 pairs |
| Puzzle or co-op | hints, 3 lives | 2 lives | 1 life, no hints |
| Question cards | light and quick | personal | deepest and boldest |

## 5. Game library: boards and dice

🤓 “Classics are warm-ups. Three or more players changes everything, because the others can gang up on the leader.”

| Game | Rules | Math, strategy and visual |
| --- | --- | --- |
| Connect Four | 7×6 vertical grid (2 players). Drop one disc per turn into a column; first to connect 4 in a row horizontally, vertically or diagonally wins | 42 cells; first player can force a win with perfect play. Red vs yellow discs (winner stays with 3–5 online) |
| Tic-Tac-Toe | 3×3 grid (2 players). Alternate placing X or O in an empty cell; first to get 3 in a row horizontally, vertically or diagonally wins | 9 cells; optimal play always draws (winner stays with 3–5 online) |
| Dots and Boxes | Draw one horizontal or vertical edge between adjacent dots; completing a 1×1 box scores 1 point and requires another turn | 5×5 boxes (6×6 dots, 60 edges). Avoid giving away chains by drawing a box’s third side |
| Chinese Checkers | 6-pointed star board (121 holes), 10 marbles each. Move 1 step to an adjacent empty hole or chain hops over adjacent marbles into the opposite star point; no captures | Official 2, 3, 4 or 6 players (3 use alternating points). Marbles reaching home cannot leave it |
| Snakes and Ladders | 10×10 board (1–100). Roll one die and advance; climb ladders up, slide down snakes; exact roll reaches 100 | Pure luck; classic rules grant an extra roll on a 6 |
| Ludo | Classic 4-arm cross board (2–4 players), 4 tokens each. Roll 6 to enter a token (and bonus roll; three 6s forfeit turn); capture rival tokens on non-safe squares; exact roll enters home | One colour per player; 8 starred safe squares (4 starts + 4 stars). Rotate winner stays beyond 4 |
| Pig Dice | Roll one die to build a turn total; rolling a 1 loses the turn total and ends the turn; Hold to bank; first to 100 wins | Holding near 20 points per turn is a good rule of thumb |
| Liar’s Dice | 5 hidden dice each. Bid a higher quantity of any face or a higher face at the same quantity, or challenge “Liar”; loser drops one die. 1s are wild unless 1s are bid | Last player with dice wins. With 15 dice expect about 5 of any face 2–6 |
| Nim | 2 players. Heaps of objects (classic 1, 3, 5, 7); on your turn remove 1 or more objects from a single heap. Taking the last object wins (or loses in misère mode) | Solved by XOR (nim-sum) of heap sizes: leave nim-sum = 0 to force a win |

## 6. Game library: cards

All playable with a real deck.

| Game | Setup and play | Winning and tips |
| --- | --- | --- |
| Crazy Eights | 52-card deck: 5 cards each (7 each for 2 players). Match top discard by suit or rank; 8s are wild and declare the next suit; else draw until playable or stock empties | First empty hand scores opponents’ remaining cards (8=50, K/Q/J/10=10, A=1, 2–9=face value) toward target (e.g. 100) |
| Cheat | Deal entire 52-card deck evenly. Play 1–4 cards face down calling ranks in order (A, 2…K, A); any player may call “Cheat!” | If lying, player takes the whole discard pile; if truthful, challenger takes it. First to empty hand wins |
| Hearts (3–5) | 4 players: 13 each; 3 players: drop 2♦ (17 each); 5 players: drop 2♦ and 2♣ (10 each). Pass 3 cards (left, right, across, hold); 2♣ leads; follow suit; hearts cannot lead until broken | Heart = 1, Q♠ = 13 (all 26 = Shoot the Moon: 0 to you, 26 to others); lowest when someone hits 100 wins |
| Memory Match | Face-down grid of matching pairs. Flip two cards per turn; keep matching pairs and take another turn | Most pairs when the grid clears wins. Track the second flip of others |
| Set | 81-card deck (4 attributes: number 1/2/3, shape oval/squiggle/diamond, shading solid/striped/open, colour red/green/purple). Deal 12 face up; race in real time to call “Set!” and claim 3 cards where each attribute is all same or all different | Replenish to 12 (add 3 if no Set exists); wrong call loses 1 point or waits until next Set. Most Sets when deck empties wins |
| War | 2 players, 26 cards each. Flip top card together; high card takes both. On a tie (“War!”), each places 3 cards face down and 1 face up; higher card takes the whole pile | Pure luck; plays until one player holds all 52 cards (rotate winner stays beyond 2) |
| Rummy | Indian 13-card Rummy: 2 decks with printed jokers, 13 cards each plus 1 random wild joker. Draw from stock or discard and discard one to form sequences and sets | Valid declaration needs all 13 cards melded with at least two sequences, one of them pure (no joker). Unmelded points count against losers (cap 80) |

## 7. Game library: party, words and drawing

| Game | Rules | Scoring and difficulty |
| --- | --- | --- |
| Pictionary, skribbl.io | Pictionary: 2 teams race along category squares drawing clues on a 1-min timer without words/letters/numbers. skribbl.io: players take turns picking 1 of 3 words to draw (80 s) while all others guess in chat | Pictionary: first to Finish guesses Final Play to win. skribbl.io: faster guesses earn more points; drawer scores per guesser |
| Gartic Phone | Telephone Pictionary: each writes a prompt sentence, passes to next who draws it, passes to next who captions the drawing, alternating round the table | Reveal every complete chain at the end (or score in competitive modes) |
| A Fake Artist Goes to New York | Official 5+ players: 1 Question Master picks a category and secret word (one player secretly receives “X” as Fake Artist). Over 2 rounds each draws 1 continuous stroke on a shared canvas, then all vote | If Fake Artist avoids plurality vote: Fake & QM get 2 pts. If caught, Fake gets 1 guess at the word: right = Fake & QM get 1 pt; wrong = Artists get 2 pts. First to 5 wins |
| Name Place Animal Thing | Draw a random letter; fill Name, Place, Animal and Thing starting with that letter; first to finish calls stop | Unique 10, duplicate 5, blank/invalid 0 |
| Word Chain | Next real word starts with the last letter of the previous word; no repeats | 3 lives (or last standing). Hard: one category only |
| Antakshari | Sing from the last sound of the previous song; same room or your own phone call | Others judge; app keeps timer and score. It never displays lyrics |
| Emoji Riddle | One describes a film, song or phrase using only emoji; others guess in chat | 2 points first guesser, 1 point maker |
| Raja, Chor, Sipahi (3–5) | Secret chits: 4 players use Raja (1000), Mantri (800), Sipahi (500), Chor (0) where Raja asks and Mantri picks Chor; 3 players use Raja, Sipahi, Chor; 5 add Rani (500) | Correct guess keeps role points; wrong guess gives the guesser’s points to Chor |
| ★ Alibi | One gets a secret absurd fact to slip into a story; others spot it | 3 if unnoticed, 2 to whoever spots it |

## 8. Game library: co-op and new games

A ★ anywhere in this document marks our own game, not based on an existing title. All other games use the official names, rules, art and mechanics of the real-life game; section 14 covers adapting to 2 to 5 players.

**Keep Talking and Nobody Explodes (2–5, co-op).** One Defuser sees and interacts with a procedural bomb (timer, serial number, batteries, ports, modules such as Wires, Button, Keypads, Simon Says, Memory, Morse Code, Passwords) and cannot see the Bomb Defusal Manual. The Experts read the official manual and talk the Defuser through every module before time runs out or 3 strikes detonate the bomb (each strike speeds up the timer).

**Codenames (4–5 teams; 2–3 via Codenames: Duet).** A 5×5 grid of 25 word cards. With 4–5 players, two Spymasters share a secret key card (9 starting-team agents, 8 second-team agents, 7 bystanders, 1 assassin) and take turns giving a one-word clue + number so their Field Operatives uncover all team agents without hitting the assassin. With 2–3 players, use official *Codenames: Duet* rules (co-op double-sided key card, 15 green agents total, 3 assassins each, 9 timer tokens).

**Wavelength (4–5 teams; 2–3 co-op mode).** A spectrum card with two opposites and a hidden target wheel (4-pt bullseye, 3-pt and 2-pt wedges). The Psychic sees the target, gives one clue, and teammates set the dial; the opposing team then guesses Left or Right of the dial for 1 bonus point (unless the bullseye was hit). First team to 10 points wins (co-op mode plays 7 cards aiming for 15+ points).

★ **Blind Architect.** One sees a shape picture and describes it; two build it from tiles. Score = correct cells minus wrong cells.

**Mind Meld (2–5).** Two active players say a random word simultaneously on countdown, then on each beat say a word bridging the two previous words until both say the exact same word (with 3–5 online, pair up or rotate).

**Split or Steal (2 active players; rotate in 3–5).** From *Golden Balls*: two players negotiate briefly over a prize pot, then secretly choose **Split** or **Steal**. Both Split = divide pot 50/50; one Steals and one Splits = stealer takes 100%, splitter gets 0; both Steal = both get 0.

★ **Lifeboat Story.** The app gives a disaster and 3 random items. Each argues how to survive; everyone votes for someone else. If everyone ties, each scores 1.

**Arcade (add last).**
- **Pong (2 players; plus invented Three-sided Pong variant).** Classic 2-player vertical paddles bouncing a ball across a split court, scoring when the opponent misses (first to 11). Optional invented 3-player *Three-sided Pong* variant uses a triangular arena with one paddle per side.
- **Tank Trouble (2–5).** Top-down maze tank battle where shots ricochet off walls for several seconds; weapon pickups (laser, Gatling, mines, homing missile, fragmentation); last tank standing scores 1 point.
- **Slither.io (2–5 + arena snakes).** Real-time snake arena: eat glowing pellets to grow, boost speed by shedding length; hitting another snake’s body destroys you and drops bright mass pellets.

## 9. Game library: getting closer

Rules for every game here: a player may ask to skip a truth or dare; if the others accept, the same player gets a new one and still takes the turn (if not, the player may still refuse, as nobody is forced), answers are not saved unless everyone agrees, and Non-veg needs every player to opt in.

| Game | How it works |
| --- | --- |
| Truth or Dare | Spin picks a player, who chooses truth or dare; the others confirm completion. No repeats until the deck ends |
| Never Have I Ever | A statement appears, all tap secretly, then reveal. 5 lives, or just talk |
| Most Likely To | All vote for one player at once; majority gets the card |
| How Well Do You Know Me | One answers privately, the others predict. 2 points for exact, 1 if the answerer accepts it as close |
| Two Truths, One Lie | Write three statements, others vote. 2 points per correct guess, 1 per friend fooled |
| ★ Compliment Roulette | Draw a friend and a prompt; send it in the chat |
| ★ Memory Lane | Each answers the same question about a shared memory; reveal and compare |
| ★ Time Capsule | Each writes a prediction or letter that unlocks on a chosen date |

### Question cards

All question games draw from the generator in section 16.

## 10. How games and online play fail

### Game design failures

| Failure | Fix |
| --- | --- |
| Two gang up on one | Hidden scores until the end, or co-op next |
| Leader runs away | Short rounds; last round worth double |
| Players left waiting | Give a job: guess, bet, vote; simultaneous turns |
| Someone stalls | Turn timer with automatic safe move |
| Rules too long | 3-card visual tutorial and a practice turn |
| Same content repeats | Track used cards across sessions |
| Personal game feels awkward | Start Light, free pass, easy exit to another game |
| Only two online | Each game declares 2-player support; no broken bots |
| Physical play disputes | Written house rules in the app, shared score pad, undo by vote |

### Technical failures

| Failure | Fix |
| --- | --- |
| Network drop or Wi-Fi switch | Reconnect with backoff, resend full view, hold the seat 2 minutes |
| Screen lock or app switch | Resync when visible; request a screen wake lock during play |
| Double taps and repeated messages | Unique `moveId`, disable button while sending |
| Two moves at once | The Room processes them in order and checks `seq` |
| Cheating through browser tools | Never send hidden cards or answers to the client |
| Room restarts from memory | Turn games save before broadcasting; live games save only at round end, as free writes are capped at 100,000 a day |
| Same user on two devices | Newest device plays; the older becomes view-only |
| Old app version after an update | Version check in the handshake, then ask to reload |
| Free quota used up | Show a clear message, use WebSocket hibernation, watch usage |
| Data lost | Weekly database export |

## 11. Scoring, build order and tests

### Keeping the night fair

Different games have different point scales, so convert each result into **night points**. With N players, 1st gets N, 2nd N−1 and so on. Tied players share the points of the places they cover. Co-op wins give everyone 2. Compare average points per game across nights, since group size changes. The champion after five games picks the next one.

### Build order

| Phase | Build | Done when |
| --- | --- | --- |
| 1 | Login, room, reconnect, lobby | All five join from two devices each |
| 2 | Prompt and secret-choice engines: personal games, Split or Steal, Mind Meld | A full evening is playable |
| 3 | Text chat and reactions | Messages survive a reconnect |
| 4 | Turn and card engines | Hidden hands verified |
| 5 | Words, drawing, co-op | Keep Talking and Nobody Explodes and Pictionary / skribbl.io finished |
| 6 | Physics and live games, card editor, all remaining games | All 112 are marked ready, beta or to do |

### Test before calling it finished

- Unit-test every rule file, including illegal moves and the end condition.
- Simulate 1,000 random games per engine to catch stuck states.
- Test across the device & aspect-ratio matrix with zero clipping, horizontal overflow, or squished boards:
  - Old/compact phones (portrait & landscape): `320×568` / `568×320`, `360×640` / `640×360`, `375×667` / `667×375`
  - Modern Android & iPhone (Galaxy F41 / M31 / A16, iPhone 15, tall 20:9 / Pro Max — portrait & landscape): `360×780` / `780×360`, `393×852` / `852×393`, `412×915` / `915×412`, `430×932` / `932×430`
  - Tablets: `768×1024` / `1024×768`
  - Laptops & desktops across ratios: `1366×768` (16:9), `1470×956` & `1512×982` (MacBook Air/Pro 16:10), `1920×1080` (16:9), `2560×1440` (QHD)
- Turn off the internet mid-turn, lock the phone, and refresh during a timer.
- Play one real night and remove any game nobody asks to replay.

### First instruction for your coding tool

> Start with Phase 1 of this document: a Cloudflare Worker with static assets, D1 for accounts and one SQLite-backed Durable Object room for 2 to 5 players, with passphrase login, invite code, WebSocket reconnect and a lobby. React and TypeScript, mobile first. Write tests, then continue through the later phases.

Keep the rules, mechanics, names, artwork, card text and board designs same as each original game (copy publisher assets rather than inventing stand-ins for real-life titles).

## 12. Nostalgic, racing and party games

All players are adults.

### Nostalgic and board

| Game | Core rules | Math and build note |
| --- | --- | --- |
| Catan | 3–4 players (5 via official 5–6 Player Extension; 2 via Catan for Two). 19-hex island (37 in 5–6); roll 2d6 for resources, trade and build roads, settlements (1 VP), cities (2 VP) and dev cards; rolling 7 activates Robber (8+ cards discard half) | First to 10 Victory Points on their turn wins (Longest Road ≥5 = 2 VP, Largest Army ≥3 Knights = 2 VP; 5–6 extension uses Paired Players / Special Build Phase) |
| Uno | 2–5 players, 108-card deck, 7 cards each. Match top discard by colour, number or symbol; Skip, Reverse (Skip in 2p), Draw Two, Wild, Wild Draw Four (playable only without matching colour; challengeable). Call “Uno!” at 1 card or draw 2 if caught | First empty hand scores opponents’ remaining cards (numbers=face, Draw Two/Skip/Reverse=20, Wild/Wild+4=50); first to 500 wins |
| Monopoly | 2–5 players. Roll 2d6, move clockwise, buy unowned properties or auction immediately if declined; collect rent (doubled on full colour set; build evenly up to 4 houses then hotel); mortgage/trade freely; pass GO +$200; 3× doubles or cards send to Jail | Official rules only (no Free Parking cash pot); last solvent player wins when others go bankrupt |
| Carrom | 2 or 4 players (partnerships). Flick striker from baseline to pocket 9 white or 9 black coins plus the red Queen; Queen must be covered by pocketing your own coin on the same or immediately next shot; striker foul returns a coin | Server runs 2D physics; board wins score 1 per opponent coin remaining + 3 for Queen (first to 29 points or 8 boards) |
| Battleship | 2 players (winner stays in 3–5). Secretly place 5 ships (Carrier 5, Battleship 4, Cruiser 3, Submarine 3, Destroyer 2) on a 10×10 grid; alternate calling coordinates (“Hit”/“Miss”) and announce sunk ships | First to sink all 5 opponent ships (17 hits) wins; checkerboard parity helps locate the 2-cell Destroyer |
| Hand Cricket | Simultaneously choose 1–6 fingers; match means out, otherwise batter scores their chosen number | Two play at a time (batter and bowler) across innings; others wait or rotate |
| Tambola | Caller draws 1–90 once without replacement; mark matching numbers on 9×3 tickets (15 numbers, 5 per row) to claim Early Five, Top/Middle/Bottom Line, Corners or Full House | Players hold 1–3 tickets; bogus claim disqualifies the ticket |
| Hangman (and Hangman Duel variant) | Official Hangman: 1 word-setter chooses a secret word, guesser(s) guess one letter at a time; 6 wrong guesses complete the figure (head, body, 2 arms, 2 legs). Optional invented Hangman Duel variant: 2 guessers alternate turns racing to solve | Classic 6 lives; Hard difficulty allows 4 |

### Racing and shooting

| Game | How it plays | Difficulty setting |
| --- | --- | --- |
| Mario Kart | Arcade kart racing across multi-lap circuits with drift-boosts, coins, hazards and Item Boxes (shells, bananas, mushrooms, lightning, star, spiny shell) scaled by position | 50cc / 100cc / 150cc classes; Grand Prix scoring across 4 races |
| Chrome Dino | Endless side-scrolling desert runner: jump and duck over cacti and pterodactyls as speed rises; day/night cycle every ~700 pts; multiplayer races simultaneously on a shared seed | Base speed / obstacle pace |
| Splatoon | Turf War (2–5 split into teams or colour battle): ink floor area, swim in squid form through your own ink to reload and ambush, charge specials; 3-minute timer, highest % inked wins | Match length & weapon kits |
| Worms | Turn-based 2D destructible-terrain artillery: control a squad of worms (100 HP each), move/jump, adjust for wind and gravity, and fire weapons (bazooka, grenade, shotgun, banana bomb, ninja rope, airstrike) before turn end | Turn timer, wind & crate rate |
| Asteroids | Wraparound 2D space shooter: rotate, thrust with inertia, shoot to split large asteroids into medium and small rocks while dodging UFOs; hyperspace warp; multiplayer races by score/survival | Starting rock density & UFOs |
| Bomberman | Grid maze (2–5): drop timed bombs whose cross-shaped blasts break soft blocks and eliminate rivals; collect Extra Bomb, Fire Range, Speed, Kick/Throw power-ups; sudden-death walls close the arena | Crate density & sudden death |
| ★ Zombie Last Stand | Co-op shooting against waves; revive each other | Wave size |

**Live action needs care.** With five players each sending 20 messages a second, the free daily request quota lasts about 5.5 hours of live play. The server decides hits; each phone predicts its own movement. Controls are a thumb stick and one button, or keyboard.

### Adult party

| Game | How it plays |
| --- | --- |
| Would You Rather | All pick secretly, then defend the choice |
| Hot Seat | One answers rapid questions for 60 s; the others can challenge a dodge |
| Fibbage | 3 rounds (Round 2 double, Final Fibbage triple). Strange true fact has a blank; everyone submits a plausible lie (not the truth), then all lies + real answer appear and players vote. +1,000 pts (R1) for truth, +500 pts per player fooled |

These games use the question card filters in section 16.

## 13. Hosting choice

Stay on Cloudflare. A game room needs one place that holds the state and stays connected, which a Durable Object does.

Vercel Functions [support WebSockets](https://vercel.com/kb/guide/do-vercel-serverless-functions-support-websocket-connections), but on the free Hobby plan [a function runs for at most 300 seconds](https://vercel.com/docs/functions/limitations.md). Connections would drop every 5 minutes, and you would need a separate store to share room state. Checked 16 December 2026.

## 14. Playing with 2 to 5

The lobby shows only games that fit the number online. For two-player or lower-cap games with more people, the winner stays and the others watch (or play an official publisher expansion or listed invented variant).

| Game | Change for other group sizes |
| --- | --- |
| Connect Four, Tic-Tac-Toe (variants: Connect Four-Way, Triple Tac) | Official Connect Four and Tic-Tac-Toe are 2 players (winner stays). Invented variants stay available: Connect Four-Way (3–4 players on 9×7 board, connect 4) and Triple Tac (3–5 players on 5×5 board, connect 3) |
| Ludo | Classic 4-arm board supports 2–4 players; with 5 online, rotate winner stays (or use a 6-player Ludo board) |
| Chinese Checkers | Official 6-pointed star board supports 2, 3 or 4 players natively (3 use alternating points; 4 use two opposite pairs); 5 players can occupy 5 of the 6 points or rotate |
| Hearts | Four: full deck, 13 each. Five: remove 2♦ and 2♣, 10 each |
| Liar’s Dice | With 25 dice expect about 8 of any face 2–6 |
| Raja, Chor, Sipahi | 3 players: Raja, Sipahi, Chor; 4 players: Raja, Mantri, Sipahi, Chor; 5 players: add Rani (500) |
| Keep Talking and Nobody Explodes | 1 Defuser and 1–4 Experts sharing or dividing sections of the Bomb Defusal Manual |
| Split or Steal | 2 active players negotiate and choose per round; with 3–5 online, winner stays or play round-robin pairs |
| Catan | Base game supports 3–4 players; 5 players use the official 5–6 Player Extension (expanded island, brown & green pieces, Paired Players / Special Build Phase); 2 players use official *Catan for Two* rules (neutral players + trade tokens) or rotate |

Scoring across group sizes is covered in section 11.

## 15. More board, card and word games

| Game | Players | How it plays |
| --- | --- | --- |
| Chess | 2 | Standard FIDE rules (castling, en passant, promotion, threefold/50-move, checkmate/stalemate); winner stays |
| Draughts | 2 | 8×8 board, 12 pieces each on dark squares; move diagonally forward, mandatory jump to capture (multi-jumps chained), reach back row to crown King |
| Othello | 2 | 8×8 board starting with 4 central discs (2 black, 2 white). Place a disc to bracket/outflank opponent discs in any straight line and flip them to your colour; pass only if no legal move; most discs wins |
| Sequence | 2–4 | 2 or 3 solo, or 4 in 2 teams of 2. Two 52-card decks; board shows two of every card except Jacks. Play a card to place a chip; Two-Eyed Jacks (♦/♣) are wild, One-Eyed Jacks (♥/♠) remove an opponent chip (not from a completed Sequence); exchange dead cards; 4 corners are wild. 2 players/teams need 2 Sequences of 5; 3 players need 1 |
| Scrabble | 2–4 | 15×15 board with premium squares, 100 letter tiles (2 blanks), 7-tile rack. Form valid crossword words; using all 7 tiles scores +50 bingo; ends when bag & one rack empty or all pass twice |
| Dominoes | 2–4 | Double-6 set (28 tiles: 7 each for 2p, 5 each for 3–4p). Highest double starts; match exposed end pips; draw from boneyard if blocked (Draw) or pass (Block). First to empty hand scores opponents’ remaining pips |
| Jenga | 2–5 | 54-block tower (18 layers of 3). Pull 1 block one-handed from below the highest completed layer and stack it on top before the next player touches the tower; toppling it loses |
| Exploding Kittens | 2–5 | Start with 7 cards + 1 Defuse; deck holds (players − 1) Exploding Kittens. Play any action/cat cards (Attack, Skip, Favor, Shuffle, See the Future, pairs/triples, Nope anytime) then draw 1 card to end turn; drawing a Kitten kills unless Defused and secretly reinserted |
| Teen Patti | 2–5 | 3-card Indian poker (play chips only, no money): boot ante, bet blind or seen, request sideshow, Show when 2 remain. Ranks: Trail, Pure Sequence, Sequence, Colour, Pair, High Card |
| Satte pe Satta | 3–5 | Deal full 52-card deck. Holder of 7♥ starts; play a 7 to open a suit or extend any open suit up/down by 1 rank, passing only if unable. First to empty hand wins |
| Mendicot | 4 | 2v2 teams, 52 cards, 13 each. First player void in led suit sets trump (Hukum) by playing off-suit; capture tricks to win the four 10s (Mendis). 3 or 4 tens wins (all 4 = Mendikot); 2–2 tie goes to majority tricks (7+) |
| Mafia | 5 | App moderates Night/Day: 1 Mafia, 1 Detective, 1 Doctor, 2 Villagers. Night: Mafia picks target, Doctor protects, Detective investigates. Day: discuss and vote to eliminate |
| Dumb Charades | 3–5 | Act out a title silently (no speaking, lip-syncing or writing) within the timer; same room or your own video call |
| Taboo | 3–5 | Official 4+ in 2 teams (with 3p, 1 clue-giver, 1 guesser, 1 opposing buzzer). 1-min timer: get team to say Guess Word without any of the 5 forbidden words, rhymes, abbreviations, gestures or sounds (+1 guess, −1/+1 to opponents for buzz or skip) |
| 20 Questions | 2–5 | One thinks of a secret subject; others ask up to 20 Yes/No questions to identify it |
| Atlas | 2–5 | Name a real geographical place starting with the last letter of the previous place; no repeats |
| Book Cricket | 2–5 | Open random even page numbers; last digit gives runs (2, 4, 6; 0 is out); bat until 10 wickets or target overs |
| Air Hockey | 2 | Real-time rink: drag mallet within your half to score in opponent’s goal; first to 7 goals wins (winner stays beyond 2) |
| Puzzle Bobble | 2–5 | Bust-A-Move: aim and shoot coloured bubbles off side walls; matching 3+ pops them and drops unanchored clusters; ceiling drops periodically; clear board or survive longest |

Names are kept identical to the original games so the app shows the exact same names, art, boards and card text.

## 16. Question card generator

The host picks a level (Easy, Medium, Hard) and a filter. **Veg** has no sexual or intimate questions. **Non-veg** is adults only and adds attraction, romance and very personal experiences. It switches on only when every player opts in the lobby, and drops to Veg if anyone opts out. In a Non-veg game each draw has a 70% chance of a non-veg card and 30% of a veg card. Wild cards are all non-veg. A skip needs the others to accept and gives the same player a new truth or dare; nobody is ever forced to answer or perform. Dares may use the player’s own photos and people outside the game, such as a harmless prank call. No nudity or sexual acts. Outside people get nothing sexual, pranks are revealed quickly and stop if anyone is upset, and emergency services, officials and strangers’ numbers are off limits.

| Level | Veg truth | Veg dare | Non-veg truth | Non-veg dare |
| --- | --- | --- | --- | --- |
| Easy | What food could you eat all week? | Talk like a sports commentator for three turns | Who was your first celebrity crush? | Send your best pickup line to the chat |
| Medium | What did you last lie about? | Share your most recent harmless selfie | What instantly attracts you to someone? | Describe your ideal date night |
| Hard | What do you wish this group understood about you? | Tell each player one thing you admire | What is a romantic or intimate wish you rarely admit? | Write a flirty two-line message to an imaginary match |

| Game | Veg example | Non-veg example |
| --- | --- | --- |
| Never Have I Ever | …fallen asleep in a class or meeting | …sent a risky text to the wrong person |
| Most Likely To | …miss a train while standing on the platform | …fall for someone in a week |
| Would You Rather | …lose your phone or your wallet? | …a slow romance or instant chemistry? |
| 20 Questions | Object, place, animal | Dating situation, romantic moment |
| Hot Seat | Best and worst habit? | Biggest turn-off? |

```ts
type Level = 'easy'|'medium'|'hard'|'wild';
type Card = { id: string; game: string; level: Level;
  mode: 'veg'|'nonveg'; kind: 'truth'|'dare'|'prompt'; text: string };
type Filter = Pick<Card, 'game'|'level'|'mode'|'kind'>;
type Player = { id: string; nonvegOk: boolean };
const NONVEG_SHARE = 70; // percent of draws in a Non-veg game

// seen = card ids already asked to the account(s) answering this card
function draw(bank: Card[], f: Filter, players: Player[], seen: Set<string>, rng: Rng): Card | null {
  const adult = f.mode === 'nonveg' && players.every(p => p.nonvegOk);
  const level = !adult && f.level === 'wild' ? 'hard' : f.level;
  const fresh = bank.filter(c => c.game === f.game && c.kind === f.kind &&
    c.level === level && !seen.has(c.id));
  const veg = fresh.filter(c => c.mode === 'veg');
  const nonveg = adult ? fresh.filter(c => c.mode === 'nonveg') : [];

  let group = adult && rng.int(100) < NONVEG_SHARE ? nonveg : veg;
  if (!group.length) group = adult && nonveg.length ? nonveg : veg;
  if (!group.length) return null; // never repeat: show "add more cards"
  return group[rng.int(group.length)];
}
```

The samples above are a starting bank. Aim for 100 cards per game, level and filter, stored as JSON, with an editor for adding your own.

## 17. Wild level (non-veg only)

A fourth level above Hard, unlocked only when every player opts in. Talking and dares happen on your WhatsApp or phone call while the app deals the cards. A skip needs the others to accept and gives the same player a new truth or dare; nobody is ever forced to answer or perform. Dares stay clothed, with no sexual acts. Photo and outside-person dares follow the rules in section 16.

| Wild truths | Wild dares |
| --- | --- |
| What is the boldest place you have ever made out? | Moan the name of a vegetable as dramatically as you can |
| What is a fantasy you would actually admit to? | Seduce an object near you for 30 seconds on the call |
| What is your most awkward moment in bed? | Read your last food order in your most seductive voice |
| What turns you on faster than you would like? | Act out your worst flirting attempt |
| Have you ever fancied someone you absolutely should not have? | Give a 20-second sales pitch for why you are a great kisser |
| Rate your own kissing out of 10 and defend it | Let the others pick your pet name for the next three rounds |

## 18. More board and online games

| Game | Players | How it plays |
| --- | --- | --- |
| Backgammon | 2 | 24 points, 15 checkers each, 2 dice (doubles play 4×). Race home, hit lone blots to the bar, bear off once all are home; optional doubling cube |
| Mancala | 2 | Kalah: 6 pits/side (4 stones each) + 2 stores. Sow counter-clockwise skipping rival’s store; ending in your store gives extra turn; ending in your empty pit captures opposite stones; most stored wins |
| Go (9×9, 13×13, 19×19) | 2 | Alternate placing stones on intersections to surround territory and capture zero-liberty groups; no suicide; ko rule; territory + captures + komi (6.5) wins |
| Gomoku | 2 | 15×15 intersection grid; alternate placing stones; first to an unbroken line of 5 wins |
| Nine Men’s Morris | 2 | 24 points, 9 pieces each. Place all 9, then slide along lines (fly anywhere at 3 pieces). Forming a 3-in-a-row mill removes a rival piece; reduce to 2 or block all moves to win |
| Hex | 2 | 11×11 rhombus hex grid; swap (pie) rule on move 2; first to connect their opposite edges wins (draws impossible) |
| Quoridor | 2 or 4 | 9×9 board; 10 fences each in 2p (5 in 4p). Move pawn 1 square orthogonally (jump adjacent opponent straight, or diagonally if blocked) OR place a 2-cell fence without ever blocking all paths to a goal line. First to opposite edge wins |
| Blokus | 2–4 | 20×20 grid, 21 polyomino pieces per colour (2p controls 2 colours each; 3p shares 4th). First piece covers your corner; later pieces of your colour touch corner-to-corner only (no same-colour edges). Highest score (−1 per unplayed square, +15 all placed, +5 if 1-square last) wins |
| Ticket to Ride | 2–5 | 45 trains each, 4 train cards, keep ≥2 of 3 initial Destination Tickets. Draw 2 train cards (face-up Locomotive = 1 card), claim a coloured/grey route (1–6 = 1/2/4/7/10/15 pts), or draw 3 Tickets (keep ≥1). Final round at ≤2 trains; add completed tickets, subtract failed, +10 Longest Path |
| Carcassonne | 2–5 | 72 land tiles, 7 meeples + 1 score marker each. Place tile matching edges, optionally deploy 1 meeple on an unoccupied feature; score completed roads (1/tile), cities (2/tile + 2/pennant), monasteries (9); end-game scores incomplete features + 3 per completed city in majority-farmer fields |
| Splendor | 2–4 | Gem tokens (4/5/7 per colour for 2/3/4p + 5 Gold), 3 tiers of Development Cards (4 open each), Nobles (players + 1). Take 3 different gems, 2 same (if ≥4 left), reserve 1 card + 1 Gold (max 3), or buy with tokens + card discounts; 10-token cap; Nobles visit automatically (+3 pts). Finish round once someone hits 15 prestige |
| Azul | 2–4 | 5/7/9 Factories of 4 tiles (2/3/4p). Draft all of 1 colour from a Factory (pushing rest to centre) or from centre (first centre pick takes −1 Starting Marker); fill 1–5 Pattern Lines right-to-left (overflow to Floor penalties); tile completed rows to 5×5 wall scoring orthogonal lines. Ends when a 5-tile horizontal row finishes; +2 row, +7 column, +10 colour bonuses |
| Cluedo | 3–5 | 6 classic suspects, 6 weapons, 9 rooms; 1 of each in Case File, rest dealt. Move via 2d6 or corner secret passages; inside a room make a Suggestion (pulls suspect token in); clockwise first holder reveals 1 card privately. Accuse anytime; wrong accusation eliminates you from winning (still refute) |
| Risk | 2–5 | 42 territories across 6 continents. Reinforce (territories ÷ 3, min 3 + continent bonuses + matched Risk card sets), attack adjacent foes (up to 3 attack vs 2 defence dice; ties to defender), fortify 1 connected path; conquer ≥1 territory to draw 1 card. Eliminate all rivals |
| 8-Ball Pool | 2 | 15 object balls (solids 1–7, stripes 9–15, 8-ball) + cue ball; claim group on first legal pot, sink all 7 then call and pot the 8-ball cleanly (winner stays beyond 2) |
| Mini Golf | 2–5 | 9 or 18 par holes with slopes, walls and obstacles; aim angle and power; fewest total strokes wins |
| Darts | 2–5 | Classic 501 (or 301 option): 3 darts per turn at numbered wedges (double outer, triple inner, 25/50 bull) counting down; must finish on an exact double (or bull) without busting |
| Bowling | 2–5 | Ten frames (2 rolls per frame, bonus rolls in 10th on strike/spare); strike = 10 + next 2 rolls, spare = 10 + next 1 roll; max 300 |
| Wordle | 2–5 | Guess the secret 5-letter English word within 6 tries; green (right spot), yellow (wrong spot), grey (absent). Multiplayer competes on the same word by fewest guesses & speed |
| Minesweeper Race | 2–5 | Classic Minesweeper grid (reveal safe tiles showing adjacent mine counts, flag mines, chord-open; hitting a mine fails/penalises) adapted as a simultaneous race on the same minefield |
| Sudoku Race | 2–5 | Classic 9×9 grid (digits 1–9 once per row, column and 3×3 box) adapted as a simultaneous race on the same puzzle |
| Tetris | 2–5 | 7 tetrominoes (7-bag), SRS rotation, hold, ghost preview, Single/Double/Triple/Tetris & T-Spin clears; multiplayer sends garbage lines on clears/combos; last standing or top score wins |
| Agar.io | 2–5 | Real-time arena: eat pellets and smaller cells to grow; Split to launch half your mass and engulf rivals, Eject Mass to feed or split green Viruses (touching a virus while larger splits you) |
| Among Us | 4–5 | 1 Impostor vs 3–4 Crewmates on a multi-room map: Crewmates complete tasks and call meetings/report bodies to vote out the Impostor; Impostor fakes tasks, vents, sabotages (Lights, Reactor, O2, Comms) and kills on cooldown |

## 19. No repeats and a growing card bank

A question asked to an account is never asked to that account again, on any device. When a card is for the whole group, the app picks one that nobody present has seen. Save this in `card_seen(user_id, card_id, seen_at)`.

Each used card releases one new card from a reserve, so the live bank keeps growing. The reserve is filled by packs written at build time, cards you type or import, and optionally an AI writer you connect (paid services may refuse explicit cards). The app warns when fewer than 30 unseen cards remain for a game, level and filter.

## 20. Make your own card game

Anyone can create a game, name it and save it on the server for the whole group.

- **Rules page:** write the rules in your own words; everyone can read them in the game.
- **Deck:** standard 52, two decks, or your own text cards.
- **Setup:** cards per player, turn order, draw and discard piles, hidden or open hands.
- **Actions:** draw, play, pass, give, reveal, shuffle, keep score.

The app deals and keeps hands private, but it cannot enforce rules typed as free text. Players enforce them, with undo by vote. Store it in `custom_games(id, name, rules_text, settings_json, author_id)`.

## 21. Eight more card-draw games: 112 in total

All use the question card levels, Veg and Non-veg filters and the no-repeat rule. Would You Rather is already in section 12.

| Game | How it plays |
| --- | --- |
| Yes or No | Draw a question; all answer secretly, then reveal |
| This or That | Pick one of two fast; guess what the others picked |
| Paranoia | One privately gets/whispers a “Who is most likely to…” question and names a player out loud; a coin flip decides if the question is revealed |
| Cards Against Humanity | Deal and replenish to 10 White Cards each. Rotating Card Czar reads a Black Card prompt; others submit White Card(s) anonymously (PICK 2 in order); Czar picks the funniest winner for 1 Awesome Point |
| Heads Up! | One holds the prompt outward (cannot see it while others shout clues, act or sing) for 60 s; tilt/tap Correct vs Pass to score as many as possible |
| Spin the Bottle | The spin picks who draws a truth or dare card |
| King’s Cup, without drinks | 52-card deck fanned in an unbroken ring around the centre cup (breaking the ring takes a penalty). Draw in turn using official Ace–King rules with points/dares instead of drinks: A Waterfall, 2 You, 3 Me, 4 Floor, 5 Guys, 6 Chicks, 7 Heaven, 8 Mate, 9 Rhyme, 10 Categories, J Never Have I Ever / Thumb Master, Q Question Master, K Make a Rule (4th King takes the King’s Cup penalty) |
| Hot Takes | Draw an opinion, vote agree or disagree, then argue |

## 22. Full rules for our own games

These rules replace the short versions above. All talking happens on your own call. A player who disconnects has 2 minutes to return, then is skipped.

### ★ Alibi (2–5)

**Goal:** slip a strange secret detail into your story without being caught.

1. The app picks a Teller and shows only them a story topic (“Where were you last Sunday?”) and a secret detail (“you borrowed a goat”).
2. The Teller has 20 s to think, then 90 s to tell the story and must include the detail.
3. The others may ask one question each.
4. Each listener secretly picks the planted detail from 4 choices. The other 3 are details that fit the same topic.
5. Reveal. The Teller taps to confirm they said it; the group can overrule by majority (with two players, the listener decides).

**Score:** each correct listener gets 2. If nobody is correct, the Teller gets 3. If the detail was never said, the Teller gets 0 and listeners get nothing.\
**End:** everyone has been Teller twice. **Levels:** Easy 3 choices, Normal 4, Hard 6 and 60 s.

### ★ Blind Architect (2–5)

**Goal:** rebuild a picture that only one person can see.

1. The Describer sees a grid of coloured shapes. Everyone else shares one empty grid.
2. Builders pick a shape and colour from a tray and tap a cell. Tap again to remove it. Changes show live to all builders.
3. The Describer talks but cannot see the builders’ grid. Builders may ask questions.
4. The round ends on “Done” or when time runs out. Both grids appear side by side with mistakes highlighted.

**Score (co-op):** +1 per correct cell, −1 per wrong shape, colour or extra piece, never below 0. 80% of the maximum wins the round.\
**End:** one turn each as Describer. **Levels:** Easy 4×4 with 5 shapes, 3 min. Normal 5×5 with 8 shapes, 2.5 min. Hard 6×6 with 12 rotating shapes, 2 min, and the words “left” and “right” are banned (the group polices it).

### ★ Lifeboat Story (2–5)

**Goal:** give the most convincing or funniest plan to survive.

1. The app shows a disaster (“stuck in a lift for a week”). Each player gets 3 random items.
2. Everyone has 60 s to plan privately.
3. In turn, each has 45 s to explain how their items save them.
4. Each listener may ask one awkward question.
5. All secretly vote for someone else, then reveal.

**Score:** 1 per vote received. If everyone ties, each gets 1. With two players, each instead rates the other’s plan from 1 to 5.\
**End:** 5 rounds; a tie goes to one extra round. **Levels:** Easy 4 useful items, Normal 3 mixed, Hard 2 useless ones.

### ★ Compliment Roulette (2–5)

**Goal:** say good things about each other. There is no winner.

1. The spinner taps. The wheel picks another player and a prompt (“a time they made your day better”).
2. The spinner has 15 s to think, then says it on the call.
3. The receiver can tap a heart, and can save the card if the speaker agrees.
4. The receiver spins next. The app makes sure everyone receives once before anyone receives twice.

**End:** after 3 compliments per player, or when the host stops. **Levels:** Easy light traits, Normal specific memories, Hard what you never told them. Pass is always allowed.

### ★ Memory Lane (2–5)

**Goal:** compare how each of you remembers the same moment.

1. Draw a memory question (“our funniest day out”). Players may also add their own.
2. Everyone types an answer in 90 s without seeing the others.
3. Answers appear without names. Everyone guesses who wrote each one.
4. Names are revealed and you talk about the differences.

**Score:** 1 per correct author guess, ignoring your own. With two players, skip guessing and just compare.\
**End:** 5 questions. Answers go to the group album only if every author agrees.

### ★ Time Capsule (2–5)

**Goal:** write now, open later.

1. Someone creates a capsule with a title and opening date, at least 1 day ahead.
2. Each player adds a letter or up to 5 predictions. Entries stay hidden and lock when submitted.
3. The server holds them until the date. Its clock decides, not the phone’s.
4. On opening, entries are read one at a time. For predictions, the others vote true or false.

**Score:** 2 per prediction that came true; letters score nothing. With two players, both must agree.\
**End:** when all entries are read. A capsule can be deleted before opening only if every contributor agrees.

### ★ Zombie Last Stand (2–5, co-op)

**Goal:** survive 10 waves together.

1. Top-down arena. Move with the left thumb stick (or WASD); aim and fire with the right (or mouse).
2. Each player has 100 health, an unlimited pistol and a 2 s reload after 12 shots.
3. Zombies enter from the edges. Walkers take 2 hits, runners 1, brutes 8. A touch does 10, 10 or 25 damage, at most once a second.
4. Zombies in wave w: (6 + 3w) × (players ÷ 2), rounded up. Runners start at wave 3, brutes at wave 5.
5. A downed player is revived if a teammate stays beside them for 3 s within 20 s.
6. Between waves, choose one upgrade: heal 40, faster reload or spread shot for one wave.

**End:** win by clearing wave 10; lose when everyone is down. **Levels:** Easy 0.75× damage, Normal 1×, Hard 1.5× damage with 10 s to revive. The server decides hits and health.
