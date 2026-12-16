import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const NPAT_LETTERS: readonly string[] = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K',
  'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'U', 'V', 'W',
];

export const NPAT_CATEGORIES = ['name', 'place', 'animal', 'thing'] as const;
export type NpatCategory = (typeof NPAT_CATEGORIES)[number];

export interface NpatEntries {
  name: string;
  place: string;
  animal: string;
  thing: string;
}

export interface NpatEntryResult {
  raw: string;
  valid: boolean;
  points: 0 | 5 | 10;
  status: 'empty' | 'invalid' | 'duplicate' | 'unique';
}

export type NpatPlayerBreakdown = Record<NpatCategory, NpatEntryResult> & {
  roundTotal: number;
};

export type NpatRoundBreakdown = Record<string, NpatPlayerBreakdown>;

export interface NpatState {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'answering' | 'reveal' | 'finished';
  letter: string;
  usedLetters: string[];
  entries: Record<string, NpatEntries>;
  roundBreakdown: NpatRoundBreakdown | null;
  done: boolean;
}

export type NpatMove =
  | {
      type: 'submit_entries';
      name: string;
      place: string;
      animal: string;
      thing: string;
    }
  | { type: 'next_round' };

export interface NpatViewState {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'answering' | 'reveal' | 'finished';
  letter: string;
  usedLetters: string[];
  entries: Record<string, NpatEntries>;
  submittedPlayers: string[];
  ownSubmitted: boolean;
  roundBreakdown: NpatRoundBreakdown | null;
  done: boolean;
  winnerIds: string[] | null;
}

function normalizeEntry(raw: string): string {
  return raw.trim();
}

function normalizeForCompare(trimmed: string): string {
  return trimmed.toLowerCase().replace(/\s+/g, ' ');
}

function isValidEntry(trimmed: string, letter: string): boolean {
  if (trimmed.length === 0) return false;
  return trimmed[0]!.toUpperCase() === letter.toUpperCase();
}

function drawDistinctLetter(usedLetters: readonly string[], rng: Rng): string {
  const used = new Set(usedLetters);
  const available = NPAT_LETTERS.filter((ch) => !used.has(ch));
  const pool = available.length > 0 ? available : NPAT_LETTERS;
  return rng.pick(pool);
}

function scoreRound(state: NpatState): NpatState {
  const nextScores: Record<string, number> = { ...state.scores };
  const breakdown: NpatRoundBreakdown = {};

  for (const p of state.players) {
    breakdown[p] = {
      name: { raw: '', valid: false, points: 0, status: 'empty' },
      place: { raw: '', valid: false, points: 0, status: 'empty' },
      animal: { raw: '', valid: false, points: 0, status: 'empty' },
      thing: { raw: '', valid: false, points: 0, status: 'empty' },
      roundTotal: 0,
    };
  }

  for (const cat of NPAT_CATEGORIES) {
    const counts = new Map<string, number>();
    const prepared = new Map<string, { trimmed: string; norm: string; valid: boolean }>();

    for (const p of state.players) {
      const raw = state.entries[p]?.[cat] ?? '';
      const trimmed = normalizeEntry(raw);
      const valid = isValidEntry(trimmed, state.letter);
      const norm = normalizeForCompare(trimmed);
      prepared.set(p, { trimmed, norm, valid });
      if (valid) {
        counts.set(norm, (counts.get(norm) ?? 0) + 1);
      }
    }

    for (const p of state.players) {
      const item = prepared.get(p)!;
      let points: 0 | 5 | 10 = 0;
      let status: NpatEntryResult['status'] = 'empty';
      if (item.trimmed.length === 0) {
        status = 'empty';
        points = 0;
      } else if (!item.valid) {
        status = 'invalid';
        points = 0;
      } else if ((counts.get(item.norm) ?? 0) > 1) {
        status = 'duplicate';
        points = 5;
      } else {
        status = 'unique';
        points = 10;
      }

      breakdown[p]![cat] = {
        raw: item.trimmed,
        valid: item.valid,
        points,
        status,
      };
      breakdown[p]!.roundTotal += points;
      nextScores[p] = (nextScores[p] ?? 0) + points;
    }
  }

  return {
    ...state,
    scores: nextScores,
    phase: 'reveal',
    roundBreakdown: breakdown,
  };
}

