import { isFuzzyGuessMatch, type Game, type Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type DumbCharadesCategory = 'Movie' | 'Phrase' | 'Idiom';

export interface DumbCharadesPrompt {
  text: string;
  category: DumbCharadesCategory;
}

export const DUMB_CHARADES_TARGET_SCORE = 6;

export const DUMB_CHARADES_PROMPTS: readonly DumbCharadesPrompt[] = [
  // Movies (40)
  { category: 'Movie', text: 'Jurassic Park' },
  { category: 'Movie', text: 'The Lion King' },
  { category: 'Movie', text: 'Titanic' },
  { category: 'Movie', text: 'Inception' },
  { category: 'Movie', text: 'The Matrix' },
  { category: 'Movie', text: 'Finding Nemo' },
  { category: 'Movie', text: 'Toy Story' },
  { category: 'Movie', text: 'Harry Potter' },
  { category: 'Movie', text: 'Star Wars' },
  { category: 'Movie', text: 'The Godfather' },
  { category: 'Movie', text: 'Forrest Gump' },
  { category: 'Movie', text: 'Avatar' },
  { category: 'Movie', text: 'The Avengers' },
  { category: 'Movie', text: 'Spider Man' },
  { category: 'Movie', text: 'Frozen' },
  { category: 'Movie', text: 'Shrek' },
  { category: 'Movie', text: 'Home Alone' },
  { category: 'Movie', text: 'Back to the Future' },
  { category: 'Movie', text: 'Ghostbusters' },
  { category: 'Movie', text: 'Jaws' },
  { category: 'Movie', text: 'Rocky' },
  { category: 'Movie', text: 'The Dark Knight' },
  { category: 'Movie', text: 'Pirates of the Caribbean' },
  { category: 'Movie', text: 'Interstellar' },
  { category: 'Movie', text: 'Gladiator' },
  { category: 'Movie', text: '3 Idiots' },
  { category: 'Movie', text: 'Sholay' },
  { category: 'Movie', text: 'Dilwale Dulhania Le Jayenge' },
  { category: 'Movie', text: 'Lagaan' },
  { category: 'Movie', text: 'Dangal' },
  { category: 'Movie', text: 'Zindagi Na Milegi Dobara' },
  { category: 'Movie', text: 'Chak De India' },
  { category: 'Movie', text: 'Hera Pheri' },
  { category: 'Movie', text: 'Munna Bhai MBBS' },
  { category: 'Movie', text: 'Kuch Kuch Hota Hai' },
  { category: 'Movie', text: 'Andhadhun' },
  { category: 'Movie', text: 'Drishyam' },
  { category: 'Movie', text: 'Bahubali' },
  { category: 'Movie', text: 'Mission Impossible' },
  { category: 'Movie', text: 'The Wizard of Oz' },

  // Phrases (40)
  { category: 'Phrase', text: 'Piece of Cake' },
  { category: 'Phrase', text: 'Under the Weather' },
  { category: 'Phrase', text: 'Bite the Bullet' },
  { category: 'Phrase', text: 'Spill the Beans' },
  { category: 'Phrase', text: 'Hit the Hay' },
  { category: 'Phrase', text: 'Cost an Arm and a Leg' },
  { category: 'Phrase', text: 'Break the Ice' },
  { category: 'Phrase', text: 'Once in a Blue Moon' },
  { category: 'Phrase', text: 'Beat Around the Bush' },
  { category: 'Phrase', text: 'Cut the Mustard' },
  { category: 'Phrase', text: 'Burn the Midnight Oil' },
  { category: 'Phrase', text: 'Cat Got Your Tongue' },
  { category: 'Phrase', text: 'Cry Over Spilt Milk' },
  { category: 'Phrase', text: 'Devil in Disguise' },
  { category: 'Phrase', text: 'Down to Earth' },
  { category: 'Phrase', text: 'Silver Lining' },
  { category: 'Phrase', text: 'Fish Out of Water' },
  { category: 'Phrase', text: 'Get Out of Hand' },
  { category: 'Phrase', text: 'Hit the Nail on the Head' },
  { category: 'Phrase', text: 'Jump on the Bandwagon' },
  { category: 'Phrase', text: 'Keep Your Chin Up' },
  { category: 'Phrase', text: 'Let the Cat Out of the Bag' },
  { category: 'Phrase', text: 'Miss the Boat' },
  { category: 'Phrase', text: 'No Pain No Gain' },
  { category: 'Phrase', text: 'On Thin Ice' },
  { category: 'Phrase', text: 'Read Between the Lines' },
  { category: 'Phrase', text: 'See Eye to Eye' },
  { category: 'Phrase', text: 'Sit on the Fence' },
  { category: 'Phrase', text: 'Speak of the Devil' },
  { category: 'Phrase', text: 'Grain of Salt' },
  { category: 'Phrase', text: 'Ball in Your Court' },
  { category: 'Phrase', text: 'Through Thick and Thin' },
  { category: 'Phrase', text: 'Up in the Air' },
  { category: 'Phrase', text: 'Walking on Eggshells' },
  { category: 'Phrase', text: 'When Pigs Fly' },
  { category: 'Phrase', text: 'Early Bird' },
  { category: 'Phrase', text: 'Cold Feet' },
  { category: 'Phrase', text: 'Second Wind' },
  { category: 'Phrase', text: 'Sharp as a Tack' },
  { category: 'Phrase', text: 'Rule of Thumb' },

  // Idioms (40)
  { category: 'Idiom', text: 'Break a Leg' },
  { category: 'Idiom', text: 'Blessing in Disguise' },
  { category: 'Idiom', text: 'Actions Speak Louder' },
  { category: 'Idiom', text: 'Add Fuel to the Fire' },
  { category: 'Idiom', text: 'Barking Up the Wrong Tree' },
  { category: 'Idiom', text: 'Better Late Than Never' },
  { category: 'Idiom', text: 'Burn Bridges' },
  { category: 'Idiom', text: 'Caught Red Handed' },
  { category: 'Idiom', text: 'Curiosity Killed the Cat' },
  { category: 'Idiom', text: 'Cutting Corners' },
  { category: 'Idiom', text: 'Penny for Your Thoughts' },
  { category: 'Idiom', text: 'All Ears' },
  { category: 'Idiom', text: 'Apple of My Eye' },
  { category: 'Idiom', text: 'Back to Square One' },
  { category: 'Idiom', text: 'Best of Both Worlds' },
  { category: 'Idiom', text: 'Butterflies in Stomach' },
  { category: 'Idiom', text: 'Calm Before the Storm' },
  { category: 'Idiom', text: 'Chasing Rainbows' },
  { category: 'Idiom', text: 'On Cloud Nine' },
  { category: 'Idiom', text: 'Cold Turkey' },
  { category: 'Idiom', text: 'Apples and Oranges' },
  { category: 'Idiom', text: 'Couch Potato' },
  { category: 'Idiom', text: 'Cry Wolf' },
  { category: 'Idiom', text: 'Drop in the Bucket' },
  { category: 'Idiom', text: 'Elephant in the Room' },
  { category: 'Idiom', text: 'Face the Music' },
  { category: 'Idiom', text: 'Go the Extra Mile' },
  { category: 'Idiom', text: 'Green with Envy' },
  { category: 'Idiom', text: 'Hold Your Horses' },
  { category: 'Idiom', text: 'In Hot Water' },
  { category: 'Idiom', text: 'Two Birds One Stone' },
  { category: 'Idiom', text: 'Look Before You Leap' },
  { category: 'Idiom', text: 'Not My Cup of Tea' },
  { category: 'Idiom', text: 'Out of the Blue' },
  { category: 'Idiom', text: 'Play It by Ear' },
  { category: 'Idiom', text: 'Raining Cats and Dogs' },
  { category: 'Idiom', text: 'Skeleton in the Closet' },
  { category: 'Idiom', text: 'Steal the Spotlight' },
  { category: 'Idiom', text: 'Throw in the Towel' },
  { category: 'Idiom', text: 'Tip of the Iceberg' },
];

export interface DumbCharadesState {
  players: string[];
  scores: Record<string, number>;
  teamMode: boolean;
  teams: { A: string[]; B: string[] } | null;
  teamScores: { A: number; B: number } | null;
  activeTeam: 'A' | 'B' | null;
  teamActorIdx: { A: number; B: number };
  actorIndex: number;
  actorId: string;
  round: number;
  maxRounds: number;
  phase: 'acting' | 'reveal' | 'finished';
  secretPrompt: DumbCharadesPrompt;
  deck: DumbCharadesPrompt[];
  skippedThisTurn: boolean;
  wrongGuesses: Array<{ player: string; text: string }>;
  correctGuesser: string | null;
  turnOutcome: 'guessed' | 'callout' | 'gave_up' | 'timeout' | null;
  done: boolean;
  lastAction: string;
}

export type DumbCharadesMove =
  | { type: 'skip_prompt' }
  | { type: 'guess'; text: string }
  | { type: 'award_callout'; guesserId: string }
  | { type: 'give_up' }
  | { type: 'next_turn' };

export interface DumbCharadesViewState {
  players: string[];
  scores: Record<string, number>;
  teamMode: boolean;
  teams: { A: string[]; B: string[] } | null;
  teamScores: { A: number; B: number } | null;
  activeTeam: 'A' | 'B' | null;
  round: number;
  maxRounds: number;
  targetScore: number;
  phase: 'acting' | 'reveal' | 'finished';
  actorId: string;
  category: DumbCharadesCategory;
  secretPrompt: string | null;
  wordCount: number;
  skippedThisTurn: boolean;
  wrongGuesses: readonly { player: string; text: string }[];
  correctGuesser: string | null;
  turnOutcome: 'guessed' | 'callout' | 'gave_up' | 'timeout' | null;
  canGuess: boolean;
  eligibleGuessers: string[];
  done: boolean;
  lastAction: string;
}

function drawNextPrompt(
  deck: DumbCharadesPrompt[],
  rng: Rng,
  avoidText?: string
): { prompt: DumbCharadesPrompt; nextDeck: DumbCharadesPrompt[] } {
  let pool = deck.length > 0 ? deck : rng.shuffle(DUMB_CHARADES_PROMPTS);
  let prompt = pool[0]!;
  let rest = pool.slice(1);
  if (avoidText && prompt.text === avoidText && rest.length > 0) {
    prompt = rest[0]!;
    rest = [...rest.slice(1), pool[0]!];
  }
  return { prompt, nextDeck: rest };
}

export function canPlayerGuess(state: DumbCharadesState, player: string): boolean {
  if (state.done || state.phase !== 'acting') return false;
  if (!state.players.includes(player) || player === state.actorId) return false;
  if (state.teamMode && state.teams && state.activeTeam) {
    return state.teams[state.activeTeam].includes(player);
  }
  return true;
}

function getEligibleGuessers(state: DumbCharadesState): string[] {
  return state.players.filter((p) => {
    if (p === state.actorId) return false;
    if (state.teamMode && state.teams && state.activeTeam) {
      return state.teams[state.activeTeam].includes(p);
    }
    return true;
  });
}

function hasReachedTarget(state: DumbCharadesState): boolean {
  if (state.teamMode && state.teamScores) {
    return (
      state.teamScores.A >= DUMB_CHARADES_TARGET_SCORE ||
      state.teamScores.B >= DUMB_CHARADES_TARGET_SCORE
    );
  }
  return Object.values(state.scores).some((s) => s >= DUMB_CHARADES_TARGET_SCORE);
}

function awardGuessPoints(
  state: DumbCharadesState,
  guesserId: string,
  outcome: 'guessed' | 'callout'
): DumbCharadesState {
  const nextScores = { ...state.scores };
  nextScores[guesserId] = (nextScores[guesserId] ?? 0) + 2;
  nextScores[state.actorId] = (nextScores[state.actorId] ?? 0) + 1;

  let nextTeamScores = state.teamScores ? { ...state.teamScores } : null;
  if (state.teamMode && nextTeamScores && state.activeTeam) {
    nextTeamScores[state.activeTeam] = nextTeamScores[state.activeTeam] + 2;
  }

  return {
    ...state,
    scores: nextScores,
    teamScores: nextTeamScores,
    phase: 'reveal',
    correctGuesser: guesserId,
    turnOutcome: outcome,
    lastAction:
      outcome === 'callout'
        ? `${state.actorId} awarded ${guesserId} for calling out "${state.secretPrompt.text}"!`
        : `${guesserId} guessed "${state.secretPrompt.text}"!`,
  };
}

function advanceFromReveal(state: DumbCharadesState, rng: Rng): DumbCharadesState {
  if (state.done) return state;

  if (hasReachedTarget(state) || state.round >= state.maxRounds) {
    return {
      ...state,
      phase: 'finished',
      done: true,
      lastAction: 'Match complete!',
    };
  }

  const nextRound = state.round + 1;
  const { prompt, nextDeck } = drawNextPrompt(state.deck, rng, state.secretPrompt.text);

  let nextActiveTeam = state.activeTeam;
  let nextTeamActorIdx = state.teamActorIdx;
  let nextActorIndex = state.actorIndex;
  let nextActorId = state.actorId;

  if (state.teamMode && state.teams && state.activeTeam) {
    nextActiveTeam = state.activeTeam === 'A' ? 'B' : 'A';
    const teamPlayers = state.teams[nextActiveTeam];
    const idx = state.teamActorIdx[nextActiveTeam] % teamPlayers.length;
    nextActorId = teamPlayers[idx]!;
    nextTeamActorIdx = {
      ...state.teamActorIdx,
      [nextActiveTeam]: idx + 1,
    };
  } else {
    nextActorIndex = (state.actorIndex + 1) % state.players.length;
    nextActorId = state.players[nextActorIndex]!;
  }

  return {
    ...state,
    activeTeam: nextActiveTeam,
    teamActorIdx: nextTeamActorIdx,
    actorIndex: nextActorIndex,
    actorId: nextActorId,
    round: nextRound,
    phase: 'acting',
    secretPrompt: prompt,
    deck: nextDeck,
    skippedThisTurn: false,
    wrongGuesses: [],
    correctGuesser: null,
    turnOutcome: null,
    lastAction: `Turn ${nextRound}: ${nextActorId} is acting (${prompt.category})`,
  };
}

export const dumbCharadesGame: Game<
  DumbCharadesState,
  DumbCharadesMove,
  Record<string, never>
> = {
  setup(players, _settings, rng) {
    if (players.length < 3 || players.length > 5) {
      throw new Error(`Dumb Charades requires 3 to 5 players, got ${players.length}`);
    }
    const ordered = players.slice();
    const scores = Object.fromEntries(ordered.map((p) => [p, 0]));
    const teamMode = ordered.length >= 4;
    const teams = teamMode
      ? {
          A: ordered.filter((_, i) => i % 2 === 0),
          B: ordered.filter((_, i) => i % 2 === 1),
        }
      : null;
    const teamScores = teamMode ? { A: 0, B: 0 } : null;
    const shuffled = rng.shuffle(DUMB_CHARADES_PROMPTS);
    const { prompt, nextDeck } = drawNextPrompt(shuffled, rng);

    const activeTeam = teamMode ? 'A' : null;
    const actorId = teamMode && teams ? teams.A[0]! : ordered[0]!;
    const maxRounds = ordered.length * 2;

    return {
      players: ordered,
      scores,
      teamMode,
      teams,
      teamScores,
      activeTeam,
      teamActorIdx: { A: teamMode ? 1 : 0, B: 0 },
      actorIndex: 0,
      actorId,
      round: 1,
      maxRounds,
      phase: 'acting',
      secretPrompt: prompt,
      deck: nextDeck,
      skippedThisTurn: false,
      wrongGuesses: [],
      correctGuesser: null,
      turnOutcome: null,
      done: false,
      lastAction: `Turn 1: ${actorId} is acting (${prompt.category})`,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is finished';
    if (!state.players.includes(player)) return 'Not a seated player';

    switch (move.type) {
      case 'skip_prompt': {
        if (state.phase !== 'acting') return 'Can only skip prompt while acting';
        if (player !== state.actorId) return 'Only the active actor can skip the prompt';
        if (state.skippedThisTurn) return 'You can only skip once per turn';
        return null;
      }

      case 'guess': {
        if (state.phase !== 'acting') return 'Guesses are only allowed during acting phase';
        if (player === state.actorId) return 'The actor cannot guess their own prompt';
        if (!canPlayerGuess(state, player)) return 'Only the active team may guess this turn';
        const cleaned = typeof move.text === 'string' ? move.text.trim() : '';
        if (!cleaned) return 'Guess cannot be empty';
        if (cleaned.length > 80) return 'Guess is too long';
        return null;
      }

      case 'award_callout': {
        if (state.phase !== 'acting') return 'Can only award a callout while acting';
        if (player !== state.actorId) return 'Only the active actor can award a callout';
        if (!canPlayerGuess(state, move.guesserId)) return 'Invalid guesser for this turn';
        return null;
      }

      case 'give_up': {
        if (state.phase !== 'acting') return 'Can only reveal during acting phase';
        if (player !== state.actorId) return 'Only the active actor can reveal early';
        return null;
      }

      case 'next_turn': {
        if (state.phase !== 'reveal') return 'Can only advance from reveal phase';
        return null;
      }

      default:
        return 'Unknown move';
    }
  },

  apply(state, player, move, rng) {
    switch (move.type) {
      case 'skip_prompt': {
        const { prompt, nextDeck } = drawNextPrompt(
          state.deck,
          rng,
          state.secretPrompt.text
        );
        return {
          ...state,
          secretPrompt: prompt,
          deck: nextDeck,
          skippedThisTurn: true,
          wrongGuesses: [],
          lastAction: `${player} skipped to a new prompt (${prompt.category})`,
        };
      }

      case 'guess': {
        const cleaned = move.text.trim();
        if (isFuzzyGuessMatch(cleaned, state.secretPrompt.text)) {
          return awardGuessPoints(state, player, 'guessed');
        }
        return {
          ...state,
          wrongGuesses: [...state.wrongGuesses, { player, text: cleaned }],
          lastAction: `${player} guessed "${cleaned}"`,
        };
      }

      case 'award_callout': {
        return awardGuessPoints(state, move.guesserId, 'callout');
      }

      case 'give_up': {
        return {
          ...state,
          phase: 'reveal',
          correctGuesser: null,
          turnOutcome: 'gave_up',
          lastAction: `${player} revealed the prompt: "${state.secretPrompt.text}"`,
        };
      }

      case 'next_turn': {
        return advanceFromReveal(state, rng);
      }
    }
  },

  view(state, viewer): DumbCharadesViewState {
    const isActor = viewer === state.actorId;
    const revealed = state.phase === 'reveal' || state.phase === 'finished' || state.done;
    const showSecret = isActor || revealed;

    return {
      players: state.players,
      scores: state.scores,
      teamMode: state.teamMode,
      teams: state.teams,
      teamScores: state.teamScores,
      activeTeam: state.activeTeam,
      round: state.round,
      maxRounds: state.maxRounds,
      targetScore: DUMB_CHARADES_TARGET_SCORE,
      phase: state.phase,
      actorId: state.actorId,
      category: state.secretPrompt.category,
      secretPrompt: showSecret ? state.secretPrompt.text : null,
      wordCount: state.secretPrompt.text.trim().split(/\s+/).length,
      skippedThisTurn: state.skippedThisTurn,
      wrongGuesses: state.wrongGuesses,
      correctGuesser: state.correctGuesser,
      turnOutcome: state.turnOutcome,
      canGuess: canPlayerGuess(state, viewer),
      eligibleGuessers: getEligibleGuessers(state),
      done: state.done,
      lastAction: state.lastAction,
    };
  },

  result(state) {
    if (!state.done) return null;
    if (state.teamMode && state.teams && state.teamScores) {
      const a = state.teamScores.A;
      const b = state.teamScores.B;
      const winnerIds =
        a > b
          ? state.teams.A
          : b > a
            ? state.teams.B
            : [...state.teams.A, ...state.teams.B];
      return buildScoreResult(state.players, state.scores, {
        rankOrder: 'desc',
        winnerIds,
      });
    }
    return buildScoreResult(state.players, state.scores, { rankOrder: 'desc' });
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    if (state.phase === 'acting') {
      return {
        ...state,
        phase: 'reveal',
        turnOutcome: 'timeout',
        correctGuesser: null,
        lastAction: `Time's up! The prompt was "${state.secretPrompt.text}"`,
      };
    }
    return advanceFromReveal(state, rng);
  },
};
