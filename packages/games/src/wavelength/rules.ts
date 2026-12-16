import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface SpectrumCard {
  id: string;
  left: string;
  right: string;
}

export const SPECTRUM_PAIRS: readonly SpectrumCard[] = [
  { id: 'cold-hot', left: 'Cold', right: 'Hot' },
  { id: 'underrated-overrated', left: 'Underrated', right: 'Overrated' },
  { id: 'villain-hero', left: 'Villain', right: 'Hero' },
  { id: 'sad-happy-song', left: 'Sad Song', right: 'Happy Song' },
  { id: 'boring-exciting', left: 'Boring', right: 'Exciting' },
  { id: 'cheap-expensive', left: 'Cheap', right: 'Expensive' },
  { id: 'terrible-masterpiece', left: 'Terrible Movie', right: 'Masterpiece' },
  { id: 'quiet-loud', left: 'Quiet', right: 'Loud' },
  { id: 'weak-strong', left: 'Weak', right: 'Strong' },
  { id: 'harmless-dangerous', left: 'Harmless', right: 'Dangerous' },
  { id: 'old-futuristic', left: 'Old-Fashioned', right: 'Futuristic' },
  { id: 'snack-meal', left: 'Light Snack', right: 'Full Meal' },
  { id: 'bad-good-habit', left: 'Bad Habit', right: 'Good Habit' },
  { id: 'forgettable-iconic', left: 'Forgettable', right: 'Iconic' },
  { id: 'ugly-beautiful', left: 'Ugly', right: 'Beautiful' },
  { id: 'normal-weird', left: 'Totally Normal', right: 'Super Weird' },
  { id: 'soft-hard', left: 'Soft', right: 'Hard' },
  { id: 'slow-fast', left: 'Slow', right: 'Fast' },
  { id: 'tiny-giant', left: 'Tiny', right: 'Giant' },
  { id: 'easy-difficult', left: 'Easy', right: 'Difficult' },
  { id: 'unhealthy-healthy', left: 'Unhealthy', right: 'Healthy' },
  { id: 'bad-actor-great-actor', left: 'Wooden Acting', right: 'Oscar-Worthy' },
  { id: 'useless-essential', left: 'Useless', right: 'Essential' },
  { id: 'unpopular-mainstream', left: 'Niche', right: 'Mainstream' },
  { id: 'dry-wet', left: 'Bone Dry', right: 'Soaking Wet' },
  { id: 'plain-fancy', left: 'Plain', right: 'Fancy' },
  { id: 'worst-day-best-day', left: 'Worst Day Ever', right: 'Best Day Ever' },
  { id: 'bad-gift-great-gift', left: 'Awful Gift', right: 'Dream Gift' },
  { id: 'smells-bad-smells-good', left: 'Smells Awful', right: 'Smells Heavenly' },
  { id: 'tastes-bad-delicious', left: 'Tastes Terrible', right: 'Delicious' },
  { id: 'fragile-indestructible', left: 'Fragile', right: 'Indestructible' },
  { id: 'safe-job-risky-job', left: 'Safe Job', right: 'Daredevil Job' },
  { id: 'fiction-fact', left: 'Pure Myth', right: 'Proven Fact' },
  { id: 'annoying-charming', left: 'Annoying', right: 'Charming' },
  { id: 'lazy-energetic', left: 'Couch Potato', right: 'Hyperactive' },
  { id: 'messy-organized', left: 'Chaotic Mess', right: 'Spotless' },
  { id: 'quiet-hobby-loud-hobby', left: 'Quiet Hobby', right: 'Rowdy Hobby' },
  { id: 'local-global', left: 'Local', right: 'Global' },
  { id: 'dark-bright', left: 'Pitch Dark', right: 'Blindingly Bright' },
  { id: 'light-heavy', left: 'Featherlight', right: 'Crushing' },
  { id: 'cringe-cool', left: 'Cringe', right: 'Effortlessly Cool' },
  { id: 'mild-spicy', left: 'Mild', right: 'Volcanic Spicy' },
  { id: 'bitter-sweet', left: 'Bitter', right: 'Sweet' },
  { id: 'salty-sugary', left: 'Savory', right: 'Sugary' },
  { id: 'shy-outgoing', left: 'Wallflower', right: 'Life of the Party' },
  { id: 'unlucky-lucky', left: 'Cursed', right: 'Blessed' },
  { id: 'trashy-classy', left: 'Trashy', right: 'Classy' },
  { id: 'ancient-modern', left: 'Ancient', right: 'Brand New' },
  { id: 'temporary-permanent', left: 'Fleeting', right: 'Forever' },
  { id: 'common-rare', left: 'Everywhere', right: 'One of a Kind' },
  { id: 'rough-smooth', left: 'Sandpaper', right: 'Silk' },
  { id: 'relaxing-stressful', left: 'Spa Day', right: 'Panic Attack' },
  { id: 'bad-superpower-op', left: 'Useless Power', right: 'God-Tier Power' },
  { id: 'worst-pet-best-pet', left: 'Terrible Pet', right: 'Best Pet' },
  { id: 'bad-weather-great-weather', left: 'Miserable Weather', right: 'Perfect Weather' },
  { id: 'low-tech-high-tech', left: 'Stone Age', right: 'Sci-Fi' },
  { id: 'for-kids-for-adults', left: 'For Toddlers', right: 'Adults Only' },
  { id: 'guilty-pleasure-highbrow', left: 'Guilty Pleasure', right: 'High Art' },
  { id: 'worst-pizza-topping', left: 'Pizza Crime', right: 'Peak Topping' },
  { id: 'bad-advice-wise-advice', left: 'Terrible Advice', right: 'Life-Changing Wisdom' },
  { id: 'forgettable-vacation', left: 'Dull Trip', right: 'Trip of a Lifetime' },
  { id: 'scary-cute', left: 'Terrifying', right: 'Adorable' },
  { id: 'selfish-generous', left: 'Selfish', right: 'Selfless' },
  { id: 'strict-lenient', left: 'Iron Fist', right: 'Anything Goes' },
  { id: 'predictable-twist', left: 'Obvious', right: 'Shocking Twist' },
  { id: 'small-talk-deep-talk', left: 'Small Talk', right: '3 AM Philosophy' },
  { id: 'bad-excuse-valid-excuse', left: 'Fluffy Excuse', right: 'Bulletproof Alibi' },
  { id: 'solo-activity-group', left: 'Solo Activity', right: 'Giant Crowd' },
  { id: 'indoor-outdoor', left: 'Cozy Indoors', right: 'Wild Outdoors' },
  { id: 'morning-night', left: 'Dawn', right: 'Midnight' },
  { id: 'winter-summer', left: 'Deep Winter', right: 'Peak Summer' },
  { id: 'city-wilderness', left: 'Neon Metropolis', right: 'Untouched Jungle' },
  { id: 'comedy-tragedy', left: 'Slapstick Comedy', right: 'Greek Tragedy' },
  { id: 'awkward-confident', left: 'Super Awkward', right: 'Commanding' },
  { id: 'fake-authentic', left: 'Totally Fake', right: '100% Authentic' },
  { id: 'cluttered-minimalist', left: 'Maximalist', right: 'Minimalist' },
  { id: 'low-stakes-life-or-death', left: 'Zero Stakes', right: 'Life or Death' },
  { id: 'bad-fashion-high-fashion', left: 'Fashion Disaster', right: 'Runway Icon' },
  { id: 'terrible-roommate-dream', left: 'Nightmare Roommate', right: 'Dream Roommate' },
  { id: 'forgettable-catchphrase', left: 'Weak Catchphrase', right: 'Legendary Quote' },
  { id: 'bad-app-must-have', left: 'Bloatware', right: 'Daily Essential' },
  { id: 'cautious-reckless', left: 'Overcautious', right: 'Reckless' },
  { id: 'modest-boastful', left: 'Humble', right: 'Show-Off' },
  { id: 'subtle-obvious', left: 'Subtle Hint', right: 'Neon Sign' },
  { id: 'rigid-flexible', left: 'Rigid', right: 'Flexible' },
  { id: 'need-want', left: 'Pure Want', right: 'Basic Need' },
  { id: 'unbelievable-believable', left: 'Hard to Believe', right: 'Obviously True' },
  { id: 'bad-boss-great-boss', left: 'Worst Boss', right: 'Dream Mentor' },
  { id: 'terrible-sound-soothing', left: 'Nails on Chalkboard', right: 'Pure ASMR' },
  { id: 'easy-to-spell-hard', left: 'Cat-Level Spelling', right: 'Spelling Bee Final' },
];

