import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const ARCHITECT_SHAPES = ['circle', 'square', 'triangle', 'diamond', 'star'] as const;
export type ArchitectShape = (typeof ARCHITECT_SHAPES)[number];

export const ARCHITECT_COLORS = ['red', 'blue', 'gold', 'green', 'purple'] as const;
export type ArchitectColor = (typeof ARCHITECT_COLORS)[number];

export type ArchitectLevel = 'easy' | 'normal' | 'hard';

export interface BlueprintCell {
  shape: ArchitectShape;
  color: ArchitectColor;
}

export type CellDiffStatus = 'match' | 'wrong' | 'extra' | 'missing' | 'empty';

export interface ArchitectLevelConfig {
  level: ArchitectLevel;
  gridSize: number;
  shapeCount: number;
  timeLimitSeconds: number;
}

export const ARCHITECT_LEVELS: Record<ArchitectLevel, ArchitectLevelConfig> = {
  easy: { level: 'easy', gridSize: 4, shapeCount: 5, timeLimitSeconds: 180 },
  normal: { level: 'normal', gridSize: 5, shapeCount: 8, timeLimitSeconds: 150 },
  hard: { level: 'hard', gridSize: 6, shapeCount: 12, timeLimitSeconds: 120 },
};

export interface BlindArchitectRoundResult {
  round: number;
  describerId: string;
  score: number;
  maxScore: number;
  won: boolean;
  correct: number;
  mistakes: number;
}

export interface BlindArchitectState {
  players: string[];
  level: ArchitectLevel;
  gridSize: number;
  shapeCount: number;
  round: number;
  maxRounds: number;
  describerIndex: number;
  phase: 'building' | 'reveal' | 'finished';
  targetGrid: (BlueprintCell | null)[][];
  builtGrid: (BlueprintCell | null)[][];
  roundScore: number;
  maxRoundScore: number;
  roundWon: boolean;
  totalScore: number;
  maxTotalScore: number;
  roundHistory: BlindArchitectRoundResult[];
  scores: Record<string, number>;
  done: boolean;
  lastAction: string;
}

export type BlindArchitectMove =
  | { type: 'set_cell'; row: number; col: number; shape: ArchitectShape; color: ArchitectColor }
  | { type: 'clear_cell'; row: number; col: number }
  | { type: 'finish_round' }
  | { type: 'next_round' };

export interface BlindArchitectViewData {
  players: string[];
  level: ArchitectLevel;
  gridSize: number;
  shapeCount: number;
  round: number;
  maxRounds: number;
  describerId: string;
  role: 'describer' | 'builder' | 'spectator';
  phase: 'building' | 'reveal' | 'finished';
  targetGrid: (BlueprintCell | null)[][] | null;
  builtGrid: (BlueprintCell | null)[][] | null;
  diffGrid: CellDiffStatus[][] | null;
  roundScore: number | null;
  maxRoundScore: number;
  roundWinThreshold: number;
  roundWon: boolean | null;
  totalScore: number;
  maxTotalScore: number;
  roundHistory: BlindArchitectRoundResult[];
  scores: Record<string, number>;
  done: boolean;
  coopWin: boolean | null;
  lastAction: string;
}

function resolveLevel(settings: unknown): ArchitectLevel {
  const raw = (settings as { level?: unknown } | null | undefined)?.level;
  if (raw === 'normal' || raw === 'medium') return 'normal';
  if (raw === 'hard') return 'hard';
  return 'easy';
}

function createEmptyGrid(size: number): (BlueprintCell | null)[][] {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => null));
}

function cloneGrid(grid: (BlueprintCell | null)[][]): (BlueprintCell | null)[][] {
  return grid.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function generateTargetGrid(size: number, shapeCount: number, rng: Rng): (BlueprintCell | null)[][] {
  const grid = createEmptyGrid(size);
  const coords: Array<[number, number]> = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      coords.push([r, c]);
    }
  }
  const pickedCoords = rng.shuffle(coords).slice(0, Math.min(shapeCount, coords.length));
  for (const [r, c] of pickedCoords) {
    grid[r]![c] = {
      shape: rng.pick(ARCHITECT_SHAPES),
      color: rng.pick(ARCHITECT_COLORS),
    };
  }
  return grid;
}

function countTargetCells(grid: (BlueprintCell | null)[][]): number {
  let count = 0;
  for (const row of grid) {
    for (const cell of row) {
      if (cell !== null) count++;
    }
  }
  return count;
}

