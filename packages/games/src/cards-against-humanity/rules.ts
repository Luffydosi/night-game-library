import { sanitizeHandsForViewer, type Game, type Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface CahBlackCard {
  id: string;
  text: string;
  pick: 1 | 2;
}

export interface CahWhiteCard {
  id: string;
  text: string;
}

export interface CahSubmission {
  authorId: string;
  cards: CahWhiteCard[];
}

export interface CahState {
  players: string[];
  czarIndex: number;
  phase: 'submit' | 'judge' | 'finished';
  hands: Record<string, CahWhiteCard[]>;
  whiteDeck: CahWhiteCard[];
  blackDeck: CahBlackCard[];
  currentBlack: CahBlackCard;
  submissions: CahSubmission[];
  scores: Record<string, number>;
  targetScore: number;
  round: number;
  lastAction: string;
  done: boolean;
}

export type CahMove =
  | { type: 'submit_cards'; cardIds: string[] }
  | { type: 'judge_winner'; submissionIndex: number };

const BLACK_PROMPTS: Array<[string, 1 | 2]> = [
  ['Why can’t I sleep at night? ____.', 1],
  ['I got 99 problems, but ____ ain’t one.', 1],
  ['What’s my secret power? ____.', 1],
  ['In the next patch, the devs finally nerfed ____.', 1],
  ['Step 1: ____. Step 2: ____. Step 3: Profit.', 2],
  ['My group chat at 2 AM is mostly ____ and ____.', 2],
  ['Nothing ruins a road trip faster than ____.', 1],
  ['What did the host forget to bring? ____.', 1],
  ['I never thought I’d see ____ at a family dinner.', 1],
  ['____ is just ____ with extra steps.', 2],
  ['What’s the real reason we’re still awake? ____.', 1],
  ['The secret ingredient in tonight’s dinner is ____.', 1],
];

const WHITE_PHRASES: string[] = [
  'A slightly damp towel', 'Unnecessary dramatic pauses', 'Three raccoons in a trench coat',
  'Accidental reply-all', 'Aggressive finger guns', 'An expired coupon',
  'Awkward eye contact', 'Bad Wi-Fi', 'Cold pizza for breakfast',
  'Confidently wrong directions', 'Dad jokes', 'Delayed flight snacks',
  'Elevator small talk', 'Endless group calls', 'Extra spicy noodles',
  'Forgetting why you walked into a room', 'Ghosting the group chat', 'Half-baked plans',
  'Instant regret', 'Loud chewing', 'Midnight snacking',
  'Overthinking a 2-word text', 'Passive-aggressive sticky notes', 'Pocket lint',
  'Reading the terms of service', 'Running out of battery at 1%', 'Sending a voice note instead of texting',
  'Sleep deprivation', 'Socks with sandals', 'Spoiler alerts',
  'Suspiciously cheap sushi', 'Talking to plants', 'The last slice of cake',
  'Too many browser tabs', 'Uninvited life advice', 'Unsolicited karaoke',
  'Walking into a glass door', 'Zero chill', 'A mysterious clicking noise',
  'An overly competitive board game night', 'Blaming lag', 'Buying snacks for everyone and eating them yourself',
  'Checking the fridge five times', 'Dramatic sighing', 'Forgetting someone’s name immediately',
  'Hitting snooze six times', 'Making it weird', 'Pretending to understand',
  'Putting it off until tomorrow', 'Saying "you too" to the waiter', 'Scrolling for two hours',
  'Skipping the tutorial', 'Standing in the doorway', 'Stepping on a Lego',
  'Taking the scenic route by mistake', 'Trusting a sketchy shortcut', 'Trying to look busy',
  'Using speakerphone in public', 'Waiting for the microwave at 0:01', 'Wearing sunglasses indoors',
];

function buildDecks(rng: Rng): { blackDeck: CahBlackCard[]; whiteDeck: CahWhiteCard[] } {
  const blackDeck = rng.shuffle(
    BLACK_PROMPTS.map(([text, pick], i) => ({ id: `cah-b-${i}`, text, pick }))
  );
  const whiteDeck = rng.shuffle(
    WHITE_PHRASES.map((text, i) => ({ id: `cah-w-${i}`, text }))
  );
  return { blackDeck, whiteDeck };
}

export const cardsAgainstHumanityGame: Game<CahState, CahMove, Record<string, unknown>> = {
  setup(players, settings, rng) {
    const rawTarget = Number(settings?.targetScore ?? 5);
    const targetScore = Number.isFinite(rawTarget) && rawTarget > 0 ? rawTarget : 5;
    const { blackDeck, whiteDeck } = buildDecks(rng);
    const hands: Record<string, CahWhiteCard[]> = {};
    const scores: Record<string, number> = {};
    for (const p of players) {
      hands[p] = whiteDeck.splice(0, 10);
      scores[p] = 0;
    }
    const currentBlack = blackDeck.shift()!;
    return {
      players: [...players],
      czarIndex: 0,
      phase: 'submit',
      hands,
      whiteDeck,
      blackDeck,
      currentBlack,
      submissions: [],
      scores,
      targetScore,
      round: 1,
      lastAction: `Round 1: ${players[0]} is Card Czar.`,
      done: false,
    };
  },
  validate: (state, player) =>
    !state.done && state.players.includes(player) ? null : 'Invalid',
  apply(state, player, move, rng) {
    return ((): { state: CahState; events: unknown[] } => {
    if (state.done || !state.players.includes(player)) return { state, events: [] };
    const czar = state.players[state.czarIndex]!;

    if (state.phase === 'submit') {
      if (move.type !== 'submit_cards' || player === czar) return { state, events: [] };
      if (state.submissions.some((s) => s.authorId === player)) return { state, events: [] };
      if (move.cardIds.length !== state.currentBlack.pick) return { state, events: [] };
      if (new Set(move.cardIds).size !== move.cardIds.length) return { state, events: [] };

      const hand = state.hands[player] ?? [];
      const chosen: CahWhiteCard[] = [];
      for (const id of move.cardIds) {
        const c = hand.find((x) => x.id === id);
        if (!c) return { state, events: [] };
        chosen.push(c);
      }

      const chosenSet = new Set(move.cardIds);
      const hands = { ...state.hands, [player]: hand.filter((c) => !chosenSet.has(c.id)) };
      const submissions = [...state.submissions, { authorId: player, cards: chosen }];
      const needed = state.players.length - 1;

      if (submissions.length >= needed) {
        return {
          state: {
            ...state,
            hands,
            submissions: rng.shuffle(submissions),
            phase: 'judge',
            lastAction: `All submissions in! ${czar} is judging.`,
          },
          events: [{ type: 'all_submitted', round: state.round }],
        };
      }

      return {
        state: {
          ...state,
          hands,
          submissions,
          lastAction: `${player} submitted (${submissions.length}/${needed}).`,
        },
        events: [{ type: 'submitted', player }],
      };
    }

    if (state.phase === 'judge') {
      if (move.type !== 'judge_winner' || player !== czar) return { state, events: [] };
      const picked = state.submissions[move.submissionIndex];
      if (!picked) return { state, events: [] };

      const winner = picked.authorId;
      const scores = { ...state.scores, [winner]: (state.scores[winner] ?? 0) + 1 };
      if (scores[winner]! >= state.targetScore) {
        return {
          state: {
            ...state,
            scores,
            phase: 'finished',
            done: true,
            lastAction: `${winner} won Round ${state.round} and reached ${state.targetScore} Awesome Points!`,
          },
          events: [{ type: 'round_won', winner, round: state.round }],
        };
      }

      let whiteDeck = [...state.whiteDeck];
      let blackDeck = [...state.blackDeck];
      if (whiteDeck.length < state.players.length * 2) {
        whiteDeck = [...whiteDeck, ...buildDecks(rng).whiteDeck];
      }
      if (blackDeck.length === 0) {
        blackDeck = buildDecks(rng).blackDeck;
      }

      const hands: Record<string, CahWhiteCard[]> = {};
      for (const p of state.players) {
        const h = [...(state.hands[p] ?? [])];
        while (h.length < 10 && whiteDeck.length > 0) h.push(whiteDeck.shift()!);
        hands[p] = h;
      }

      const czarIndex = (state.czarIndex + 1) % state.players.length;
      const currentBlack = blackDeck.shift()!;
      return {
        state: {
          ...state,
          czarIndex,
          phase: 'submit',
          hands,
          whiteDeck,
          blackDeck,
          currentBlack,
          submissions: [],
          scores,
          round: state.round + 1,
          lastAction: `${winner} won Round ${state.round}! ${state.players[czarIndex]} is now Card Czar.`,
        },
        events: [{ type: 'round_won', winner, round: state.round }],
      };
    }

    return { state, events: [] };
    })().state;
  },
  view(state, viewer) {
    const czar = state.players[state.czarIndex]!;
    return {
      players: state.players,
      czar,
      phase: state.phase,
      hands: sanitizeHandsForViewer(state.hands, viewer),
      currentBlack: state.currentBlack,
      submittedCount: state.submissions.length,
      hasSubmitted: state.submissions.some((s) => s.authorId === viewer),
      // Strictly anonymize submissions: never leak authorId in view()
      anonymizedSubmissions:
        state.phase === 'judge' ? state.submissions.map((s) => s.cards) : [],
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
    const czar = state.players[state.czarIndex]!;
    if (state.phase === 'submit') {
      let s = state;
      for (const p of state.players) {
        if (p === czar || s.submissions.some((sub) => sub.authorId === p)) continue;
        const pickIds = (s.hands[p] ?? []).slice(0, s.currentBlack.pick).map((c) => c.id);
        if (pickIds.length === s.currentBlack.pick) {
          s = cardsAgainstHumanityGame.apply(s, p, { type: 'submit_cards', cardIds: pickIds }, rng);
        }
      }
      return s;
    }
    if (state.phase === 'judge' && state.submissions.length > 0) {
      return cardsAgainstHumanityGame.apply(
        state,
        czar,
        { type: 'judge_winner', submissionIndex: rng.int(state.submissions.length) },
        rng
      );
    }
    return state;
  },
};