export const WAVELENGTH_TARGET_TEAM_SCORE = 10;
export const WAVELENGTH_TEAMS_MAX_ROUNDS = 8;
export const WAVELENGTH_DIAL_MIN = 0;
export const WAVELENGTH_DIAL_MAX = 100;
export const WAVELENGTH_TARGET_MIN = 8;
export const WAVELENGTH_TARGET_MAX = 92;

export function getCoopTargetScore(playerCount: number): number {
  return playerCount <= 2 ? 10 : 14;
}

export function scoreDialDistance(target: number, guess: number): 0 | 2 | 3 | 4 {
  const dist = Math.abs(target - guess);
  if (dist <= 3) return 4;
  if (dist <= 9) return 3;
  if (dist <= 15) return 2;
  return 0;
}

export type WavelengthTeam = 'left' | 'right';
export type WavelengthMode = 'teams' | 'coop';
export type WavelengthPhase = 'clue' | 'guess' | 'side_bet' | 'reveal' | 'finished';

export type WavelengthMove =
  | { type: 'give_clue'; clue: string }
  | { type: 'set_dial'; position: number }
  | { type: 'lock_guess'; position?: number }
  | { type: 'predict_side'; side: 'left' | 'right' }
  | { type: 'next_round' };

export interface WavelengthRoundSummary {
  round: number;
  psychicId: string;
  activeTeam: WavelengthTeam | null;
  card: SpectrumCard;
  clue: string;
  target: number;
  guess: number;
  dialPoints: 0 | 2 | 3 | 4;
  sidePrediction: 'left' | 'right' | null;
  sideBetPoints: 0 | 1;
}

