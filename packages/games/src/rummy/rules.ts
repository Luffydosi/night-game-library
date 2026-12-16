import {
  createDoubleDeck,
  sanitizeHandsForViewer,
  type Game,
  type PlayingCard,
  type Rank,
  type Rng,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface RummyCard extends PlayingCard {
  readonly isPrintedJoker?: boolean;
}

export interface RummyState {
  players: string[];
  turnIndex: number;
  phase: 'draw' | 'discard' | 'finished';
  hands: Record<string, RummyCard[]>;
  stock: RummyCard[];
  discard: RummyCard[];
  wildJokerCard: RummyCard;
  wildRank: Rank;
  scores: Record<string, number>;
  winnerId: string | null;
  lastAction: string;
  done: boolean;
}

export type RummyMove =
  | { type: 'draw_stock' }
  | { type: 'draw_discard' }
  | { type: 'discard'; cardId: string }
  | { type: 'declare'; discardId: string; groups?: string[][] };

function isJoker(card: RummyCard, wildRank: Rank): boolean {
  return Boolean(card.isPrintedJoker) || card.rank === wildRank;
}

function lowVal(card: RummyCard): number {
  return card.value; // aceHigh: false => A=1 .. K=13
}

function highVal(card: RummyCard): number {
  return card.rank === 'A' ? 14 : card.value;
}

export function isPureSequence(cards: readonly RummyCard[]): boolean {
  if (cards.length < 3 || cards.length > 13) return false;
  if (cards.some((c) => c.isPrintedJoker)) return false;
  const suit = cards[0]!.suit;
  if (!cards.every((c) => c.suit === suit)) return false;

  const tryVals = (vals: number[]): boolean => {
    const sorted = vals.slice().sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] !== sorted[i - 1]! + 1) return false;
    }
    return true;
  };
  return tryVals(cards.map(lowVal)) || tryVals(cards.map(highVal));
}

export function isImpureSequence(cards: readonly RummyCard[], wildRank: Rank): boolean {
  if (cards.length < 3 || cards.length > 13) return false;
  const naturals = cards.filter((c) => !isJoker(c, wildRank));
  if (naturals.length === 0) return false;
  const suit = naturals[0]!.suit;
  if (!naturals.every((c) => c.suit === suit)) return false;

  const trySpan = (vals: number[], minBound: number, maxBound: number): boolean => {
    const uniq = new Set(vals);
    if (uniq.size !== vals.length) return false;
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    if (min < minBound || max > maxBound) return false;
    const span = max - min + 1;
    return span <= cards.length;
  };

  return (
    trySpan(naturals.map(lowVal), 1, 13) ||
    trySpan(naturals.map(highVal), 2, 14)
  );
}

export function isValidRummySet(cards: readonly RummyCard[], wildRank: Rank): boolean {
  if (cards.length !== 3 && cards.length !== 4) return false;
  const naturals = cards.filter((c) => !isJoker(c, wildRank));
  if (naturals.length === 0) return false;
  const rank = naturals[0]!.rank;
  if (!naturals.every((c) => c.rank === rank)) return false;
  const suits = new Set(naturals.map((c) => c.suit));
  return suits.size === naturals.length;
}

export function validateRummyGroups(
  hand13: readonly RummyCard[],
  groups: readonly RummyCard[][],
  wildRank: Rank
): boolean {
  const flatIds = groups.flat().map((c) => c.id);
  if (flatIds.length !== 13 || hand13.length !== 13) return false;
  const handSet = new Set(hand13.map((c) => c.id));
  if (new Set(flatIds).size !== 13) return false;
  for (const id of flatIds) {
    if (!handSet.has(id)) return false;
  }

  let pureCount = 0;
  let seqCount = 0;
  for (const g of groups) {
    if (isPureSequence(g)) {
      pureCount++;
      seqCount++;
    } else if (isImpureSequence(g, wildRank)) {
      seqCount++;
    } else if (!isValidRummySet(g, wildRank)) {
      return false;
    }
  }
  return pureCount >= 1 && seqCount >= 2;
}

interface CandidateMeld {
  mask: number;
  kind: 'pure' | 'impure' | 'set';
}