function computeDiffGrid(
  targetGrid: (BlueprintCell | null)[][],
  builtGrid: (BlueprintCell | null)[][],
): CellDiffStatus[][] {
  return targetGrid.map((row, r) =>
    row.map((target, c) => {
      const built = builtGrid[r]?.[c] ?? null;
      if (target !== null && built !== null) {
        return target.shape === built.shape && target.color === built.color ? 'match' : 'wrong';
      }
      if (target === null && built !== null) return 'extra';
      if (target !== null && built === null) return 'missing';
      return 'empty';
    }),
  );
}

function evaluateRound(
  targetGrid: (BlueprintCell | null)[][],
  builtGrid: (BlueprintCell | null)[][],
): { score: number; maxScore: number; won: boolean; correct: number; mistakes: number } {
  const diff = computeDiffGrid(targetGrid, builtGrid);
  let correct = 0;
  let mistakes = 0;
  let maxScore = 0;

  for (let r = 0; r < diff.length; r++) {
    for (let c = 0; c < diff[r]!.length; c++) {
      const status = diff[r]![c]!;
      if (targetGrid[r]![c] !== null) maxScore++;
      if (status === 'match') correct++;
      else if (status === 'wrong' || status === 'extra') mistakes++;
    }
  }

  const score = Math.max(0, correct - mistakes);
  const threshold = Math.ceil(0.8 * maxScore);
  const won = maxScore > 0 ? score >= threshold : true;
  return { score, maxScore, won, correct, mistakes };
}

function resolveBuildingRound(state: BlindArchitectState): BlindArchitectState {
  const describerId = state.players[state.describerIndex]!;
  const evalResult = evaluateRound(state.targetGrid, state.builtGrid);
  const nextTotalScore = state.totalScore + evalResult.score;
  const nextMaxTotalScore = state.maxTotalScore + evalResult.maxScore;
  const roundEntry: BlindArchitectRoundResult = {
    round: state.round,
    describerId,
    score: evalResult.score,
    maxScore: evalResult.maxScore,
    won: evalResult.won,
    correct: evalResult.correct,
    mistakes: evalResult.mistakes,
  };
  const nextScores = Object.fromEntries(state.players.map((p) => [p, nextTotalScore]));

  return {
    ...state,
    phase: 'reveal',
    roundScore: evalResult.score,
    maxRoundScore: evalResult.maxScore,
    roundWon: evalResult.won,
    totalScore: nextTotalScore,
    maxTotalScore: nextMaxTotalScore,
    roundHistory: [...state.roundHistory, roundEntry],
    scores: nextScores,
    lastAction: `Round ${state.round} scored ${evalResult.score}/${evalResult.maxScore}`,
  };
}

function advanceFromReveal(state: BlindArchitectState, rng: Rng): BlindArchitectState {
  if (state.round >= state.maxRounds) {
    return {
      ...state,
      phase: 'finished',
      done: true,
      lastAction: `Final score ${state.totalScore}/${state.maxTotalScore}`,
    };
  }

  const nextRound = state.round + 1;
  const nextDescriberIndex = (state.describerIndex + 1) % state.players.length;
  const nextTarget = generateTargetGrid(state.gridSize, state.shapeCount, rng);
  const maxRoundScore = countTargetCells(nextTarget);

  return {
    ...state,
    round: nextRound,
    describerIndex: nextDescriberIndex,
    phase: 'building',
    targetGrid: nextTarget,
    builtGrid: createEmptyGrid(state.gridSize),
    roundScore: 0,
    maxRoundScore,
    roundWon: false,
    lastAction: `Round ${nextRound} started`,
  };
}

function isInBounds(gridSize: number, row: number, col: number): boolean {
  return (
    Number.isInteger(row) &&
    Number.isInteger(col) &&
    row >= 0 &&
    row < gridSize &&
    col >= 0 &&
    col < gridSize
  );
}

function computeCoopWin(state: BlindArchitectState): boolean {
  if (state.maxTotalScore <= 0) return state.roundHistory.every((r) => r.won);
  return state.totalScore >= Math.ceil(0.8 * state.maxTotalScore);
}

