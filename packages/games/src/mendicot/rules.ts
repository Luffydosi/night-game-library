import {
  createStandard52Deck,
  sanitizeHandsForViewer,
  type Game,
  type PlayingCard,
  type Rng,
  type Suit,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface MendicotPlay {
  playerId: string;
  card: PlayingCard;
}

export interface MendicotTrickSummary {
  trickNumber: number;
  plays: MendicotPlay[];
  winnerId: string;
  winningTeam: 0 | 1;
  mendisWon: number;
}

export interface MendicotState {
  players: [string, string, string, string];
  turnIndex: number;
  hands: Record<string, PlayingCard[]>;
  currentTrick: MendicotPlay[];
  ledSuit: Suit | null;
  trumpSuit: Suit | null;
  trumpSetterId: string | null;
  tricksWon: [number, number];
  mendisWon: [number, number];
  lastTrick: MendicotTrickSummary | null;
  winningTeam: 0 | 1 | null;
  isMendikotWhitewash: boolean;
  done: boolean;
}

export type MendicotMove = { type: 'play_card'; cardId: string };

export function teamForSeat(seatIndex: number): 0 | 1 {
  return (seatIndex % 2) as 0 | 1;
}

export function isLegalMendicotCard(
  card: PlayingCard,
  hand: readonly PlayingCard[],
  ledSuit: Suit | null
): boolean {
  if (!ledSuit) return true;
  const hasLed = hand.some((c) => c.suit === ledSuit);
  return !hasLed || card.suit === ledSuit;
}

export const mendicotGame: Game<MendicotState, MendicotMove, Record<string, unknown>> = {
  setup(players, _settings, rng) {
    const seated: [string, string, string, string] = [
      players[0]!,
      players[1]!,
      players[2]!,
      players[3]!,
    ];
    const deck = rng.shuffle(createStandard52Deck({ aceHigh: true }));
    const hands: Record<string, PlayingCard[]> = {
      [seated[0]]: deck.slice(0, 13),
      [seated[1]]: deck.slice(13, 26),
      [seated[2]]: deck.slice(26, 39),
      [seated[3]]: deck.slice(39, 52),
    };
    return {
      players: seated,
      turnIndex: 0,
      hands,
      currentTrick: [],
      ledSuit: null,
      trumpSuit: null,
      trumpSetterId: null,
      tricksWon: [0, 0],
      mendisWon: [0, 0],
      lastTrick: null,
      winningTeam: null,
      isMendikotWhitewash: false,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is finished';
    const active = state.players[state.turnIndex];
    if (player !== active) return 'Wait for your turn';
    if (move.type !== 'play_card') return 'Play a card';
    const hand = state.hands[player] ?? [];
    const card = hand.find((c) => c.id === move.cardId);
    if (!card) return 'Card is not in your hand';
    if (!isLegalMendicotCard(card, hand, state.ledSuit)) {
      return `Must follow led suit (${state.ledSuit})`;
    }
    return null;
  },

  apply(state, player, move) {
    const hand = state.hands[player]!;
    const card = hand.find((c) => c.id === move.cardId)!;
    const nextHand = hand.filter((c) => c.id !== card.id);
    const nextHands = { ...state.hands, [player]: nextHand };

    const ledSuit = state.ledSuit ?? card.suit;
    let trumpSuit = state.trumpSuit;
    let trumpSetterId = state.trumpSetterId;
    if (trumpSuit === null && state.currentTrick.length > 0 && card.suit !== ledSuit) {
      trumpSuit = card.suit;
      trumpSetterId = player;
    }

    const currentTrick = [...state.currentTrick, { playerId: player, card }];
    if (currentTrick.length < 4) {
      return {
        ...state,
        hands: nextHands,
        currentTrick,
        ledSuit,
        trumpSuit,
        trumpSetterId,
        turnIndex: (state.turnIndex + 1) % 4,
      };
    }

    const hasTrumpInTrick = trumpSuit !== null && currentTrick.some((p) => p.card.suit === trumpSuit);
    const targetSuit = hasTrumpInTrick ? trumpSuit! : ledSuit;
    let bestPlay = currentTrick[0]!;
    for (const p of currentTrick) {
      if (p.card.suit === targetSuit && (bestPlay.card.suit !== targetSuit || p.card.value > bestPlay.card.value)) {
        bestPlay = p;
      }
    }

    const winnerSeat = state.players.indexOf(bestPlay.playerId);
    const winnerTeam = teamForSeat(winnerSeat);
    const mendis = currentTrick.filter((p) => p.card.rank === '10').length;
    const tricksWon: [number, number] = [state.tricksWon[0], state.tricksWon[1]];
    const mendisWon: [number, number] = [state.mendisWon[0], state.mendisWon[1]];
    tricksWon[winnerTeam] += 1;
    mendisWon[winnerTeam] += mendis;

    const totalTricks = tricksWon[0] + tricksWon[1];
    const done = totalTricks >= 13;
    let winningTeam: 0 | 1 | null = null;
    let isMendikotWhitewash = false;
    if (done) {
      if (mendisWon[0] !== mendisWon[1]) {
        winningTeam = mendisWon[0] > mendisWon[1] ? 0 : 1;
      } else {
        winningTeam = tricksWon[0] > tricksWon[1] ? 0 : 1;
      }
      isMendikotWhitewash = mendisWon[winningTeam] === 4;
    }

    return {
      ...state,
      hands: nextHands,
      currentTrick: [],
      ledSuit: null,
      trumpSuit,
      trumpSetterId,
      tricksWon,
      mendisWon,
      turnIndex: winnerSeat,
      lastTrick: {
        trickNumber: totalTricks,
        plays: currentTrick,
        winnerId: bestPlay.playerId,
        winningTeam: winnerTeam,
        mendisWon: mendis,
      },
      winningTeam,
      isMendikotWhitewash,
      done,
    };
  },

  onTimeout(state, rng: Rng) {
    if (state.done) return state;
    const active = state.players[state.turnIndex]!;
    const hand = state.hands[active] ?? [];
    const legal = hand.find((c) => isLegalMendicotCard(c, hand, state.ledSuit));
    return legal ? mendicotGame.apply(state, active, { type: 'play_card', cardId: legal.id }, rng) : state;
  },

  view(state, player) {
    const result = state.done ? mendicotGame.result(state) : null;
    return {
      players: state.players,
      activePlayerId: state.players[state.turnIndex] ?? null,
      hands: sanitizeHandsForViewer(state.hands, player),
      currentTrick: state.currentTrick,
      ledSuit: state.ledSuit,
      trumpSuit: state.trumpSuit,
      trumpSetterId: state.trumpSetterId,
      tricksWon: state.tricksWon,
      mendisWon: state.mendisWon,
      lastTrick: state.lastTrick,
      winningTeam: state.winningTeam,
      isMendikotWhitewash: state.isMendikotWhitewash,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done || state.winningTeam === null) return null;
    const scores: Record<string, number> = {};
    for (let i = 0; i < 4; i++) {
      const team = teamForSeat(i);
      scores[state.players[i]] =
        (team === state.winningTeam ? 100 : 0) + state.mendisWon[team] * 10 + state.tricksWon[team];
    }
    return buildScoreResult(state.players, scores, { rankOrder: 'desc' });
  },
};
