import { createStandard52Deck, type Game, type PlayingCard, type Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

const KINGS_CUP_RULES: Readonly<Record<string, { readonly title: string; readonly desc: string }>> = {
  '2': { title: 'You', desc: 'Pick one friend to answer a rapid hot-seat truth or take a playful dare point.' },
  '3': { title: 'Me', desc: 'Drawer takes a harmless dare card or shares a quick confession.' },
  '4': { title: 'Floor', desc: 'Last player to tap the "Touch Floor!" button (or floor physically) takes a 1-pt penalty.' },
  '5': { title: 'Guys', desc: 'Everyone wearing dark tops or all guys perform a quick 5-second group salute or mini dare.' },
  '6': { title: 'Chicks', desc: 'Everyone wearing light tops or all ladies pick the next funny voice rule.' },
  '7': { title: 'Heaven', desc: 'Last player to tap the "Hands to Heaven!" button takes a penalty point.' },
  '8': { title: 'Mate', desc: 'Pick a partner-in-crime: whenever one gets a penalty/dare, the other shares it!' },
  '9': { title: 'Rhyme', desc: 'Say a word; go around naming fresh rhymes within 5s—first repeat/hesitation loses the round.' },
  '10': { title: 'Categories', desc: 'Pick a category (e.g. pizza toppings); go around until someone repeats or blanks.' },
  A: { title: 'Waterfall', desc: 'Everyone starts a rhythm clap or continuous sip of water/mocktail until the player before stops.' },
  J: { title: 'Never Have I Ever / Thumb Master', desc: 'Play one rapid 3-finger NHIE round OR become Thumb Master until the next Jack!' },
  Q: { title: 'Question Master', desc: 'Anyone who answers your direct questions without saying "Question Master" takes a penalty until next Queen!' },
  K: { title: "King's Cup Rule", desc: 'Invent a harmless house rule for the match! Drawing the 4th King triggers the Grand King’s Cup Penalty Dare.' },
};

export interface KingsCupSlot {
  index: number;
  drawn: boolean;
  card: PlayingCard;
}

export interface KingsCupDrawEvent {
  drawerId: string;
  slotIndex: number;
  card: PlayingCard;
  ruleTitle: string;
  ruleDesc: string;
}

export interface KingsCupState {
  players: string[];
  turnIndex: number;
  ring: KingsCupSlot[];
  phase: 'draw' | 'resolve' | 'finished';
  kingsDrawn: number;
  tokens: Record<string, number>;
  houseRules: string[];
  questionMasterId: string | null;
  thumbMasterId: string | null;
  matePairs: Array<[string, string]>;
  currentEvent: KingsCupDrawEvent | null;
  done: boolean;
}

export type KingsCupMove =
  | { type: 'draw_card'; slotIndex?: number }
  | { type: 'complete_turn'; penaltyPlayerId?: string | null; customRule?: string };

const PENALTY_RANKS = new Set(['2', '3', '4', '7']);

export const kingsCupGame: Game<KingsCupState, KingsCupMove, Record<string, unknown>> = {
  setup(players, _settings, rng) {
    const seated = players.slice(0, 5);
    const shuffled = rng.shuffle(createStandard52Deck());
    return {
      players: seated,
      turnIndex: 0,
      ring: shuffled.map((card, index) => ({ index, drawn: false, card })),
      phase: 'draw',
      kingsDrawn: 0,
      tokens: Object.fromEntries(seated.map((p) => [p, 0])),
      houseRules: [],
      questionMasterId: null,
      thumbMasterId: null,
      matePairs: [],
      currentEvent: null,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    const current = state.players[state.turnIndex];
    if (player !== current) return 'Wait for your turn to draw';

    if (state.phase === 'draw') {
      if (move.type !== 'draw_card') return 'Draw a card from the ring';
      if (move.slotIndex !== undefined) {
        const slot = state.ring[move.slotIndex];
        if (!slot) return 'Invalid ring slot';
        if (slot.drawn) return 'That card has already been drawn';
      }
      return null;
    }

    if (state.phase === 'resolve') {
      if (move.type !== 'complete_turn') return 'Complete the card action';
      if (move.penaltyPlayerId && !state.players.includes(move.penaltyPlayerId)) {
        return 'Invalid player selected';
      }
      return null;
    }

    return 'Invalid phase';
  },

  apply(state, player, move) {
    if (move.type === 'draw_card') {
      const slot =
        move.slotIndex !== undefined
          ? state.ring[move.slotIndex]!
          : state.ring.find((s) => !s.drawn)!;
      const nextRing = state.ring.map((s) =>
        s.index === slot.index ? { ...s, drawn: true } : s
      );
      const packRule = KINGS_CUP_RULES[slot.card.rank] ?? {
        title: slot.card.rank,
        desc: 'Follow standard party card prompt.',
      };
      const kingsDrawn = state.kingsDrawn + (slot.card.rank === 'K' ? 1 : 0);
      return {
        ...state,
        ring: nextRing,
        phase: 'resolve',
        kingsDrawn,
        questionMasterId: slot.card.rank === 'Q' ? player : state.questionMasterId,
        thumbMasterId: slot.card.rank === 'J' ? player : state.thumbMasterId,
        currentEvent: {
          drawerId: player,
          slotIndex: slot.index,
          card: slot.card,
          ruleTitle: packRule.title,
          ruleDesc: packRule.desc,
        },
      };
    }

    const evt = state.currentEvent!;
    const rank = evt.card.rank;
    const nextTokens = { ...state.tokens };
    const nextRules = state.houseRules.slice();
    const nextMates = state.matePairs.slice();

    if (rank === 'K') {
      const text = move.customRule?.trim();
      if (text) nextRules.push(text.slice(0, 80));
      if (state.kingsDrawn >= 4) {
        nextTokens[player] = (nextTokens[player] ?? 0) + 3;
        return {
          ...state,
          tokens: nextTokens,
          houseRules: nextRules,
          phase: 'finished',
          done: true,
        };
      }
    } else if (rank === '8' && move.penaltyPlayerId && move.penaltyPlayerId !== player) {
      nextMates.push([player, move.penaltyPlayerId]);
    } else if (move.penaltyPlayerId) {
      nextTokens[move.penaltyPlayerId] = (nextTokens[move.penaltyPlayerId] ?? 0) + 1;
    } else if (PENALTY_RANKS.has(rank)) {
      nextTokens[player] = (nextTokens[player] ?? 0) + 1;
    }

    const remaining = state.ring.some((s) => !s.drawn);
    return {
      ...state,
      tokens: nextTokens,
      houseRules: nextRules,
      matePairs: nextMates,
      turnIndex: (state.turnIndex + 1) % state.players.length,
      phase: remaining ? 'draw' : 'finished',
      done: !remaining,
    };
  },

  onTimeout(state, rng) {
    if (state.done || state.phase === 'finished') return state;
    const current = state.players[state.turnIndex]!;
    if (state.phase === 'draw') {
      const undrawn = state.ring.filter((s) => !s.drawn);
      const pick = undrawn[rng.int(undrawn.length)]!;
      return kingsCupGame.apply(state, current, { type: 'draw_card', slotIndex: pick.index }, rng);
    }
    return kingsCupGame.apply(state, current, { type: 'complete_turn' }, rng);
  },

  view(state) {
    const result = state.done ? kingsCupGame.result(state) : null;
    return {
      players: state.players,
      activePlayerId: state.players[state.turnIndex] ?? null,
      phase: state.phase,
      kingsDrawn: state.kingsDrawn,
      remainingCount: state.ring.filter((s) => !s.drawn).length,
      tokens: state.tokens,
      houseRules: state.houseRules,
      questionMasterId: state.questionMasterId,
      thumbMasterId: state.thumbMasterId,
      currentEvent: state.currentEvent,
      // Strictly expose boolean drawn mask — NEVER leak undrawn card rank/suit!
      drawnMask: state.ring.map((s) => s.drawn),
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.tokens, { rankOrder: 'asc' });
  },
};