function advanceRound(state: NpatState, rng: Rng): NpatState {
  if (state.round >= state.maxRounds) {
    return {
      ...state,
      phase: 'finished',
      done: true,
    };
  }
  const nextLetter = drawDistinctLetter(state.usedLetters, rng);
  return {
    ...state,
    round: state.round + 1,
    phase: 'answering',
    letter: nextLetter,
    usedLetters: [...state.usedLetters, nextLetter],
    entries: {},
    roundBreakdown: null,
  };
}

export const namePlaceAnimalThingGame: Game<NpatState, NpatMove, Record<string, never>> = {
  setup(players, _s, rng) {
    if (players.length < 2 || players.length > 5) {
      throw new RangeError(`Name Place Animal Thing requires 2-5 players, got ${players.length}`);
    }
    const maxRounds = Math.max(3, players.length);
    const firstLetter = drawDistinctLetter([], rng);
    return {
      players: players.slice(),
      scores: Object.fromEntries(players.map((p) => [p, 0])),
      round: 1,
      maxRounds,
      phase: 'answering',
      letter: firstLetter,
      usedLetters: [firstLetter],
      entries: {},
      roundBreakdown: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (!state.players.includes(player)) return 'Not a seated player';

    if (state.phase === 'answering') {
      if (move.type !== 'submit_entries') return 'Submit your entries for this round';
      if (player in state.entries) return 'Already submitted entries';
      if (
        typeof move.name !== 'string' ||
        typeof move.place !== 'string' ||
        typeof move.animal !== 'string' ||
        typeof move.thing !== 'string'
      ) {
        return 'All four category entries must be strings';
      }
      return null;
    }

    if (state.phase === 'reveal') {
      return move.type === 'next_round' ? null : 'Advance to next round';
    }

    return 'Invalid phase';
  },

  apply(state, player, move, rng) {
    if (move.type === 'submit_entries') {
      const sanitized: NpatEntries = {
        name: normalizeEntry(move.name).slice(0, 60),
        place: normalizeEntry(move.place).slice(0, 60),
        animal: normalizeEntry(move.animal).slice(0, 60),
        thing: normalizeEntry(move.thing).slice(0, 60),
      };
      const entries = { ...state.entries, [player]: sanitized };
      const allSubmitted = state.players.every((p) => p in entries);
      const nextState: NpatState = { ...state, entries };
      return allSubmitted ? scoreRound(nextState) : nextState;
    }

    return advanceRound(state, rng);
  },

  onTimeout(state, rng) {
    if (state.done || state.phase === 'finished') return state;
    if (state.phase === 'answering') {
      const filled: Record<string, NpatEntries> = { ...state.entries };
      for (const p of state.players) {
        if (!(p in filled)) {
          filled[p] = { name: '', place: '', animal: '', thing: '' };
        }
      }
      return scoreRound({ ...state, entries: filled });
    }
    return advanceRound(state, rng);
  },

  view(state, viewer): NpatViewState {
    const isRevealed = state.phase === 'reveal' || state.done;
    const submittedPlayers = state.players.filter((p) => p in state.entries);
    const visibleEntries: Record<string, NpatEntries> = isRevealed
      ? { ...state.entries }
      : viewer in state.entries
        ? { [viewer]: state.entries[viewer]! }
        : {};
    const result = state.done ? buildScoreResult(state.players, state.scores) : null;

    return {
      players: state.players,
      scores: state.scores,
      round: state.round,
      maxRounds: state.maxRounds,
      phase: state.phase,
      letter: state.letter,
      usedLetters: state.usedLetters,
      entries: visibleEntries,
      submittedPlayers,
      ownSubmitted: viewer in state.entries,
      roundBreakdown: isRevealed ? state.roundBreakdown : null,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores);
  },
};
