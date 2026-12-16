import { isFuzzyGuessMatch, type Game, type Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const MIND_MELD_ROUNDS = 3;
export const MIND_MELD_MAX_ATTEMPTS = 4;

export const MIND_MELD_SEED_PAIRS: readonly [string, string][] = [
  ['Ocean', 'Space'],
  ['Coffee', 'Midnight'],
  ['Dragon', 'Snow'],
  ['Guitar', 'Lightning'],
  ['Library', 'Jungle'],
  ['Clock', 'River'],
  ['Desert', 'Iceberg'],
  ['Train', 'Dream'],
  ['Camera', 'Shadow'],
  ['Volcano', 'Velvet'],
  ['Compass', 'Star'],
  ['Castle', 'Thunder'],
  ['Mirror', 'Echo'],
  ['Bicycle', 'Cloud'],
  ['Anchor', 'Feather'],
  ['Lantern', 'Forest'],
  ['Robot', 'Garden'],
  ['Diamond', 'Ash'],
  ['Violin', 'Rain'],
  ['Bridge', 'Fog'],
  ['Rocket', 'Honey'],
  ['Candle', 'Winter'],
  ['Telescope', 'Treasure'],
  ['Mountain', 'Whisper'],
  ['Submarine', 'Neon'],
  ['Passport', 'Orbit'],
  ['Cactus', 'Waterfall'],
  ['Crown', 'Paper'],
  ['Lighthouse', 'Storm'],
  ['Puzzle', 'Galaxy'],
  ['Campfire', 'Ghost'],
  ['Keyboard', 'Symphony'],
  ['Marble', 'Silk'],
  ['Magnet', 'Sunset'],
  ['Tornado', 'Teacup'],
  ['Pyramid', 'Laser'],
  ['Balloon', 'Gravity'],
  ['Avalanche', 'Silence'],
  ['Map', 'Maze'],
  ['Fossil', 'Spark'],
  ['Helmet', 'Moonlight'],
  ['Anchor', 'Breeze'],
  ['Saffron', 'Satin'],
  ['Train', 'Horizon'],
  ['Prism', 'Midnight'],
  ['Anchor', 'Comet'],
  ['Acorn', 'Skyscraper'],
  ['Crystal', 'Ember'],
];

export const MIND_MELD_IDEA_WORDS: readonly string[] = [
  'Starlight',
  'Horizon',
  'Current',
  'Orbit',
  'Pulse',
  'Wave',
  'Spark',
  'Drift',
  'Beacon',
  'Eclipse',
  'Mirage',
  'Prism',
  'Harmony',
  'Anchor',
  'Flight',
  'Journey',
  'Bridge',
  'Glow',
  'Frost',
  'Ember',
  'Ripple',
  'Thunder',
  'Whisper',
  'Canvas',
  'Signal',
  'Voyage',
  'Rhythm',
  'Shadow',
  'Summit',
  'Compass',
  'Chronicle',
  'Tide',
  'Nebula',
  'Loom',
  'Flash',
  'Oasis',
  'Breeze',
  'Timber',
  'Crystal',
  'Crescent',
  'Lantern',
  'Meteor',
  'Vortex',
  'Canyon',
  'Velvet',
  'Aurora',
  'Quartz',
  'Tempest',
];

export interface MindMeldAttemptRecord {
  attempt: number;
  promptA: string;
  promptB: string;
  submissions: Record<string, string>;
  melded: boolean;
  meldWord: string | null;
  matchedPlayers: string[];
}

export interface MindMeldState {
  players: string[];
  scores: Record<string, number>;
  groupScore: number;
  round: number;
  maxRounds: number;
  attempt: number;
  maxAttempts: number;
  phase: 'submitting' | 'reveal' | 'finished';
  promptA: string;
  promptB: string;
  promptDeck: Array<[string, string]>;
  submissions: Record<string, string>;
  history: MindMeldAttemptRecord[];
  matchedPlayers: string[];
  meldWord: string | null;
  roundOutcome: 'meld' | 'no_meld' | null;
  done: boolean;
  lastAction: string;
}

export type MindMeldMove =
  | { type: 'submit_word'; word: string }
  | { type: 'next_round' };

export interface MindMeldViewState {
  players: string[];
  scores: Record<string, number>;
  groupScore: number;
  round: number;
  maxRounds: number;
  attempt: number;
  maxAttempts: number;
  phase: 'submitting' | 'reveal' | 'finished';
  promptA: string;
  promptB: string;
  mySubmission: string | null;
  submittedIds: string[];
  submissions: Record<string, string> | null;
  history: readonly MindMeldAttemptRecord[];
  matchedPlayers: readonly string[];
  meldWord: string | null;
  roundOutcome: 'meld' | 'no_meld' | null;
  done: boolean;
  lastAction: string;
}

function drawSeedPair(
  deck: Array<[string, string]>,
  rng: Rng
): { pair: [string, string]; nextDeck: Array<[string, string]> } {
  const pool = deck.length > 0 ? deck : rng.shuffle(MIND_MELD_SEED_PAIRS);
  return {
    pair: pool[0]!,
    nextDeck: pool.slice(1),
  };
}

function wordsMatch(a: string, b: string): boolean {
  return isFuzzyGuessMatch(a, b) || isFuzzyGuessMatch(b, a);
}

function resolveAttempt(
  state: MindMeldState,
  submissions: Record<string, string>,
  rng: Rng
): MindMeldState {
  const matchedSet = new Set<string>();
  for (let i = 0; i < state.players.length; i++) {
    const p1 = state.players[i]!;
    const w1 = submissions[p1]!;
    for (let j = i + 1; j < state.players.length; j++) {
      const p2 = state.players[j]!;
      const w2 = submissions[p2]!;
      if (wordsMatch(w1, w2)) {
        matchedSet.add(p1);
        matchedSet.add(p2);
      }
    }
  }

  const matchedPlayers = state.players.filter((p) => matchedSet.has(p));

  if (matchedPlayers.length > 0) {
    const meldWord = submissions[matchedPlayers[0]!]!;
    const nextScores = { ...state.scores };
    for (const p of state.players) {
      nextScores[p] = (nextScores[p] ?? 0) + 1;
    }
    for (const p of matchedPlayers) {
      nextScores[p] = (nextScores[p] ?? 0) + 3;
    }
    const nextGroupScore = state.groupScore + 1;
    const record: MindMeldAttemptRecord = {
      attempt: state.attempt,
      promptA: state.promptA,
      promptB: state.promptB,
      submissions,
      melded: true,
      meldWord,
      matchedPlayers,
    };
    return {
      ...state,
      scores: nextScores,
      groupScore: nextGroupScore,
      phase: 'reveal',
      submissions,
      history: [...state.history, record],
      matchedPlayers,
      meldWord,
      roundOutcome: 'meld',
      lastAction: `MIND MELD! Converged on "${meldWord}" (+3 matching, +1 group)`,
    };
  }

  const record: MindMeldAttemptRecord = {
    attempt: state.attempt,
    promptA: state.promptA,
    promptB: state.promptB,
    submissions,
    melded: false,
    meldWord: null,
    matchedPlayers: [],
  };
  const nextHistory = [...state.history, record];

  if (state.attempt >= state.maxAttempts) {
    return {
      ...state,
      phase: 'reveal',
      submissions,
      history: nextHistory,
      matchedPlayers: [],
      meldWord: null,
      roundOutcome: 'no_meld',
      lastAction: `No meld after ${state.maxAttempts} attempts`,
    };
  }

  const pickedOrder =
    state.players.length === 2 ? state.players : rng.shuffle(state.players);
  const nextPromptA = submissions[pickedOrder[0]!]!;
  const nextPromptB = submissions[pickedOrder[1]!]!;

  return {
    ...state,
    attempt: state.attempt + 1,
    phase: 'submitting',
    promptA: nextPromptA,
    promptB: nextPromptB,
    submissions: {},
    history: nextHistory,
    matchedPlayers: [],
    meldWord: null,
    roundOutcome: null,
    lastAction: `Attempt ${state.attempt} revealed — next bridge: "${nextPromptA}" + "${nextPromptB}"`,
  };
}

function advanceFromReveal(state: MindMeldState, rng: Rng): MindMeldState {
  if (state.done) return state;
  if (state.round >= state.maxRounds) {
    return {
      ...state,
      phase: 'finished',
      done: true,
      lastAction: 'Match complete!',
    };
  }

  const { pair, nextDeck } = drawSeedPair(state.promptDeck, rng);
  const nextRound = state.round + 1;
  return {
    ...state,
    round: nextRound,
    attempt: 1,
    phase: 'submitting',
    promptA: pair[0],
    promptB: pair[1],
    promptDeck: nextDeck,
    submissions: {},
    history: [],
    matchedPlayers: [],
    meldWord: null,
    roundOutcome: null,
    lastAction: `Round ${nextRound}: bridge "${pair[0]}" + "${pair[1]}"`,
  };
}

export const mindMeldGame: Game<MindMeldState, MindMeldMove, Record<string, never>> = {
  setup(players, _settings, rng) {
    if (players.length < 2 || players.length > 5) {
      throw new Error(`Mind Meld requires 2 to 5 players, got ${players.length}`);
    }
    const ordered = players.slice();
    const scores = Object.fromEntries(ordered.map((p) => [p, 0]));
    const shuffled = rng.shuffle(MIND_MELD_SEED_PAIRS);
    const { pair, nextDeck } = drawSeedPair(shuffled, rng);

    return {
      players: ordered,
      scores,
      groupScore: 0,
      round: 1,
      maxRounds: MIND_MELD_ROUNDS,
      attempt: 1,
      maxAttempts: MIND_MELD_MAX_ATTEMPTS,
      phase: 'submitting',
      promptA: pair[0],
      promptB: pair[1],
      promptDeck: nextDeck,
      submissions: {},
      history: [],
      matchedPlayers: [],
      meldWord: null,
      roundOutcome: null,
      done: false,
      lastAction: `Round 1: bridge "${pair[0]}" + "${pair[1]}"`,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is finished';
    if (!state.players.includes(player)) return 'Not a seated player';

    switch (move.type) {
      case 'submit_word': {
        if (state.phase !== 'submitting') {
          return 'Words can only be submitted during the submitting phase';
        }
        if (state.submissions[player] !== undefined) {
          return 'You already submitted a word for this attempt';
        }
        const cleaned = typeof move.word === 'string' ? move.word.trim() : '';
        if (!cleaned) return 'Word cannot be empty';
        if (cleaned.length > 48) return 'Word is too long';
        return null;
      }

      case 'next_round': {
        if (state.phase !== 'reveal') return 'Can only advance from reveal phase';
        return null;
      }

      default:
        return 'Unknown move';
    }
  },

  apply(state, player, move, rng) {
    switch (move.type) {
      case 'submit_word': {
        const cleaned = move.word.trim();
        const nextSubmissions = {
          ...state.submissions,
          [player]: cleaned,
        };
        if (Object.keys(nextSubmissions).length < state.players.length) {
          return {
            ...state,
            submissions: nextSubmissions,
            lastAction: `${player} locked in a word`,
          };
        }
        return resolveAttempt(state, nextSubmissions, rng);
      }

      case 'next_round': {
        return advanceFromReveal(state, rng);
      }
    }
  },

  view(state, viewer): MindMeldViewState {
    const revealed = state.phase === 'reveal' || state.phase === 'finished' || state.done;
    const submittedIds = state.players.filter((p) => state.submissions[p] !== undefined);
    const mySubmission = state.submissions[viewer] ?? null;

    return {
      players: state.players,
      scores: state.scores,
      groupScore: state.groupScore,
      round: state.round,
      maxRounds: state.maxRounds,
      attempt: state.attempt,
      maxAttempts: state.maxAttempts,
      phase: state.phase,
      promptA: state.promptA,
      promptB: state.promptB,
      mySubmission,
      submittedIds,
      submissions: revealed ? state.submissions : null,
      history: state.history,
      matchedPlayers: state.matchedPlayers,
      meldWord: state.meldWord,
      roundOutcome: state.roundOutcome,
      done: state.done,
      lastAction: state.lastAction,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores, { rankOrder: 'desc' });
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    if (state.phase === 'reveal') {
      return advanceFromReveal(state, rng);
    }
    const nextSubmissions = { ...state.submissions };
    for (const p of state.players) {
      if (nextSubmissions[p] === undefined) {
        nextSubmissions[p] = rng.pick(MIND_MELD_IDEA_WORDS);
      }
    }
    return resolveAttempt(state, nextSubmissions, rng);
  },
};