function buildCandidates(hand: readonly RummyCard[], wildRank: Rank): CandidateMeld[] {
  const n = hand.length;
  const bySuit = new Map<string, number[]>();
  const byRank = new Map<string, number[]>();
  const jokerIdxs: number[] = [];

  for (let i = 0; i < n; i++) {
    const c = hand[i]!;
    if (isJoker(c, wildRank)) jokerIdxs.push(i);
    if (!c.isPrintedJoker) {
      const sArr = bySuit.get(c.suit) ?? [];
      sArr.push(i);
      bySuit.set(c.suit, sArr);
      if (!isJoker(c, wildRank)) {
        const rArr = byRank.get(c.rank) ?? [];
        rArr.push(i);
        byRank.set(c.rank, rArr);
      }
    }
  }

  const out: CandidateMeld[] = [];
  const seenPure = new Set<number>();
  const seenImpure = new Set<number>();
  const seenSet = new Set<number>();

  // Enumerate all subsets up to size 5? Too slow if blind; enumerate cleanly by suit/rank + jokers!
  // 1) Pure sequences from each suit (size 3..6)
  for (const idxs of bySuit.values()) {
    const k = idxs.length;
    for (let len = 3; len <= Math.min(6, k); len++) {
      const pick = (start: number, cur: number[], mask: number) => {
        if (cur.length === len) {
          const cards = cur.map((idx) => hand[idx]!);
          if (isPureSequence(cards) && !seenPure.has(mask)) {
            seenPure.add(mask);
            out.push({ mask, kind: 'pure' });
          }
          return;
        }
        for (let i = start; i < k; i++) {
          pick(i + 1, [...cur, idxs[i]!], mask | (1 << idxs[i]!));
        }
      };
      pick(0, [], 0);
    }
  }

  // 2) Impure sequences from each suit + 1..2 jokers (size 3..5)
  for (const idxs of bySuit.values()) {
    const naturals = idxs.filter((i) => !isJoker(hand[i]!, wildRank));
    for (let jCount = 1; jCount <= Math.min(2, jokerIdxs.length); jCount++) {
      // For speed, pick first jCount jokers or pairs if multiple; enumerate natural subsets of size 1..4
      const addJokers = (jMask: number, curCards: number[]) => {
        const k = naturals.length;
        for (let nLen = Math.max(1, 3 - jCount); nLen <= Math.min(4, k); nLen++) {
          const pickN = (start: number, cur: number[], mask: number) => {
            if (cur.length === nLen) {
              const fullMask = mask | jMask;
              if (!seenPure.has(fullMask) && !seenImpure.has(fullMask)) {
                const cards = [...cur, ...curCards].map((idx) => hand[idx]!);
                if (isImpureSequence(cards, wildRank)) {
                  seenImpure.add(fullMask);
                  out.push({ mask: fullMask, kind: 'impure' });
                }
              }
              return;
            }
            for (let i = start; i < k; i++) {
              pickN(i + 1, [...cur, naturals[i]!], mask | (1 << naturals[i]!));
            }
          };
          pickN(0, [], 0);
        }
      };
      if (jCount === 1) {
        for (const j of jokerIdxs) addJokers(1 << j, [j]);
      } else {
        for (let a = 0; a < jokerIdxs.length; a++) {
          for (let b = a + 1; b < jokerIdxs.length; b++) {
            addJokers((1 << jokerIdxs[a]!) | (1 << jokerIdxs[b]!), [jokerIdxs[a]!, jokerIdxs[b]!]);
          }
        }
      }
    }
  }

  // 3) Sets of size 3..4 (same rank + optional jokers)
  for (const natIdxs of byRank.values()) {
    const k = natIdxs.length;
    for (let jCount = 0; jCount <= Math.min(2, jokerIdxs.length); jCount++) {
      const nNeedLow = Math.max(1, 3 - jCount);
      const nNeedHigh = Math.min(k, 4 - jCount);
      for (let nLen = nNeedLow; nLen <= nNeedHigh; nLen++) {
        const jMasks: number[] =
          jCount === 0
            ? [0]
            : jCount === 1
            ? jokerIdxs.map((j) => 1 << j)
            : jokerIdxs.flatMap((ja, a) => jokerIdxs.slice(a + 1).map((jb) => (1 << ja) | (1 << jb)));
        const pickN = (start: number, cur: number[], mask: number) => {
          if (cur.length === nLen) {
            for (const jm of jMasks) {
              const full = mask | jm;
              if (seenSet.has(full)) continue;
              const cards: RummyCard[] = [];
              for (let bit = 0; bit < n; bit++) {
                if (full & (1 << bit)) cards.push(hand[bit]!);
              }
              if (isValidRummySet(cards, wildRank)) {
                seenSet.add(full);
                out.push({ mask: full, kind: 'set' });
              }
            }
            return;
          }
          for (let i = start; i < k; i++) {
            pickN(i + 1, [...cur, natIdxs[i]!], mask | (1 << natIdxs[i]!));
          }
        };
        pickN(0, [], 0);
      }
    }
  }

  return out;
}