export interface WavelengthState {
  players: string[];
  mode: WavelengthMode;
  teams: { left: string[]; right: string[] } | null;
  teamScores: { left: number; right: number } | null;
  activeTeam: WavelengthTeam | null;
  teamPsychicIdx: { left: number; right: number };
  psychicIndex: number;
  psychicId: string;
  scores: Record<string, number>;
  coopScore: number;
  coopTargetScore: number;
  round: number;
  maxRounds: number;
  phase: WavelengthPhase;
  card: SpectrumCard;
  deck: SpectrumCard[];
  target: number;
  clue: string | null;
  dialPosition: number;
  lockedGuess: number | null;
  sidePrediction: 'left' | 'right' | null;
  roundDialPoints: 0 | 2 | 3 | 4 | null;
  roundSideBetPoints: 0 | 1;
  history: WavelengthRoundSummary[];
  done: boolean;
  lastAction: string;
}

export interface WavelengthViewState {
  players: string[];
  mode: WavelengthMode;
  teams: { left: string[]; right: string[] } | null;
  teamScores: { left: number; right: number } | null;
  activeTeam: WavelengthTeam | null;
  psychicId: string;
  scores: Record<string, number>;
  coopScore: number;
  coopTargetScore: number;
  targetTeamScore: number;
  round: number;
  maxRounds: number;
  phase: WavelengthPhase;
  card: SpectrumCard;
  target: number | null;
  clue: string | null;
  dialPosition: number;
  lockedGuess: number | null;
  sidePrediction: 'left' | 'right' | null;
  roundDialPoints: 0 | 2 | 3 | 4 | null;
  roundSideBetPoints: 0 | 1 | null;
  history: WavelengthRoundSummary[];
  isPsychic: boolean;
  canGiveClue: boolean;
  canAdjustDial: boolean;
  canPredictSide: boolean;
  coopWin: boolean | null;
  done: boolean;
  lastAction: string;
}

