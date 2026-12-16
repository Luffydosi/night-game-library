import {
  ENGLISH_WORD_LIST,
  normalizeWord,
  type Game,
  type Rng,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

/**
 * Rich extra everyday English word bank covering every starting letter A..Z
 * so every ending letter always has abundant legal continuations.
 */
export const WORD_CHAIN_EXTRA_WORDS: readonly string[] = [
  // A
  'ACORN', 'ACTOR', 'AIRPLANE', 'ALMOND', 'ALPACA', 'ANCHOR', 'ANIMAL', 'ANKLE', 'ANTLER', 'APPLE',
  'APRICOT', 'ARROW', 'ARTIST', 'AVOCADO',
  // B
  'BACKPACK', 'BADGER', 'BAKERY', 'BALLOON', 'BAMBOO', 'BANANA', 'BARREL', 'BASKET', 'BEACON', 'BEAVER',
  'BICYCLE', 'BISCUIT', 'BLANKET', 'BOTTLE', 'BREEZE', 'BRIDGE', 'BUCKET', 'BUFFALO', 'BUTTER', 'BUTTON',
  // C
  'CABBAGE', 'CABINET', 'CACTUS', 'CAMERA', 'CAMPFIRE', 'CANDLE', 'CANYON', 'CAPTAIN', 'CARAMEL', 'CARROT',
  'CASTLE', 'CEDAR', 'CHERRY', 'CHIMNEY', 'CIRCLE', 'CLOCK', 'CLOVER', 'COBALT', 'COCONUT', 'COMPASS',
  'COOKIE', 'COPPER', 'CORAL', 'CRICKET', 'CRYSTAL',
  // D
  'DAISY', 'DANCER', 'DESERT', 'DIAMOND', 'DINOSAUR', 'DOLPHIN', 'DONKEY', 'DRAGON', 'DRAWER', 'DRUMMER',
  // E
  'EAGLE', 'EARTH', 'ECLIPSE', 'EGGPLANT', 'ELBOW', 'ELEPHANT', 'EMERALD', 'ENGINE', 'ENVELOPE', 'ERASER',
  // F
  'FALCON', 'FARMER', 'FEATHER', 'FESTIVAL', 'FIDDLE', 'FINGER', 'FIREFLY', 'FLAMINGO', 'FLOWER', 'FOREST',
  'FOUNTAIN', 'FOXGLOVE', 'FREEZER', 'FROG',
  // G
  'GALAXY', 'GARDEN', 'GARLIC', 'GAZELLE', 'GIRAFFE', 'GLACIER', 'GLOBE', 'GLOVE', 'GOPHER', 'GRANITE',
  'GRAPE', 'GRAVEL', 'GUITAR',
  // H
  'HAMMER', 'HAMMOCK', 'HAMSTER', 'HARBOR', 'HARP', 'HARVEST', 'HAWK', 'HAZELNUT', 'HEDGEHOG', 'HELMET',
  'HERON', 'HIBISCUS', 'HORIZON', 'HORSE', 'HUMMING', 'HUNTER', 'HURDLE',
  // I
  'ICEBERG', 'ICICLE', 'IGLOO', 'IGUANA', 'IMPALA', 'INDEX', 'INKWELL', 'INSECT', 'ISLAND', 'IVORY',
  // J
  'JACKAL', 'JACKET', 'JAGUAR', 'JANUARY', 'JASMINE', 'JELLY', 'JESTER', 'JEWEL', 'JIGSAW', 'JOCKEY',
  'JOGGER', 'JOKER', 'JOURNAL', 'JOURNEY', 'JUDGE', 'JUGGLER', 'JUICE', 'JUMPER', 'JUNGLE', 'JUNIPER',
  // K
  'KANGAROO', 'KAYAK', 'KEEPER', 'KENNEL', 'KERNEL', 'KETTLE', 'KEYPAD', 'KHAKI', 'KIDNEY', 'KINGDOM',
  'KIOSK', 'KITCHEN', 'KITE', 'KITTEN', 'KIWI', 'KNIGHT', 'KNOCK', 'KOALA',
  // L
  'LADDER', 'LAGOON', 'LANTERN', 'LAPTOP', 'LARK', 'LAVENDER', 'LEMON', 'LEOPARD', 'LETTUCE', 'LIBRARY',
  'LIGHTHOUSE', 'LILAC', 'LIZARD', 'LOBSTER', 'LOCKET', 'LOTUS', 'LUGGAGE', 'LYRIC',
  // M
  'MAGNET', 'MAGNOLIA', 'MAMMAL', 'MANGO', 'MAPLE', 'MARBLE', 'MARIGOLD', 'MARKET', 'MARMOT', 'MEADOW',
  'MELON', 'MERCURY', 'MERMAID', 'METEOR', 'MIRROR', 'MITTEN', 'MONKEY', 'MONSTER', 'MOONLIGHT', 'MOUNTAIN',
  'MUFFIN', 'MUSEUM', 'MUSHROOM', 'MUSIC', 'MYSTERY',
  // N
  'NARWHAL', 'NEBULA', 'NECTAR', 'NEEDLE', 'NEPHEW', 'NEST', 'NETTLE', 'NETWORK', 'NICKEL', 'NIGHTFALL',
  'NOODLE', 'NOTEBOOK', 'NUGGET', 'NUTMEG',
  // O
  'OAK', 'OATMEAL', 'OCEAN', 'OCTAGON', 'OCTOPUS', 'OLIVE', 'ONION', 'OPAL', 'ORANGE', 'ORCHARD',
  'ORCHID', 'ORIOLE', 'OSPREY', 'OSTRICH', 'OTTER', 'OWL', 'OXYGEN', 'OYSTER',
  // P
  'PADDLE', 'PALACE', 'PANDA', 'PANTHER', 'PAPAYA', 'PAPER', 'PARACHUTE', 'PARROT', 'PARSLEY', 'PASTEL',
  'PEACH', 'PEACOCK', 'PEANUT', 'PEBBLE', 'PELICAN', 'PENCIL', 'PENGUIN', 'PEPPER', 'PHOENIX', 'PIANO',
  'PICKLE', 'PICNIC', 'PIGEON', 'PILLOW', 'PINEAPPLE', 'PIRATE', 'PISTACHIO', 'PIZZA', 'PLANET', 'PLATYPUS',
  'PLUM', 'POCKET', 'POPCORN', 'PORCUPINE', 'POTATO', 'PRETZEL', 'PRISM', 'PUFFIN', 'PUMPKIN', 'PUPPY', 'PUZZLE',
  // Q
  'QUAIL', 'QUAKE', 'QUARRY', 'QUART', 'QUARTER', 'QUARTZ', 'QUEEN', 'QUEST', 'QUICK', 'QUIET',
  'QUILL', 'QUILT', 'QUIVER', 'QUOTA', 'QUOTE',
  // R
  'RABBIT', 'RACCOON', 'RADISH', 'RAINBOW', 'RAISIN', 'RANGER', 'RASPBERRY', 'RAVEN', 'RECORD', 'REDWOOD',
  'REINDEER', 'RIBBON', 'RIDDLE', 'RIVER', 'ROBIN', 'ROBOT', 'ROCKET', 'ROOSTER', 'ROSEMARY', 'RUBY',
  // S
  'SADDLE', 'SAFARI', 'SAILBOAT', 'SALAD', 'SALMON', 'SANDAL', 'SANDWICH', 'SAPPHIRE', 'SATURN', 'SAUCE',
  'SCARF', 'SCHOOL', 'SCOOTER', 'SCORPION', 'SEAGULL', 'SEASHELL', 'SEASON', 'SHADOW', 'SHARK', 'SHELL',
  'SHIELD', 'SHOVEL', 'SILVER', 'SKETCH', 'SKYLINE', 'SNOWBALL', 'SOCCER', 'SPARROW', 'SPHINX', 'SPIDER',
  'SPINACH', 'SPONGE', 'SQUIRREL', 'STADIUM', 'STARFISH', 'STATUE', 'STRAWBERRY', 'SUBMARINE', 'SUGAR', 'SUMMER',
  'SUNFLOWER', 'SUNRISE', 'SUNSET', 'SWALLOW', 'SWAN', 'SWEATER', 'SYCAMORE',
  // T
  'TABLE', 'TANGERINE', 'TEAPOT', 'TELESCOPE', 'TEMPLE', 'TENNIS', 'THIMBLE', 'THISTLE', 'THUNDER', 'TICKET',
  'TIGER', 'TIMBER', 'TOASTER', 'TOMATO', 'TORTOISE', 'TOUCAN', 'TOWER', 'TRACTOR', 'TRAFFIC', 'TRAIN',
  'TREASURE', 'TRIANGLE', 'TROPHY', 'TRUMPET', 'TULIP', 'TUNNEL', 'TURKEY', 'TURNIP', 'TURTLE',
  // U
  'UMBRELLA', 'UNICORN', 'UNIFORM', 'UNIVERSE', 'UPBEAT', 'UPHILL', 'UPLAND', 'UPRIGHT', 'UPWARD', 'URANIUM',
  'URCHIN', 'UTENSIL',
  // V
  'VACATION', 'VALLEY', 'VALUE', 'VALVE', 'VANILLA', 'VAPOR', 'VAULT', 'VECTOR', 'VELVET', 'VENDOR',
  'VENTURE', 'VERANDA', 'VERB', 'VERSE', 'VESSEL', 'VIBRANT', 'VICTORY', 'VIDEO', 'VIKING', 'VILLA',
  'VILLAGE', 'VINE', 'VINEGAR', 'VINTAGE', 'VIOLIN', 'VIPER', 'VISION', 'VISTA', 'VIVID', 'VOLCANO',
  'VOLLEY', 'VOLUME', 'VORTEX', 'VOYAGE', 'VULTURE',
  // W
  'WAFFLE', 'WAGON', 'WALNUT', 'WALRUS', 'WARRIOR', 'WATERFALL', 'WATERMELON', 'WEATHER', 'WHALE', 'WHEAT',
  'WHEEL', 'WHISPER', 'WHISTLE', 'WILLOW', 'WINDMILL', 'WINDOW', 'WINTER', 'WIZARD', 'WOMBAT', 'WONDER',
  'WOODPECKER',
  // X
  'XANTHIC', 'XEBEC', 'XENIAL', 'XENON', 'XERIC', 'XEROX', 'XRAY', 'XYLEM', 'XYLENE', 'XYLOPHONE',
  // Y
  'YACHT', 'YAK', 'YAM', 'YARD', 'YARN', 'YAWN', 'YEAR', 'YEAST', 'YELLOW', 'YIELD',
  'YODEL', 'YOGA', 'YOGURT', 'YOKE', 'YOLK', 'YOUNG', 'YOUTH', 'YUCCA',
  // Z
  'ZEBRA', 'ZENITH', 'ZEPHYR', 'ZERO', 'ZEST', 'ZIGZAG', 'ZINC', 'ZINNIA', 'ZIPPER', 'ZODIAC',
  'ZOMBIE', 'ZONE', 'ZOO', 'ZOOM', 'ZUCCHINI',
];

export const WORD_CHAIN_LIST: readonly string[] = Array.from(
  new Set(
    [...ENGLISH_WORD_LIST, ...WORD_CHAIN_EXTRA_WORDS]
      .map((w) => normalizeWord(w))
      .filter((w) => w.length >= 2)
  )
);

export const WORD_CHAIN_SET: ReadonlySet<string> = new Set(WORD_CHAIN_LIST);

export const WORD_CHAIN_SEED_WORDS: readonly string[] = [
  'APPLE',
  'TIGER',
  'OCEAN',
  'PLANET',
  'GARDEN',
  'MUSIC',
  'RIVER',
  'CASTLE',
  'BRIDGE',
  'ROCKET',
];

export const WORD_CHAIN_STARTING_LIVES = 3;

export interface WordChainHistoryEntry {
  player: string;
  word: string | null;
  action: 'seed' | 'play' | 'pass' | 'timeout';
}

export interface WordChainState {
  players: string[];
  lives: Record<string, number>;
  wordsPlayed: Record<string, number>;
  scores: Record<string, number>;
  currentTurnIndex: number;
  requiredLetter: string;
  seedWord: string;
  usedWords: string[];
  history: WordChainHistoryEntry[];
  turnsPlayed: number;
  maxTurns: number;
  lastAction: string;
  done: boolean;
}

export type WordChainMove =
  | { type: 'play_word'; word: string }
  | { type: 'pass_turn' };

export interface WordChainViewState {
  players: string[];
  lives: Record<string, number>;
  wordsPlayed: Record<string, number>;
  scores: Record<string, number>;
  currentPlayerId: string | null;
  requiredLetter: string;
  seedWord: string;
  usedWords: string[];
  history: WordChainHistoryEntry[];
  turnsPlayed: number;
  maxTurns: number;
  lastAction: string;
  done: boolean;
  winnerIds: string[] | null;
}

export function findSuggestedWord(
  requiredLetter: string,
  usedWords: readonly string[] | ReadonlySet<string>
): string | null {
  const target = normalizeWord(requiredLetter).slice(0, 1);
  if (!target) return null;
  const used =
    usedWords instanceof Set
      ? usedWords
      : new Set(Array.from(usedWords, (w) => normalizeWord(w)));
  for (const word of WORD_CHAIN_LIST) {
    if (word.startsWith(target) && !used.has(word)) {
      return word;
    }
  }
  return null;
}

function computeScores(
  players: readonly string[],
  wordsPlayed: Readonly<Record<string, number>>,
  lives: Readonly<Record<string, number>>
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of players) {
    out[p] = (wordsPlayed[p] ?? 0) * 10 + (lives[p] ?? 0) * 15;
  }
  return out;
}

