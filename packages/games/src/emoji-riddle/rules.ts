import { isFuzzyGuessMatch, type Game, type Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface EmojiRiddleItem {
  id: string;
  category: string;
  emojis: string;
  answer: string;
  aliases?: readonly string[];
}

export const EMOJI_RIDDLE_ROUNDS = 5;
const MAX_WRONG_GUESSES_LOG = 24;

export const EMOJI_RIDDLES: readonly EmojiRiddleItem[] = [
  // Movies (18)
  { id: 'er-01', category: 'Movies', emojis: '🦁👑', answer: 'The Lion King', aliases: ['Lion King'] },
  { id: 'er-02', category: 'Movies', emojis: '🚢🧊💔', answer: 'Titanic' },
  { id: 'er-03', category: 'Movies', emojis: '🕷️🧑', answer: 'Spider-Man', aliases: ['Spiderman', 'Spider Man'] },
  { id: 'er-04', category: 'Movies', emojis: '❄️👸⛄', answer: 'Frozen' },
  { id: 'er-05', category: 'Movies', emojis: '🔍🐠', answer: 'Finding Nemo' },
  { id: 'er-06', category: 'Movies', emojis: '🧙‍♂️💍🌋', answer: 'The Lord of the Rings', aliases: ['Lord of the Rings', 'LOTR'] },
  { id: 'er-07', category: 'Movies', emojis: '👻🚫', answer: 'Ghostbusters', aliases: ['Ghost Busters'] },
  { id: 'er-08', category: 'Movies', emojis: '🦖🏞️', answer: 'Jurassic Park' },
  { id: 'er-09', category: 'Movies', emojis: '⚡👓🧙', answer: 'Harry Potter' },
  { id: 'er-10', category: 'Movies', emojis: '🎈🏠👴', answer: 'Up' },
  { id: 'er-11', category: 'Movies', emojis: '🤖🌱🚀', answer: 'WALL-E', aliases: ['Walle', 'Wall E'] },
  { id: 'er-12', category: 'Movies', emojis: '🐀👨‍🍳🍲', answer: 'Ratatouille' },
  { id: 'er-13', category: 'Movies', emojis: '👽🚲🌕', answer: 'E.T.', aliases: ['ET', 'E T'] },
  { id: 'er-14', category: 'Movies', emojis: '🦈🌊🏊', answer: 'Jaws' },
  { id: 'er-15', category: 'Movies', emojis: '🦇🧑🌃', answer: 'Batman', aliases: ['The Batman', 'Dark Knight'] },
  { id: 'er-16', category: 'Movies', emojis: '🐼🥋', answer: 'Kung Fu Panda' },
  { id: 'er-17', category: 'Movies', emojis: '👠🎃🕛', answer: 'Cinderella' },
  { id: 'er-18', category: 'Movies', emojis: '🏴‍☠️🦜🗺️', answer: 'Pirates of the Caribbean', aliases: ['Treasure Island'] },

  // Songs (12)
  { id: 'er-19', category: 'Songs', emojis: '☔💜', answer: 'Purple Rain' },
  { id: 'er-20', category: 'Songs', emojis: '👶🦈🎶', answer: 'Baby Shark' },
  { id: 'er-21', category: 'Songs', emojis: '👁️🐯', answer: 'Eye of the Tiger' },
  { id: 'er-22', category: 'Songs', emojis: '💃👑', answer: 'Dancing Queen' },
  { id: 'er-23', category: 'Songs', emojis: '🚀🧑', answer: 'Rocket Man' },
  { id: 'er-24', category: 'Songs', emojis: '🔥💍', answer: 'Ring of Fire' },
  { id: 'er-25', category: 'Songs', emojis: '🟡🚤', answer: 'Yellow Submarine' },
  { id: 'er-26', category: 'Songs', emojis: '💎☀️', answer: 'Diamonds', aliases: ['Shine Bright Like a Diamond'] },
  { id: 'er-27', category: 'Songs', emojis: '🌬️🕯️', answer: 'Candle in the Wind' },
  { id: 'er-28', category: 'Songs', emojis: '❄️👸🎶', answer: 'Let It Go' },
  { id: 'er-29', category: 'Songs', emojis: '🌙🚶', answer: 'Moonwalk', aliases: ['Billie Jean'] },
  { id: 'er-30', category: 'Songs', emojis: '🎉🇺🇸', answer: 'Party in the USA', aliases: ['Party in the U.S.A.'] },

  // Phrases & Idioms (14)
  { id: 'er-31', category: 'Phrases & Idioms', emojis: '🍰🚶', answer: 'Piece of Cake', aliases: ['A Piece of Cake', 'Cakewalk'] },
  { id: 'er-32', category: 'Phrases & Idioms', emojis: '🐱👜', answer: 'Cat Out of the Bag', aliases: ['Let the Cat Out of the Bag'] },
  { id: 'er-33', category: 'Phrases & Idioms', emojis: '🌧️🐱🐶', answer: 'Raining Cats and Dogs' },
  { id: 'er-34', category: 'Phrases & Idioms', emojis: '💔🧊', answer: 'Break the Ice' },
  { id: 'er-35', category: 'Phrases & Idioms', emojis: '🐘🏠', answer: 'Elephant in the Room' },
  { id: 'er-36', category: 'Phrases & Idioms', emojis: '⏰🪰', answer: 'Time Flies' },
  { id: 'er-37', category: 'Phrases & Idioms', emojis: '🐖🪽', answer: 'When Pigs Fly', aliases: ['Pigs Fly'] },
  { id: 'er-38', category: 'Phrases & Idioms', emojis: '🦵🔨', answer: 'Break a Leg' },
  { id: 'er-39', category: 'Phrases & Idioms', emojis: '🍎👁️', answer: 'Apple of My Eye' },
  { id: 'er-40', category: 'Phrases & Idioms', emojis: '🌙🔵', answer: 'Once in a Blue Moon', aliases: ['Blue Moon'] },
  { id: 'er-41', category: 'Phrases & Idioms', emojis: '🔥❄️', answer: 'Hot and Cold', aliases: ['Fire and Ice'] },
  { id: 'er-42', category: 'Phrases & Idioms', emojis: '🤐🤐', answer: 'Lips Are Sealed', aliases: ['Keep It Secret'] },
  { id: 'er-43', category: 'Phrases & Idioms', emojis: '🌙🦉', answer: 'Night Owl' },
  { id: 'er-44', category: 'Phrases & Idioms', emojis: '🐦🌅🐛', answer: 'Early Bird', aliases: ['Early Bird Gets the Worm'] },

  // Food & Drink (10)
  { id: 'er-45', category: 'Food & Drink', emojis: '🔥🐶', answer: 'Hot Dog', aliases: ['Hotdog'] },
  { id: 'er-46', category: 'Food & Drink', emojis: '🍌🍞', answer: 'Banana Bread' },
  { id: 'er-47', category: 'Food & Drink', emojis: '🍍🍕', answer: 'Pineapple Pizza', aliases: ['Hawaiian Pizza'] },
  { id: 'er-48', category: 'Food & Drink', emojis: '🧈🪰', answer: 'Butterfly' },
  { id: 'er-49', category: 'Food & Drink', emojis: '🍦🥪', answer: 'Ice Cream Sandwich' },
  { id: 'er-50', category: 'Food & Drink', emojis: '🍓🍰', answer: 'Strawberry Shortcake', aliases: ['Strawberry Cake'] },
  { id: 'er-51', category: 'Food & Drink', emojis: '🥜🧈🪼', answer: 'Peanut Butter and Jelly', aliases: ['PB&J', 'PBJ'] },
  { id: 'er-52', category: 'Food & Drink', emojis: '🍟🐟', answer: 'Fish and Chips' },
  { id: 'er-53', category: 'Food & Drink', emojis: '☕🍰', answer: 'Coffee Cake' },
  { id: 'er-54', category: 'Food & Drink', emojis: '🧀🍔', answer: 'Cheeseburger', aliases: ['Cheese Burger'] },

  // Places & Everyday Concepts (10)
  { id: 'er-55', category: 'Places & Landmarks', emojis: '🗽🇺🇸', answer: 'Statue of Liberty', aliases: ['New York'] },
  { id: 'er-56', category: 'Places & Landmarks', emojis: '🗼🥐', answer: 'Eiffel Tower', aliases: ['Paris'] },
  { id: 'er-57', category: 'Places & Landmarks', emojis: '🐪🔺', answer: 'Pyramids of Giza', aliases: ['Pyramids', 'Egypt'] },
  { id: 'er-58', category: 'Places & Landmarks', emojis: '🌉🌫️', answer: 'Golden Gate Bridge', aliases: ['San Francisco'] },
  { id: 'er-59', category: 'Places & Landmarks', emojis: '❄️🏠', answer: 'Igloo' },
  { id: 'er-60', category: 'Science & Tech', emojis: '🌞🌻', answer: 'Sunflower' },
  { id: 'er-61', category: 'Science & Tech', emojis: '⭐⚔️', answer: 'Star Wars' },
  { id: 'er-62', category: 'Science & Tech', emojis: '🧠⛈️', answer: 'Brainstorm' },
  { id: 'er-63', category: 'Science & Tech', emojis: '🌈🌉', answer: 'Rainbow Bridge', aliases: ['Rainbow'] },
  { id: 'er-64', category: 'Science & Tech', emojis: '📚🐛', answer: 'Bookworm', aliases: ['Book Worm'] },
];

export type EmojiRiddlePhase = 'guessing' | 'reveal' | 'finished';

export interface EmojiRiddleWrongGuess {
  player: string;
  text: string;
}

export interface EmojiRiddleState {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: EmojiRiddlePhase;
  current: EmojiRiddleItem;
  deck: EmojiRiddleItem[];
  hintRevealed: boolean;
  wrongGuesses: EmojiRiddleWrongGuess[];
  solverId: string | null;
  roundOutcome: 'solved' | 'skipped' | 'timeout' | null;
  lastAction: string;
  done: boolean;
}

export type EmojiRiddleMove =
  | { type: 'guess'; text: string }
  | { type: 'reveal_hint' }
  | { type: 'skip_round' }
  | { type: 'next_round' };

export interface EmojiRiddleViewState {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: EmojiRiddlePhase;
  riddleId: string;
  category: string;
  emojis: string;
  hintRevealed: boolean;
  hintPattern: string | null;
  answer: string | null;
  wrongGuesses: readonly EmojiRiddleWrongGuess[];
  solverId: string | null;
  roundOutcome: 'solved' | 'skipped' | 'timeout' | null;
  lastAction: string;
  done: boolean;
  winnerIds: string[] | null;
}

export function buildHintPattern(answer: string): string {
  const tokens = answer.trim().split(/\s+/);
  const masked = tokens.map((token) => {
    const alnumCount = (token.match(/[a-zA-Z0-9]/g) ?? []).length;
    if (alnumCount <= 1) {
      return token.replace(/[a-zA-Z0-9]/g, '_');
    }
    let seenFirst = false;
    return token.replace(/[a-zA-Z0-9]/g, (ch) => {
      if (!seenFirst) {
        seenFirst = true;
        return ch.toUpperCase();
      }
      return '_';
    });
  });
  const lengths = tokens
    .map((t) => (t.match(/[a-zA-Z0-9]/g) ?? []).length)
    .filter((n) => n > 0);
  return `${masked.join('  ')} (${lengths.join(', ')})`;
}

function isRiddleMatch(guess: string, item: EmojiRiddleItem): boolean {
  const candidates = [item.answer, ...(item.aliases ?? [])];
  return candidates.some((candidate) => isFuzzyGuessMatch(guess, candidate));
}

function advanceRound(state: EmojiRiddleState, rng: Rng): EmojiRiddleState {
  if (state.round >= state.maxRounds) {
    return {
      ...state,
      phase: 'finished',
      done: true,
      lastAction: 'All 5 Emoji Riddles complete!',
    };
  }
  const pool = state.deck.length > 0 ? state.deck : rng.shuffle(EMOJI_RIDDLES);
  const nextItem = pool[0]!;
  const restDeck = pool.slice(1);
  return {
    ...state,
    round: state.round + 1,
    phase: 'guessing',
    current: nextItem,
    deck: restDeck,
    hintRevealed: false,
    wrongGuesses: [],
    solverId: null,
    roundOutcome: null,
    lastAction: `Round ${state.round + 1}: Decode ${nextItem.emojis}`,
  };
}

export const emojiRiddleGame: Game<
  EmojiRiddleState,
  EmojiRiddleMove,
  Record<string, never>
> = {
  setup(players: string[], _settings: Record<string, never>, rng: Rng): EmojiRiddleState {
    if (players.length < 2 || players.length > 5) {
      throw new Error(`Emoji Riddle requires 2–5 players (received ${players.length})`);
    }
    const scores: Record<string, number> = {};
    for (const p of players) {
      scores[p] = 0;
    }
    const shuffled = rng.shuffle(EMOJI_RIDDLES);
    const first = shuffled[0]!;
    const deck = shuffled.slice(1, EMOJI_RIDDLE_ROUNDS);
    return {
      players: [...players],
      scores,
      round: 1,
      maxRounds: EMOJI_RIDDLE_ROUNDS,
      phase: 'guessing',
      current: first,
      deck,
      hintRevealed: false,
      wrongGuesses: [],
      solverId: null,
      roundOutcome: null,
      lastAction: `Round 1: Decode ${first.emojis}`,
      done: false,
    };
  },

  validate(state: EmojiRiddleState, player: string, move: EmojiRiddleMove): string | null {
    if (state.done || state.phase === 'finished') {
      return 'Match has already finished';
    }
    if (!state.players.includes(player)) {
      return 'Unknown player';
    }
    if (!move || typeof move !== 'object' || !('type' in move)) {
      return 'Invalid move';
    }

    switch (move.type) {
      case 'guess': {
        if (state.phase !== 'guessing') {
          return 'Guesses are only allowed during the guessing phase';
        }
        if (typeof move.text !== 'string' || move.text.trim().length === 0) {
          return 'Guess cannot be empty';
        }
        if (move.text.trim().length > 120) {
          return 'Guess is too long';
        }
        return null;
      }

      case 'reveal_hint': {
        if (state.phase !== 'guessing') {
          return 'Hints can only be revealed during the guessing phase';
        }
        if (state.hintRevealed) {
          return 'Hint has already been revealed this round';
        }
        return null;
      }

      case 'skip_round': {
        if (state.phase !== 'guessing') {
          return 'Can only skip during the guessing phase';
        }
        return null;
      }

      case 'next_round': {
        if (state.phase !== 'reveal') {
          return 'Can only advance after the riddle is revealed';
        }
        return null;
      }

      default:
        return 'Unknown move type';
    }
  },

  apply(
    state: EmojiRiddleState,
    player: string,
    move: EmojiRiddleMove,
    rng: Rng
  ): EmojiRiddleState {
    switch (move.type) {
      case 'guess': {
        const clean = move.text.trim();
        if (isRiddleMatch(clean, state.current)) {
          const nextScores = {
            ...state.scores,
            [player]: (state.scores[player] ?? 0) + 3,
          };
          return {
            ...state,
            scores: nextScores,
            phase: 'reveal',
            solverId: player,
            roundOutcome: 'solved',
            lastAction: `${player} solved it! Answer: "${state.current.answer}" (+3 pts)`,
          };
        }
        const nextWrong = [...state.wrongGuesses, { player, text: clean }].slice(
          -MAX_WRONG_GUESSES_LOG
        );
        return {
          ...state,
          wrongGuesses: nextWrong,
          lastAction: `${player} guessed "${clean}" — not quite!`,
        };
      }

      case 'reveal_hint': {
        return {
          ...state,
          hintRevealed: true,
          lastAction: `${player} revealed the letter hint`,
        };
      }

      case 'skip_round': {
        return {
          ...state,
          phase: 'reveal',
          solverId: null,
          roundOutcome: 'skipped',
          lastAction: `${player} skipped the riddle. Answer: "${state.current.answer}"`,
        };
      }

      case 'next_round': {
        return advanceRound(state, rng);
      }
    }
  },

  onTimeout(state: EmojiRiddleState, rng: Rng): EmojiRiddleState {
    if (state.done || state.phase === 'finished') {
      return state;
    }
    if (state.phase === 'guessing') {
      return {
        ...state,
        phase: 'reveal',
        solverId: null,
        roundOutcome: 'timeout',
        lastAction: `Time's up! Answer: "${state.current.answer}"`,
      };
    }
    return advanceRound(state, rng);
  },

  view(state: EmojiRiddleState, _player: string): EmojiRiddleViewState {
    const isRevealed = state.phase === 'reveal' || state.done;
    const res = state.done ? buildScoreResult(state.players, state.scores) : null;
    return {
      players: state.players,
      scores: state.scores,
      round: state.round,
      maxRounds: state.maxRounds,
      phase: state.phase,
      riddleId: state.current.id,
      category: state.current.category,
      emojis: state.current.emojis,
      hintRevealed: state.hintRevealed,
      hintPattern:
        state.hintRevealed || isRevealed ? buildHintPattern(state.current.answer) : null,
      answer: isRevealed ? state.current.answer : null,
      wrongGuesses: state.wrongGuesses,
      solverId: state.solverId,
      roundOutcome: state.roundOutcome,
      lastAction: state.lastAction,
      done: state.done,
      winnerIds: res?.winnerIds ?? null,
    };
  },

  result(state: EmojiRiddleState) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores);
  },
};
