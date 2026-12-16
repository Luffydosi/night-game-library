import {
  createStandard52Deck,
  sanitizeHandsForViewer,
  type Game,
  type PlayingCard,
  type Rng,
  type Suit,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type PassDirection = 'left' | 'right' | 'across' | 'skip2' | 'hold';

export interface HeartsTrickPlay {
  playerId: string;
  card: PlayingCard;
}

export interface HeartsState {
  players: string[];
  dealNumber: number;
  targetScore: number;
  passDirection: PassDirection;
  phase: 'pass' | 'play' | 'finished';
  hands: Record<string, PlayingCard[]>;
  pendingPasses: Record<string, PlayingCard[]>;
  turnIndex: number;
  trickNumber: number;
  totalTricksInDeal: number;
  starterCardId: string;
  currentTrick: HeartsTrickPlay[];
  ledSuit: Suit | null;
  heartsBroken: boolean;
  dealPoints: Record<string, number>;
  scores: Record<string, number>;
  lastDealSummary: string;
  done: boolean;
}

export type HeartsMove =
  | { type: 'pass_cards'; cardIds: string[] }
  | { type: 'play_card'; cardId: string };

export interface HeartsSettings {
  targetScore?: number;
}

function getPassDirection(playerCount: number, dealNumber: number): PassDirection {
  const idx = (dealNumber - 1) % (playerCount === 3 ? 3 : 4);
  if (playerCount === 3) {
    return (['left', 'right', 'hold'] as const)[idx]!;
  }
  if (playerCount === 5) {
    return (['left', 'right', 'skip2', 'hold'] as const)[idx]!;
  }
  return (['left', 'right', 'across', 'hold'] as const)[idx]!;
}

function getPassOffset(dir: PassDirection, count: number): number {
  if (dir === 'left') return 1;
  if (dir === 'right') return count - 1;
  if (dir === 'across') return Math.floor(count / 2);
  if (dir === 'skip2') return 2;
  return 0;
}

function isPointCard(c: PlayingCard): boolean {
  return c.suit === 'hearts' || (c.suit === 'spades' && c.rank === 'Q');
}

function cardPointValue(c: PlayingCard): number {
  if (c.suit === 'hearts') return 1;
  if (c.suit === 'spades' && c.rank === 'Q') return 13;
  return 0;
}

export function isLegalHeartsCard(
  card: PlayingCard,
  hand: readonly PlayingCard[],
  state: Pick<HeartsState, 'trickNumber' | 'currentTrick' | 'ledSuit' | 'heartsBroken' | 'starterCardId'>
): boolean {
  if (state.trickNumber === 1 && state.currentTrick.length === 0) {
    return card.id === state.starterCardId;
  }
  if (state.ledSuit !== null) {
    const hasLed = hand.some((c) => c.suit === state.ledSuit);
    if (hasLed) return card.suit === state.ledSuit;
    if (state.trickNumber === 1) {
      const hasNonPoint = hand.some((c) => !isPointCard(c));
      if (hasNonPoint && isPointCard(card)) return false;
    }
    return true;
  }
  // Leading tricks 2+
  if (!state.heartsBroken) {
    const hasNonHeart = hand.some((c) => c.suit !== 'hearts');
    if (hasNonHeart && card.suit === 'hearts') return false;
  }
  return true;
}

function setupDeal(
  players: string[],
  scores: Record<string, number>,
  dealNumber: number,
  targetScore: number,
  lastDealSummary: string,
  rng: Rng
): HeartsState {
  let deck = createStandard52Deck({ aceHigh: true });
  if (players.length === 3) {
    deck = deck.filter((c) => !(c.suit === 'diamonds' && c.rank === '2'));
  } else if (players.length === 5) {
    deck = deck.filter(
      (c) =>
        !(c.suit === 'diamonds' && c.rank === '2') &&
        !(c.suit === 'clubs' && c.rank === '2')
    );
  }
  deck = rng.shuffle(deck);
  const handSize = Math.floor(deck.length / players.length);
  const hands: Record<string, PlayingCard[]> = {};
  let cursor = 0;
  for (const p of players) {
    hands[p] = deck.slice(cursor, cursor + handSize);
    cursor += handSize;
  }

  const starterCardId = players.length === 5 ? '0:clubs:3' : '0:clubs:2';
  const passDirection = getPassDirection(players.length, dealNumber);
  const leadIdx = players.findIndex((p) => hands[p]!.some((c) => c.id === starterCardId));

  return {
    players: players.slice(),
    dealNumber,
    targetScore,
    passDirection,
    phase: passDirection === 'hold' ? 'play' : 'pass',
    hands,
    pendingPasses: {},
    turnIndex: leadIdx >= 0 ? leadIdx : 0,
    trickNumber: 1,
    totalTricksInDeal: handSize,
    starterCardId,
    currentTrick: [],
    ledSuit: null,
    heartsBroken: false,
    dealPoints: Object.fromEntries(players.map((p) => [p, 0])),
    scores: { ...scores },
    lastDealSummary,
    done: false,
  };
}

export const heartsGame: Game<HeartsState, HeartsMove, HeartsSettings> = {
  setup(players, settings, rng) {
    const seated = players.slice(0, 5);
    const targetScore = Math.min(200, Math.max(26, settings?.targetScore ?? 100));
    return setupDeal(
      seated,
      Object.fromEntries(seated.map((p) => [p, 0])),
      1,
      targetScore,
      'Hearts Deal #1 started.',
      rng
    );
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (!state.players.includes(player)) return 'Not a seated player';

    if (state.phase === 'pass') {
      if (move.type !== 'pass_cards') return 'Select 3 cards to pass';
      if (player in state.pendingPasses) return 'Already selected pass cards';
      if (!Array.isArray(move.cardIds) || move.cardIds.length !== 3) {
        return 'Must pass exactly 3 cards';
      }
      if (new Set(move.cardIds).size !== 3) return 'Duplicate card selection';
      const hand = state.hands[player] ?? [];
      for (const cid of move.cardIds) {
        if (!hand.some((c) => c.id === cid)) return 'Card not in your hand';
      }
      return null;
    }

    const active = state.players[state.turnIndex];
    if (player !== active) return 'Wait for your turn';
    if (move.type !== 'play_card') return 'Play a card';
    const hand = state.hands[player] ?? [];
    const card = hand.find((c) => c.id === move.cardId);
    if (!card) return 'Card not in your hand';
    if (!isLegalHeartsCard(card, hand, state)) {
      return 'Illegal Hearts play for current trick state';
    }
    return null;
  },

  apply(state, player, move, rng) {
    if (move.type === 'pass_cards') {
      const hand = state.hands[player]!;
      const passSet = new Set(move.cardIds);
      const passed = hand.filter((c) => passSet.has(c.id));
      const pendingPasses = { ...state.pendingPasses, [player]: passed };
      if (Object.keys(pendingPasses).length < state.players.length) {
        return { ...state, pendingPasses };
      }

      const offset = getPassOffset(state.passDirection, state.players.length);
      const nextHands: Record<string, PlayingCard[]> = {};
      for (let i = 0; i < state.players.length; i++) {
        const p = state.players[i]!;
        const passOutIds = new Set(pendingPasses[p]!.map((c) => c.id));
        const senderIdx = (i - offset + state.players.length) % state.players.length;
        const sender = state.players[senderIdx]!;
        nextHands[p] = [
          ...state.hands[p]!.filter((c) => !passSetMatch(passOutIds, c.id)),
          ...pendingPasses[sender]!,
        ];
      }
      const leadIdx = state.players.findIndex((p) =>
        nextHands[p]!.some((c) => c.id === state.starterCardId)
      );
      return {
        ...state,
        hands: nextHands,
        pendingPasses: {},
        phase: 'play',
        turnIndex: leadIdx >= 0 ? leadIdx : 0,
      };
    }

    const hand = state.hands[player]!;
    const card = hand.find((c) => c.id === move.cardId)!;
    const nextHands = {
      ...state.hands,
      [player]: hand.filter((c) => c.id !== card.id),
    };
    const ledSuit = state.ledSuit ?? card.suit;
    const heartsBroken = state.heartsBroken || isPointCard(card);
    const currentTrick = [...state.currentTrick, { playerId: player, card }];

    if (currentTrick.length < state.players.length) {
      return {
        ...state,
        hands: nextHands,
        currentTrick,
        ledSuit,
        heartsBroken,
        turnIndex: (state.turnIndex + 1) % state.players.length,
      };
    }

    // Resolve trick
    let winningPlay = currentTrick[0]!;
    for (const play of currentTrick) {
      if (play.card.suit === ledSuit && play.card.value > winningPlay.card.value) {
        winningPlay = play;
      }
    }
    const pts = currentTrick.reduce((sum, play) => sum + cardPointValue(play.card), 0);
    const dealPoints = {
      ...state.dealPoints,
      [winningPlay.playerId]: (state.dealPoints[winningPlay.playerId] ?? 0) + pts,
    };

    if (state.trickNumber < state.totalTricksInDeal) {
      return {
        ...state,
        hands: nextHands,
        currentTrick: [],
        ledSuit: null,
        heartsBroken,
        dealPoints,
        trickNumber: state.trickNumber + 1,
        turnIndex: state.players.indexOf(winningPlay.playerId),
      };
    }

    // End of Deal scoring + Shoot the Moon check (all 26 points)
    const moonShooter = state.players.find((p) => (dealPoints[p] ?? 0) === 26);
    const nextScores = { ...state.scores };
    if (moonShooter) {
      for (const p of state.players) {
        nextScores[p] = (nextScores[p] ?? 0) + (p === moonShooter ? 0 : 26);
      }
    } else {
      for (const p of state.players) {
        nextScores[p] = (nextScores[p] ?? 0) + (dealPoints[p] ?? 0);
      }
    }

    const hitTarget = state.players.some((p) => (nextScores[p] ?? 0) >= state.targetScore);
    const summary = moonShooter
      ? `${moonShooter} SHOT THE MOON! +26 to everyone else!`
      : `Deal #${state.dealNumber} complete.`;

    if (hitTarget || state.dealNumber >= 12) {
      return {
        ...state,
        hands: nextHands,
        currentTrick: [],
        ledSuit: null,
        heartsBroken,
        dealPoints,
        scores: nextScores,
        lastDealSummary: summary,
        phase: 'finished',
        done: true,
      };
    }

    return setupDeal(
      state.players,
      nextScores,
      state.dealNumber + 1,
      state.targetScore,
      summary,
      rng
    );
  },

  onTimeout(state, rng) {
    if (state.done || state.phase === 'finished') return state;
    if (state.phase === 'pass') {
      let next = state;
      for (const p of state.players) {
        if (!(p in next.pendingPasses)) {
          const cardIds = next.hands[p]!.slice(0, 3).map((c) => c.id);
          next = heartsGame.apply(next, p, { type: 'pass_cards', cardIds }, rng);
        }
      }
      return next;
    }
    const active = state.players[state.turnIndex]!;
    const hand = state.hands[active] ?? [];
    const legal = hand.find((c) => isLegalHeartsCard(c, hand, state)) ?? hand[0];
    return legal ? heartsGame.apply(state, active, { type: 'play_card', cardId: legal.id }, rng) : state;
  },

  view(state, player) {
    const result = state.done ? heartsGame.result(state) : null;
    return {
      players: state.players,
      activePlayerId: state.players[state.turnIndex] ?? null,
      dealNumber: state.dealNumber,
      targetScore: state.targetScore,
      passDirection: state.passDirection,
      phase: state.phase,
      hands: sanitizeHandsForViewer(state.hands, player),
      passedPlayers: Object.keys(state.pendingPasses),
      ownPassedIds: (state.pendingPasses[player] ?? []).map((c) => c.id),
      trickNumber: state.trickNumber,
      totalTricksInDeal: state.totalTricksInDeal,
      currentTrick: state.currentTrick,
      ledSuit: state.ledSuit,
      heartsBroken: state.heartsBroken,
      dealPoints: state.dealPoints,
      scores: state.scores,
      lastDealSummary: state.lastDealSummary,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores, { rankOrder: 'asc' });
  },
};

function passSetMatch(set: Set<string>, id: string): boolean {
  return set.has(id);
}
