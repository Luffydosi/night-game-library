import { createStandard52Deck, type Game, type PlayingCard, type Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface WarBattleRecord {
  battle: number;
  cards: Record<string, PlayingCard>;
  winnerId: string | null;
  warTriggered: boolean;
  potWon: number;
}

export interface WarState {
  players: [string, string];
  decks: Record<string, PlayingCard[]>;
  pot: PlayingCard[];
  faceUp: Record<string, PlayingCard | null>;
  flippedThisStep: string[];
  phase: 'flip' | 'war' | 'finished';
  battles: number;
  maxBattles: number;
  warDepth: number;
  lastBattle: WarBattleRecord | null;
  winnerId: string | null;
  done: boolean;
}

export type WarMove = { type: 'flip' };

export interface WarSettings {
  maxBattles?: number;
}

function finishByDeckCounts(state: WarState): WarState {
  const [p0, p1] = state.players;
  const c0 = state.decks[p0]!.length;
  const c1 = state.decks[p1]!.length;
  const winnerId = c0 > c1 ? p0 : c1 > c0 ? p1 : null;
  return {
    ...state,
    phase: 'finished',
    winnerId,
    done: true,
  };
}

function resolveStep(state: WarState, rng: Rng): WarState {
  const [p0, p1] = state.players;
  const d0 = state.decks[p0]!.slice();
  const d1 = state.decks[p1]!.slice();
  const pot = state.pot.slice();

  // Burn up to 3 face-down cards each during a chained War before flipping the decisive face-up card
  if (state.phase === 'war') {
    for (const d of [d0, d1]) {
      const burn = Math.min(3, Math.max(0, d.length - 1));
      for (let i = 0; i < burn; i++) {
        pot.push(d.shift()!);
      }
    }
  }

  if (d0.length === 0 || d1.length === 0) {
    const winnerId = d0.length > d1.length ? p0 : p1;
    const decks = {
      [p0]: winnerId === p0 ? [...d0, ...rng.shuffle(pot)] : d0,
      [p1]: winnerId === p1 ? [...d1, ...rng.shuffle(pot)] : d1,
    };
    return {
      ...state,
      decks,
      pot: [],
      flippedThisStep: [],
      phase: 'finished',
      winnerId,
      done: true,
    };
  }

  const c0 = d0.shift()!;
  const c1 = d1.shift()!;
  pot.push(c0, c1);
  const battles = state.battles + 1;

  if (c0.value === c1.value && d0.length > 0 && d1.length > 0 && battles < state.maxBattles) {
    return {
      ...state,
      decks: { [p0]: d0, [p1]: d1 },
      pot,
      faceUp: { [p0]: c0, [p1]: c1 },
      flippedThisStep: [],
      phase: 'war',
      battles,
      warDepth: state.warDepth + 1,
      lastBattle: {
        battle: battles,
        cards: { [p0]: c0, [p1]: c1 },
        winnerId: null,
        warTriggered: true,
        potWon: 0,
      },
    };
  }

  let stepWinner: string | null = null;
  if (c0.value > c1.value) stepWinner = p0;
  else if (c1.value > c0.value) stepWinner = p1;
  else stepWinner = d0.length >= d1.length ? p0 : p1;

  const wonCards = rng.shuffle(pot);
  const nextDecks: Record<string, PlayingCard[]> = {
    [p0]: stepWinner === p0 ? [...d0, ...wonCards] : d0,
    [p1]: stepWinner === p1 ? [...d1, ...wonCards] : d1,
  };

  const record: WarBattleRecord = {
    battle: battles,
    cards: { [p0]: c0, [p1]: c1 },
    winnerId: stepWinner,
    warTriggered: false,
    potWon: wonCards.length,
  };

  const emptyWinner = nextDecks[p0]!.length === 0 ? p1 : nextDecks[p1]!.length === 0 ? p0 : null;
  const reachedCap = battles >= state.maxBattles;
  const base: WarState = {
    ...state,
    decks: nextDecks,
    pot: [],
    faceUp: { [p0]: c0, [p1]: c1 },
    flippedThisStep: [],
    battles,
    warDepth: 0,
    lastBattle: record,
    phase: emptyWinner || reachedCap ? 'finished' : 'flip',
    winnerId: emptyWinner,
    done: Boolean(emptyWinner || reachedCap),
  };
  return reachedCap && !emptyWinner ? finishByDeckCounts(base) : base;
}

export const warGame: Game<WarState, WarMove, WarSettings> = {
  setup(players, settings, rng) {
    const active: [string, string] = [players[0]!, players[1]!];
    const deck = rng.shuffle(createStandard52Deck({ aceHigh: true }));
    const maxBattles = Math.min(400, Math.max(20, settings?.maxBattles ?? 220));
    return {
      players: active,
      decks: {
        [active[0]]: deck.slice(0, 26),
        [active[1]]: deck.slice(26, 52),
      },
      pot: [],
      faceUp: { [active[0]]: null, [active[1]]: null },
      flippedThisStep: [],
      phase: 'flip',
      battles: 0,
      maxBattles,
      warDepth: 0,
      lastBattle: null,
      winnerId: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (!state.players.includes(player)) return 'Only active players flip cards';
    if (move.type !== 'flip') return 'Flip your top card';
    if (state.flippedThisStep.includes(player)) return 'Already flipped for this battle';
    return null;
  },

  apply(state, player, _move, rng) {
    const flippedThisStep = [...state.flippedThisStep, player];
    const updated = { ...state, flippedThisStep };
    return flippedThisStep.length >= 2 ? resolveStep(updated, rng) : updated;
  },

  onTimeout(state, rng) {
    if (state.done || state.phase === 'finished') return state;
    let next = state;
    for (const p of state.players) {
      if (!next.flippedThisStep.includes(p)) {
        next = warGame.apply(next, p, { type: 'flip' }, rng);
      }
    }
    return next;
  },

  view(state) {
    const [p0, p1] = state.players;
    const result = state.done ? warGame.result(state) : null;
    return {
      players: state.players,
      deckCounts: {
        [p0]: state.decks[p0]!.length,
        [p1]: state.decks[p1]!.length,
      },
      potCount: state.pot.length,
      faceUp: state.faceUp,
      flippedPlayers: state.flippedThisStep,
      phase: state.phase,
      battles: state.battles,
      maxBattles: state.maxBattles,
      warDepth: state.warDepth,
      lastBattle: state.lastBattle,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    const [p0, p1] = state.players;
    return buildScoreResult(
      state.players,
      {
        [p0]: state.decks[p0]!.length,
        [p1]: state.decks[p1]!.length,
      },
      { rankOrder: 'desc' }
    );
  },
};
