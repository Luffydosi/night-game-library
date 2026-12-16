import { sanitizeHandsForViewer, type Game, type Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type UnoColor = 'red' | 'yellow' | 'green' | 'blue';
export type UnoValue =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'wild4';

export interface UnoCard {
  id: string;
  color: UnoColor | 'wild';
  value: UnoValue;
}

export interface UnoState {
  players: string[];
  turnIndex: number;
  direction: 1 | -1;
  hands: Record<string, UnoCard[]>;
  stock: UnoCard[];
  discard: UnoCard[];
  activeColor: UnoColor;
  drawnPlayableId: string | null;
  pendingWild4: {
    playedBy: string;
    targetPlayer: string;
    wasBluff: boolean;
  } | null;
  unoCalled: Record<string, boolean>;
  unoVulnerable: string | null;
  scores: Record<string, number>;
  targetScore: number;
  round: number;
  lastAction: string;
  done: boolean;
}

export type UnoMove =
  | { type: 'play_card'; cardId: string; chosenColor?: UnoColor }
  | { type: 'draw_card' }
  | { type: 'pass_drawn' }
  | { type: 'challenge_wild4' }
  | { type: 'accept_wild4' }
  | { type: 'call_uno' }
  | { type: 'catch_uno'; targetId: string };

const COLORS: UnoColor[] = ['red', 'yellow', 'green', 'blue'];

export function createUnoDeck(rng: Rng): UnoCard[] {
  const deck: UnoCard[] = [];
  let seq = 0;
  for (const color of COLORS) {
    deck.push({ id: `uno-${seq++}`, color, value: '0' });
    const doubled: UnoValue[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'reverse', 'draw2'];
    for (const value of doubled) {
      deck.push({ id: `uno-${seq++}`, color, value });
      deck.push({ id: `uno-${seq++}`, color, value });
    }
  }
  for (let i = 0; i < 4; i++) {
    deck.push({ id: `uno-${seq++}`, color: 'wild', value: 'wild' });
    deck.push({ id: `uno-${seq++}`, color: 'wild', value: 'wild4' });
  }
  return rng.shuffle(deck);
}

function cardPoints(c: UnoCard): number {
  if (c.value === 'wild' || c.value === 'wild4') return 50;
  if (c.value === 'skip' || c.value === 'reverse' || c.value === 'draw2') return 20;
  return Number(c.value);
}

function nextIndex(players: readonly string[], current: number, dir: 1 | -1, steps = 1): number {
  const n = players.length;
  return (((current + dir * steps) % n) + n) % n;
}

function drawFromStock(state: UnoState, count: number, rng: Rng): { cards: UnoCard[]; stock: UnoCard[]; discard: UnoCard[] } {
  let stock = [...state.stock];
  let discard = [...state.discard];
  const cards: UnoCard[] = [];
  for (let i = 0; i < count; i++) {
    if (stock.length === 0) {
      if (discard.length <= 1) break;
      const top = discard.pop()!;
      stock = rng.shuffle(discard);
      discard = [top];
    }
    const c = stock.pop();
    if (c) cards.push(c);
  }
  return { cards, stock, discard };
}

export function isPlayableUnoCard(card: UnoCard, top: UnoCard, activeColor: UnoColor): boolean {
  if (card.color === 'wild') return true;
  if (card.color === activeColor) return true;
  return card.value === top.value;
}

function dealUnoRound(
  players: readonly string[],
  scores: Record<string, number>,
  targetScore: number,
  round: number,
  rng: Rng,
  lastAction: string
): UnoState {
  const deck = createUnoDeck(rng);
  const hands: Record<string, UnoCard[]> = {};
  for (const p of players) hands[p] = deck.splice(0, 7);

  let starterIdx = deck.findIndex((c) => c.color !== 'wild' && c.value !== 'skip' && c.value !== 'reverse' && c.value !== 'draw2');
  if (starterIdx < 0) starterIdx = deck.findIndex((c) => c.color !== 'wild');
  const starter = deck.splice(Math.max(0, starterIdx), 1)[0]!;
  const activeColor: UnoColor = starter.color === 'wild' ? 'red' : starter.color;

  return {
    players: [...players],
    turnIndex: 0,
    direction: 1,
    hands,
    stock: deck,
    discard: [starter],
    activeColor,
    drawnPlayableId: null,
    pendingWild4: null,
    unoCalled: {},
    unoVulnerable: null,
    scores,
    targetScore,
    round,
    lastAction,
    done: false,
  };
}

export const unoGame: Game<UnoState, UnoMove, Record<string, unknown>> = {
  setup(players, settings, rng) {
    const rawTarget = Number(settings?.targetScore ?? 500);
    const targetScore = Number.isFinite(rawTarget) && rawTarget > 0 ? rawTarget : 500;
    const scores: Record<string, number> = {};
    for (const p of players) scores[p] = 0;
    return dealUnoRound(players, scores, targetScore, 1, rng, 'Round 1 started!');
  },
  validate: (state, player) =>
    !state.done && state.players.includes(player) ? null : 'Invalid',
  apply(state, player, move, rng) {
    return ((): { state: UnoState; events: unknown[] } => {
    if (state.done || !state.players.includes(player)) return { state, events: [] };

    if (move.type === 'call_uno') {
      const hand = state.hands[player] ?? [];
      if (hand.length <= 2) {
        return {
          state: {
            ...state,
            unoCalled: { ...state.unoCalled, [player]: true },
            unoVulnerable: state.unoVulnerable === player ? null : state.unoVulnerable,
            lastAction: `${player} called UNO!`,
          },
          events: [{ type: 'uno_called', player }],
        };
      }
      return { state, events: [] };
    }

    if (move.type === 'catch_uno') {
      if (state.unoVulnerable && state.unoVulnerable === move.targetId && move.targetId !== player) {
        const { cards, stock, discard } = drawFromStock(state, 2, rng);
        const hands = {
          ...state.hands,
          [move.targetId]: [...(state.hands[move.targetId] ?? []), ...cards],
        };
        return {
          state: {
            ...state,
            hands,
            stock,
            discard,
            unoVulnerable: null,
            lastAction: `${player} caught ${move.targetId} without UNO! (+2 cards)`,
          },
          events: [{ type: 'uno_caught', player, target: move.targetId }],
        };
      }
      return { state, events: [] };
    }

    const currentPlayer = state.players[state.turnIndex]!;

    if (state.pendingWild4) {
      if (player !== state.pendingWild4.targetPlayer) return { state, events: [] };
      if (move.type === 'accept_wild4') {
        const { cards, stock, discard } = drawFromStock(state, 4, rng);
        const hands = { ...state.hands, [player]: [...(state.hands[player] ?? []), ...cards] };
        const turnIndex = nextIndex(state.players, state.turnIndex, state.direction, 1);
        return {
          state: {
            ...state,
            hands,
            stock,
            discard,
            pendingWild4: null,
            turnIndex,
            lastAction: `${player} drew 4 cards.`,
          },
          events: [{ type: 'wild4_accepted', player }],
        };
      }
      if (move.type === 'challenge_wild4') {
        if (state.pendingWild4.wasBluff) {
          const { cards, stock, discard } = drawFromStock(state, 4, rng);
          const bluffer = state.pendingWild4.playedBy;
          const hands = { ...state.hands, [bluffer]: [...(state.hands[bluffer] ?? []), ...cards] };
          return {
            state: {
              ...state,
              hands,
              stock,
              discard,
              pendingWild4: null,
              lastAction: `${player} challenged Wild+4 and won! ${bluffer} drew 4.`,
            },
            events: [{ type: 'wild4_challenged', player, success: true }],
          };
        } else {
          const { cards, stock, discard } = drawFromStock(state, 6, rng);
          const hands = { ...state.hands, [player]: [...(state.hands[player] ?? []), ...cards] };
          const turnIndex = nextIndex(state.players, state.turnIndex, state.direction, 1);
          return {
            state: {
              ...state,
              hands,
              stock,
              discard,
              pendingWild4: null,
              turnIndex,
              lastAction: `${player} lost Wild+4 challenge and drew 6!`,
            },
            events: [{ type: 'wild4_challenged', player, success: false }],
          };
        }
      }
      return { state, events: [] };
    }

    if (player !== currentPlayer) return { state, events: [] };

    if (move.type === 'pass_drawn') {
      if (!state.drawnPlayableId) return { state, events: [] };
      const turnIndex = nextIndex(state.players, state.turnIndex, state.direction, 1);
      return {
        state: {
          ...state,
          drawnPlayableId: null,
          turnIndex,
          lastAction: `${player} kept the drawn card and passed.`,
        },
        events: [{ type: 'pass_drawn', player }],
      };
    }

    if (move.type === 'draw_card') {
      if (state.drawnPlayableId) return { state, events: [] };
      const { cards, stock, discard } = drawFromStock(state, 1, rng);
      if (cards.length === 0) {
        const turnIndex = nextIndex(state.players, state.turnIndex, state.direction, 1);
        return {
          state: { ...state, turnIndex, lastAction: `${player} passed (empty deck).` },
          events: [{ type: 'draw_empty', player }],
        };
      }
      const drawn = cards[0]!;
      const hand = [...(state.hands[player] ?? []), drawn];
      const hands = { ...state.hands, [player]: hand };
      const top = discard[discard.length - 1]!;
      if (isPlayableUnoCard(drawn, top, state.activeColor)) {
        return {
          state: {
            ...state,
            hands,
            stock,
            discard,
            drawnPlayableId: drawn.id,
            unoVulnerable: null,
            lastAction: `${player} drew a playable card.`,
          },
          events: [{ type: 'draw_card', player, playable: true }],
        };
      }
      const turnIndex = nextIndex(state.players, state.turnIndex, state.direction, 1);
      return {
        state: {
          ...state,
          hands,
          stock,
          discard,
          turnIndex,
          unoVulnerable: null,
          lastAction: `${player} drew 1 card.`,
        },
        events: [{ type: 'draw_card', player, playable: false }],
      };
    }

    if (move.type === 'play_card') {
      const hand = state.hands[player] ?? [];
      if (state.drawnPlayableId && move.cardId !== state.drawnPlayableId) {
        return { state, events: [] };
      }
      const idx = hand.findIndex((c) => c.id === move.cardId);
      if (idx < 0) return { state, events: [] };
      const card = hand[idx]!;
      const top = state.discard[state.discard.length - 1]!;
      if (!isPlayableUnoCard(card, top, state.activeColor)) return { state, events: [] };

      const nextHand = hand.filter((_, i) => i !== idx);
      const hands = { ...state.hands, [player]: nextHand };
      const discard = [...state.discard, card];
      const activeColor: UnoColor =
        card.color === 'wild' ? (move.chosenColor ?? 'red') : card.color;

      if (nextHand.length === 0) {
        let roundPts = 0;
        for (const p of state.players) {
          if (p === player) continue;
          for (const c of hands[p] ?? []) roundPts += cardPoints(c);
        }
        const scores = { ...state.scores, [player]: (state.scores[player] ?? 0) + roundPts };
        if (scores[player]! >= state.targetScore) {
          return {
            state: {
              ...state,
              hands,
              discard,
              activeColor,
              scores,
              done: true,
              lastAction: `${player} emptied their hand (+${roundPts}) and won the match!`,
            },
            events: [{ type: 'round_won', player, points: roundPts }],
          };
        }
        return {
          state: dealUnoRound(
            state.players,
            scores,
            state.targetScore,
            state.round + 1,
            rng,
            `${player} won Round ${state.round} (+${roundPts} pts)!`
          ),
          events: [{ type: 'round_won', player, points: roundPts }],
        };
      }

      const unoVulnerable = nextHand.length === 1 && !state.unoCalled[player] ? player : null;
      const unoCalled = nextHand.length === 1 ? state.unoCalled : { ...state.unoCalled, [player]: false };

      let direction = state.direction;
      let step = 1;
      let stock = state.stock;
      let nextDiscard = discard;
      let pendingWild4: UnoState['pendingWild4'] = null;

      if (card.value === 'reverse') {
        if (state.players.length === 2) {
          step = 2;
        } else {
          direction = (state.direction * -1) as 1 | -1;
        }
      } else if (card.value === 'skip') {
        step = 2;
      } else if (card.value === 'draw2') {
        const targetIdx = nextIndex(state.players, state.turnIndex, direction, 1);
        const targetId = state.players[targetIdx]!;
        const drawn = drawFromStock({ ...state, stock, discard: nextDiscard }, 2, rng);
        hands[targetId] = [...(hands[targetId] ?? []), ...drawn.cards];
        stock = drawn.stock;
        nextDiscard = drawn.discard;
        step = 2;
      } else if (card.value === 'wild4') {
        const targetIdx = nextIndex(state.players, state.turnIndex, direction, 1);
        const targetId = state.players[targetIdx]!;
        const wasBluff = hand.some((c) => c.id !== card.id && c.color === state.activeColor);
        pendingWild4 = { playedBy: player, targetPlayer: targetId, wasBluff };
      }

      const turnIndex = nextIndex(state.players, state.turnIndex, direction, step);

      return {
        state: {
          ...state,
          hands,
          stock,
          discard: nextDiscard,
          activeColor,
          direction,
          turnIndex,
          drawnPlayableId: null,
          pendingWild4,
          unoCalled,
          unoVulnerable,
          lastAction: `${player} played ${card.color === 'wild' ? `${card.value} (${activeColor})` : `${card.color} ${card.value}`}.`,
        },
        events: [{ type: 'play_card', player, cardId: card.id }],
      };
    }

    return { state, events: [] };
    })().state;
  },
  view(state, viewer) {
    return {
      players: state.players,
      turnIndex: state.turnIndex,
      currentPlayer: state.players[state.turnIndex],
      direction: state.direction,
      hands: sanitizeHandsForViewer(state.hands, viewer),
      stockCount: state.stock.length,
      topDiscard: state.discard[state.discard.length - 1],
      activeColor: state.activeColor,
      drawnPlayableId: state.players[state.turnIndex] === viewer ? state.drawnPlayableId : null,
      pendingWild4: state.pendingWild4
        ? { playedBy: state.pendingWild4.playedBy, targetPlayer: state.pendingWild4.targetPlayer }
        : null,
      unoVulnerable: state.unoVulnerable,
      scores: state.scores,
      targetScore: state.targetScore,
      round: state.round,
      lastAction: state.lastAction,
      done: state.done,
    };
  },
  result: (state) => (state.done ? buildScoreResult(state.players, state.scores) : null),
  onTimeout(state, rng) {
    if (state.done) return state;
    if (state.pendingWild4) {
      return unoGame.apply(state, state.pendingWild4.targetPlayer, { type: 'accept_wild4' }, rng);
    }
    const player = state.players[state.turnIndex]!;
    if (state.drawnPlayableId) {
      return unoGame.apply(state, player, { type: 'pass_drawn' }, rng);
    }
    const hand = state.hands[player] ?? [];
    const top = state.discard[state.discard.length - 1];
    if (top) {
      const playable = hand.find((c) => isPlayableUnoCard(c, top, state.activeColor));
      if (playable) {
        const chosenColor = COLORS[rng.int(COLORS.length)]!;
        return unoGame.apply(state, player, { type: 'play_card', cardId: playable.id, chosenColor }, rng);
      }
    }
    const afterDraw = unoGame.apply(state, player, { type: 'draw_card' }, rng);
    if (!afterDraw.done && afterDraw.drawnPlayableId && afterDraw.players[afterDraw.turnIndex] === player) {
      return unoGame.apply(afterDraw, player, { type: 'pass_drawn' }, rng);
    }
    return afterDraw;
  },
};
