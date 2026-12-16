import { createStandard52Deck, type Game, type PlayingCard, type Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface MemorySlot {
  index: number;
  card: PlayingCard;
  pairKey: string;
  matchedBy: string | null;
}

export interface MemoryMatchState {
  players: string[];
  turnIndex: number;
  slots: MemorySlot[];
  flippedIndices: number[];
  seenIndices: number[];
  phase: 'pick' | 'mismatch' | 'finished';
  scores: Record<string, number>;
  turnsTaken: number;
  lastMatchPlayer: string | null;
  done: boolean;
}

export type MemoryMatchMove =
  | { type: 'flip'; index: number }
  | { type: 'ack_mismatch' };

export interface MemoryMatchSettings {
  difficulty?: 'easy' | 'medium' | 'hard';
  pairs?: number;
}

function getPairCount(settings?: MemoryMatchSettings): number {
  if (typeof settings?.pairs === 'number' && Number.isInteger(settings.pairs)) {
    return Math.min(24, Math.max(2, settings.pairs));
  }
  if (settings?.difficulty === 'hard') return 24;
  if (settings?.difficulty === 'medium') return 15;
  return 8;
}

function buildPairSlots(pairCount: number, rng: Rng): MemorySlot[] {
  const deck = createStandard52Deck();
  const groups = new Map<string, PlayingCard[]>();
  for (const card of deck) {
    const color = card.suit === 'hearts' || card.suit === 'diamonds' ? 'red' : 'black';
    const key = `${card.rank}-${color}`;
    const arr = groups.get(key) ?? [];
    arr.push(card);
    groups.set(key, arr);
  }
  const availableKeys = rng.shuffle(Array.from(groups.keys())).slice(0, pairCount);
  const picked: Array<{ card: PlayingCard; pairKey: string }> = [];
  for (const key of availableKeys) {
    const pair = groups.get(key)!;
    picked.push({ card: pair[0]!, pairKey: key });
    picked.push({ card: pair[1]!, pairKey: key });
  }
  const shuffled = rng.shuffle(picked);
  return shuffled.map((entry, index) => ({
    index,
    card: entry.card,
    pairKey: entry.pairKey,
    matchedBy: null,
  }));
}

export const memoryMatchGame: Game<MemoryMatchState, MemoryMatchMove, MemoryMatchSettings> = {
  setup(players, settings, rng) {
    const seated = players.slice(0, 5);
    const pairCount = getPairCount(settings);
    return {
      players: seated,
      turnIndex: 0,
      slots: buildPairSlots(pairCount, rng),
      flippedIndices: [],
      seenIndices: [],
      phase: 'pick',
      scores: Object.fromEntries(seated.map((p) => [p, 0])),
      turnsTaken: 0,
      lastMatchPlayer: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    const current = state.players[state.turnIndex];

    if (state.phase === 'mismatch') {
      return move.type === 'ack_mismatch' ? null : 'Acknowledge the mismatch before continuing';
    }

    if (player !== current) return 'Wait for the active player to flip';
    if (move.type !== 'flip') return 'Flip a face-down card';
    const slot = state.slots[move.index];
    if (!slot) return 'Invalid card slot';
    if (slot.matchedBy !== null) return 'Card already claimed';
    if (state.flippedIndices.includes(move.index)) return 'Card already flipped';
    if (state.flippedIndices.length >= 2) return 'Two cards already flipped';
    return null;
  },

  apply(state, player, move) {
    if (move.type === 'ack_mismatch') {
      return {
        ...state,
        flippedIndices: [],
        phase: 'pick',
        turnIndex: (state.turnIndex + 1) % state.players.length,
        turnsTaken: state.turnsTaken + 1,
        lastMatchPlayer: null,
      };
    }

    const nextFlipped = [...state.flippedIndices, move.index];
    const nextSeen = state.seenIndices.includes(move.index)
      ? state.seenIndices
      : [...state.seenIndices, move.index];
    if (nextFlipped.length < 2) {
      return { ...state, flippedIndices: nextFlipped, seenIndices: nextSeen, lastMatchPlayer: null };
    }

    const a = state.slots[nextFlipped[0]!]!;
    const b = state.slots[nextFlipped[1]!]!;
    if (a.pairKey === b.pairKey) {
      const nextSlots = state.slots.map((s) =>
        s.index === a.index || s.index === b.index ? { ...s, matchedBy: player } : s
      );
      const nextScores = { ...state.scores, [player]: (state.scores[player] ?? 0) + 1 };
      const allMatched = nextSlots.every((s) => s.matchedBy !== null);
      return {
        ...state,
        slots: nextSlots,
        scores: nextScores,
        flippedIndices: [],
        seenIndices: nextSeen,
        turnsTaken: state.turnsTaken + 1,
        lastMatchPlayer: player,
        phase: allMatched ? 'finished' : 'pick',
        done: allMatched,
      };
    }

    return {
      ...state,
      flippedIndices: nextFlipped,
      seenIndices: nextSeen,
      phase: 'mismatch',
      lastMatchPlayer: null,
    };
  },

  onTimeout(state, rng) {
    if (state.done || state.phase === 'finished') return state;
    const current = state.players[state.turnIndex]!;
    if (state.phase === 'mismatch') {
      return memoryMatchGame.apply(state, current, { type: 'ack_mismatch' }, rng);
    }
    const available = state.slots.filter(
      (s) => s.matchedBy === null && !state.flippedIndices.includes(s.index)
    );
    let next = state;
    while (!next.done && next.phase === 'pick' && next.flippedIndices.length < 2) {
      const avail = next.slots.filter(
        (s) => s.matchedBy === null && !next.flippedIndices.includes(s.index)
      );
      if (avail.length === 0) break;
      const pick = avail[rng.int(avail.length)]!;
      next = memoryMatchGame.apply(next, current, { type: 'flip', index: pick.index }, rng);
    }
    void available;
    return next;
  },

  view(state) {
    const result = state.done ? memoryMatchGame.result(state) : null;
    return {
      players: state.players,
      activePlayerId: state.players[state.turnIndex] ?? null,
      phase: state.phase,
      scores: state.scores,
      turnsTaken: state.turnsTaken,
      lastMatchPlayer: state.lastMatchPlayer,
      flippedIndices: state.flippedIndices,
      slots: state.slots.map((s) => {
        const visible = s.matchedBy !== null || state.flippedIndices.includes(s.index);
        return {
          index: s.index,
          matchedBy: s.matchedBy,
          flipped: state.flippedIndices.includes(s.index),
          card: visible ? { id: s.card.id, suit: s.card.suit, rank: s.card.rank } : null,
        };
      }),
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores, { rankOrder: 'desc' });
  },
};
