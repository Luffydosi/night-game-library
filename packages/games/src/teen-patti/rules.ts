import {
  createStandard52Deck,
  type Game,
  type PlayingCard,
  type Rng,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface TeenPattiHandRank {
  category: 1 | 2 | 3 | 4 | 5 | 6;
  name: string;
  tiebreakers: number[];
}

export interface TeenPattiState {
  players: string[];
  chips: Record<string, number>;
  hands: Record<string, PlayingCard[]>;
  seen: Record<string, boolean>;
  folded: Record<string, boolean>;
  pot: number;
  currentStake: number;
  turnIndex: number;
  deal: number;
  maxDeals: number;
  bootAmount: number;
  potLimit: number;
  phase: 'betting' | 'showdown' | 'finished';
  lastWinnerId: string | null;
  lastWinningHandName: string | null;
  lastAction: string;
  done: boolean;
}

export type TeenPattiMove =
  | { type: 'see_cards' }
  | { type: 'bet'; raise?: boolean }
  | { type: 'pack' }
  | { type: 'sideshow' }
  | { type: 'show' }
  | { type: 'next_deal' };

export interface TeenPattiSettings {
  startingChips?: number;
  maxDeals?: number;
}

function sequenceOrder(values: number[]): number | null {
  const s = values.slice().sort((a, b) => a - b);
  if (s[0] === 12 && s[1] === 13 && s[2] === 14) return 14; // A-K-Q highest
  if (s[0] === 2 && s[1] === 3 && s[2] === 14) return 13.5; // A-2-3 is 2nd highest in Teen Patti
  if (s[1] === s[0]! + 1 && s[2] === s[1]! + 1) return s[2]!;
  return null;
}

export function evaluateTeenPattiHand(cards: readonly PlayingCard[]): TeenPattiHandRank {
  const vals = cards.map((c) => c.value).sort((a, b) => b - a);
  const sameSuit = cards[0]!.suit === cards[1]!.suit && cards[1]!.suit === cards[2]!.suit;
  const seq = sequenceOrder(vals);

  if (vals[0] === vals[1] && vals[1] === vals[2]) {
    return { category: 6, name: 'Trail (Three of a Kind)', tiebreakers: [vals[0]!] };
  }
  if (sameSuit && seq !== null) {
    return { category: 5, name: 'Pure Sequence', tiebreakers: [seq] };
  }
  if (seq !== null) {
    return { category: 4, name: 'Sequence (Run)', tiebreakers: [seq] };
  }
  if (sameSuit) {
    return { category: 3, name: 'Color (Flush)', tiebreakers: vals };
  }
  if (vals[0] === vals[1] || vals[1] === vals[2] || vals[0] === vals[2]) {
    const pairVal = vals[0] === vals[1] ? vals[0]! : vals[2]!;
    const kicker = vals[0] === vals[1] ? vals[2]! : vals[0] === vals[2] ? vals[1]! : vals[0]!;
    return { category: 2, name: 'Pair', tiebreakers: [pairVal, kicker] };
  }
  return { category: 1, name: 'High Card', tiebreakers: vals };
}

export function compareTeenPattiHands(a: TeenPattiHandRank, b: TeenPattiHandRank): number {
  if (a.category !== b.category) return a.category - b.category;
  const len = Math.max(a.tiebreakers.length, b.tiebreakers.length);
  for (let i = 0; i < len; i++) {
    const diff = (a.tiebreakers[i] ?? 0) - (b.tiebreakers[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function getActivePlayers(state: TeenPattiState): string[] {
  return state.players.filter((p) => !state.folded[p]);
}

function nextActiveIndex(state: TeenPattiState, fromIndex: number): number {
  for (let step = 1; step <= state.players.length; step++) {
    const idx = (fromIndex + step) % state.players.length;
    if (!state.folded[state.players[idx]!]) return idx;
  }
  return fromIndex;
}

function prevActivePlayer(state: TeenPattiState, currentIdx: number): string | null {
  for (let step = 1; step < state.players.length; step++) {
    const idx = (currentIdx - step + state.players.length) % state.players.length;
    const p = state.players[idx]!;
    if (!state.folded[p]) return p;
  }
  return null;
}

function startDeal(
  players: string[],
  chips: Record<string, number>,
  deal: number,
  maxDeals: number,
  bootAmount: number,
  lastAction: string,
  rng: Rng
): TeenPattiState {
  const deck = rng.shuffle(createStandard52Deck({ aceHigh: true }));
  const nextChips = { ...chips };
  const hands: Record<string, PlayingCard[]> = {};
  const folded: Record<string, boolean> = {};
  let pot = 0;
  for (let i = 0; i < players.length; i++) {
    const p = players[i]!;
    hands[p] = deck.slice(i * 3, i * 3 + 3);
    const solvent = (nextChips[p] ?? 0) > 0;
    folded[p] = !solvent;
    if (solvent) {
      const ante = Math.min(nextChips[p]!, bootAmount);
      nextChips[p] = nextChips[p]! - ante;
      pot += ante;
    }
  }
  const activeCount = players.filter((p) => !folded[p]).length;
  const done = activeCount <= 1;
  return {
    players: players.slice(),
    chips: nextChips,
    hands,
    seen: Object.fromEntries(players.map((p) => [p, false])),
    folded,
    pot,
    currentStake: bootAmount,
    turnIndex: (deal - 1) % players.length,
    deal,
    maxDeals,
    bootAmount,
    potLimit: bootAmount * 32,
    phase: done ? 'finished' : 'betting',
    lastWinnerId: null,
    lastWinningHandName: null,
    lastAction,
    done,
  };
}

function awardPot(
  state: TeenPattiState,
  winnerId: string,
  handName: string,
  actionDesc: string
): TeenPattiState {
  const chips = {
    ...state.chips,
    [winnerId]: (state.chips[winnerId] ?? 0) + state.pot,
  };
  const solventCount = state.players.filter((p) => (chips[p] ?? 0) > 0).length;
  const done = state.deal >= state.maxDeals || solventCount <= 1;
  return {
    ...state,
    chips,
    pot: 0,
    phase: done ? 'finished' : 'showdown',
    lastWinnerId: winnerId,
    lastWinningHandName: handName,
    lastAction: actionDesc,
    done,
  };
}

function resolveBestAmongActive(state: TeenPattiState, callerId?: string): TeenPattiState {
  const active = getActivePlayers(state);
  let bestPlayer = active[0]!;
  let bestRank = evaluateTeenPattiHand(state.hands[bestPlayer]!);
  for (const p of active.slice(1)) {
    const r = evaluateTeenPattiHand(state.hands[p]!);
    const cmp = compareTeenPattiHands(r, bestRank);
    // In Teen Patti Show between 2 players, ties favor the challenged (non-caller) player
    if (cmp > 0 || (cmp === 0 && bestPlayer === callerId)) {
      bestPlayer = p;
      bestRank = r;
    }
  }
  return awardPot(
    state,
    bestPlayer,
    bestRank.name,
    `Showdown! ${bestPlayer} won ${state.pot} chips with ${bestRank.name}!`
  );
}

export const teenPattiGame: Game<TeenPattiState, TeenPattiMove, TeenPattiSettings> = {
  setup(players, settings, rng) {
    const seated = players.slice(0, 5);
    const startingChips = Math.min(10000, Math.max(100, settings?.startingChips ?? 1000));
    const maxDeals = Math.min(12, Math.max(1, settings?.maxDeals ?? 6));
    const chips = Object.fromEntries(seated.map((p) => [p, startingChips]));
    return startDeal(seated, chips, 1, maxDeals, 10, 'Play chips only — Boot paid, 3 cards dealt!', rng);
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (state.phase === 'showdown') {
      return move.type === 'next_deal' ? null : 'Start next deal';
    }
    const active = state.players[state.turnIndex];
    if (player !== active || state.folded[player]) return 'Wait for your betting turn';

    if (move.type === 'see_cards') {
      return state.seen[player] ? 'Cards are already seen' : null;
    }
    if (move.type === 'pack' || move.type === 'bet') return null;

    const remaining = getActivePlayers(state);
    if (move.type === 'sideshow') {
      if (remaining.length < 3) return 'Sideshow requires 3+ active players (use Show for 2)';
      if (!state.seen[player]) return 'Must see cards before requesting a sideshow';
      const prev = prevActivePlayer(state, state.turnIndex);
      if (!prev || !state.seen[prev]) return 'Previous active player must also be Seen for sideshow';
      return null;
    }
    if (move.type === 'show') {
      if (remaining.length !== 2) return 'Show is allowed when only 2 active players remain';
      return null;
    }
    return 'Invalid move';
  },

  apply(state, player, move, rng) {
    if (move.type === 'next_deal') {
      const nextDeal = state.deal + 1;
      const st = startDeal(
        state.players,
        state.chips,
        nextDeal,
        state.maxDeals,
        state.bootAmount,
        `Deal #${nextDeal} — Boot placed!`,
        rng
      );
      if (st.folded[st.players[st.turnIndex]!]) {
        st.turnIndex = nextActiveIndex(st, st.turnIndex);
      }
      return st;
    }

    if (move.type === 'see_cards') {
      return {
        ...state,
        seen: { ...state.seen, [player]: true },
        lastAction: `${player} looked at their cards (now Seen).`,
      };
    }

    if (move.type === 'pack') {
      const folded = { ...state.folded, [player]: true };
      const updated = { ...state, folded };
      const active = getActivePlayers(updated);
      if (active.length === 1) {
        return awardPot(updated, active[0]!, 'By Pack', `${active[0]} took ${state.pot} chips after all others packed!`);
      }
      return {
        ...updated,
        turnIndex: nextActiveIndex(updated, state.turnIndex),
        lastAction: `${player} packed.`,
      };
    }

    const isSeen = Boolean(state.seen[player]);
    const stake = move.type === 'bet' && move.raise ? state.currentStake * 2 : state.currentStake;
    const costRaw = isSeen ? stake * 2 : stake;
    const paid = Math.min(state.chips[player] ?? 0, costRaw);
    const chips = { ...state.chips, [player]: (state.chips[player] ?? 0) - paid };
    const pot = state.pot + paid;

    if (move.type === 'show' || pot >= state.potLimit) {
      return resolveBestAmongActive({ ...state, chips, pot, currentStake: stake }, player);
    }

    if (move.type === 'sideshow') {
      const prev = prevActivePlayer(state, state.turnIndex)!;
      const cmp = compareTeenPattiHands(
        evaluateTeenPattiHand(state.hands[player]!),
        evaluateTeenPattiHand(state.hands[prev]!)
      );
      const loser = cmp > 0 ? prev : player;
      const folded = { ...state.folded, [loser]: true };
      const updated = { ...state, chips, pot, folded, currentStake: stake };
      return {
        ...updated,
        turnIndex: nextActiveIndex(updated, state.turnIndex),
        lastAction: `Sideshow (${player} vs ${prev}): ${loser} packed!`,
      };
    }

    return {
      ...state,
      chips,
      pot,
      currentStake: stake,
      turnIndex: nextActiveIndex(state, state.turnIndex),
      lastAction: `${player} played ${isSeen ? 'Chaal' : 'Blind'} (${paid} chips).`,
    };
  },

  onTimeout(state, rng) {
    if (state.done || state.phase === 'finished') return state;
    if (state.phase === 'showdown') {
      return teenPattiGame.apply(state, state.players[0]!, { type: 'next_deal' }, rng);
    }
    const active = state.players[state.turnIndex]!;
    return teenPattiGame.apply(state, active, { type: 'pack' }, rng);
  },

  view(state, player) {
    const isReveal = state.phase === 'showdown' || state.phase === 'finished';
    const isSeenByViewer = Boolean(state.seen[player]);
    const activeCount = getActivePlayers(state).length;
    const prev = prevActivePlayer(state, state.turnIndex);
    const canSideshow =
      state.phase === 'betting' &&
      player === state.players[state.turnIndex] &&
      activeCount >= 3 &&
      isSeenByViewer &&
      Boolean(prev && state.seen[prev]);
    const result = state.done ? teenPattiGame.result(state) : null;

    return {
      players: state.players,
      activePlayerId: state.players[state.turnIndex] ?? null,
      chips: state.chips,
      pot: state.pot,
      currentStake: state.currentStake,
      deal: state.deal,
      maxDeals: state.maxDeals,
      phase: state.phase,
      seen: state.seen,
      folded: state.folded,
      activeCount,
      canSideshow,
      canShow: state.phase === 'betting' && activeCount === 2,
      // Strict secrecy: Blind players cannot even see their OWN cards until calling see_cards!
      ownCards: isReveal || isSeenByViewer ? state.hands[player] ?? null : null,
      revealedHands: isReveal
        ? Object.fromEntries(
            state.players.filter((p) => !state.folded[p]).map((p) => [p, state.hands[p]!])
          )
        : null,
      lastWinnerId: state.lastWinnerId,
      lastWinningHandName: state.lastWinningHandName,
      lastAction: state.lastAction,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.chips, { rankOrder: 'desc' });
  },
};
