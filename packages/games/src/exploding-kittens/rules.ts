import { sanitizeHandsForViewer, type Game, type Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type EkCardType =
  | 'exploding_kitten'
  | 'defuse'
  | 'skip'
  | 'attack'
  | 'shuffle'
  | 'see_future'
  | 'favor'
  | 'nope'
  | 'tacocat'
  | 'cattermelon'
  | 'beard_cat'
  | 'rainbow_cat';

export interface EkCard {
  id: string;
  type: EkCardType;
}

export interface EkState {
  players: string[];
  alive: string[];
  turnIndex: number;
  turnsRemaining: number;
  phase: 'play' | 'favor_give' | 'reinsert' | 'finished';
  hands: Record<string, EkCard[]>;
  drawPile: EkCard[];
  discard: EkCard[];
  peekedBy: Record<string, EkCard[]>;
  favorTarget: { requester: string; target: string } | null;
  reinsertPlayer: string | null;
  winnerId: string | null;
  lastAction: string;
  done: boolean;
}

export type EkMove =
  | { type: 'play_card'; cardId: string; targetId?: string; secondCardId?: string }
  | { type: 'draw_card' }
  | { type: 'give_favor'; cardId: string }
  | { type: 'reinsert_kitten'; depth: number };

const BASE_COUNTS: Array<[EkCardType, number]> = [
  ['skip', 4],
  ['attack', 4],
  ['shuffle', 4],
  ['see_future', 5],
  ['favor', 4],
  ['nope', 5],
  ['tacocat', 4],
  ['cattermelon', 4],
  ['beard_cat', 4],
  ['rainbow_cat', 4],
];

function advanceTurn(state: EkState, turnsForNext = 1): Pick<EkState, 'turnIndex' | 'turnsRemaining'> {
  const nextIdx = (state.turnIndex + 1) % state.alive.length;
  return { turnIndex: nextIdx, turnsRemaining: turnsForNext };
}

export const explodingKittensGame: Game<EkState, EkMove, Record<string, unknown>> = {
  setup(players, _settings, rng) {
    let seq = 0;
    const pool: EkCard[] = [];
    for (const [type, count] of BASE_COUNTS) {
      for (let i = 0; i < count; i++) pool.push({ id: `ek-${seq++}`, type });
    }
    const shuffled = rng.shuffle(pool);
    const hands: Record<string, EkCard[]> = {};
    for (const p of players) {
      hands[p] = [...shuffled.splice(0, 7), { id: `ek-${seq++}`, type: 'defuse' }];
    }
    const extraDefuses = Math.max(0, 6 - players.length);
    for (let i = 0; i < extraDefuses; i++) {
      shuffled.push({ id: `ek-${seq++}`, type: 'defuse' });
    }
    for (let i = 0; i < players.length - 1; i++) {
      shuffled.push({ id: `ek-${seq++}`, type: 'exploding_kitten' });
    }
    const drawPile = rng.shuffle(shuffled);
    return {
      players: [...players],
      alive: [...players],
      turnIndex: 0,
      turnsRemaining: 1,
      phase: 'play',
      hands,
      drawPile,
      discard: [],
      peekedBy: {},
      favorTarget: null,
      reinsertPlayer: null,
      winnerId: null,
      lastAction: 'Game started! Avoid the Exploding Kittens.',
      done: false,
    };
  },
  validate: (state, player) =>
    !state.done && state.alive.includes(player) ? null : 'Invalid',
  apply(state, player, move, rng) {
    return ((): { state: EkState; events: unknown[] } => {
    if (state.done || !state.alive.includes(player)) return { state, events: [] };

    if (state.phase === 'favor_give') {
      if (!state.favorTarget || player !== state.favorTarget.target) return { state, events: [] };
      if (move.type !== 'give_favor') return { state, events: [] };
      const targetHand = state.hands[player] ?? [];
      const idx = targetHand.findIndex((c) => c.id === move.cardId);
      if (idx < 0) return { state, events: [] };
      const given = targetHand[idx]!;
      const hands = {
        ...state.hands,
        [player]: targetHand.filter((_, i) => i !== idx),
        [state.favorTarget.requester]: [...(state.hands[state.favorTarget.requester] ?? []), given],
      };
      return {
        state: {
          ...state,
          hands,
          phase: 'play',
          favorTarget: null,
          lastAction: `${player} gave a card to ${state.favorTarget.requester}.`,
        },
        events: [{ type: 'favor_given', from: player, to: state.favorTarget.requester }],
      };
    }

    if (state.phase === 'reinsert') {
      if (player !== state.reinsertPlayer || move.type !== 'reinsert_kitten') {
        return { state, events: [] };
      }
      const depth = Math.max(0, Math.min(state.drawPile.length, Math.floor(move.depth)));
      const drawPile = [...state.drawPile];
      drawPile.splice(depth, 0, { id: `ek-re-${state.discard.length}`, type: 'exploding_kitten' });
      const next =
        state.turnsRemaining > 1
          ? { turnIndex: state.turnIndex, turnsRemaining: state.turnsRemaining - 1 }
          : advanceTurn(state, 1);
      return {
        state: {
          ...state,
          drawPile,
          phase: 'play',
          reinsertPlayer: null,
          ...next,
          lastAction: `${player} defused the Exploding Kitten and reinserted it.`,
        },
        events: [{ type: 'kitten_defused', player }],
      };
    }

    const currentPlayer = state.alive[state.turnIndex]!;
    if (player !== currentPlayer) return { state, events: [] };

    if (move.type === 'play_card') {
      const hand = state.hands[player] ?? [];
      const idx = hand.findIndex((c) => c.id === move.cardId);
      if (idx < 0) return { state, events: [] };
      const card = hand[idx]!;
      if (card.type === 'defuse' || card.type === 'exploding_kitten' || card.type === 'nope') {
        return { state, events: [] };
      }

      const isCat =
        card.type === 'tacocat' ||
        card.type === 'cattermelon' ||
        card.type === 'beard_cat' ||
        card.type === 'rainbow_cat';

      if (isCat) {
        const second = hand.find((c) => c.id === move.secondCardId && c.id !== card.id && c.type === card.type);
        const targetId = move.targetId;
        if (!second || !targetId || targetId === player || !state.alive.includes(targetId)) {
          return { state, events: [] };
        }
        const targetHand = state.hands[targetId] ?? [];
        const nextHand = hand.filter((c) => c.id !== card.id && c.id !== second.id);
        const hands = { ...state.hands, [player]: nextHand };
        if (targetHand.length > 0) {
          const stealIdx = rng.int(targetHand.length);
          const stolen = targetHand[stealIdx]!;
          hands[targetId] = targetHand.filter((_, i) => i !== stealIdx);
          hands[player] = [...nextHand, stolen];
        }
        return {
          state: {
            ...state,
            hands,
            discard: [...state.discard, card, second],
            lastAction: `${player} played a ${card.type} pair to steal from ${targetId}!`,
          },
          events: [{ type: 'cat_pair', player, targetId }],
        };
      }

      const nextHand = hand.filter((_, i) => i !== idx);
      const hands = { ...state.hands, [player]: nextHand };
      const discard = [...state.discard, card];

      if (card.type === 'skip') {
        const next =
          state.turnsRemaining > 1
            ? { turnIndex: state.turnIndex, turnsRemaining: state.turnsRemaining - 1 }
            : advanceTurn(state, 1);
        return {
          state: {
            ...state,
            hands,
            discard,
            peekedBy: {},
            ...next,
            lastAction: `${player} played Skip.`,
          },
          events: [{ type: 'skip', player }],
        };
      }

      if (card.type === 'attack') {
        const nextTurns = (state.turnsRemaining > 1 ? state.turnsRemaining : 0) + 2;
        const next = advanceTurn(state, nextTurns);
        return {
          state: {
            ...state,
            hands,
            discard,
            peekedBy: {},
            ...next,
            lastAction: `${player} played Attack! Next player takes ${nextTurns} turns.`,
          },
          events: [{ type: 'attack', player, nextTurns }],
        };
      }

      if (card.type === 'shuffle') {
        return {
          state: {
            ...state,
            hands,
            discard,
            drawPile: rng.shuffle(state.drawPile),
            lastAction: `${player} shuffled the Draw Pile.`,
          },
          events: [{ type: 'shuffle', player }],
        };
      }

      if (card.type === 'see_future') {
        const top3 = state.drawPile.slice(0, 3);
        return {
          state: {
            ...state,
            hands,
            discard,
            peekedBy: { ...state.peekedBy, [player]: top3 },
            lastAction: `${player} peeked at the top 3 cards.`,
          },
          events: [{ type: 'see_future', player }],
        };
      }

      if (card.type === 'favor') {
        const targetId = move.targetId ?? state.alive.find((p) => p !== player);
        if (!targetId || targetId === player || !state.alive.includes(targetId)) {
          return { state, events: [] };
        }
        if ((hands[targetId] ?? []).length === 0) {
          return {
            state: { ...state, hands, discard, lastAction: `${player} played Favor on ${targetId} (empty hand).` },
            events: [{ type: 'favor', player, targetId }],
          };
        }
        return {
          state: {
            ...state,
            hands,
            discard,
            phase: 'favor_give',
            favorTarget: { requester: player, target: targetId },
            lastAction: `${player} asked ${targetId} for a Favor.`,
          },
          events: [{ type: 'favor', player, targetId }],
        };
      }
    }

    if (move.type === 'draw_card') {
      if (state.drawPile.length === 0) {
        const next = advanceTurn(state, 1);
        return { state: { ...state, ...next, lastAction: 'Draw pile empty.' }, events: [] };
      }
      const drawPile = [...state.drawPile];
      const drawn = drawPile.shift()!;
      if (drawn.type === 'exploding_kitten') {
        const hand = state.hands[player] ?? [];
        const defuseIdx = hand.findIndex((c) => c.type === 'defuse');
        if (defuseIdx >= 0) {
          const defuse = hand[defuseIdx]!;
          const hands = { ...state.hands, [player]: hand.filter((_, i) => i !== defuseIdx) };
          return {
            state: {
              ...state,
              hands,
              drawPile,
              discard: [...state.discard, defuse],
              phase: 'reinsert',
              reinsertPlayer: player,
              peekedBy: {},
              lastAction: `${player} drew an Exploding Kitten and used Defuse!`,
            },
            events: [{ type: 'kitten_drawn', player, defused: true }],
          };
        }
        const alive = state.alive.filter((p) => p !== player);
        const discard = [...state.discard, drawn];
        if (alive.length === 1) {
          return {
            state: {
              ...state,
              alive,
              drawPile,
              discard,
              phase: 'finished',
              winnerId: alive[0]!,
              done: true,
              lastAction: `${player} exploded! ${alive[0]} is the last survivor!`,
            },
            events: [{ type: 'player_exploded', player }],
          };
        }
        const turnIndex = state.turnIndex % alive.length;
        return {
          state: {
            ...state,
            alive,
            drawPile,
            discard,
            turnIndex,
            turnsRemaining: 1,
            peekedBy: {},
            lastAction: `${player} exploded! ${alive.length} players remain.`,
          },
          events: [{ type: 'player_exploded', player }],
        };
      }

      const hands = { ...state.hands, [player]: [...(state.hands[player] ?? []), drawn] };
      const next =
        state.turnsRemaining > 1
          ? { turnIndex: state.turnIndex, turnsRemaining: state.turnsRemaining - 1 }
          : advanceTurn(state, 1);
      return {
        state: {
          ...state,
          hands,
          drawPile,
          peekedBy: {},
          ...next,
          lastAction: `${player} drew a card safely.`,
        },
        events: [{ type: 'draw_safe', player }],
      };
    }

    return { state, events: [] };
    })().state;
  },
  view(state, viewer) {
    return {
      players: state.players,
      alive: state.alive,
      currentPlayer: state.alive[state.turnIndex] ?? null,
      turnsRemaining: state.turnsRemaining,
      phase: state.phase,
      hands: sanitizeHandsForViewer(state.hands, viewer),
      drawPileCount: state.drawPile.length,
      peeked: state.peekedBy[viewer] ?? null,
      favorTarget: state.favorTarget,
      reinsertPlayer: state.reinsertPlayer,
      winnerId: state.winnerId,
      lastAction: state.lastAction,
      done: state.done,
    };
  },
  result(state) {
    if (!state.done) return null;
    const scores: Record<string, number> = {};
    for (const p of state.players) scores[p] = p === state.winnerId ? 1 : 0;
    return buildScoreResult(state.players, scores);
  },
  onTimeout(state, rng) {
    if (state.done) return state;
    if (state.phase === 'reinsert' && state.reinsertPlayer) {
      const depth = rng.int(state.drawPile.length + 1);
      return explodingKittensGame.apply(state, state.reinsertPlayer, { type: 'reinsert_kitten', depth }, rng);
    }
    if (state.phase === 'favor_give' && state.favorTarget) {
      const targetHand = state.hands[state.favorTarget.target] ?? [];
      if (targetHand.length > 0) {
        return explodingKittensGame.apply(state, state.favorTarget.target, { type: 'give_favor', cardId: targetHand[0]!.id }, rng);
      }
    }
    const cur = state.alive[state.turnIndex];
    if (cur) {
      return explodingKittensGame.apply(state, cur, { type: 'draw_card' }, rng);
    }
    return state;
  },
};