export function findWinningRummyGroups(
  hand13: readonly RummyCard[],
  wildRank: Rank
): RummyCard[][] | null {
  if (hand13.length !== 13) return null;
  const candidates = buildCandidates(hand13, wildRank);
  if (candidates.length === 0) return null;

  const byFirstBit: CandidateMeld[][] = Array.from({ length: 13 }, () => []);
  for (const c of candidates) {
    for (let b = 0; b < 13; b++) {
      if (c.mask & (1 << b)) {
        byFirstBit[b]!.push(c);
        break;
      }
    }
  }

  const chosen: CandidateMeld[] = [];
  const fullMask = (1 << 13) - 1;

  const dfs = (rem: number, pure: number, seq: number): boolean => {
    if (rem === 0) {
      return pure >= 1 && seq >= 2;
    }
    // Find lowest unset bit remaining in rem
    let firstBit = 0;
    while (firstBit < 13 && !(rem & (1 << firstBit))) firstBit++;
    const options = byFirstBit[firstBit] ?? [];
    for (const opt of options) {
      if ((opt.mask & rem) === opt.mask) {
        chosen.push(opt);
        const np = pure + (opt.kind === 'pure' ? 1 : 0);
        const ns = seq + (opt.kind === 'pure' || opt.kind === 'impure' ? 1 : 0);
        if (dfs(rem ^ opt.mask, np, ns)) return true;
        chosen.pop();
      }
    }
    return false;
  };

  if (!dfs(fullMask, 0, 0)) return null;
  return chosen.map((c) => {
    const group: RummyCard[] = [];
    for (let b = 0; b < 13; b++) {
      if (c.mask & (1 << b)) group.push(hand13[b]!);
    }
    return group;
  });
}

function cardDeadwoodValue(card: RummyCard, wildRank: Rank): number {
  if (isJoker(card, wildRank)) return 0;
  if (card.rank === 'A' || card.rank === 'K' || card.rank === 'Q' || card.rank === 'J' || card.rank === '10') {
    return 10;
  }
  return Number(card.rank);
}

export function scoreRummyDeadwood(hand: readonly RummyCard[], wildRank: Rank): number {
  const candidates = buildCandidates(hand, wildRank);
  const pureCandidates = candidates.filter((c) => c.kind === 'pure');
  const cardPts = hand.map((c) => cardDeadwoodValue(c, wildRank));
  const rawTotal = cardPts.reduce((a, b) => a + b, 0);

  if (pureCandidates.length === 0) {
    return Math.min(80, rawTotal);
  }

  let bestScore = rawTotal;
  const dfs = (usedMask: number, pure: number, seq: number, meldedPts: number, idx: number) => {
    if (pure >= 1) {
      const remPts = rawTotal - meldedPts;
      if (remPts < bestScore) bestScore = remPts;
    }
    for (let i = idx; i < candidates.length; i++) {
      const c = candidates[i]!;
      if (c.mask & usedMask) continue;
      // Only non-pure sequences/sets reduce deadwood once >= 1 pure (or 2 seq for sets)
      if (c.kind === 'set' && seq < 1) continue;
      let pts = 0;
      for (let b = 0; b < hand.length; b++) {
        if (c.mask & (1 << b)) pts += cardPts[b]!;
      }
      dfs(
        usedMask | c.mask,
        pure + (c.kind === 'pure' ? 1 : 0),
        seq + (c.kind === 'pure' || c.kind === 'impure' ? 1 : 0),
        meldedPts + pts,
        i + 1
      );
    }
  };
  dfs(0, 0, 0, 0, 0);
  void rawTotal;
  return Math.min(80, bestScore);
}

