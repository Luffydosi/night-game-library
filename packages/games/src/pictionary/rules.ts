import {
  addStroke,
  clearStrokes,
  createDrawState,
  isFuzzyGuessMatch,
  undoLastStroke,
  type DrawCanvasState,
  type DrawStroke,
  type Game,
  type Rng,
  type StrokePoint,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type PictionaryCategory =
  | 'Person/Place/Animal'
  | 'Object'
  | 'Action'
  | 'Difficult'
  | 'All Play';

export const PICTIONARY_CATEGORIES: readonly PictionaryCategory[] = [
  'Person/Place/Animal',
  'Object',
  'Action',
  'Difficult',
  'All Play',
];

export const PICTIONARY_TARGET_SCORE = 5;

export const PICTIONARY_PROMPTS: Record<PictionaryCategory, readonly string[]> = {
  'Person/Place/Animal': [
    'Eiffel Tower',
    'Penguin',
    'Astronaut',
    'Kangaroo',
    'Pirate',
    'Pyramid',
    'Flamingo',
    'Mermaid',
    'Volcano',
    'Chameleon',
    'Chef',
    'Statue of Liberty',
    'Octopus',
    'Firefighter',
    'Lighthouse',
    'Giraffe',
    'Snowman',
    'Ninja',
    'Desert Island',
    'Hedgehog',
  ],
  Object: [
    'Umbrella',
    'Guitar',
    'Telescope',
    'Backpack',
    'Compass',
    'Sandwich',
    'Roller Skates',
    'Teapot',
    'Hourglass',
    'Broomstick',
    'Anchor',
    'Microscope',
    'Hammock',
    'Traffic Light',
    'Flashlight',
    'Suitcase',
    'Typewriter',
    'Cactus',
    'Windmill',
    'Crown',
  ],
  Action: [
    'Juggling',
    'Surfing',
    'Skateboarding',
    'Gardening',
    'Fishing',
    'Sleepwalking',
    'Skydiving',
    'Painting',
    'Whistling',
    'Archery',
    'Bowling',
    'Sneezing',
    'Tightrope Walking',
    'Snorkeling',
    'Karate',
    'Ice Skating',
    'Rowing',
    'Hula Hooping',
    'Rock Climbing',
    'Applause',
  ],
  Difficult: [
    'Gravity',
    'Déjà Vu',
    'Nostalgia',
    'Brainstorm',
    'Time Travel',
    'Eclipse',
    'Mirage',
    'Photosynthesis',
    'Claustrophobia',
    'Whisper',
    'Echo',
    'Democracy',
    'Subconscious',
    'Constellation',
    'Silence',
    'Daydream',
    'Momentum',
    'Harmony',
    'Infinity',
    'Parallel Universe',
  ],
  'All Play': [
    'Treehouse',
    'Roller Coaster',
    'Hot Air Balloon',
    'Treasure Map',
    'Campfire',
    'Ice Cream Cone',
    'Ferris Wheel',
    'Submarine',
    'Scarecrow',
    'Birthday Cake',
    'Space Shuttle',
    'Sandcastle',
    'Popcorn',
    'Rainbow',
    'Bicycle',
    'Dragon',
    'Castle',
    'Helicopter',
    'Tornado',
    'Waterfall',
  ],
};

export interface PictionaryState {
  players: string[];
  scores: Record<string, number>;
  teamMode: boolean;
  teams: { A: string[]; B: string[] } | null;
  teamScores: { A: number; B: number } | null;
  activeTeam: 'A' | 'B' | null;
  teamDrawerIdx: { A: number; B: number };
  drawerIndex: number;
  drawerId: string;
  round: number;
  maxRounds: number;
  phase: 'drawing' | 'reveal' | 'finished';
  category: PictionaryCategory;
  secretWord: string;
  promptDecks: Record<PictionaryCategory, string[]>;
  canvas: DrawCanvasState;
  wrongGuesses: Array<{ player: string; text: string }>;
  correctGuesser: string | null;
  roundOutcome: 'guessed' | 'passed' | 'timeout' | null;
  done: boolean;
  lastAction: string;
}

export type PictionaryMove =
  | { type: 'add_stroke'; color: string; width: number; points: StrokePoint[] }
  | { type: 'undo_stroke' }
  | { type: 'clear_canvas' }
  | { type: 'guess'; text: string }
  | { type: 'pass_round' }
  | { type: 'next_round' };

export interface PictionaryViewState {
  players: string[];
  scores: Record<string, number>;
  teamMode: boolean;
  teams: { A: string[]; B: string[] } | null;
  teamScores: { A: number; B: number } | null;
  activeTeam: 'A' | 'B' | null;
  round: number;
  maxRounds: number;
  targetScore: number;
  phase: 'drawing' | 'reveal' | 'finished';
  category: PictionaryCategory;
  drawerId: string;
  secretWord: string | null;
  wordLength: number;
  strokes: readonly DrawStroke[];
  wrongGuesses: readonly { player: string; text: string }[];
  correctGuesser: string | null;
  roundOutcome: 'guessed' | 'passed' | 'timeout' | null;
  canGuess: boolean;
  done: boolean;
  lastAction: string;
}

function getPlayerTeam(state: PictionaryState, player: string): 'A' | 'B' | null {
  if (!state.teamMode || !state.teams) return null;
  if (state.teams.A.includes(player)) return 'A';
  if (state.teams.B.includes(player)) return 'B';
  return null;
}

export function canPlayerGuess(state: PictionaryState, player: string): boolean {
  if (state.done || state.phase !== 'drawing') return false;
  if (!state.players.includes(player) || player === state.drawerId) return false;
  if (state.teamMode && state.teams && state.activeTeam && state.category !== 'All Play') {
    return state.teams[state.activeTeam].includes(player);
  }
  return true;
}

function drawPromptForCategory(
  decks: Record<PictionaryCategory, string[]>,
  category: PictionaryCategory,
  rng: Rng,
  avoidWord?: string
): { word: string; nextDecks: Record<PictionaryCategory, string[]> } {
  let pool = decks[category];
  if (pool.length === 0) {
    pool = rng.shuffle(PICTIONARY_PROMPTS[category]);
  }
  let word = pool[0]!;
  let rest = pool.slice(1);
  if (avoidWord && word === avoidWord && rest.length > 0) {
    word = rest[0]!;
    rest = [...rest.slice(1), avoidWord];
  }
  return {
    word,
    nextDecks: {
      ...decks,
      [category]: rest,
    },
  };
}

function hasReachedTarget(state: PictionaryState): boolean {
  if (state.teamMode && state.teamScores) {
    return (
      state.teamScores.A >= PICTIONARY_TARGET_SCORE ||
      state.teamScores.B >= PICTIONARY_TARGET_SCORE
    );
  }
  return Object.values(state.scores).some((s) => s >= PICTIONARY_TARGET_SCORE);
}

function advanceFromReveal(state: PictionaryState, rng: Rng): PictionaryState {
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
  const nextCategory = PICTIONARY_CATEGORIES[(nextRound - 1) % PICTIONARY_CATEGORIES.length]!;
  const { word, nextDecks } = drawPromptForCategory(
    state.promptDecks,
    nextCategory,
    rng,
    state.secretWord
  );

  let nextActiveTeam = state.activeTeam;
  let nextTeamDrawerIdx = state.teamDrawerIdx;
  let nextDrawerIndex = state.drawerIndex;
  let nextDrawerId = state.drawerId;

  if (state.teamMode && state.teams && state.activeTeam) {
    nextActiveTeam = state.activeTeam === 'A' ? 'B' : 'A';
    const teamPlayers = state.teams[nextActiveTeam];
    const idx = state.teamDrawerIdx[nextActiveTeam] % teamPlayers.length;
    nextDrawerId = teamPlayers[idx]!;
    nextTeamDrawerIdx = {
      ...state.teamDrawerIdx,
      [nextActiveTeam]: idx + 1,
    };
  } else {
    nextDrawerIndex = (state.drawerIndex + 1) % state.players.length;
    nextDrawerId = state.players[nextDrawerIndex]!;
  }

  return {
    ...state,
    activeTeam: nextActiveTeam,
    teamDrawerIdx: nextTeamDrawerIdx,
    drawerIndex: nextDrawerIndex,
    drawerId: nextDrawerId,
    round: nextRound,
    phase: 'drawing',
    category: nextCategory,
    secretWord: word,
    promptDecks: nextDecks,
    canvas: createDrawState(),
    wrongGuesses: [],
    correctGuesser: null,
    roundOutcome: null,
    lastAction: `Round ${nextRound}: ${nextDrawerId} is drawing (${nextCategory})`,
  };
}

export const pictionaryGame: Game<PictionaryState, PictionaryMove, Record<string, never>> = {
  setup(players, _settings, rng) {
    if (players.length < 2 || players.length > 5) {
      throw new Error(`Pictionary requires 2 to 5 players, got ${players.length}`);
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

    const initialDecks: Record<PictionaryCategory, string[]> = {
      'Person/Place/Animal': rng.shuffle(PICTIONARY_PROMPTS['Person/Place/Animal']),
      Object: rng.shuffle(PICTIONARY_PROMPTS.Object),
      Action: rng.shuffle(PICTIONARY_PROMPTS.Action),
      Difficult: rng.shuffle(PICTIONARY_PROMPTS.Difficult),
      'All Play': rng.shuffle(PICTIONARY_PROMPTS['All Play']),
    };

    const category = PICTIONARY_CATEGORIES[0]!;
    const { word, nextDecks } = drawPromptForCategory(initialDecks, category, rng);

    const activeTeam = teamMode ? 'A' : null;
    const drawerId = teamMode && teams ? teams.A[0]! : ordered[0]!;
    const maxRounds = Math.max(10, ordered.length * 3);

    return {
      players: ordered,
      scores,
      teamMode,
      teams,
      teamScores,
      activeTeam,
      teamDrawerIdx: { A: teamMode ? 1 : 0, B: 0 },
      drawerIndex: 0,
      drawerId,
      round: 1,
      maxRounds,
      phase: 'drawing',
      category,
      secretWord: word,
      promptDecks: nextDecks,
      canvas: createDrawState(),
      wrongGuesses: [],
      correctGuesser: null,
      roundOutcome: null,
      done: false,
      lastAction: `Round 1: ${drawerId} is drawing (${category})`,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is finished';
    if (!state.players.includes(player)) return 'Not a seated player';

    switch (move.type) {
      case 'add_stroke': {
        if (state.phase !== 'drawing') return 'Strokes can only be added during drawing phase';
        if (player !== state.drawerId) return 'Only the current drawer can draw';
        if (typeof move.color !== 'string' || move.color.trim().length === 0) {
          return 'Stroke color is required';
        }
        if (
          typeof move.width !== 'number' ||
          !Number.isFinite(move.width) ||
          move.width <= 0 ||
          move.width > 24
        ) {
          return 'Stroke width must be between 1 and 24';
        }
        if (!Array.isArray(move.points) || move.points.length === 0 || move.points.length > 500) {
          return 'Stroke must contain 1 to 500 points';
        }
        for (const pt of move.points) {
          if (
            !pt ||
            typeof pt.x !== 'number' ||
            typeof pt.y !== 'number' ||
            !Number.isFinite(pt.x) ||
            !Number.isFinite(pt.y)
          ) {
            return 'Stroke coordinates must be finite numbers';
          }
        }
        return null;
      }

      case 'undo_stroke': {
        if (state.phase !== 'drawing') return 'Undo is only allowed during drawing phase';
        if (player !== state.drawerId) return 'Only the current drawer can undo strokes';
        if (state.canvas.strokes.length === 0) return 'No strokes to undo';
        return null;
      }

      case 'clear_canvas': {
        if (state.phase !== 'drawing') return 'Clear is only allowed during drawing phase';
        if (player !== state.drawerId) return 'Only the current drawer can clear the canvas';
        if (state.canvas.strokes.length === 0) return 'Canvas is already clear';
        return null;
      }

      case 'pass_round': {
        if (state.phase !== 'drawing') return 'Can only skip during drawing phase';
        if (player !== state.drawerId) return 'Only the current drawer can skip the round';
        return null;
      }

      case 'guess': {
        if (state.phase !== 'drawing') return 'Guesses are only allowed during drawing phase';
        if (player === state.drawerId) return 'The drawer cannot guess their own word';
        if (!canPlayerGuess(state, player)) return 'Only the active team may guess this round';
        const cleaned = typeof move.text === 'string' ? move.text.trim() : '';
        if (!cleaned) return 'Guess cannot be empty';
        if (cleaned.length > 64) return 'Guess is too long';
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
      case 'add_stroke': {
        const nextCanvas = addStroke(state.canvas, {
          playerId: player,
          color: move.color.trim(),
          width: move.width,
          points: move.points,
        });
        return {
          ...state,
          canvas: nextCanvas,
        };
      }

      case 'undo_stroke': {
        return {
          ...state,
          canvas: undoLastStroke(state.canvas, player),
        };
      }

      case 'clear_canvas': {
        return {
          ...state,
          canvas: clearStrokes(state.canvas),
        };
      }

      case 'pass_round': {
        return {
          ...state,
          phase: 'reveal',
          roundOutcome: 'passed',
          correctGuesser: null,
          lastAction: `${player} skipped — the word was "${state.secretWord}"`,
        };
      }

      case 'guess': {
        const cleaned = move.text.trim();
        if (isFuzzyGuessMatch(cleaned, state.secretWord)) {
          const nextScores = { ...state.scores };
          let nextTeamScores = state.teamScores ? { ...state.teamScores } : null;

          if (state.teamMode && state.teams && nextTeamScores) {
            const guessingTeam = getPlayerTeam(state, player) ?? state.activeTeam ?? 'A';
            nextTeamScores[guessingTeam] = nextTeamScores[guessingTeam] + 1;
            for (const member of state.teams[guessingTeam]) {
              nextScores[member] = (nextScores[member] ?? 0) + 1;
            }
            if (
              state.category === 'All Play' &&
              getPlayerTeam(state, state.drawerId) !== guessingTeam
            ) {
              nextScores[state.drawerId] = (nextScores[state.drawerId] ?? 0) + 1;
            }
          } else {
            nextScores[player] = (nextScores[player] ?? 0) + 2;
            nextScores[state.drawerId] = (nextScores[state.drawerId] ?? 0) + 1;
          }

          return {
            ...state,
            scores: nextScores,
            teamScores: nextTeamScores,
            phase: 'reveal',
            correctGuesser: player,
            roundOutcome: 'guessed',
            lastAction: `${player} guessed "${state.secretWord}"!`,
          };
        }

        return {
          ...state,
          wrongGuesses: [...state.wrongGuesses, { player, text: cleaned }],
          lastAction: `${player} guessed "${cleaned}"`,
        };
      }

      case 'next_round': {
        return advanceFromReveal(state, rng);
      }
    }
  },

  view(state, viewer): PictionaryViewState {
    const isDrawer = viewer === state.drawerId;
    const revealed = state.phase === 'reveal' || state.phase === 'finished' || state.done;
    const showSecret = isDrawer || revealed;

    return {
      players: state.players,
      scores: state.scores,
      teamMode: state.teamMode,
      teams: state.teams,
      teamScores: state.teamScores,
      activeTeam: state.activeTeam,
      round: state.round,
      maxRounds: state.maxRounds,
      targetScore: PICTIONARY_TARGET_SCORE,
      phase: state.phase,
      category: state.category,
      drawerId: state.drawerId,
      secretWord: showSecret ? state.secretWord : null,
      wordLength: state.secretWord.length,
      strokes: state.canvas.strokes,
      wrongGuesses: state.wrongGuesses,
      correctGuesser: state.correctGuesser,
      roundOutcome: state.roundOutcome,
      canGuess: canPlayerGuess(state, viewer),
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
          ? state.teams.A
          : b > a
            ? state.teams.B
            : [...state.teams.A, ...state.teams.B];
      return buildScoreResult(state.players, state.scores, {
        rankOrder: 'desc',
        winnerIds,
      });
    }
    return buildScoreResult(state.players, state.scores, { rankOrder: 'desc' });
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    if (state.phase === 'drawing') {
      return {
        ...state,
        phase: 'reveal',
        roundOutcome: 'timeout',
        correctGuesser: null,
        lastAction: `Time's up! The word was "${state.secretWord}"`,
      };
    }
    return advanceFromReveal(state, rng);
  },
};