function drawNextCard(
  deck: SpectrumCard[],
  rng: Rng,
  avoidId?: string
): { card: SpectrumCard; nextDeck: SpectrumCard[] } {
  let pool = deck.length > 0 ? deck.slice() : rng.shuffle(SPECTRUM_PAIRS);
  let card = pool[0]!;
  let rest = pool.slice(1);
  if (avoidId && card.id === avoidId && rest.length > 0) {
    card = rest[0]!;
    rest = [...rest.slice(1), pool[0]!];
  }
  return { card, nextDeck: rest };
}

function rollTarget(rng: Rng): number {
  return WAVELENGTH_TARGET_MIN + rng.int(WAVELENGTH_TARGET_MAX - WAVELENGTH_TARGET_MIN + 1);
}

function normalizeDialPosition(pos: number): number {
  return Math.max(WAVELENGTH_DIAL_MIN, Math.min(WAVELENGTH_DIAL_MAX, Math.round(pos)));
}

function isValidDialNumber(pos: unknown): pos is number {
  return typeof pos === 'number' && Number.isFinite(pos) && pos >= WAVELENGTH_DIAL_MIN && pos <= WAVELENGTH_DIAL_MAX;
}

export function canPlayerAdjustDial(state: WavelengthState, player: string): boolean {
  if (state.done || state.phase !== 'guess') return false;
  if (!state.players.includes(player) || player === state.psychicId) return false;
  if (state.mode === 'teams' && state.teams && state.activeTeam) {
    return state.teams[state.activeTeam].includes(player);
  }
  return true;
}

export function canPlayerPredictSide(state: WavelengthState, player: string): boolean {
  if (state.done || state.phase !== 'side_bet' || state.mode !== 'teams' || !state.teams || !state.activeTeam) {
    return false;
  }
  const opposingTeam: WavelengthTeam = state.activeTeam === 'left' ? 'right' : 'left';
  return state.teams[opposingTeam].includes(player);
}

function resolveRoundToReveal(
  state: WavelengthState,
  guess: number,
  sidePrediction: 'left' | 'right' | null
): WavelengthState {
  const dialPoints = scoreDialDistance(state.target, guess);
  const nextScores = { ...state.scores };
  let nextTeamScores = state.teamScores ? { ...state.teamScores } : null;
  let nextCoopScore = state.coopScore;
  let sideBetPoints: 0 | 1 = 0;

  if (state.mode === 'teams' && state.teams && nextTeamScores && state.activeTeam) {
    const activeTeam = state.activeTeam;
    const opposingTeam: WavelengthTeam = activeTeam === 'left' ? 'right' : 'left';

    nextTeamScores[activeTeam] += dialPoints;
    for (const member of state.teams[activeTeam]) {
      nextScores[member] = (nextScores[member] ?? 0) + dialPoints;
    }

    if (sidePrediction && dialPoints < 4 && state.target !== guess) {
      const actualSide: 'left' | 'right' = state.target < guess ? 'left' : 'right';
      if (sidePrediction === actualSide) {
        sideBetPoints = 1;
        nextTeamScores[opposingTeam] += 1;
        for (const member of state.teams[opposingTeam]) {
          nextScores[member] = (nextScores[member] ?? 0) + 1;
        }
      }
    }
  } else {
    nextCoopScore += dialPoints;
    for (const p of state.players) {
      nextScores[p] = (nextScores[p] ?? 0) + dialPoints;
    }
  }

  const summary: WavelengthRoundSummary = {
    round: state.round,
    psychicId: state.psychicId,
    activeTeam: state.activeTeam,
    card: state.card,
    clue: state.clue ?? '(No clue)',
    target: state.target,
    guess,
    dialPoints,
    sidePrediction,
    sideBetPoints,
  };

  const sideNote =
    state.mode === 'teams'
      ? sideBetPoints > 0
        ? ` · Opposing side bet (${sidePrediction}) +1!`
        : sidePrediction
          ? ` · Opposing side bet (${sidePrediction}) +0`
          : ''
      : '';

  return {
    ...state,
    phase: 'reveal',
    dialPosition: guess,
    lockedGuess: guess,
    sidePrediction,
    roundDialPoints: dialPoints,
    roundSideBetPoints: sideBetPoints,
    scores: nextScores,
    teamScores: nextTeamScores,
    coopScore: nextCoopScore,
    history: [...state.history, summary],
    lastAction: `Reveal: target was ${state.target}, dial at ${guess} (+${dialPoints} pts${sideNote})`,
  };
}

