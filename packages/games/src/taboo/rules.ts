import {
  detectTabooViolation,
  isFuzzyGuessMatch,
  type Game,
  type Rng,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface TabooCard {
  readonly id: string;
  readonly target: string;
  readonly forbidden: readonly [string, string, string, string, string];
}

export const TABOO_TARGET_SCORE = 10;

export const TABOO_CARDS: readonly TabooCard[] = [
  { id: 'tab-001', target: 'Coffee', forbidden: ['Drink', 'Caffeine', 'Bean', 'Morning', 'Cup'] },
  { id: 'tab-002', target: 'Birthday', forbidden: ['Cake', 'Candle', 'Party', 'Age', 'Gift'] },
  { id: 'tab-003', target: 'Passport', forbidden: ['Travel', 'Airport', 'Border', 'Country', 'Visa'] },
  { id: 'tab-004', target: 'Umbrella', forbidden: ['Rain', 'Wet', 'Open', 'Storm', 'Handle'] },
  { id: 'tab-005', target: 'Piano', forbidden: ['Keys', 'Music', 'Play', 'Black', 'White'] },
  { id: 'tab-006', target: 'Elevator', forbidden: ['Up', 'Down', 'Floor', 'Button', 'Lift'] },
  { id: 'tab-007', target: 'Volcano', forbidden: ['Lava', 'Erupt', 'Mountain', 'Ash', 'Hot'] },
  { id: 'tab-008', target: 'Snowman', forbidden: ['Winter', 'Carrot', 'Cold', 'Frosty', 'Ice'] },
  { id: 'tab-009', target: 'Mirror', forbidden: ['Reflect', 'Glass', 'Look', 'Face', 'Image'] },
  { id: 'tab-010', target: 'Bicycle', forbidden: ['Pedal', 'Wheel', 'Ride', 'Helmet', 'Chain'] },
  { id: 'tab-011', target: 'Pizza', forbidden: ['Cheese', 'Slice', 'Pepperoni', 'Dough', 'Oven'] },
  { id: 'tab-012', target: 'Astronaut', forbidden: ['Space', 'Moon', 'Rocket', 'NASA', 'Suit'] },
  { id: 'tab-013', target: 'Library', forbidden: ['Book', 'Quiet', 'Read', 'Borrow', 'Shelf'] },
  { id: 'tab-014', target: 'Telescope', forbidden: ['Stars', 'Look', 'Space', 'Lens', 'Sky'] },
  { id: 'tab-015', target: 'Campfire', forbidden: ['Tent', 'Wood', 'Smoke', 'Marshmallow', 'Forest'] },
  { id: 'tab-016', target: 'Submarine', forbidden: ['Ocean', 'Water', 'Deep', 'Navy', 'Periscope'] },
  { id: 'tab-017', target: 'Compass', forbidden: ['North', 'Direction', 'Map', 'Needle', 'Lost'] },
  { id: 'tab-018', target: 'Popcorn', forbidden: ['Movie', 'Butter', 'Corn', 'Snack', 'Cinema'] },
  { id: 'tab-019', target: 'Dentist', forbidden: ['Teeth', 'Cavity', 'Brush', 'Drill', 'Chair'] },
  { id: 'tab-020', target: 'Hammock', forbidden: ['Swing', 'Tree', 'Sleep', 'Relax', 'Rope'] },
  { id: 'tab-021', target: 'Rainbow', forbidden: ['Color', 'Rain', 'Sun', 'Sky', 'Arc'] },
  { id: 'tab-022', target: 'Suitcase', forbidden: ['Pack', 'Luggage', 'Trip', 'Clothes', 'Zipper'] },
  { id: 'tab-023', target: 'Penguin', forbidden: ['Bird', 'Ice', 'Tuxedo', 'Swim', 'Antarctica'] },
  { id: 'tab-024', target: 'Lighthouse', forbidden: ['Beam', 'Ship', 'Ocean', 'Coast', 'Tower'] },
  { id: 'tab-025', target: 'Hourglass', forbidden: ['Sand', 'Time', 'Turn', 'Minute', 'Clock'] },
  { id: 'tab-026', target: 'Backpack', forbidden: ['School', 'Bag', 'Shoulder', 'Carry', 'Straps'] },
  { id: 'tab-027', target: 'Firefighter', forbidden: ['Hose', 'Truck', 'Flame', 'Rescue', 'Ladder'] },
  { id: 'tab-028', target: 'Chocolate', forbidden: ['Sweet', 'Cocoa', 'Candy', 'Brown', 'Bar'] },
  { id: 'tab-029', target: 'Microscope', forbidden: ['Tiny', 'Science', 'Lab', 'Zoom', 'Cell'] },
  { id: 'tab-030', target: 'Pyramid', forbidden: ['Egypt', 'Triangle', 'Pharaoh', 'Sand', 'Tomb'] },
  { id: 'tab-031', target: 'Guitar', forbidden: ['Strings', 'Strum', 'Music', 'Band', 'Pick'] },
  { id: 'tab-032', target: 'Kangaroo', forbidden: ['Jump', 'Pouch', 'Australia', 'Hop', 'Animal'] },
  { id: 'tab-033', target: 'Traffic', forbidden: ['Car', 'Light', 'Jam', 'Road', 'Horn'] },
  { id: 'tab-034', target: 'Anchor', forbidden: ['Boat', 'Heavy', 'Drop', 'Chain', 'Sea'] },
  { id: 'tab-035', target: 'Flamingo', forbidden: ['Pink', 'Bird', 'Leg', 'Stand', 'Tropical'] },
  { id: 'tab-036', target: 'Teapot', forbidden: ['Kettle', 'Boil', 'Leaf', 'Pour', 'Hot'] },
  { id: 'tab-037', target: 'Chameleon', forbidden: ['Lizard', 'Color', 'Change', 'Blend', 'Tongue'] },
  { id: 'tab-038', target: 'Calendar', forbidden: ['Month', 'Day', 'Date', 'Year', 'Week'] },
  { id: 'tab-039', target: 'Detective', forbidden: ['Clue', 'Mystery', 'Solve', 'Crime', 'Search'] },
  { id: 'tab-040', target: 'Waterfall', forbidden: ['River', 'Drop', 'Splash', 'Cliff', 'Stream'] },
  { id: 'tab-041', target: 'Octopus', forbidden: ['Eight', 'Tentacle', 'Sea', 'Ink', 'Swim'] },
  { id: 'tab-042', target: 'Skyscraper', forbidden: ['Tall', 'Building', 'City', 'Floor', 'Tower'] },
  { id: 'tab-043', target: 'Sandwich', forbidden: ['Bread', 'Lunch', 'Meat', 'Slice', 'Between'] },
  { id: 'tab-044', target: 'Windmill', forbidden: ['Blade', 'Spin', 'Breeze', 'Farm', 'Power'] },
  { id: 'tab-045', target: 'Flashlight', forbidden: ['Dark', 'Battery', 'Beam', 'Shine', 'Torch'] },
  { id: 'tab-046', target: 'Giraffe', forbidden: ['Neck', 'Tall', 'Spots', 'Zoo', 'Leaves'] },
  { id: 'tab-047', target: 'Keyboard', forbidden: ['Type', 'Computer', 'Keys', 'Letters', 'Mouse'] },
  { id: 'tab-048', target: 'Rollercoaster', forbidden: ['Ride', 'Park', 'Track', 'Loop', 'Scream'] },
  { id: 'tab-049', target: 'Cactus', forbidden: ['Desert', 'Needle', 'Green', 'Plant', 'Prickly'] },
  { id: 'tab-050', target: 'Mermaid', forbidden: ['Tail', 'Fish', 'Ocean', 'Ariel', 'Swim'] },
  { id: 'tab-051', target: 'Alarm', forbidden: ['Clock', 'Wake', 'Morning', 'Ring', 'Loud'] },
  { id: 'tab-052', target: 'Pirate', forbidden: ['Ship', 'Treasure', 'Patch', 'Parrot', 'Gold'] },
  { id: 'tab-053', target: 'Thermometer', forbidden: ['Fever', 'Heat', 'Degree', 'Cold', 'Measure'] },
  { id: 'tab-054', target: 'Scarecrow', forbidden: ['Farm', 'Corn', 'Bird', 'Straw', 'Field'] },
  { id: 'tab-055', target: 'Helicopter', forbidden: ['Fly', 'Propeller', 'Blade', 'Sky', 'Pilot'] },
  { id: 'tab-056', target: 'Bakery', forbidden: ['Bread', 'Cake', 'Pastry', 'Oven', 'Flour'] },
  { id: 'tab-057', target: 'Eclipse', forbidden: ['Sun', 'Moon', 'Shadow', 'Dark', 'Sky'] },
  { id: 'tab-058', target: 'Hedgehog', forbidden: ['Spikes', 'Small', 'Sonic', 'Ball', 'Curl'] },
  { id: 'tab-059', target: 'Jigsaw', forbidden: ['Puzzle', 'Piece', 'Fit', 'Box', 'Picture'] },
  { id: 'tab-060', target: 'Violin', forbidden: ['Bow', 'Strings', 'Orchestra', 'Chin', 'Music'] },
  { id: 'tab-061', target: 'Tornado', forbidden: ['Twister', 'Spin', 'Storm', 'Wind', 'Funnel'] },
  { id: 'tab-062', target: 'Surfboard', forbidden: ['Wave', 'Ocean', 'Beach', 'Ride', 'Balance'] },
  { id: 'tab-063', target: 'Avocado', forbidden: ['Green', 'Toast', 'Guacamole', 'Pit', 'Fruit'] },
  { id: 'tab-064', target: 'Trampoline', forbidden: ['Bounce', 'Jump', 'Spring', 'Backyard', 'Flip'] },
  { id: 'tab-065', target: 'Magnet', forbidden: ['Metal', 'Attract', 'Pole', 'Fridge', 'Stick'] },
  { id: 'tab-066', target: 'Glacier', forbidden: ['Ice', 'Frozen', 'Melt', 'Slow', 'Arctic'] },
  { id: 'tab-067', target: 'Carousel', forbidden: ['Horse', 'Spin', 'Ride', 'Carnival', 'Music'] },
  { id: 'tab-068', target: 'Stapler', forbidden: ['Paper', 'Desk', 'Pin', 'Office', 'Clip'] },
  { id: 'tab-069', target: 'Crocodile', forbidden: ['Alligator', 'Teeth', 'River', 'Swamp', 'Reptile'] },
  { id: 'tab-070', target: 'Balloon', forbidden: ['Air', 'Helium', 'Float', 'Pop', 'Party'] },
  { id: 'tab-071', target: 'Binoculars', forbidden: ['Eyes', 'Far', 'Zoom', 'Bird', 'See'] },
  { id: 'tab-072', target: 'Escalator', forbidden: ['Stairs', 'Move', 'Mall', 'Step', 'Up'] },
  { id: 'tab-073', target: 'Pancake', forbidden: ['Syrup', 'Breakfast', 'Flat', 'Stack', 'Butter'] },
  { id: 'tab-074', target: 'Squirrel', forbidden: ['Nut', 'Acorn', 'Tree', 'Tail', 'Park'] },
  { id: 'tab-075', target: 'Trophy', forbidden: ['Win', 'Cup', 'Gold', 'Award', 'First'] },
  { id: 'tab-076', target: 'Volleyball', forbidden: ['Net', 'Beach', 'Hit', 'Spike', 'Team'] },
  { id: 'tab-077', target: 'Waffle', forbidden: ['Iron', 'Square', 'Syrup', 'Breakfast', 'Grid'] },
  { id: 'tab-078', target: 'Zebra', forbidden: ['Stripes', 'Black', 'White', 'Horse', 'Safari'] },
  { id: 'tab-079', target: 'Acrobat', forbidden: ['Circus', 'Flip', 'Trapeze', 'Balance', 'Jump'] },
  { id: 'tab-080', target: 'Blizzard', forbidden: ['Snow', 'Storm', 'Wind', 'Cold', 'White'] },
  { id: 'tab-081', target: 'Cinnamon', forbidden: ['Spice', 'Roll', 'Brown', 'Sugar', 'Apple'] },
  { id: 'tab-082', target: 'Dolphin', forbidden: ['Ocean', 'Smart', 'Flipper', 'Jump', 'Whale'] },
  { id: 'tab-083', target: 'Envelope', forbidden: ['Letter', 'Stamp', 'Mail', 'Seal', 'Paper'] },
  { id: 'tab-084', target: 'Fountain', forbidden: ['Water', 'Coin', 'Wish', 'Park', 'Spray'] },
  { id: 'tab-085', target: 'Gondola', forbidden: ['Venice', 'Boat', 'Canal', 'Paddle', 'Italy'] },
  { id: 'tab-086', target: 'Horizon', forbidden: ['Sky', 'Line', 'Sun', 'Ocean', 'Far'] },
  { id: 'tab-087', target: 'Igloo', forbidden: ['Ice', 'Snow', 'House', 'Eskimo', 'Cold'] },
  { id: 'tab-088', target: 'Jellyfish', forbidden: ['Sting', 'Ocean', 'Tentacle', 'Clear', 'Float'] },
  { id: 'tab-089', target: 'Karaoke', forbidden: ['Sing', 'Mic', 'Song', 'Lyrics', 'Stage'] },
  { id: 'tab-090', target: 'Lantern', forbidden: ['Light', 'Glow', 'Hang', 'Candle', 'Night'] },
  { id: 'tab-091', target: 'Marathon', forbidden: ['Run', 'Race', 'Miles', 'Finish', 'Long'] },
  { id: 'tab-092', target: 'Necklace', forbidden: ['Jewelry', 'Chain', 'Gold', 'Pendant', 'Wear'] },
  { id: 'tab-093', target: 'Origami', forbidden: ['Paper', 'Fold', 'Crane', 'Japan', 'Art'] },
  { id: 'tab-094', target: 'Parachute', forbidden: ['Jump', 'Plane', 'Sky', 'Fall', 'Open'] },
  { id: 'tab-095', target: 'Quicksand', forbidden: ['Sink', 'Mud', 'Stuck', 'Jungle', 'Pull'] },
  { id: 'tab-096', target: 'Raccoon', forbidden: ['Mask', 'Trash', 'Bandit', 'Night', 'Tail'] },
  { id: 'tab-097', target: 'Saxophone', forbidden: ['Jazz', 'Brass', 'Blow', 'Instrument', 'Horn'] },
  { id: 'tab-098', target: 'Tambourine', forbidden: ['Shake', 'Music', 'Jingle', 'Circle', 'Beat'] },
  { id: 'tab-099', target: 'Unicorn', forbidden: ['Horn', 'Horse', 'Magic', 'Myth', 'Fantasy'] },
  { id: 'tab-100', target: 'Vacuum', forbidden: ['Clean', 'Carpet', 'Suck', 'Dust', 'Floor'] },
  { id: 'tab-101', target: 'Walrus', forbidden: ['Tusk', 'Whisker', 'Sea', 'Fat', 'Arctic'] },
  { id: 'tab-102', target: 'Xylophone', forbidden: ['Bars', 'Mallet', 'Hit', 'Wood', 'Notes'] },
  { id: 'tab-103', target: 'Yacht', forbidden: ['Boat', 'Rich', 'Sail', 'Ocean', 'Luxury'] },
  { id: 'tab-104', target: 'Zipper', forbidden: ['Jacket', 'Close', 'Teeth', 'Pull', 'Jeans'] },
  { id: 'tab-105', target: 'Aquarium', forbidden: ['Fish', 'Tank', 'Glass', 'Water', 'Swim'] },
  { id: 'tab-106', target: 'Bungalow', forbidden: ['House', 'One', 'Story', 'Porch', 'Roof'] },
  { id: 'tab-107', target: 'Carnival', forbidden: ['Ride', 'Games', 'Fair', 'Clown', 'Ticket'] },
  { id: 'tab-108', target: 'Dandelion', forbidden: ['Yellow', 'Weed', 'Blow', 'Wish', 'Seed'] },
  { id: 'tab-109', target: 'Espresso', forbidden: ['Shot', 'Strong', 'Latte', 'Italy', 'Cafe'] },
  { id: 'tab-110', target: 'Fireworks', forbidden: ['Sky', 'Boom', 'July', 'Night', 'Spark'] },
  { id: 'tab-111', target: 'Gazelle', forbidden: ['Antelope', 'Fast', 'Jump', 'Africa', 'Horn'] },
  { id: 'tab-112', target: 'Skateboard', forbidden: ['Wheels', 'Deck', 'Kickflip', 'Ramp', 'Street'] },
  { id: 'tab-113', target: 'Icicle', forbidden: ['Hang', 'Roof', 'Drip', 'Freeze', 'Pointy'] },
  { id: 'tab-114', target: 'Jasmine', forbidden: ['Flower', 'Tea', 'White', 'Scent', 'Sweet'] },
  { id: 'tab-115', target: 'Keychain', forbidden: ['Ring', 'Pocket', 'Lock', 'Car', 'Holder'] },
  { id: 'tab-116', target: 'Lemonade', forbidden: ['Yellow', 'Sour', 'Stand', 'Ice', 'Sugar'] },
  { id: 'tab-117', target: 'Mosquito', forbidden: ['Bite', 'Itch', 'Bug', 'Blood', 'Buzz'] },
  { id: 'tab-118', target: 'Noodle', forbidden: ['Pasta', 'Soup', 'Long', 'Boil', 'Bowl'] },
  { id: 'tab-119', target: 'Ostrich', forbidden: ['Bird', 'Fast', 'Big', 'Egg', 'Head'] },
  { id: 'tab-120', target: 'Pelican', forbidden: ['Beak', 'Bird', 'Fish', 'Pouch', 'Ocean'] },
  { id: 'tab-121', target: 'Quilt', forbidden: ['Blanket', 'Sew', 'Patch', 'Bed', 'Warm'] },
  { id: 'tab-122', target: 'Reindeer', forbidden: ['Santa', 'Sleigh', 'Antler', 'Snow', 'Nose'] },
  { id: 'tab-123', target: 'Sailboat', forbidden: ['Wind', 'Water', 'Mast', 'Ocean', 'Deck'] },
  { id: 'tab-124', target: 'Toaster', forbidden: ['Bread', 'Heat', 'Pop', 'Slice', 'Kitchen'] },
  { id: 'tab-125', target: 'Vampire', forbidden: ['Blood', 'Fang', 'Bat', 'Night', 'Garlic'] },
  { id: 'tab-126', target: 'Whistle', forbidden: ['Blow', 'Sound', 'Ref', 'Lip', 'Loud'] },
  { id: 'tab-127', target: 'Yogurt', forbidden: ['Spoon', 'Milk', 'Greek', 'Fruit', 'Cup'] },
  { id: 'tab-128', target: 'Zucchini', forbidden: ['Green', 'Vegetable', 'Squash', 'Cook', 'Garden'] },
];

export interface TabooClueEntry {
  readonly player: string;
  readonly text: string;
  readonly violated: boolean;
}

export interface TabooGuessEntry {
  readonly player: string;
  readonly text: string;
}

export type TabooTurnOutcome =
  | 'guessed'
  | 'voice_solved'
  | 'buzzed'
  | 'skipped'
  | 'timeout'
  | null;

export type TabooMove =
  | { type: 'submit_clue'; text: string }
  | { type: 'guess'; text: string }
  | { type: 'voice_solved'; guesserId: string }
  | { type: 'buzz_taboo' }
  | { type: 'skip_card' }
  | { type: 'next_turn' };

export interface TabooState {
  readonly players: readonly string[];
  readonly scores: Readonly<Record<string, number>>;
  readonly teamMode: boolean;
  readonly teams: { readonly A: readonly string[]; readonly B: readonly string[] } | null;
  readonly teamScores: { readonly A: number; readonly B: number } | null;
  readonly activeTeam: 'A' | 'B' | null;
  readonly teamClueGiverIdx: { readonly A: number; readonly B: number };
  readonly clueGiverIndex: number;
  readonly clueGiverId: string;
  readonly round: number;
  readonly maxRounds: number;
  readonly phase: 'cluing' | 'reveal' | 'finished';
  readonly currentCard: TabooCard;
  readonly deck: readonly TabooCard[];
  readonly clues: readonly TabooClueEntry[];
  readonly wrongGuesses: readonly TabooGuessEntry[];
  readonly correctGuesser: string | null;
  readonly buzzedBy: string | null;
  readonly violatedWords: readonly string[];
  readonly turnOutcome: TabooTurnOutcome;
  readonly done: boolean;
  readonly lastAction: string;
}

export interface TabooViewState {
  readonly players: readonly string[];
  readonly scores: Readonly<Record<string, number>>;
  readonly teamMode: boolean;
  readonly teams: { readonly A: readonly string[]; readonly B: readonly string[] } | null;
  readonly teamScores: { readonly A: number; readonly B: number } | null;
  readonly activeTeam: 'A' | 'B' | null;
  readonly round: number;
  readonly maxRounds: number;
  readonly targetScore: number;
  readonly phase: 'cluing' | 'reveal' | 'finished';
  readonly clueGiverId: string;
  readonly currentCard: TabooCard | null;
  readonly deckCount: number;
  readonly clues: readonly TabooClueEntry[];
  readonly wrongGuesses: readonly TabooGuessEntry[];
  readonly correctGuesser: string | null;
  readonly buzzedBy: string | null;
  readonly violatedWords: readonly string[];
  readonly turnOutcome: TabooTurnOutcome;
  readonly canGuess: boolean;
  readonly canBuzz: boolean;
  readonly canSeeCard: boolean;
  readonly eligibleGuessers: readonly string[];
  readonly done: boolean;
  readonly lastAction: string;
}

export function canPlayerGuess(
  state: Pick<TabooState, 'players' | 'teamMode' | 'teams' | 'activeTeam' | 'clueGiverId' | 'phase' | 'done'>,
  player: string
): boolean {
  if (state.done || state.phase !== 'cluing') return false;
  if (!state.players.includes(player)) return false;
  if (player === state.clueGiverId) return false;
  if (state.teamMode && state.teams && state.activeTeam) {
    return state.teams[state.activeTeam].includes(player);
  }
  return true;
}

export function canPlayerBuzz(
  state: Pick<TabooState, 'players' | 'teamMode' | 'teams' | 'activeTeam' | 'clueGiverId' | 'phase' | 'done'>,
  player: string
): boolean {
  if (state.done || state.phase !== 'cluing') return false;
  if (!state.players.includes(player)) return false;
  if (state.teamMode && state.teams && state.activeTeam) {
    return !state.teams[state.activeTeam].includes(player);
  }
  return false;
}

function getEligibleGuessers(state: TabooState): string[] {
  return state.players.filter((p) => canPlayerGuess(state, p));
}

function drawNextCard(
  deck: readonly TabooCard[],
  rng: Rng,
  excludeId?: string
): { card: TabooCard; nextDeck: TabooCard[] } {
  const pool =
    deck.length > 0
      ? deck.slice()
      : rng.shuffle(TABOO_CARDS).filter((c) => c.id !== excludeId);
  const card = pool[0]!;
  return { card, nextDeck: pool.slice(1) };
}

function hasReachedTarget(state: TabooState): boolean {
  if (state.teamMode && state.teamScores) {
    return state.teamScores.A >= TABOO_TARGET_SCORE || state.teamScores.B >= TABOO_TARGET_SCORE;
  }
  return Object.values(state.scores).some((s) => s >= TABOO_TARGET_SCORE);
}

function applyPenalty(state: TabooState): {
  scores: Record<string, number>;
  teamScores: { A: number; B: number } | null;
} {
  const scores: Record<string, number> = {
    ...state.scores,
    [state.clueGiverId]: (state.scores[state.clueGiverId] ?? 0) - 1,
  };
  let teamScores: { A: number; B: number } | null = state.teamScores ? { ...state.teamScores } : null;
  if (state.teamMode && teamScores && state.activeTeam) {
    teamScores[state.activeTeam] = teamScores[state.activeTeam] - 1;
  }
  return { scores, teamScores };
}

function awardSolvedPoints(
  state: TabooState,
  guesserId: string,
  outcome: 'guessed' | 'voice_solved'
): TabooState {
  const nextScores: Record<string, number> = {
    ...state.scores,
    [guesserId]: (state.scores[guesserId] ?? 0) + 1,
    [state.clueGiverId]: (state.scores[state.clueGiverId] ?? 0) + 1,
  };
  let nextTeamScores = state.teamScores ? { ...state.teamScores } : null;
  if (state.teamMode && nextTeamScores && state.activeTeam) {
    nextTeamScores[state.activeTeam] = nextTeamScores[state.activeTeam] + 1;
  }

  return {
    ...state,
    scores: nextScores,
    teamScores: nextTeamScores,
    phase: 'reveal',
    correctGuesser: guesserId,
    turnOutcome: outcome,
    lastAction:
      outcome === 'voice_solved'
        ? `${state.clueGiverId} awarded ${guesserId} for solving "${state.currentCard.target}"!`
        : `${guesserId} guessed "${state.currentCard.target}"! (+1 each)`,
  };
}

function advanceFromReveal(state: TabooState, rng: Rng): TabooState {
  if (state.done) return state;

  if (hasReachedTarget(state) || state.round >= state.maxRounds) {
    return {
      ...state,
      phase: 'finished',
      done: true,
      lastAction: 'Match complete!',
    };
  }

  const nextRound = state.round + 1;
  const { card, nextDeck } = drawNextCard(state.deck, rng, state.currentCard.id);

  let nextActiveTeam = state.activeTeam;
  let nextTeamClueGiverIdx = state.teamClueGiverIdx;
  let nextClueGiverIndex = state.clueGiverIndex;
  let nextClueGiverId = state.clueGiverId;

  if (state.teamMode && state.teams && state.activeTeam) {
    nextActiveTeam = state.activeTeam === 'A' ? 'B' : 'A';
    const teamPlayers = state.teams[nextActiveTeam];
    const idx = state.teamClueGiverIdx[nextActiveTeam] % teamPlayers.length;
    nextClueGiverId = teamPlayers[idx]!;
    nextTeamClueGiverIdx = {
      ...state.teamClueGiverIdx,
      [nextActiveTeam]: idx + 1,
    };
  } else {
    nextClueGiverIndex = (state.clueGiverIndex + 1) % state.players.length;
    nextClueGiverId = state.players[nextClueGiverIndex]!;
  }

  return {
    ...state,
    activeTeam: nextActiveTeam,
    teamClueGiverIdx: nextTeamClueGiverIdx,
    clueGiverIndex: nextClueGiverIndex,
    clueGiverId: nextClueGiverId,
    round: nextRound,
    phase: 'cluing',
    currentCard: card,
    deck: nextDeck,
    clues: [],
    wrongGuesses: [],
    correctGuesser: null,
    buzzedBy: null,
    violatedWords: [],
    turnOutcome: null,
    lastAction: `Turn ${nextRound}: ${nextClueGiverId} is giving clues`,
  };
}

export const tabooGame: Game<TabooState, TabooMove, Record<string, never>> = {
  setup(players, _settings, rng) {
    if (players.length < 3 || players.length > 5) {
      throw new Error(`Taboo requires 3 to 5 players, got ${players.length}`);
    }
    const ordered = players.slice();
    const scores = Object.fromEntries(ordered.map((p) => [p, 0]));
    const teamMode = ordered.length >= 4;
    const teams = teamMode
      ? {
          A: ordered.filter((_, i) => i % 2 === 0),
          B: ordered.filter((_, i) => i % 2 === 1),
        }
      : null;
    const teamScores = teamMode ? { A: 0, B: 0 } : null;
    const shuffled = rng.shuffle(TABOO_CARDS);
    const { card, nextDeck } = drawNextCard(shuffled, rng);
    const activeTeam = teamMode ? 'A' : null;
    const clueGiverId = teamMode && teams ? teams.A[0]! : ordered[0]!;
    const maxRounds = ordered.length * 2;

    return {
      players: ordered,
      scores,
      teamMode,
      teams,
      teamScores,
      activeTeam,
      teamClueGiverIdx: { A: teamMode ? 1 : 0, B: 0 },
      clueGiverIndex: 0,
      clueGiverId,
      round: 1,
      maxRounds,
      phase: 'cluing',
      currentCard: card,
      deck: nextDeck,
      clues: [],
      wrongGuesses: [],
      correctGuesser: null,
      buzzedBy: null,
      violatedWords: [],
      turnOutcome: null,
      done: false,
      lastAction: `Turn 1: ${clueGiverId} is giving clues`,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is finished';
    if (!state.players.includes(player)) return 'Not a seated player';

    switch (move.type) {
      case 'submit_clue': {
        if (state.phase !== 'cluing') return 'Clues are only allowed during cluing phase';
        if (player !== state.clueGiverId) return 'Only the Clue-Giver can submit clues';
        const cleaned = typeof move.text === 'string' ? move.text.trim() : '';
        if (!cleaned) return 'Clue cannot be empty';
        if (cleaned.length > 140) return 'Clue is too long';
        return null;
      }

      case 'guess': {
        if (state.phase !== 'cluing') return 'Guesses are only allowed during cluing phase';
        if (player === state.clueGiverId) return 'Clue-Giver cannot guess';
        if (!canPlayerGuess(state, player)) return 'Only the active team may guess this turn';
        const cleaned = typeof move.text === 'string' ? move.text.trim() : '';
        if (!cleaned) return 'Guess cannot be empty';
        if (cleaned.length > 80) return 'Guess is too long';
        return null;
      }

      case 'voice_solved': {
        if (state.phase !== 'cluing') return 'Can only mark solved during cluing phase';
        if (player !== state.clueGiverId) return 'Only the Clue-Giver can award a voice solve';
        if (!canPlayerGuess(state, move.guesserId)) return 'Invalid guesser for this turn';
        return null;
      }

      case 'buzz_taboo': {
        if (state.phase !== 'cluing') return 'Buzzer is only active during cluing phase';
        if (!canPlayerBuzz(state, player)) {
          return 'Only opposing team monitors can press the buzzer';
        }
        return null;
      }

      case 'skip_card': {
        if (state.phase !== 'cluing') return 'Can only skip card during cluing phase';
        if (player !== state.clueGiverId) return 'Only the Clue-Giver can skip the card';
        return null;
      }

      case 'next_turn': {
        if (state.phase !== 'reveal') return 'Can only advance from reveal phase';
        return null;
      }

      default:
        return 'Unknown move';
    }
  },

  apply(state, player, move, rng) {
    switch (move.type) {
      case 'submit_clue': {
        const cleaned = move.text.trim();
        const check = detectTabooViolation(
          cleaned,
          state.currentCard.target,
          state.currentCard.forbidden
        );
        if (check.violated) {
          const { scores, teamScores } = applyPenalty(state);
          return {
            ...state,
            scores,
            teamScores,
            clues: [...state.clues, { player, text: cleaned, violated: true }],
            phase: 'reveal',
            turnOutcome: 'buzzed',
            buzzedBy: 'system',
            violatedWords: check.matchedWords,
            lastAction: `TABOO BUZZ! Clue used forbidden word (${check.matchedWords.join(', ')}) — -1 pt`,
          };
        }

        return {
          ...state,
          clues: [...state.clues, { player, text: cleaned, violated: false }],
          lastAction: `${player} gave a clue`,
        };
      }

      case 'guess': {
        const cleaned = move.text.trim();
        if (isFuzzyGuessMatch(cleaned, state.currentCard.target)) {
          return awardSolvedPoints(state, player, 'guessed');
        }
        return {
          ...state,
          wrongGuesses: [...state.wrongGuesses, { player, text: cleaned }],
          lastAction: `${player} guessed "${cleaned}"`,
        };
      }

      case 'voice_solved': {
        return awardSolvedPoints(state, move.guesserId, 'voice_solved');
      }

      case 'buzz_taboo': {
        const { scores, teamScores } = applyPenalty(state);
        return {
          ...state,
          scores,
          teamScores,
          phase: 'reveal',
          turnOutcome: 'buzzed',
          buzzedBy: player,
          violatedWords: [],
          lastAction: `${player} hit the Taboo Buzzer! (-1 pt)`,
        };
      }

      case 'skip_card': {
        const { scores, teamScores } = applyPenalty(state);
        return {
          ...state,
          scores,
          teamScores,
          phase: 'reveal',
          turnOutcome: 'skipped',
          lastAction: `${player} skipped "${state.currentCard.target}" (-1 pt)`,
        };
      }

      case 'next_turn': {
        return advanceFromReveal(state, rng);
      }
    }
  },

  view(state, viewer): TabooViewState {
    const isClueGiver = viewer === state.clueGiverId;
    const isWatcher = canPlayerBuzz(state, viewer);
    const revealed = state.phase === 'reveal' || state.phase === 'finished' || state.done;
    const canSeeCard = revealed || isClueGiver || isWatcher;

    return {
      players: state.players,
      scores: state.scores,
      teamMode: state.teamMode,
      teams: state.teams,
      teamScores: state.teamScores,
      activeTeam: state.activeTeam,
      round: state.round,
      maxRounds: state.maxRounds,
      targetScore: TABOO_TARGET_SCORE,
      phase: state.phase,
      clueGiverId: state.clueGiverId,
      currentCard: canSeeCard ? state.currentCard : null,
      deckCount: state.deck.length,
      clues: state.clues,
      wrongGuesses: state.wrongGuesses,
      correctGuesser: state.correctGuesser,
      buzzedBy: state.buzzedBy,
      violatedWords: state.violatedWords,
      turnOutcome: state.turnOutcome,
      canGuess: canPlayerGuess(state, viewer),
      canBuzz: canPlayerBuzz(state, viewer),
      canSeeCard,
      eligibleGuessers: getEligibleGuessers(state),
      done: state.done,
      lastAction: state.lastAction,
    };
  },

  result(state) {
    if (!state.done) return null;
    if (state.teamMode && state.teams && state.teamScores) {
      const a = state.teamScores.A;
      const b = state.teamScores.B;
      const winnerIds =
        a > b
          ? [...state.teams.A]
          : b > a
            ? [...state.teams.B]
            : [...state.teams.A, ...state.teams.B];
      return buildScoreResult(state.players.slice(), { ...state.scores }, {
        rankOrder: 'desc',
        winnerIds,
      });
    }
    return buildScoreResult(state.players.slice(), { ...state.scores }, { rankOrder: 'desc' });
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    if (state.phase === 'cluing') {
      return {
        ...state,
        phase: 'reveal',
        turnOutcome: 'timeout',
        correctGuesser: null,
        lastAction: `Time's up! The word was "${state.currentCard.target}"`,
      };
    }
    return advanceFromReveal(state, rng);
  },
};
