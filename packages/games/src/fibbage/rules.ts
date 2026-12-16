import type { Game, QuestionCard, QuestionPlayer, Rng } from '@ngl/engines';
import {
  buildFallbackCards,
  drawNextQuestion,
  resolveQuestionConfig,
  type QuestionLevel,
  type QuestionMode,
  type QuestionSettingsInput,
} from '../shared/questionEngine';
import { buildScoreResult } from '../shared/scoreResult';

export interface FibbageOption {
  id: string;
  text: string;
  isTruth: boolean;
  authors: string[];
}

export interface FibbageState {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'lie' | 'pick' | 'reveal' | 'finished';
  currentCard: QuestionCard | null;
  promptText: string;
  realAnswer: string;
  lies: Record<string, string>;
  options: FibbageOption[];
  picks: Record<string, string>;
  seenCardIds: string[];
  level: QuestionLevel | 'mixed';
  effectiveLevel: QuestionLevel | 'mixed';
  mode: QuestionMode;
  effectiveMode: QuestionMode;
  bank: QuestionCard[];
  seenByUser: Record<string, string[]>;
  questionPlayers: QuestionPlayer[];
  lowCardWarning: string | null;
  done: boolean;
}

export type FibbageMove =
  | { type: 'submit_lie'; lie: string }
  | { type: 'pick_option'; optionId: string }
  | { type: 'next_round' };

export const FIBBAGE_FALLBACK = buildFallbackCards('fibbage', [
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'Octopuses have ____ hearts beating inside their bodies. | Answer: three' },
  { level: 'easy', mode: 'veg', kind: 'prompt', text: 'The national animal of Scotland is the ____. | Answer: unicorn' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'A group of flamingos is officially called a ____. | Answer: flamboyance' },
  { level: 'medium', mode: 'veg', kind: 'prompt', text: 'Bananas are botanically classified as ____ while strawberries are not. | Answer: berries' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'The dot above the lowercase letters i and j is called a ____. | Answer: tittle' },
  { level: 'hard', mode: 'veg', kind: 'prompt', text: 'Ancient Romans sometimes cleaned their clothes using ____. | Answer: urine' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'In Switzerland it is illegal to own just one ____ because they get lonely. | Answer: guinea pig' },
  { level: 'medium', mode: 'nonveg', kind: 'prompt', text: 'Cleopatra lived closer in time to the ____ than to the construction of the Great Pyramid. | Answer: iPhone' },
  { level: 'hard', mode: 'nonveg', kind: 'prompt', text: 'Before 1834, ketchup was sold as medicine to treat ____. | Answer: indigestion' },
  { level: 'wild', mode: 'nonveg', kind: 'prompt', text: 'Astronauts grow up to two ____ taller in microgravity due to spinal decompression. | Answer: inches' },
]);

function normFibbage(s: string): string {
  return s.trim().toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ');
}

export function parseFibbageCard(text: string): { promptText: string; realAnswer: string } {
  const parts = text.split(/\|\s*Answer:\s*/i);
  if (parts.length >= 2) {
    return {
      promptText: parts[0]!.trim(),
      realAnswer: parts.slice(1).join(' ').trim(),
    };
  }
  return {
    promptText: text.trim(),
    realAnswer: 'Mystery',
  };
}

function roundPoints(round: number): number {
  if (round <= 1) return 500;
  if (round === 2) return 1000;
  return 1500;
}

function buildOptions(state: FibbageState, rng: Rng): FibbageState {
  const map = new Map<string, FibbageOption>();
  const truthNorm = normFibbage(state.realAnswer);
  map.set(truthNorm, {
    id: 'opt_truth',
    text: state.realAnswer,
    isTruth: true,
    authors: [],
  });

  let idx = 0;
  for (const p of state.players) {
    const raw = (state.lies[p] ?? '').trim();
    if (!raw) continue;
    const n = normFibbage(raw);
    if (!n || n === truthNorm) continue;
    const existing = map.get(n);
    if (existing) {
      existing.authors.push(p);
    } else {
      map.set(n, {
        id: `opt_${idx++}`,
        text: raw,
        isTruth: false,
        authors: [p],
      });
    }
  }

  const options = rng.shuffle(Array.from(map.values()));
  return {
    ...state,
    options,
    phase: 'pick',
  };
}

function resolveFibbage(state: FibbageState): FibbageState {
  const pts = roundPoints(state.round);
  const nextScores = { ...state.scores };
  const byId = new Map(state.options.map((o) => [o.id, o]));

  for (const p of state.players) {
    const opt = byId.get(state.picks[p] ?? '');
    if (!opt) continue;
    if (opt.isTruth) {
      nextScores[p] = (nextScores[p] ?? 0) + pts;
    } else {
      for (const author of opt.authors) {
        if (author !== p) {
          nextScores[author] = (nextScores[author] ?? 0) + pts;
        }
      }
    }
  }

  const done = state.round >= state.maxRounds;
  return {
    ...state,
    scores: nextScores,
    phase: done ? 'finished' : 'reveal',
    done,
  };
}