function hasTeamReachedVictory(state: WavelengthState): boolean {
  if (state.mode !== 'teams' || !state.teamScores) return false;
  return (
    state.teamScores.left >= WAVELENGTH_TARGET_TEAM_SCORE ||
    state.teamScores.right >= WAVELENGTH_TARGET_TEAM_SCORE
  );
}

function advanceFromReveal(state: WavelengthState, rng: Rng): WavelengthState {
  if (state.done) return state;

  if (hasTeamReachedVictory(state) || state.round >= state.maxRounds) {
    return {
      ...state,
      phase: 'finished',
      done: true,
      lastAction: 'Match complete!',
    };
  }

  const nextRound = state.round + 1;
  const { card, nextDeck } = drawNextCard(state.deck, rng, state.card.id);
  const nextTarget = rollTarget(rng);

  let nextActiveTeam = state.activeTeam;
  let nextTeamPsychicIdx = state.teamPsychicIdx;
  let nextPsychicIndex = state.psychicIndex;
  let nextPsychicId = state.psychicId;

  if (state.mode === 'teams' && state.teams && state.activeTeam) {
    nextActiveTeam = state.activeTeam === 'left' ? 'right' : 'left';
    const teamMembers = state.teams[nextActiveTeam];
    const idx = state.teamPsychicIdx[nextActiveTeam] % teamMembers.length;
    nextPsychicId = teamMembers[idx]!;
    nextTeamPsychicIdx = {
      ...state.teamPsychicIdx,
      [nextActiveTeam]: idx + 1,
    };
  } else {
    nextPsychicIndex = (state.psychicIndex + 1) % state.players.length;
    nextPsychicId = state.players[nextPsychicIndex]!;
  }

  return {
    ...state,
    activeTeam: nextActiveTeam,
    teamPsychicIdx: nextTeamPsychicIdx,
    psychicIndex: nextPsychicIndex,
    psychicId: nextPsychicId,
    round: nextRound,
    phase: 'clue',
    card,
    deck: nextDeck,
    target: nextTarget,
    clue: null,
    dialPosition: 50,
    lockedGuess: null,
    sidePrediction: null,
    roundDialPoints: null,
    roundSideBetPoints: 0,
    lastAction: `Round ${nextRound}: ${nextPsychicId} is Psychic (${card.left} ↔ ${card.right})`,
  };
}

