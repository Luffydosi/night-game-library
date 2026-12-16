export interface GameRuleSummary {
  readonly goal: string;
  readonly controls: string;
  readonly scoring: string;
}

export const GAME_RULES_SUMMARY: Record<string, GameRuleSummary> = {
  "connect-four": {
    "goal": "Two players take turns dropping colored discs into a 7-column, 6-row vertical grid.",
    "controls": "Board: 6 rows × 7 columns, initially empty.",
    "scoring": "Players: 2 (winner-stays queue for 3–5 players in room). Player 1 is Red, Player 2 is Yellow."
  },
  "connect-four-way": {
    "goal": "An invented 3–4 player variant of Connect Four played on a larger 9-column, 7-row vertical grid.",
    "controls": "Board: 7 rows × 9 columns, initially empty.",
    "scoring": "Players: 3–4 (winner-stays queue for 5 players in room). Each player has a distinct disc color."
  },
  "tic-tac-toe": {
    "goal": "Classic 3×3 grid game for 2 players.",
    "controls": "Board: 3×3 grid (0..8), initially empty.",
    "scoring": "Players: 2 (winner-stays queue for 3–5 players). Player 1 is X, Player 2 is O."
  },
  "triple-tac": {
    "goal": "An invented 3–5 player Tic-Tac-Toe variant on a 5×5 grid.",
    "controls": "Board: 5×5 grid (0..24), initially empty.",
    "scoring": "Players: 3–5. Each player has a distinct symbol (X, O, △, □, ◇)."
  },
  "dots-and-boxes": {
    "goal": "Players take turns drawing horizontal or vertical edges between dots on a 4×4 box grid (5×5 dots).",
    "controls": "Grid: 4×4 boxes (5×5 dots).",
    "scoring": "Edges: 20 horizontal edges (h:0..19) and 20 vertical edges (v:0..19), initially unclaimed."
  },
  "chinese-checkers": {
    "goal": "Players: 2–5",
    "controls": "Board: 121-hole 6-pointed star. Each player starts with 10 pegs in one corner triangle and aims to move all 10 into the opposite corner triangle.",
    "scoring": "Turn: Move one peg either 1 step to an adjacent empty hole, or by a chain of 1 or more hops over single adjacent pegs (own or opponent's) into empty holes."
  },
  "snakes-and-ladders": {
    "goal": "Players: 2–5 (native)",
    "controls": "Engine: turn",
    "scoring": "Board: Classic 10×10 numbered grid (1 to 100) in boustrophedon (zig-zag) order: row 1 (bottom) 1→10, row 2 20←11, ..., row 10 (top) 100←91."
  },
  "ludo": {
    "goal": "Players: 2–4 (native, winner-stays for 5)",
    "controls": "Engine: turn",
    "scoring": "Board: Classic 52-square outer track + 4 color home columns (5 squares each + center home finish = 6 steps)."
  },
  "pig-dice": {
    "goal": "Players: 2–5 (native)",
    "controls": "Engine: turn",
    "scoring": "Each player starts with score = 0."
  },
  "liars-dice": {
    "goal": "Players: 2–5 (native)",
    "controls": "Engine: turn (with hidden dice per player)",
    "scoring": "Each player starts with 5 six-sided dice (diceCount = 5)."
  },
  "nim": {
    "goal": "Classic mathematical strategy game where players take turns removing objects from heaps.",
    "controls": "Heaps: 4 heaps with [1, 3, 5, 7] stones.",
    "scoring": "Players: 2–5."
  },
  "crazy-eights": {
    "goal": "Slug: crazy-eights",
    "controls": "Engine: cards",
    "scoring": "Players: 2–5 (native)"
  },
  "cheat": {
    "goal": "Slug: cheat",
    "controls": "Engine: cards",
    "scoring": "Players: 2–5 (native)"
  },
  "hearts": {
    "goal": "Slug: hearts",
    "controls": "Engine: cards",
    "scoring": "Players: 3–5 (native)"
  },
  "memory-match": {
    "goal": "Slug: memory-match",
    "controls": "Engine: cards",
    "scoring": "Players: 2–5 (native)"
  },
  "set": {
    "goal": "Slug: set",
    "controls": "Engine: cards",
    "scoring": "Players: 2–5 (native)"
  },
  "war": {
    "goal": "Slug: war",
    "controls": "Engine: cards",
    "scoring": "Players: 2 active players (3–5 supported via Winner Stays rotation in RoomDO)"
  },
  "rummy": {
    "goal": "Slug: rummy",
    "controls": "Engine: cards",
    "scoring": "Players: 2–5 (native)"
  },
  "pictionary": {
    "goal": "Players: 2–5 players.",
    "controls": "4–5 Players (Team Mode): Players split into Team A and Team B, alternating turns with one Picturist per team and All Play rounds open to both teams.",
    "scoring": "2–3 Players (Rotating Picturist Mode): Players rotate as the Picturist each round while all other players race to guess."
  },
  "skribbl": {
    "goal": "Slug: skribbl",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: draw"
  },
  "gartic-phone": {
    "goal": "Players: 2–5 players (simultaneous play).",
    "controls": "Overview: Telephone Pictionary! Each player starts a secret album by writing a prompt, then albums rotate around the table step by step—alternating between drawing the previous prompt and captioning the previous drawing—before everyone reveals the full chains in the Showcase.",
    "scoring": "1. Round 0 — Write a Prompt:"
  },
  "fake-artist": {
    "goal": "Slug: fake-artist",
    "controls": "Players: 3–5 (native: 5p uses a rotating Question Master; 3–4p uses App-QM)",
    "scoring": "Engine: draw"
  },
  "name-place-animal-thing": {
    "goal": "Players: 2–5 players.",
    "controls": "Rounds: Minimum 3 rounds (max(3, players.length) rounds total).",
    "scoring": "Objective: Fill in a valid Name, Place, Animal, and Thing starting with the round's drawn letter and outscore the table across all rounds."
  },
  "word-chain": {
    "goal": "Players: 2–5 players.",
    "controls": "Starting Lives: Every player begins with 3 lives (3 ❤️).",
    "scoring": "Objective: Chain real English words together without repeating words or running out of lives."
  },
  "antakshari": {
    "goal": "Players: 2–5 players.",
    "controls": "Format: Turn-based musical chain played alongside your voice or video call. Each player gets 2 turns (totalTurns = players.length * 2).",
    "scoring": "Objective: Sing a valid song starting with the current active letter and earn the most points across all turns."
  },
  "emoji-riddle": {
    "goal": "Players: 2–5 players.",
    "controls": "Format: 5-round speed guessing game (round 1..5).",
    "scoring": "Objective: Decode emoji clues representing famous movies, songs, phrases, landmarks, food, and pop-culture icons to earn the highest score."
  },
  "raja-chor-sipahi": {
    "goal": "Slug: raja-chor-sipahi",
    "controls": "Engine: secret",
    "scoring": "Players: 3–5 (native role sets)"
  },
  "alibi": {
    "goal": "Supported players: 2–5 native players.",
    "controls": "Each round selects a storyteller and draws a scenario topic with six candidate absurd/suspicious details (ALIBI_SCENARIOS), designating one secret target detail (secretIndex) shown only to the storyteller (packages/games/src/alibi/rules.ts).",
    "scoring": "Phases progress through telling -> voting -> confirm -> reveal -> finished."
  },
  "ktane": {
    "goal": "Slug: ktane",
    "controls": "Players: 2–5 (native, cooperative)",
    "scoring": "Engine: secret"
  },
  "codenames": {
    "goal": "Players: 2–5 players.",
    "controls": "4–5 Players (classic — Team Mode): Official two-team competitive Codenames (Red vs Blue).",
    "scoring": "**2–3 Players (duet — *Codenames: Duet* Co-op): Official cooperative adaptation using a double-sided key card and 9 Timer tokens**."
  },
  "wavelength": {
    "goal": "Slug: wavelength",
    "controls": "Players: 2–5 (official-expansion: 4–5 teams, 2–3 co-op mode)",
    "scoring": "Engine: secret"
  },
  "blind-architect": {
    "goal": "Co-op game for 2–5 players (describer + builder(s)).",
    "controls": "Grid & difficulty settings from ARCHITECT_LEVELS: easy (4×4, 5 shapes, 180s), normal (5×5, 8 shapes, 150s), hard (6×6, 12 shapes, 120s).",
    "scoring": "Server places shapeCount (shape, color) blueprint cells (circle, square, triangle, diamond, star; red, blue, gold, green, purple) onto targetGrid; builtGrid starts empty (packages/games/src/blind-architect/rules.ts)."
  },
  "mind-meld": {
    "goal": "Slug: mind-meld",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: word"
  },
  "split-or-steal": {
    "goal": "Slug: split-or-steal",
    "controls": "Engine: secret",
    "scoring": "Players: 2 active players (3–5 supported via Winner Stays rotation in RoomDO)"
  },
  "lifeboat-story": {
    "goal": "Supported players: 2–5.",
    "controls": "Levels: easy (practical survival items), medium (improvised household items), hard (absurd comedy items).",
    "scoring": "Server draws an unused scenario from DISASTERS and deals one unique survival item per seated player (packages/games/src/lifeboat-story/rules.ts)."
  },
  "pong": {
    "goal": "Native / Active: 2 players (Left Paddle vs Right Paddle).",
    "controls": "Group Size 3–5: Uses the room's Winner-Stays rotation so the winner keeps their paddle and challengers rotate in cleanly.",
    "scoring": "Arena: 800 × 480 rectangular court with solid top and bottom walls, center dashed line, and open left/right goal baselines."
  },
  "three-sided-pong": {
    "goal": "Active: 3 players defending the three edges of an equilateral triangle arena.",
    "controls": "Group Size 4–5: Uses Winner-Stays rotation with 3 active seats (maxPlayers: 3, winnerStaysCap: 3).",
    "scoring": "Stage: 800 × 700 square/landscape canvas containing a regular triangle centered at (400, 380) with circumradius 295."
  },
  "tank-trouble": {
    "goal": "2–5 players fighting simultaneously inside a procedurally generated top-down maze (800 × 520), over a First to 3 Round Wins match (2 on Easy).",
    "controls": "Each round builds a connected grid maze with horizontal and vertical wall segments (wallRestitution = 1.0).",
    "scoring": "Controls (dx, dy, aimX, aimY, fire):"
  },
  "slither-io": {
    "goal": "2–5 human players plus roving AI arena snakes inside an enclosed 1200 × 900 glowing pellet field (20 Hz server tick).",
    "controls": "Steer (dx / pointer aimX, aimY): Smooth angular steering; your head leaves a glowing polyline body trail of segments spaced by 10 px.",
    "scoring": "Boost (fire / ability / Space): Increases cruise speed from 155 to 260 px/s while shedding small glowing tail pellets (requires length > 10)."
  },
  "truth-or-dare": {
    "goal": "Slug: truth-or-dare",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: prompts + questionBank"
  },
  "never-have-i-ever": {
    "goal": "Slug: never-have-i-ever",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: prompts + questionBank"
  },
  "most-likely-to": {
    "goal": "Slug: most-likely-to",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: prompts + questionBank"
  },
  "how-well-do-you-know-me": {
    "goal": "Slug: how-well-do-you-know-me",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: secret + questionBank"
  },
  "two-truths-one-lie": {
    "goal": "Slug: two-truths-one-lie",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: secret + questionBank"
  },
  "compliment-roulette": {
    "goal": "Question-card social prompt game for 2–5 players.",
    "controls": "Resolves group Veg/Non-veg consent (effectiveMode; Non-veg requires 100% opt-in) and avoids repeating previously seen cards (card_seen, packages/games/src/compliment-roulette/rules.ts).",
    "scoring": "maxTurns defaults to targetRounds * players.length (capped at 12)."
  },
  "memory-lane": {
    "goal": "Non-competitive nostalgic prompt game for 2–5 players.",
    "controls": "Resolves group Veg/Non-veg opt-in (effectiveMode) and draws unseen memory prompts via shared question engine (packages/games/src/memory-lane/rules.ts).",
    "scoring": "1. Share (phase = 'share'): Each player submits { type: 'share_memory', text } privately (nobody sees others' answers until everyone finishes submitting). Group Skip (skip_accepted) draws a replacement prompt."
  },
  "time-capsule": {
    "goal": "Social future-letter & prediction game for 2–5 players (packages/games/src/time-capsule/rules.ts + persistent D1 capsules in /api/capsules).",
    "controls": "Match starts in phase = 'seal' with CAPSULE_PROMPTS, maxRounds (default 2, up to 4).",
    "scoring": "1. Seal (phase = 'seal'): Every player seals one private note or prediction via { type: 'seal_message', message, unlockLabel? }."
  },
  "catan": {
    "goal": "Players: 2–5 online (3–4 players standard 19-hex island; 2 players via *Catan for Two* rules; 5 players via *Catan 5–6 Player Extension*).",
    "controls": "Goal: First player to reach 10 Victory Points (VP) on their own turn wins immediately.",
    "scoring": "Resources (5): Brick (Hills), Lumber (Forest), Wool (Pasture), Grain (Fields), Ore (Mountains)."
  },
  "uno": {
    "goal": "Slug: uno",
    "controls": "Engine: cards",
    "scoring": "Players: 2–5 (native)"
  },
  "monopoly": {
    "goal": "Players: 2–5 players.",
    "controls": "Starting Cash: $1,500 per player (start on GO, space 0).",
    "scoring": "Bank Supply: 32 Houses and 12 Hotels. Cash in the Bank is unlimited."
  },
  "carrom": {
    "goal": "2 players (White vs Black) or 4 players (2v2 cross-table partnerships). Groups of 3 or 5 use Winner-Stays rotation.",
    "controls": "600 × 600 square wooden board with 4 corner pockets (radius = 22).",
    "scoring": "Pieces placed in official center rosette: 9 White Carrom men, 9 Black Carrom men, and 1 Red Queen."
  },
  "battleship": {
    "goal": "Players: 2",
    "controls": "Board: Each player has a hidden 10×10 grid with 5 ships (lengths 5, 4, 3, 3, 2) placed horizontally or vertically without overlap.",
    "scoring": "Turn: Fire at one (row, col) coordinate on the opponent's grid. Server reveals hit or miss (and sunk status)."
  },
  "hand-cricket": {
    "goal": "Slug: hand-cricket",
    "controls": "Engine: secret",
    "scoring": "Players: 2 active players (3–5 supported via Winner Stays rotation in RoomDO)"
  },
  "tambola": {
    "goal": "Players: 2–5 (native)",
    "controls": "Engine: turn",
    "scoring": "Classic 90-ball Tambola (Housie)."
  },
  "hangman": {
    "goal": "Players: 2–5 players.",
    "controls": "Format: N rounds (N = players.length), so every player serves as the Word Setter exactly once.",
    "scoring": "Objective: Guess the hidden secret word within 6 wrong guesses (head, torso, left arm, right arm, left leg, right leg), or stump the guessers when serving as the Word Setter."
  },
  "hangman-duel": {
    "goal": "Players: 2–5 players.",
    "controls": "Format: 3-round head-to-head race (round 1..3).",
    "scoring": "Objective: Race opponents on independent gallows boards against the same secret target word to be the first to solve it with as few mistakes as possible."
  },
  "mario-kart": {
    "goal": "2–5 racers driving iconic racers (Mario, Luigi, Peach, Yoshi, Toad, Bowser) across 4 circuits (Mario Circuit, Koopa Troopa Beach, Bowser's Castle, Rainbow Road) in 50cc / 100cc / 150cc speed classes (800 × 520 banked loop, 3 laps).",
    "controls": "Steer (dx): Left/Right steering; sustained hard turns build a Drift Mini-Turbo.",
    "scoring": "Accelerate / Brake (dy, fire): Forward throttle (Space or W/Up), grass off-track slowdown outside main asphalt track. Collect Track Coins (up to 10) to boost top speed."
  },
  "chrome-dino": {
    "goal": "2–5 players, running side-by-side through the same deterministic endless desert obstacle course (20 Hz server tick).",
    "controls": "Jump (fire, Space, W, Up): Launches your Dino upward into a parabolic gravity arc (vy = -460, g = 1150 px/s²).",
    "scoring": "Duck (dy > 0, S, Down): Crouches hitbox low to clear mid-air Pterodactyl flyers!"
  },
  "splatoon": {
    "goal": "2–5 inklings competing in a live 24 × 16 Turf War arena (20 Hz server tick).",
    "controls": "Move (dx, dy or pointer aim): Moves across tiles; moving over your own ink color grants a +40% speed boost.",
    "scoring": "Spray Ink (fire / Space): Paints your current tile and ahead cone (radius 1.5) in your signature neon color, overwriting rival ink!"
  },
  "worms": {
    "goal": "2–5 players, each commanding a squad worm (100 HP) standing on a destructible 1D heightmap island terrain (800 × 440).",
    "controls": "Wind & Gravity: Randomized wind shifts each turn (-40..+40); constant gravity (420 px/s²).",
    "scoring": "Each turn, the active player moves left/right along the terrain slope (moveStep), selects a weapon (bazooka affected by wind, grenade bouncing off slopes before exploding, or shotgun direct line fire), sets aim angle (-160°..+20°) and shot power (0.25..1.0), and fires!"
  },
  "asteroids": {
    "goal": "2–5 players, each piloting a delta starfighter (3 lives each) in a shared 800 × 520 toroidal wraparound asteroid field (20 Hz server tick).",
    "controls": "Turn (dx): Rotate left/right.",
    "scoring": "Thrust (dy < 0, W, Up): Forward inertial thruster with gentle drag and edge wraparound (x mod 800, y mod 520)."
  },
  "bomberman": {
    "goal": "2–5 players spawning in corners/edges of a 13 × 11 arena (W×H) populated with indestructible pillars (at even coordinates) and breakable brick crates.",
    "controls": "Move (dx, dy, pointer tap): Grid-assisted smooth tile sliding (A/D/W/S or Arrows or virtual buttons).",
    "scoring": "Place Bomb (fire, Space): Drops a bomb on your current tile (starts at 1 max concurrent bomb, blast radius 2). Bombs detonate after 36 ticks (1.8s), or chain-detonate when hit by another explosion!"
  },
  "zombie-last-stand": {
    "goal": "Co-op top-down live survival shooter (800×500 arena, 2–5 players) across ZLS_MAX_WAVES = 10 (packages/games/src/zombie-last-stand/rules.ts).",
    "controls": "Survivors spawn at fixed defensive positions with full HP, ammo, distinct SURV_COLORS, and walker/runner/brute wave queues scaling cleanly by playerCount.",
    "scoring": "Real-time 20 Hz server simulation (tick):"
  },
  "would-you-rather": {
    "goal": "Slug: would-you-rather",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: prompts + questionBank"
  },
  "hot-seat": {
    "goal": "Slug: hot-seat",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: prompts + questionBank"
  },
  "fibbage": {
    "goal": "Slug: fibbage",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: secret + questionBank"
  },
  "chess": {
    "goal": "Players: 2 (White and Black)",
    "controls": "Rules: Standard FIDE chess rules via chess.js (castling, en passant, pawn promotion, check, checkmate, stalemate, threefold repetition, 50-move rule, insufficient material).",
    "scoring": "Win: Checkmate wins; stalemate or draw ends in a 0.5–0.5 tie."
  },
  "draughts": {
    "goal": "Players: 2 (12 pieces each on dark squares of an 8×8 board)",
    "controls": "Movement: Men move diagonally forward 1 square; kings move diagonally forward or backward 1 square.",
    "scoring": "Captures: Diagonal jumps over an adjacent opponent piece to an empty square beyond. Captures are mandatory when available; multi-jump chains are supported."
  },
  "othello": {
    "goal": "Players: 2 (Black and White on an 8×8 board, starting with 4 center discs)",
    "controls": "Turn: Place a disc on an empty square that flanks one or more contiguous opponent discs in any of the 8 directions, flipping them to your color.",
    "scoring": "Pass: If a player has no legal flanking move, their turn passes automatically."
  },
  "sequence": {
    "goal": "Players: 2–4",
    "controls": "Board: 10×10 grid with 4 free corners and 96 card spaces (two 52-card decks minus Jacks).",
    "scoring": "Turn: Play a card from hand and draw a replacement:"
  },
  "scrabble": {
    "goal": "Slug: scrabble",
    "controls": "Players: 2–4 (native)",
    "scoring": "Engine: word"
  },
  "dominoes": {
    "goal": "Players: 2–4",
    "controls": "Deck: Standard double-6 set (28 tiles). Deal 7 tiles each (2–3p) or 5 tiles each (4p); remaining tiles form the boneyard.",
    "scoring": "Turn: Play a tile matching either open end of the chain, draw from the boneyard if unable to play, or pass if the boneyard is empty."
  },
  "jenga": {
    "goal": "2–5 players sharing a single 3D-layered wooden tower (18 initial layers, 3 blocks per layer = 54 blocks).",
    "controls": "Each layer L alternates orientation (Even: North–South cols 0,1,2; Odd: East–West cols 0,1,2).",
    "scoring": "Legal Moves: On your turn, choose any block (layer, slot) strictly below the highest completed layer (i.e. if the current top layer has 3 blocks, you may pull from layers 0 .. topLayer - 1; if the top layer is incomplete with 1 or 2 blocks, you may pull from layers 0 .. topLayer - 2), plus a slight placement alignment offset (offsetX: -0.2..+0.2)."
  },
  "exploding-kittens": {
    "goal": "Slug: exploding-kittens",
    "controls": "Engine: cards",
    "scoring": "Players: 2–5 (native)"
  },
  "teen-patti": {
    "goal": "Slug: teen-patti",
    "controls": "Engine: cards",
    "scoring": "Players: 2–5 (native)"
  },
  "satte-pe-satta": {
    "goal": "Slug: satte-pe-satta",
    "controls": "Engine: cards",
    "scoring": "Players: 3–5 (native)"
  },
  "mendicot": {
    "goal": "Slug: mendicot",
    "controls": "Engine: cards",
    "scoring": "Players: 4 (2v2 partnerships: Seats 0+2 vs Seats 1+3; 5 online via Winner Stays)"
  },
  "mafia": {
    "goal": "Slug: mafia",
    "controls": "Engine: secret",
    "scoring": "Players: 5 (native)"
  },
  "dumb-charades": {
    "goal": "Slug: dumb-charades",
    "controls": "Players: 3–5 (native)",
    "scoring": "Engine: word"
  },
  "taboo": {
    "goal": "Slug: taboo",
    "controls": "Players: 3–5 (native)",
    "scoring": "Engine: word"
  },
  "20-questions": {
    "goal": "Slug: 20-questions",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: prompts + questionBank"
  },
  "atlas": {
    "goal": "Slug: atlas",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: word"
  },
  "book-cricket": {
    "goal": "Players: 2–5 (native)",
    "controls": "Engine: turn",
    "scoring": "Each player bats 1 innings of up to 2 wickets (or 10 overs / 60 balls max, whichever comes first)."
  },
  "air-hockey": {
    "goal": "Native / Active: 2 players (Left Red Mallet vs Right Teal Mallet).",
    "controls": "Group Size 3–5: Winner-Stays rotation.",
    "scoring": "Rink: 800 × 480 low-friction table powered by @ngl/engines 2D rigid-body physics (createPhysicsWorld + stepPhysicsWorld)."
  },
  "puzzle-bobble": {
    "goal": "2–5 players, each operating their own independent 8-column × 12-row staggered hexagonal bubble board simultaneously (20 Hz server tick).",
    "controls": "Aim & Shoot: Steer aim cannon angle (dx left/right or pointer aimX/aimY) and fire (fire / Space / click) the current colored bubble (red, teal, amber, violet, emerald).",
    "scoring": "Projectiles travel along crisp angled trajectories, bouncing elastically off the left and right walls until contacting the ceiling or an existing bubble, then snapping into the nearest valid hex grid cell."
  },
  "backgammon": {
    "goal": "Players: 2 (15 checkers each on 24 points)",
    "controls": "Turn: Roll 2 dice (doubles grant 4 moves). Move checkers toward your home board according to the dice values.",
    "scoring": "Hitting & Bar: Landing on a single opponent checker (blot) sends it to the bar; checkers on the bar must re-enter before other moves."
  },
  "mancala": {
    "goal": "Players: 2 (6 pits each with 4 seeds + 1 store each)",
    "controls": "Turn: Pick a non-empty pit on your side and sow seeds counter-clockwise one per pit, including your own store (skipping opponent's store).",
    "scoring": "Extra Turn: Landing the last seed in your own store grants another turn."
  },
  "go": {
    "goal": "Players: 2 (Black and White on a 9×9 intersection grid)",
    "controls": "Turn: Place a stone on an empty intersection or pass.",
    "scoring": "Capture & Ko: Adjacent opponent groups with 0 liberties are captured. Suicide is illegal unless it captures; simple Ko (immediate board-state repetition) is forbidden."
  },
  "gomoku": {
    "goal": "Players: 2",
    "controls": "Board: 15×15 intersection grid.",
    "scoring": "Turn: Players alternate placing one stone (Black first, White second) on any empty intersection."
  },
  "nine-mens-morris": {
    "goal": "Players: 2",
    "controls": "Board: 24-point concentric-squares grid with 16 mills (lines of 3).",
    "scoring": "Phases:"
  },
  "hex": {
    "goal": "Players: 2",
    "controls": "Board: 9×9 rhombus of hexagonal cells.",
    "scoring": "Turn: Players alternate placing one stone on any empty hex."
  },
  "quoridor": {
    "goal": "Players: 2 or 4",
    "controls": "Board: 9×9 grid. Each player starts with 10 walls (2p) or 5 walls (4p).",
    "scoring": "Turn: Either move your pawn 1 step orthogonally (jumping over an adjacent pawn, or diagonally if blocked behind), or place a 2-cell wall between squares."
  },
  "blokus": {
    "goal": "Players: 2–4",
    "controls": "Board: 20×20 grid. Each player has 21 polyomino pieces (1–5 squares).",
    "scoring": "Turn: Place one remaining piece on the board or pass."
  },
  "ticket-to-ride": {
    "goal": "Players: 2–5 players.",
    "controls": "Components:",
    "scoring": "45 colored train cars per player."
  },
  "carcassonne": {
    "goal": "Players: 2–5 players.",
    "controls": "Components:",
    "scoring": "72 Land Tiles: 1 starting tile (City north, straight Road west–east, Field south) placed face-up at (0, 0), plus 71 shuffled tiles in the draw stack."
  },
  "splendor": {
    "goal": "Players: 2–4 native (winner-stays rotation at 5 online).",
    "controls": "Components:",
    "scoring": "Gem tokens: 4 per color (Emerald, Sapphire, Ruby, Diamond, Onyx) for 2p, 5 per color for 3p, 7 per color for 4p, plus 5 Gold (wild) tokens."
  },
  "azul": {
    "goal": "Players: 2–4 native (winner-stays rotation at 5 online).",
    "controls": "Components: 100 resin-style tiles (20 each of Blue, Yellow, Red, Black, Teal), 5 / 7 / 9 Factory Displays (for 2 / 3 / 4 players) holding 4 tiles each, 1 Starting Player (-1) marker, and per-player boards with 5 Pattern Lines (sizes 1–5), a 5×5 staggered Wall, and a 7-slot Floor Line (-1, -1, -2, -2, -2, -3, -3).",
    "scoring": "Factory Offer Phase:"
  },
  "cluedo": {
    "goal": "Players: 3–5 players.",
    "controls": "Components:",
    "scoring": "6 Suspects (Miss Scarlett, Colonel Mustard, Mrs. White, Reverend Green, Mrs. Peacock, Professor Plum)."
  },
  "risk": {
    "goal": "Players: 2–5",
    "controls": "Engine: turn",
    "scoring": "Objective: Be the first commander to conquer and control all 42 territories on the world map."
  },
  "8-ball-pool": {
    "goal": "Native: 2 players (Winner-Stays for 3–5p rooms).",
    "controls": "800 × 420 Slate Pool Table with 6 Pockets (4 corners + 2 side center pockets, radius = 22).",
    "scoring": "16 Balls: 1 White Cue Ball, Solids 1–7, Black 8-Ball (center of 5-row triangle rack), Stripes 9–15, racked behind the foot spot with opposing corners having one Solid and one Stripe."
  },
  "mini-golf": {
    "goal": "2–5 players, taking stroke-by-stroke turns (furthest/rotating order) across a multi-hole course (3 Holes on Easy, 6 Holes on Medium/Hard).",
    "controls": "Each hole is an 800 × 440 green featuring:",
    "scoring": "Solid wooden bumper walls (PhysicsWall segments, including angled bank corners and center dividers)."
  },
  "darts": {
    "goal": "2–5 players (standard rotating turn order, 3 darts per turn/visit).",
    "controls": "Clockwise standard steel-tip board starting at the top (20):",
    "scoring": "[20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]"
  },
  "bowling": {
    "goal": "2–5 players, taking turns frame-by-frame across 10 official frames.",
    "controls": "Each throw rolls a heavy bowling ball (radius = 12, mass = 10) up a 160 × 520 oiled wooden lane into the standard triangular 10-pin formation (Rows 1–4: pin 1 headpin, pins 2–3, pins 4–6, pins 7–10).",
    "scoring": "Player configures:"
  },
  "wordle": {
    "goal": "Players: 2–5 players competing simultaneously on the exact same secret 5-letter English word.",
    "controls": "Word Pool: Secret target words are drawn uniformly at random from WORDLE_ANSWER_WORDS (normalized 5-letter uppercase English words).",
    "scoring": "Guess Limit: Up to 6 tries (WORDLE_MAX_GUESSES = 6) per player."
  },
  "minesweeper-race": {
    "goal": "An invented 2–5 player simultaneous race variant of classic Minesweeper. Every player solves an identical 9×9 minefield with 10 hidden mines in parallel, starting from the same pre-opened safe patch.",
    "controls": "Board: 9 rows × 9 columns (81 total cells) containing 10 hidden mines (71 safe cells).",
    "scoring": "Players: 2–5 simultaneous competitors, each with their own independent board state over the shared mine layout."
  },
  "sudoku-race": {
    "goal": "An invented 2–5 player simultaneous race variant of classic 9×9 Sudoku. Every player races to complete the exact same valid 9×9 Sudoku puzzle from identical starting givens.",
    "controls": "Board: Standard 9×9 Sudoku grid divided into nine 3×3 boxes.",
    "scoring": "Puzzle generation: Generated deterministically by applying valid Sudoku symmetries (digit permutation 1..9, row swaps within bands, column swaps within stacks, band swaps, stack swaps, and optional transpose) to a canonical solved 9×9 grid, then removing 43 cells to leave 38 starting clues (givens). Every puzzle has a guaranteed valid solution."
  },
  "tetris": {
    "goal": "2–5 players, each playing on an official 10 × 20 matrix simultaneously (20 Hz server tick).",
    "controls": "7-Bag Randomizer: Fair shuffled permutations of [I, O, T, S, Z, J, L] so every piece arrives regularly without starvation.",
    "scoring": "Controls (dx, dy, fire, ability, hold):"
  },
  "agar-io": {
    "goal": "2–5 human players plus AI roaming cells inside a 1200 × 900 petri dish stocked with colorful nutrient pellets (20 Hz server tick).",
    "controls": "Move (dx, dy or pointer aimX, aimY): Larger cells move gradually slower (speed ~ 230 / sqrt(mass / 25)).",
    "scoring": "Absorb: A cell absorbs any pellet or rival cell whose radius is strictly smaller (r_attacker > r_victim * 1.15), gaining full mass!"
  },
  "among-us": {
    "goal": "4–5 players onboard The Skeld (6 connected ship bays: *Cafeteria*, *MedBay*, *Reactor*, *Electrical*, *Storage*, *Navigation*, on an 800 × 500 map with walls and corridors).",
    "controls": "Server secretly deals 1 Impostor and 3–4 Crewmates (view() never leaks who the Impostor is to Crewmates or spectators!).",
    "scoring": "Crewmates (dx, dy, pointer tap): Navigate to your 3 assigned Task stations and press Task / Use (ability / button) to charge the shared Crew Task Bar (100%). If killed, Crewmates drop a body and continue as Ghosts (can finish tasks, cannot vote)."
  },
  "yes-or-no": {
    "goal": "Slug: yes-or-no",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: prompts + questionBank"
  },
  "this-or-that": {
    "goal": "Slug: this-or-that",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: prompts + questionBank"
  },
  "paranoia": {
    "goal": "Slug: paranoia",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: prompts + questionBank"
  },
  "cards-against-humanity": {
    "goal": "Slug: cards-against-humanity",
    "controls": "Engine: cards",
    "scoring": "Players: 3–5 (native)"
  },
  "heads-up": {
    "goal": "Slug: heads-up",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: prompts + questionBank"
  },
  "spin-the-bottle": {
    "goal": "Slug: spin-the-bottle",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: prompts + questionBank"
  },
  "kings-cup": {
    "goal": "Slug: kings-cup",
    "controls": "Engine: cards",
    "scoring": "Players: 2–5 (native)"
  },
  "hot-takes": {
    "goal": "Slug: hot-takes",
    "controls": "Players: 2–5 (native)",
    "scoring": "Engine: prompts + questionBank"
  }
};