function drawQuestion(state: FibbageState, rng: Rng): FibbageState {
  const drawn = drawNextQuestion({
    game: 'fibbage',
    playerIds: state.players,
    targetPlayerId: null,
    bank: state.bank,
    fallbackCards: FIBBAGE_FALLBACK,
    seenByUser: state.seenByUser,
    seenCardIds: state.seenCardIds,
    level: state.level,
    mode: state.effectiveMode,
    questionPlayers: state.questionPlayers,
    kind: 'prompt',
    rng,
  });
  const parsed = parseFibbageCard(drawn.card.text);
  return {
    ...state,
    currentCard: drawn.card,
    promptText: parsed.promptText,
    realAnswer: parsed.realAnswer,
    seenCardIds: drawn.seenCardIds,
    effectiveLevel: drawn.effectiveLevel,
    effectiveMode: drawn.effectiveMode,
    lowCardWarning: drawn.lowCardWarning ?? state.lowCardWarning,
  };
}

export const fibbageGame: Game<FibbageState, FibbageMove, QuestionSettingsInput> = {
  setup(players, settings, rng) {
    const cfg = resolveQuestionConfig('fibbage', players, settings, FIBBAGE_FALLBACK);
    const maxRounds = Math.min(5, Math.max(1, settings?.targetRounds ?? 3));
    return drawQuestion(
      {
        players: players.slice(),
        scores: Object.fromEntries(players.map((p) => [p, 0])),
        round: 1,
        maxRounds,
        phase: 'lie',
        currentCard: null,
        promptText: '',
        realAnswer: '',
        lies: {},
        options: [],
        picks: {},
        seenCardIds: cfg.seenCardIds,
        level: cfg.level,
        effectiveLevel: cfg.effectiveLevel,
        mode: cfg.mode,
        effectiveMode: cfg.effectiveMode,
        bank: cfg.bank,
        seenByUser: cfg.seenByUser,
        questionPlayers: cfg.questionPlayers,
        lowCardWarning: null,
        done: false,
      },
      rng
    );
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (!state.players.includes(player)) return 'Not a seated player';
    if (state.phase === 'lie') {
      if (move.type !== 'submit_lie') return 'Submit a fake answer';
      const cleaned = move.lie?.trim() ?? '';
      if (!cleaned) return 'Lie cannot be empty';
      if (cleaned.length > 80) return 'Keep lie under 80 characters';
      if (normFibbage(cleaned) === normFibbage(state.realAnswer)) {
        return 'Too close to the real truth! Enter a bluff.';
      }
      if (player in state.lies) return 'Already submitted lie';
      return null;
    }
    if (state.phase === 'pick') {
      if (move.type !== 'pick_option') return 'Pick an option';
      const opt = state.options.find((o) => o.id === move.optionId);
      if (!opt) return 'Invalid option';
      if (opt.authors.includes(player)) return 'Cannot pick your own lie';
      if (player in state.picks) return 'Already picked';
      return null;
    }
    if (state.phase === 'reveal') {
      return move.type === 'next_round' ? null : 'Advance to next round';
    }
    return 'Invalid phase';
  },

  apply(state, player, move, rng) {
    if (move.type === 'submit_lie') {
      const lies = { ...state.lies, [player]: move.lie.trim().slice(0, 80) };
      const allLies = state.players.every((p) => p in lies);
      return allLies ? buildOptions({ ...state, lies }, rng) : { ...state, lies };
    }
    if (move.type === 'pick_option') {
      const picks = { ...state.picks, [player]: move.optionId };
      const allPicks = state.players.every((p) => p in picks);
      return allPicks ? resolveFibbage({ ...state, picks }) : { ...state, picks };
    }
    return drawQuestion(
      {
        ...state,
        round: state.round + 1,
        phase: 'lie',
        lies: {},
        options: [],
        picks: {},
      },
      rng
    );
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    if (state.phase === 'lie') {
      const filled = { ...state.lies };
      let idx = 1;
      for (const p of state.players) {
        if (!(p in filled)) filled[p] = `Decoy Bluff ${idx++}`;
      }
      return buildOptions({ ...state, lies: filled }, rng);
    }
    if (state.phase === 'pick') {
      const filled = { ...state.picks };
      for (const p of state.players) {
        if (!(p in filled)) {
          const legal = state.options.filter((o) => !o.authors.includes(p));
          const choice = legal[rng.int(Math.max(1, legal.length))] ?? state.options[0];
          if (choice) filled[p] = choice.id;
        }
      }
      return resolveFibbage({ ...state, picks: filled });
    }
    return fibbageGame.apply(state, state.players[0]!, { type: 'next_round' }, rng);
  },

  view(state, viewer) {
    const isReveal = state.phase === 'reveal' || state.phase === 'finished';
    const result = state.done ? buildScoreResult(state.players, state.scores) : null;
    return {
      players: state.players,
      scores: state.scores,
      round: state.round,
      maxRounds: state.maxRounds,
      roundPointValue: roundPoints(state.round),
      phase: state.phase,
      currentPlayerId: null,
      promptText: state.promptText,
      realAnswer: isReveal ? state.realAnswer : null,
      ownLie: viewer in state.lies ? state.lies[viewer] : null,
      liedPlayers: Object.keys(state.lies),
      options: state.options.map((o) => ({
        id: o.id,
        text: o.text,
        isOwn: o.authors.includes(viewer),
        ...(isReveal ? { isTruth: o.isTruth, authors: o.authors } : {}),
      })),
      ownPick: viewer in state.picks ? state.picks[viewer] : null,
      pickedPlayers: Object.keys(state.picks),
      picks: isReveal ? state.picks : null,
      effectiveLevel: state.effectiveLevel,
      effectiveMode: state.effectiveMode,
      lowCardWarning: state.lowCardWarning,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores);
  },
};