export const wavelengthGame: Game<WavelengthState, WavelengthMove, Record<string, never>> = {
  setup(players, _settings, rng) {
    if (players.length < 2 || players.length > 5) {
      throw new Error(`Wavelength requires 2 to 5 players, got ${players.length}`);
    }

    const ordered = players.slice();
    const mode: WavelengthMode = ordered.length >= 4 ? 'teams' : 'coop';
    const teams =
      mode === 'teams'
        ? {
            left: ordered.filter((_, i) => i % 2 === 0),
            right: ordered.filter((_, i) => i % 2 === 1),
          }
        : null;
    const teamScores = mode === 'teams' ? { left: 0, right: 0 } : null;
    const activeTeam: WavelengthTeam | null = mode === 'teams' ? 'left' : null;
    const psychicId = mode === 'teams' && teams ? teams.left[0]! : ordered[0]!;
    const scores = Object.fromEntries(ordered.map((p) => [p, 0]));
    const maxRounds = mode === 'teams' ? WAVELENGTH_TEAMS_MAX_ROUNDS : ordered.length * 2;
    const coopTargetScore = getCoopTargetScore(ordered.length);

    const shuffled = rng.shuffle(SPECTRUM_PAIRS);
    const { card, nextDeck } = drawNextCard(shuffled, rng);
    const target = rollTarget(rng);

    return {
      players: ordered,
      mode,
      teams,
      teamScores,
      activeTeam,
      teamPsychicIdx: { left: mode === 'teams' ? 1 : 0, right: 0 },
      psychicIndex: 0,
      psychicId,
      scores,
      coopScore: 0,
      coopTargetScore,
      round: 1,
      maxRounds,
      phase: 'clue',
      card,
      deck: nextDeck,
      target,
      clue: null,
      dialPosition: 50,
      lockedGuess: null,
      sidePrediction: null,
      roundDialPoints: null,
      roundSideBetPoints: 0,
      history: [],
      done: false,
      lastAction: `Round 1: ${psychicId} is Psychic (${card.left} ↔ ${card.right})`,
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (!state.players.includes(player)) return 'Not a seated player';

    switch (move.type) {
      case 'give_clue': {
        if (state.phase !== 'clue') return 'Clues can only be given during clue phase';
        if (player !== state.psychicId) return 'Only the active Psychic can give the clue';
        const cleaned = typeof move.clue === 'string' ? move.clue.trim() : '';
        if (!cleaned) return 'Clue cannot be empty';
        if (cleaned.length > 80) return 'Clue is too long';
        return null;
      }

      case 'set_dial': {
        if (state.phase !== 'guess') return 'Dial can only be adjusted during guess phase';
        if (!canPlayerAdjustDial(state, player)) return 'Only active Guessers can move the dial';
        if (!isValidDialNumber(move.position)) return 'Dial position must be between 0 and 100';
        return null;
      }

      case 'lock_guess': {
        if (state.phase !== 'guess') return 'Guess can only be locked during guess phase';
        if (!canPlayerAdjustDial(state, player)) return 'Only active Guessers can lock the dial';
        if (move.position !== undefined && !isValidDialNumber(move.position)) {
          return 'Dial position must be between 0 and 100';
        }
        return null;
      }

      case 'predict_side': {
        if (state.mode !== 'teams') return 'Side prediction is only used in team mode';
        if (state.phase !== 'side_bet') return 'Side prediction is only allowed after the dial locks';
        if (!canPlayerPredictSide(state, player)) {
          return 'Only the opposing team can predict Left or Right';
        }
        if (move.side !== 'left' && move.side !== 'right') {
          return 'Side must be left or right';
        }
        return null;
      }

      case 'next_round': {
        if (state.phase !== 'reveal') return 'Can only advance from reveal phase';
        return null;
      }

      default:
        return 'Unknown move';
    }
  },

  apply(state, player, move, rng) {
    switch (move.type) {
      case 'give_clue': {
        const clue = move.clue.trim();
        return {
          ...state,
          clue,
          phase: 'guess',
          dialPosition: 50,
          lastAction: `${player} gave clue: "${clue}"`,
        };
      }

      case 'set_dial': {
        const position = normalizeDialPosition(move.position);
        return {
          ...state,
          dialPosition: position,
        };
      }

      case 'lock_guess': {
        const position =
          move.position !== undefined ? normalizeDialPosition(move.position) : state.dialPosition;
        if (state.mode === 'coop') {
          return resolveRoundToReveal(state, position, null);
        }
        return {
          ...state,
          dialPosition: position,
          lockedGuess: position,
          phase: 'side_bet',
          lastAction: `Dial locked at ${position}! Opposing team predicting Left or Right.`,
        };
      }

      case 'predict_side': {
        const guess = state.lockedGuess ?? state.dialPosition;
        return resolveRoundToReveal(state, guess, move.side);
      }

      case 'next_round': {
        return advanceFromReveal(state, rng);
      }
    }
  },

  view(state, viewer): WavelengthViewState {
    const isPsychic = viewer === state.psychicId;
    const revealed = state.phase === 'reveal' || state.phase === 'finished' || state.done;
    const showTarget = isPsychic || revealed;

    return {
      players: state.players,
      mode: state.mode,
      teams: state.teams,
      teamScores: state.teamScores,
      activeTeam: state.activeTeam,
      psychicId: state.psychicId,
      scores: state.scores,
      coopScore: state.coopScore,
      coopTargetScore: state.coopTargetScore,
      targetTeamScore: WAVELENGTH_TARGET_TEAM_SCORE,
      round: state.round,
      maxRounds: state.maxRounds,
      phase: state.phase,
      card: state.card,
      target: showTarget ? state.target : null,
      clue: state.clue,
      dialPosition: state.dialPosition,
      lockedGuess: state.lockedGuess,
      sidePrediction: state.phase === 'side_bet' || revealed ? state.sidePrediction : null,
      roundDialPoints: revealed ? state.roundDialPoints : null,
      roundSideBetPoints: revealed ? state.roundSideBetPoints : null,
      history: state.history,
      isPsychic,
      canGiveClue: !state.done && state.phase === 'clue' && isPsychic,
      canAdjustDial: canPlayerAdjustDial(state, viewer),
      canPredictSide: canPlayerPredictSide(state, viewer),
      coopWin:
        state.done && state.mode === 'coop' ? state.coopScore >= state.coopTargetScore : null,
      done: state.done,
      lastAction: state.lastAction,
    };
  },

  result(state) {
    if (!state.done) return null;
    if (state.mode === 'teams' && state.teams && state.teamScores) {
      const left = state.teamScores.left;
      const right = state.teamScores.right;
      const winnerIds =
        left > right
          ? state.teams.left.slice()
          : right > left
            ? state.teams.right.slice()
            : [...state.teams.left, ...state.teams.right];
      return buildScoreResult(state.players, state.scores, {
        rankOrder: 'desc',
        winnerIds,
      });
    }
    const coopWin = state.coopScore >= state.coopTargetScore;
    return {
      ...buildScoreResult(state.players, state.scores, {
        rankOrder: 'desc',
        winnerIds: coopWin ? state.players.slice() : [],
      }),
      coopWin,
    };
  },

  onTimeout(state, rng) {
    if (state.done || state.phase === 'finished') return state;
    if (state.phase === 'clue') {
      return {
        ...state,
        clue: '(Timed out)',
        phase: 'guess',
        dialPosition: 50,
        lastAction: `${state.psychicId} timed out on clue — Guessers take your best shot!`,
      };
    }
    if (state.phase === 'guess') {
      if (state.mode === 'coop') {
        return resolveRoundToReveal(state, state.dialPosition, null);
      }
      return {
        ...state,
        lockedGuess: state.dialPosition,
        phase: 'side_bet',
        lastAction: `Guess timer expired — dial locked at ${state.dialPosition}.`,
      };
    }
    if (state.phase === 'side_bet') {
      const guess = state.lockedGuess ?? state.dialPosition;
      return resolveRoundToReveal(state, guess, null);
    }
    if (state.phase === 'reveal') {
      return advanceFromReveal(state, rng);
    }
    return state;
  },
};