function getAlivePlayers(players: readonly string[], lives: Readonly<Record<string, number>>): string[] {
  return players.filter((p) => (lives[p] ?? 0) > 0);
}

function findNextAliveIndex(
  players: readonly string[],
  lives: Readonly<Record<string, number>>,
  fromIndex: number
): number {
  const count = players.length;
  for (let offset = 1; offset <= count; offset++) {
    const idx = (fromIndex + offset) % count;
    if ((lives[players[idx]!] ?? 0) > 0) {
      return idx;
    }
  }
  return fromIndex;
}

function buildResult(state: WordChainState) {
  const alive = getAlivePlayers(state.players, state.lives);
  if (alive.length === 1) {
    return buildScoreResult(state.players, state.scores, { winnerIds: [alive[0]!] });
  }
  return buildScoreResult(state.players, state.scores);
}

function applyLifeLoss(
  state: WordChainState,
  player: string,
  action: 'pass' | 'timeout'
): WordChainState {
  const nextLives: Record<string, number> = {
    ...state.lives,
    [player]: Math.max(0, (state.lives[player] ?? 0) - 1),
  };
  const nextTurns = state.turnsPlayed + 1;
  const alive = getAlivePlayers(state.players, nextLives);
  const done = alive.length <= 1 || nextTurns >= state.maxTurns;
  const nextIndex = done
    ? state.currentTurnIndex
    : findNextAliveIndex(state.players, nextLives, state.currentTurnIndex);

  return {
    ...state,
    lives: nextLives,
    scores: computeScores(state.players, state.wordsPlayed, nextLives),
    currentTurnIndex: nextIndex,
    history: [...state.history, { player, word: null, action }],
    turnsPlayed: nextTurns,
    lastAction:
      action === 'timeout'
        ? `${player} timed out (-1 life). Letter stays ${state.requiredLetter}.`
        : `${player} passed (-1 life). Letter stays ${state.requiredLetter}.`,
    done,
  };
}