export const blindArchitectGame: Game<BlindArchitectState, BlindArchitectMove, Record<string, never>> = {
  setup(players, settings, rng) {
    const level = resolveLevel(settings);
    const config = ARCHITECT_LEVELS[level];
    const targetGrid = generateTargetGrid(config.gridSize, config.shapeCount, rng);
    const maxRoundScore = countTargetCells(targetGrid);

    return {
      players: players.slice(),
      level,
      gridSize: config.gridSize,
      shapeCount: config.shapeCount,
      round: 1,
      maxRounds: players.length,
      describerIndex: 0,
      phase: 'building',
      targetGrid,
      builtGrid: createEmptyGrid(config.gridSize),
      roundScore: 0,
      maxRoundScore,
      roundWon: false,
      totalScore: 0,
      maxTotalScore: 0,
      roundHistory: [],
      scores: Object.fromEntries(players.map((p) => [p, 0])),
      done: false,
      lastAction: 'Round 1 started',
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (!state.players.includes(player)) return 'Not a seated player';

    const describerId = state.players[state.describerIndex];

    if (state.phase === 'building') {
      if (move.type === 'finish_round') return null;

      if (move.type === 'set_cell') {
        if (player === describerId) return 'Describer cannot place pieces';
        if (!isInBounds(state.gridSize, move.row, move.col)) return 'Cell out of bounds';
        if (!ARCHITECT_SHAPES.includes(move.shape)) return 'Invalid shape';
        if (!ARCHITECT_COLORS.includes(move.color)) return 'Invalid color';
        return null;
      }

      if (move.type === 'clear_cell') {
        if (player === describerId) return 'Describer cannot clear pieces';
        if (!isInBounds(state.gridSize, move.row, move.col)) return 'Cell out of bounds';
        if (state.builtGrid[move.row]?.[move.col] === null) return 'Cell is already empty';
        return null;
      }

      return 'Invalid move during building phase';
    }

    if (state.phase === 'reveal') {
      return move.type === 'next_round' ? null : 'Advance to next round';
    }

    return 'Invalid phase';
  },

  apply(state, _player, move, rng) {
    if (move.type === 'set_cell') {
      const nextBuilt = cloneGrid(state.builtGrid);
      nextBuilt[move.row]![move.col] = { shape: move.shape, color: move.color };
      return {
        ...state,
        builtGrid: nextBuilt,
      };
    }

    if (move.type === 'clear_cell') {
      const nextBuilt = cloneGrid(state.builtGrid);
      nextBuilt[move.row]![move.col] = null;
      return {
        ...state,
        builtGrid: nextBuilt,
      };
    }

    if (move.type === 'finish_round') {
      return resolveBuildingRound(state);
    }

    return advanceFromReveal(state, rng);
  },

  view(state, viewer): BlindArchitectViewData {
    const describerId = state.players[state.describerIndex] ?? '';
    const isDescriber = viewer === describerId;
    const isBuilder = state.players.includes(viewer) && !isDescriber;
    const role: 'describer' | 'builder' | 'spectator' = isDescriber
      ? 'describer'
      : isBuilder
        ? 'builder'
        : 'spectator';

    const revealed = state.phase === 'reveal' || state.done;

    return {
      players: state.players,
      level: state.level,
      gridSize: state.gridSize,
      shapeCount: state.shapeCount,
      round: state.round,
      maxRounds: state.maxRounds,
      describerId,
      role,
      phase: state.phase,
      targetGrid: revealed || isDescriber ? cloneGrid(state.targetGrid) : null,
      builtGrid: revealed || isBuilder ? cloneGrid(state.builtGrid) : null,
      diffGrid: revealed ? computeDiffGrid(state.targetGrid, state.builtGrid) : null,
      roundScore: revealed ? state.roundScore : null,
      maxRoundScore: state.maxRoundScore,
      roundWinThreshold: Math.ceil(0.8 * state.maxRoundScore),
      roundWon: revealed ? state.roundWon : null,
      totalScore: state.totalScore,
      maxTotalScore: state.maxTotalScore,
      roundHistory: state.roundHistory,
      scores: state.scores,
      done: state.done,
      coopWin: state.done ? computeCoopWin(state) : null,
      lastAction: state.lastAction,
    };
  },

  result(state) {
    if (!state.done) return null;
    const coopWin = computeCoopWin(state);
    return {
      ...buildScoreResult(state.players, state.scores, {
        winnerIds: coopWin ? state.players.slice() : [],
      }),
      coopWin,
    };
  },

  onTimeout(state, rng) {
    if (state.done || state.phase === 'finished') return state;
    if (state.phase === 'building') {
      return resolveBuildingRound(state);
    }
    if (state.phase === 'reveal') {
      return advanceFromReveal(state, rng);
    }
    return state;
  },
};
