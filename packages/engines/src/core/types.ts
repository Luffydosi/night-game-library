export interface Rng {
  /** Uniform float in [0, 1). */
  next(): number;
  /** Uniform integer in [0, maxExclusive). */
  int(maxExclusive: number): number;
  /** Uniformly pick one element from a non-empty list. */
  pick<T>(items: readonly T[]): T;
  /** Return a new array shuffled via Fisher-Yates (non-mutating). */
  shuffle<T>(items: readonly T[]): T[];
}

export interface GameResult {
  scores: Record<string, number>;
  rankOrder?: 'desc' | 'asc';
  placements?: string[][];
  coopWin?: boolean;
  nonCompetitive?: boolean;
  winnerIds?: string[];
}

export interface Game<State, Move, Settings> {
  setup(players: string[], s: Settings, rng: Rng): State;
  validate(state: State, player: string, move: Move): string | null;
  apply(state: State, player: string, move: Move, rng: Rng): State;
  view(state: State, player: string): unknown;
  result(state: State): GameResult | null;
  onTimeout?(state: State, rng: Rng): State;
  tick?(state: State, dtMs: number, rng: Rng): State;
}

export type EngineId =
  | 'turn'
  | 'cards'
  | 'prompts'
  | 'secret'
  | 'draw'
  | 'word'
  | 'physics'
  | 'live';

export type AdaptationMode = 'native' | 'winner-stays' | 'official-expansion';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export type GameStatus = 'ready' | 'beta' | 'todo';

export interface GameMetadata {
  slug: string;
  name: string;
  section: string;
  engine: EngineId;
  minPlayers: number;
  maxPlayers: number;
  adaptationMode: AdaptationMode;
  winnerStaysCap?: number;
  isOriginalStar?: boolean;
  isInventedVariant?: boolean;
  status: GameStatus;
  reason?: string;
}