export const wordChainGame: Game<WordChainState, WordChainMove, Record<string, never>> = {
  setup(players, _s, rng) {
    if (players.length < 2 || players.length > 5) {
      throw new RangeError(`Word Chain requires 2-5 players, got ${players.length}`);
    }
    const seedWord = rng.pick(WORD_CHAIN_SEED_WORDS);
    const requiredLetter = seedWord[seedWord.length - 1]!;
    const lives = Object.fromEntries(players.map((p) => [p, WORD_CHAIN_STARTING_LIVES]));
    const wordsPlayed = Object.fromEntries(players.map((p) => [p, 0]));

    return {
      players: players.slice(),
      lives,
      wordsPlayed,
      scores: computeScores(players, wordsPlayed, lives),
      currentTurnIndex: 0,
      requiredLetter,
      seedWord,
      usedWords: [seedWord],
      history: [{ player: 'system', word: seedWord, action: 'seed' }],
      turnsPlayed: 0,
      maxTurns: players.length * 4,
      lastAction: `Seed word: ${seedWord}. First letter: ${requiredLetter}.`,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is finished';
    if (!state.players.includes(player)) return 'Not a seated player';
    if (state.players[state.currentTurnIndex] !== player) return 'Not your turn';
    if ((state.lives[player] ?? 0) <= 0) return 'Player is eliminated';

    if (move.type === 'pass_turn') return null;

    if (move.type === 'play_word') {
      const clean = normalizeWord(move.word ?? '');
      if (clean.length < 2) return 'Word must be at least 2 letters';
      if (clean[0] !== state.requiredLetter) {
        return `Word must start with "${state.requiredLetter}"`;
      }
      if (state.usedWords.includes(clean)) return 'Word has already been used';
      if (!WORD_CHAIN_SET.has(clean)) return 'Word not found in dictionary';
      return null;
    }

    return 'Invalid move';
  },

  apply(state, player, move, _rng) {
    if (move.type === 'pass_turn') {
      return applyLifeLoss(state, player, 'pass');
    }

    const clean = normalizeWord(move.word);
    const nextWordsPlayed: Record<string, number> = {
      ...state.wordsPlayed,
      [player]: (state.wordsPlayed[player] ?? 0) + 1,
    };
    const nextLetter = clean[clean.length - 1]!;
    const nextTurns = state.turnsPlayed + 1;
    const alive = getAlivePlayers(state.players, state.lives);
    const done = alive.length <= 1 || nextTurns >= state.maxTurns;
    const nextIndex = done
      ? state.currentTurnIndex
      : findNextAliveIndex(state.players, state.lives, state.currentTurnIndex);

    return {
      ...state,
      wordsPlayed: nextWordsPlayed,
      scores: computeScores(state.players, nextWordsPlayed, state.lives),
      currentTurnIndex: nextIndex,
      requiredLetter: nextLetter,
      usedWords: [...state.usedWords, clean],
      history: [...state.history, { player, word: clean, action: 'play' }],
      turnsPlayed: nextTurns,
      lastAction: `${player} played ${clean}. Next letter: ${nextLetter}.`,
      done,
    };
  },

  onTimeout(state, _rng) {
    if (state.done) return state;
    const activePlayer = state.players[state.currentTurnIndex];
    if (!activePlayer) return { ...state, done: true };
    return applyLifeLoss(state, activePlayer, 'timeout');
  },

  view(state, _viewer): WordChainViewState {
    const result = state.done ? buildResult(state) : null;
    return {
      players: state.players,
      lives: state.lives,
      wordsPlayed: state.wordsPlayed,
      scores: state.scores,
      currentPlayerId: state.done ? null : (state.players[state.currentTurnIndex] ?? null),
      requiredLetter: state.requiredLetter,
      seedWord: state.seedWord,
      usedWords: state.usedWords,
      history: state.history,
      turnsPlayed: state.turnsPlayed,
      maxTurns: state.maxTurns,
      lastAction: state.lastAction,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildResult(state);
  },
};