function createRummyDeck(): RummyCard[] {
  const base: RummyCard[] = createDoubleDeck({ aceHigh: false });
  const j0: RummyCard = {
    id: 'joker:0',
    suit: 'spades',
    rank: 'A',
    value: 0,
    deckIndex: 2,
    isPrintedJoker: true,
  };
  const j1: RummyCard = {
    id: 'joker:1',
    suit: 'hearts',
    rank: 'A',
    value: 0,
    deckIndex: 2,
    isPrintedJoker: true,
  };
  return [...base, j0, j1];
}

export const rummyGame: Game<RummyState, RummyMove, Record<string, unknown>> = {
  setup(players, _settings, rng) {
    const seated = players.slice(0, 5);
    const deck = rng.shuffle(createRummyDeck());
    const hands: Record<string, RummyCard[]> = {};
    let cursor = 0;
    for (const p of seated) {
      hands[p] = deck.slice(cursor, cursor + 13);
      cursor += 13;
    }
    const wildJokerCard = deck[cursor++]!;
    const wildRank: Rank = wildJokerCard.isPrintedJoker ? 'A' : wildJokerCard.rank;
    const starterDiscard = deck[cursor++]!;
    const stock = deck.slice(cursor);

    return {
      players: seated,
      turnIndex: 0,
      phase: 'draw',
      hands,
      stock,
      discard: [starterDiscard],
      wildJokerCard,
      wildRank,
      scores: Object.fromEntries(seated.map((p) => [p, 0])),
      winnerId: null,
      lastAction: `13 cards dealt! Cut Joker rank: ${wildRank}.`,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    const active = state.players[state.turnIndex];
    if (player !== active) return 'Wait for your turn';

    if (state.phase === 'draw') {
      if (move.type !== 'draw_stock' && move.type !== 'draw_discard') {
        return 'Draw a card from Stock or Discard pile';
      }
      if (move.type === 'draw_discard' && state.discard.length === 0) {
        return 'Discard pile is empty';
      }
      if (move.type === 'draw_stock' && state.stock.length === 0 && state.discard.length <= 1) {
        return 'Draw from discard pile (stock exhausted)';
      }
      return null;
    }

    const hand = state.hands[player] ?? [];
    if (move.type === 'discard') {
      if (!hand.some((c) => c.id === move.cardId)) return 'Card is not in your hand';
      return null;
    }
    if (move.type === 'declare') {
      if (!hand.some((c) => c.id === move.discardId)) return 'Discard card not in your hand';
      return null;
    }
    return 'Discard 1 card or Declare';
  },

  apply(state, player, move, rng) {
    if (move.type === 'draw_stock') {
      let stock = state.stock.slice();
      let discard = state.discard.slice();
      if (stock.length === 0 && discard.length > 1) {
        const top = discard.pop()!;
        stock = rng.shuffle(discard);
        discard = [top];
      }
      const drawn = stock.shift()!;
      return {
        ...state,
        hands: { ...state.hands, [player]: [...state.hands[player]!, drawn] },
        stock,
        discard,
        phase: 'discard',
        lastAction: `${player} drew from stock.`,
      };
    }

    if (move.type === 'draw_discard') {
      const discard = state.discard.slice();
      const drawn = discard.pop()!;
      return {
        ...state,
        hands: { ...state.hands, [player]: [...state.hands[player]!, drawn] },
        discard,
        phase: 'discard',
        lastAction: `${player} picked ${drawn.isPrintedJoker ? 'Joker' : `${drawn.rank} of ${drawn.suit}`} from discard.`,
      };
    }

    if (move.type === 'discard') {
      const hand = state.hands[player]!;
      const card = hand.find((c) => c.id === move.cardId)!;
      const nextHand = hand.filter((c) => c.id !== card.id);
      return {
        ...state,
        hands: { ...state.hands, [player]: nextHand },
        discard: [...state.discard, card],
        phase: 'draw',
        turnIndex: (state.turnIndex + 1) % state.players.length,
        lastAction: `${player} discarded ${card.isPrintedJoker ? 'Joker' : `${card.rank} of ${card.suit}`}.`,
      };
    }

    // declare
    const hand = state.hands[player]!;
    const card = hand.find((c) => c.id === move.discardId)!;
    const hand13 = hand.filter((c) => c.id !== card.id);
    const byId = new Map(hand13.map((c) => [c.id, c]));
    let isValid = false;
    if (move.groups && move.groups.length > 0) {
      const resolved = move.groups.map((grp) => grp.map((id) => byId.get(id)!).filter(Boolean));
      isValid = validateRummyGroups(hand13, resolved, state.wildRank);
    } else {
      isValid = findWinningRummyGroups(hand13, state.wildRank) !== null;
    }

    const nextDiscard = [...state.discard, card];
    const nextHands = { ...state.hands, [player]: hand13 };
    const scores: Record<string, number> = {};

    if (isValid) {
      for (const p of state.players) {
        scores[p] = p === player ? 0 : scoreRummyDeadwood(nextHands[p] ?? [], state.wildRank);
      }
      return {
        ...state,
        hands: nextHands,
        discard: nextDiscard,
        scores,
        winnerId: player,
        phase: 'finished',
        lastAction: `${player} made a valid 13-card Rummy declaration!`,
        done: true,
      };
    }

    // Invalid Show: 80-pt penalty against declarer, lowest non-declarer deadwood wins
    for (const p of state.players) {
      scores[p] = p === player ? 80 : scoreRummyDeadwood(nextHands[p] ?? [], state.wildRank);
    }
    const others = state.players.filter((p) => p !== player);
    others.sort((a, b) => scores[a]! - scores[b]!);
    return {
      ...state,
      hands: nextHands,
      discard: nextDiscard,
      scores,
      winnerId: others[0] ?? null,
      phase: 'finished',
      lastAction: `Wrong Show! ${player} took an 80-point penalty.`,
      done: true,
    };
  },

  onTimeout(state, rng) {
    if (state.done || state.phase === 'finished') return state;
    const active = state.players[state.turnIndex]!;
    if (state.phase === 'draw') {
      const canStock = state.stock.length > 0 || state.discard.length > 1;
      return rummyGame.apply(state, active, { type: canStock ? 'draw_stock' : 'draw_discard' }, rng);
    }
    const hand = state.hands[active] ?? [];
    // If holding a winning 14-card discard+13 declaration, declare cleanly!
    for (const c of hand) {
      const rem = hand.filter((x) => x.id !== c.id);
      if (findWinningRummyGroups(rem, state.wildRank)) {
        return rummyGame.apply(state, active, { type: 'declare', discardId: c.id }, rng);
      }
    }
    return rummyGame.apply(state, active, { type: 'discard', cardId: hand[0]!.id }, rng);
  },

  view(state, player) {
    const result = state.done ? rummyGame.result(state) : null;
    const ownHand = state.hands[player] ?? [];
    let winningDiscardId: string | null = null;
    if (state.phase === 'discard' && state.players[state.turnIndex] === player && ownHand.length === 14) {
      for (const c of ownHand) {
        if (findWinningRummyGroups(ownHand.filter((x) => x.id !== c.id), state.wildRank)) {
          winningDiscardId = c.id;
          break;
        }
      }
    }
    return {
      players: state.players,
      activePlayerId: state.players[state.turnIndex] ?? null,
      phase: state.phase,
      hands: sanitizeHandsForViewer(state.hands, player),
      topDiscard: state.discard[state.discard.length - 1] ?? null,
      stockCount: state.stock.length,
      discardCount: state.discard.length,
      wildJokerCard: state.wildJokerCard,
      wildRank: state.wildRank,
      winningDiscardId,
      scores: state.scores,
      winnerId: state.winnerId,
      lastAction: state.lastAction,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores, { rankOrder: 'asc' });
  },
};
