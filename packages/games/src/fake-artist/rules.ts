import {
  addStroke,
  createDrawState,
  isFuzzyGuessMatch,
  type DrawCanvasState,
  type DrawStroke,
  type Game,
  type GameResult,
  type Rng,
  type StrokePoint,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface FakeArtistPrompt {
  readonly category: string;
  readonly word: string;
}

export const FAKE_ARTIST_PROMPTS: readonly FakeArtistPrompt[] = [
  // Animals
  { category: 'Animals', word: 'Giraffe' },
  { category: 'Animals', word: 'Penguin' },
  { category: 'Animals', word: 'Octopus' },
  { category: 'Animals', word: 'Elephant' },
  { category: 'Animals', word: 'Flamingo' },
  { category: 'Animals', word: 'Kangaroo' },
  { category: 'Animals', word: 'Hedgehog' },
  { category: 'Animals', word: 'Peacock' },
  { category: 'Animals', word: 'Crocodile' },
  { category: 'Animals', word: 'Chameleon' },
  // Food & Drink
  { category: 'Food & Drink', word: 'Pizza' },
  { category: 'Food & Drink', word: 'Sushi' },
  { category: 'Food & Drink', word: 'Croissant' },
  { category: 'Food & Drink', word: 'Watermelon' },
  { category: 'Food & Drink', word: 'Taco' },
  { category: 'Food & Drink', word: 'Ice Cream Cone' },
  { category: 'Food & Drink', word: 'Pretzel' },
  { category: 'Food & Drink', word: 'Pineapple' },
  { category: 'Food & Drink', word: 'Avocado' },
  { category: 'Food & Drink', word: 'Hamburger' },
  // Everyday Objects
  { category: 'Everyday Objects', word: 'Umbrella' },
  { category: 'Everyday Objects', word: 'Scissors' },
  { category: 'Everyday Objects', word: 'Guitar' },
  { category: 'Everyday Objects', word: 'Teapot' },
  { category: 'Everyday Objects', word: 'Bicycle' },
  { category: 'Everyday Objects', word: 'Camera' },
  { category: 'Everyday Objects', word: 'Lightbulb' },
  { category: 'Everyday Objects', word: 'Hourglass' },
  { category: 'Everyday Objects', word: 'Backpack' },
  { category: 'Everyday Objects', word: 'Compass' },
  // Places & Landmarks
  { category: 'Places & Landmarks', word: 'Eiffel Tower' },
  { category: 'Places & Landmarks', word: 'Lighthouse' },
  { category: 'Places & Landmarks', word: 'Volcano' },
  { category: 'Places & Landmarks', word: 'Igloo' },
  { category: 'Places & Landmarks', word: 'Pyramid' },
  { category: 'Places & Landmarks', word: 'Castle' },
  { category: 'Places & Landmarks', word: 'Windmill' },
  { category: 'Places & Landmarks', word: 'Treehouse' },
  { category: 'Places & Landmarks', word: 'Ferris Wheel' },
  { category: 'Places & Landmarks', word: 'Waterfall' },
  // Nature & Space
  { category: 'Nature & Space', word: 'Rainbow' },
  { category: 'Nature & Space', word: 'Cactus' },
  { category: 'Nature & Space', word: 'Saturn' },
  { category: 'Nature & Space', word: 'Tornado' },
  { category: 'Nature & Space', word: 'Mushroom' },
  { category: 'Nature & Space', word: 'Snowman' },
  { category: 'Nature & Space', word: 'Campfire' },
  { category: 'Nature & Space', word: 'Palm Tree' },
  { category: 'Nature & Space', word: 'Sunflower' },
  { category: 'Nature & Space', word: 'Crescent Moon' },
  // Sports & Hobbies
  { category: 'Sports & Hobbies', word: 'Skateboard' },
  { category: 'Sports & Hobbies', word: 'Bow and Arrow' },
  { category: 'Sports & Hobbies', word: 'Bowling' },
  { category: 'Sports & Hobbies', word: 'Surfboard' },
  { category: 'Sports & Hobbies', word: 'Telescope' },
  { category: 'Sports & Hobbies', word: 'Rollercoaster' },
  { category: 'Sports & Hobbies', word: 'Kite' },
  { category: 'Sports & Hobbies', word: 'Fishing Rod' },
  { category: 'Sports & Hobbies', word: 'Basketball' },
  { category: 'Sports & Hobbies', word: 'Tennis Racket' },
  // Vehicles
  { category: 'Vehicles', word: 'Submarine' },
  { category: 'Vehicles', word: 'Hot Air Balloon' },
  { category: 'Vehicles', word: 'Helicopter' },
  { category: 'Vehicles', word: 'Rocket' },
  { category: 'Vehicles', word: 'Sailboat' },
  { category: 'Vehicles', word: 'Tractor' },
  { category: 'Vehicles', word: 'Train' },
  { category: 'Vehicles', word: 'Ambulance' },
  { category: 'Vehicles', word: 'Unicycle' },
  { category: 'Vehicles', word: 'Bulldozer' },
  // Fantasy & Characters
  { category: 'Fantasy & Characters', word: 'Dragon' },
  { category: 'Fantasy & Characters', word: 'Mermaid' },
  { category: 'Fantasy & Characters', word: 'Pirate Ship' },
  { category: 'Fantasy & Characters', word: 'Ghost' },
  { category: 'Fantasy & Characters', word: 'Robot' },
  { category: 'Fantasy & Characters', word: 'Wizard Hat' },
  { category: 'Fantasy & Characters', word: 'Unicorn' },
  { category: 'Fantasy & Characters', word: 'Crown' },
  { category: 'Fantasy & Characters', word: 'Treasure Chest' },
  { category: 'Fantasy & Characters', word: 'Astronaut' },
];

export const ARTIST_COLOR_PALETTE: readonly string[] = [
  '#dc2626', // red
  '#2563eb', // blue
  '#16a34a', // green
  '#d97706', // amber
  '#9333ea', // purple
];

export type FakeArtistPhase = 'qm_pick' | 'draw' | 'vote' | 'fake_guess' | 'reveal';

export type FakeArtistMove =
  | { type: 'qm_set_prompt'; category: string; word: string }
  | { type: 'draw_stroke'; color: string; points: StrokePoint[] }
  | { type: 'vote_suspect'; suspectId: string }
  | { type: 'guess_word'; word: string }
  | { type: 'next_round' };

export interface FakeArtistState {
  readonly players: string[];
  readonly scores: Record<string, number>;
  readonly round: number;
  readonly maxRounds: number;
  readonly targetScore: number;
  readonly phase: FakeArtistPhase;
  readonly qmId: string | null;
  readonly artists: string[];
  readonly artistColors: Record<string, string>;
  readonly fakeId: string;
  readonly category: string;
  readonly secretWord: string;
  readonly usedWords: string[];
  readonly canvas: DrawCanvasState;
  readonly drawTurnIndex: number;
  readonly currentArtist: string | null;
  readonly votes: Record<string, string>;
  readonly accusedId: string | null;
  readonly voteTied: boolean;
  readonly fakeCaught: boolean;
  readonly fakeGuess: string | null;
  readonly fakeGuessedRight: boolean;
  readonly roundWinners: string[];
  readonly roundPointsAwarded: Record<string, number>;
  readonly lastOutcome: string;
  readonly done: boolean;
}

export interface FakeArtistViewData {
  readonly players: string[];
  readonly scores: Record<string, number>;
  readonly round: number;
  readonly maxRounds: number;
  readonly targetScore: number;
  readonly phase: FakeArtistPhase;
  readonly qmId: string | null;
  readonly artists: string[];
  readonly artistColors: Record<string, string>;
  readonly myColor: string | null;
  readonly isFake: boolean;
  readonly isQm: boolean;
  readonly fakeId: string | null;
  readonly category: string | null;
  readonly secretWord: string | null;
  readonly strokes: readonly DrawStroke[];
  readonly drawRound: 1 | 2;
  readonly drawTurnIndex: number;
  readonly totalDrawTurns: number;
  readonly currentArtist: string | null;
  readonly ownVote: string | null;
  readonly votedPlayers: string[];
  readonly votes: Record<string, string> | null;
  readonly accusedId: string | null;
  readonly voteTied: boolean;
  readonly fakeCaught: boolean;
  readonly fakeGuess: string | null;
  readonly fakeGuessedRight: boolean;
  readonly roundWinners: string[];
  readonly roundPointsAwarded: Record<string, number>;
  readonly lastOutcome: string;
  readonly done: boolean;
}

function pickPrompt(usedWords: readonly string[], rng: Rng): FakeArtistPrompt {
  const unseen = FAKE_ARTIST_PROMPTS.filter(
    (p) => !usedWords.includes(p.word.toLowerCase())
  );
  const pool = unseen.length > 0 ? unseen : FAKE_ARTIST_PROMPTS;
  return rng.pick(pool);
}

function setupRoundState(
  players: string[],
  scores: Record<string, number>,
  round: number,
  maxRounds: number,
  targetScore: number,
  usedWords: string[],
  rng: Rng
): FakeArtistState {
  // Official 5p uses a rotating Question Master; 3–4p uses App-QM so 2–3 real vs 1 fake holds.
  const qmId = players.length === 5 ? players[(round - 1) % players.length]! : null;
  const artists = qmId !== null ? players.filter((p) => p !== qmId) : [...players];
  const artistColors: Record<string, string> = {};
  artists.forEach((a, idx) => {
    artistColors[a] = ARTIST_COLOR_PALETTE[idx % ARTIST_COLOR_PALETTE.length]!;
  });

  const fakeId = rng.pick(artists);
  const prompt = qmId === null ? pickPrompt(usedWords, rng) : null;
  const nextUsedWords =
    prompt !== null ? [...usedWords, prompt.word.toLowerCase()] : usedWords;

  return {
    players,
    scores,
    round,
    maxRounds,
    targetScore,
    phase: qmId !== null ? 'qm_pick' : 'draw',
    qmId,
    artists,
    artistColors,
    fakeId,
    category: prompt ? prompt.category : '',
    secretWord: prompt ? prompt.word : '',
    usedWords: nextUsedWords,
    canvas: createDrawState({ strokesPerTurnLimit: null }),
    drawTurnIndex: 0,
    currentArtist: qmId !== null ? null : artists[0]!,
    votes: {},
    accusedId: null,
    voteTied: false,
    fakeCaught: false,
    fakeGuess: null,
    fakeGuessedRight: false,
    roundWinners: [],
    roundPointsAwarded: {},
    lastOutcome:
      qmId !== null
        ? `Round ${round}: Question Master is picking a category & word.`
        : `Round ${round}: Category "${prompt!.category}" — draw 1 continuous stroke!`,
    done: false,
  };
}

function checkMatchDone(
  scores: Record<string, number>,
  round: number,
  maxRounds: number,
  targetScore: number
): boolean {
  if (round >= maxRounds) return true;
  return Object.values(scores).some((s) => s >= targetScore);
}

function awardPoints(
  state: FakeArtistState,
  winners: string[],
  pointsEach: number
): { scores: Record<string, number>; awarded: Record<string, number> } {
  const scores = { ...state.scores };
  const awarded: Record<string, number> = {};
  for (const w of winners) {
    scores[w] = (scores[w] ?? 0) + pointsEach;
    awarded[w] = pointsEach;
  }
  return { scores, awarded };
}

export const fakeArtistGame: Game<FakeArtistState, FakeArtistMove, Record<string, never>> = {
  setup(players, _s, rng) {
    if (players.length < 3 || players.length > 5) {
      throw new Error(`Fake Artist supports 3–5 players, got ${players.length}`);
    }
    const scores: Record<string, number> = {};
    for (const p of players) scores[p] = 0;
    const maxRounds = players.length;
    const targetScore = 4;
    return setupRoundState([...players], scores, 1, maxRounds, targetScore, [], rng);
  },

  validate(state, player, move) {
    if (state.done) return 'Match is already finished';
    if (!state.players.includes(player)) return 'Unknown player';

    switch (move.type) {
      case 'qm_set_prompt': {
        if (state.phase !== 'qm_pick') return 'Not in Question Master setup phase';
        if (player !== state.qmId) return 'Only the Question Master can set the prompt';
        const cat = typeof move.category === 'string' ? move.category.trim() : '';
        const word = typeof move.word === 'string' ? move.word.trim() : '';
        if (cat.length < 1 || cat.length > 40) return 'Category must be 1–40 characters';
        if (word.length < 1 || word.length > 40) return 'Secret word must be 1–40 characters';
        return null;
      }

      case 'draw_stroke': {
        if (state.phase !== 'draw') return 'Not in drawing phase';
        if (player !== state.currentArtist) return 'It is not your turn to draw';
        if (typeof move.color !== 'string' || move.color.trim().length === 0 || move.color.trim().length > 32) {
          return 'Invalid stroke color';
        }
        if (!Array.isArray(move.points) || move.points.length < 1 || move.points.length > 500) {
          return 'Stroke must contain 1–500 points';
        }
        for (const pt of move.points) {
          if (
            !pt ||
            !Number.isFinite(pt.x) ||
            !Number.isFinite(pt.y) ||
            pt.x < 0 ||
            pt.x > 1 ||
            pt.y < 0 ||
            pt.y > 1
          ) {
            return 'Stroke coordinates must be normalized numbers in [0, 1]';
          }
        }
        return null;
      }

      case 'vote_suspect': {
        if (state.phase !== 'vote') return 'Not in voting phase';
        if (!state.artists.includes(player)) return 'Question Master does not vote';
        if (state.votes[player] !== undefined) return 'You already voted this round';
        if (!state.artists.includes(move.suspectId)) return 'Suspect must be an active artist';
        if (move.suspectId === player) return 'You cannot vote for yourself';
        return null;
      }

      case 'guess_word': {
        if (state.phase !== 'fake_guess') return 'Not in Fake Artist final guess phase';
        if (player !== state.fakeId) return 'Only the caught Fake Artist can guess the word';
        const guess = typeof move.word === 'string' ? move.word.trim() : '';
        if (guess.length < 1 || guess.length > 60) return 'Guess must be 1–60 characters';
        return null;
      }

      case 'next_round': {
        if (state.phase !== 'reveal') return 'Round is not ready to advance';
        return null;
      }

      default:
        return 'Unknown move type';
    }
  },

  apply(state, player, move, rng) {
    const err = fakeArtistGame.validate(state, player, move);
    if (err !== null) {
      throw new Error(err);
    }

    switch (move.type) {
      case 'qm_set_prompt': {
        const category = move.category.trim();
        const word = move.word.trim();
        return {
          ...state,
          phase: 'draw',
          category,
          secretWord: word,
          usedWords: [...state.usedWords, word.toLowerCase()],
          currentArtist: state.artists[0]!,
          lastOutcome: `Category "${category}" set! ${state.artists[0]!} draws first.`,
        };
      }

      case 'draw_stroke': {
        const nextCanvas = addStroke(state.canvas, {
          playerId: player,
          color: move.color.trim(),
          width: 4,
          points: move.points,
        });
        const nextTurnIndex = state.drawTurnIndex + 1;
        const totalDrawTurns = state.artists.length * 2;
        if (nextTurnIndex >= totalDrawTurns) {
          return {
            ...state,
            canvas: nextCanvas,
            drawTurnIndex: nextTurnIndex,
            currentArtist: null,
            phase: 'vote',
            lastOutcome: 'All strokes drawn! Vote for who you think is the Fake Artist.',
          };
        }
        const nextArtist = state.artists[nextTurnIndex % state.artists.length]!;
        return {
          ...state,
          canvas: nextCanvas,
          drawTurnIndex: nextTurnIndex,
          currentArtist: nextArtist,
          lastOutcome: `${player} added a stroke. ${nextArtist}'s turn to draw.`,
        };
      }

      case 'vote_suspect': {
        const nextVotes = { ...state.votes, [player]: move.suspectId };
        if (Object.keys(nextVotes).length < state.artists.length) {
          return {
            ...state,
            votes: nextVotes,
          };
        }

        const counts: Record<string, number> = {};
        for (const a of state.artists) counts[a] = 0;
        for (const suspect of Object.values(nextVotes)) {
          counts[suspect] = (counts[suspect] ?? 0) + 1;
        }
        const maxVotes = Math.max(...Object.values(counts));
        const topSuspects = state.artists.filter((a) => counts[a] === maxVotes);
        const voteTied = topSuspects.length > 1;
        const accusedId = voteTied ? null : topSuspects[0]!;
        const fakeCaught = !voteTied && accusedId === state.fakeId;

        if (fakeCaught) {
          return {
            ...state,
            votes: nextVotes,
            accusedId,
            voteTied: false,
            fakeCaught: true,
            phase: 'fake_guess',
            lastOutcome: `${accusedId} was caught by majority vote! Fake Artist gets 1 guess at the word.`,
          };
        }

        // Fake Artist escaped (either tied vote or someone else got plurality) -> Fake (+QM) +2 pts
        const winners = state.qmId !== null ? [state.fakeId, state.qmId] : [state.fakeId];
        const { scores, awarded } = awardPoints(state, winners, 2);
        const done = checkMatchDone(scores, state.round, state.maxRounds, state.targetScore);
        const reason = voteTied
          ? `Vote tied (${topSuspects.join(' & ')})!`
          : `${accusedId} was wrongly accused!`;

        return {
          ...state,
          scores,
          votes: nextVotes,
          accusedId,
          voteTied,
          fakeCaught: false,
          roundWinners: winners,
          roundPointsAwarded: awarded,
          phase: 'reveal',
          done,
          lastOutcome: `${reason} Fake Artist (${state.fakeId}) escaped and scores +2!`,
        };
      }

      case 'guess_word': {
        const guess = move.word.trim();
        const right = isFuzzyGuessMatch(guess, state.secretWord, { allowSubstring: false });
        if (right) {
          const winners = state.qmId !== null ? [state.fakeId, state.qmId] : [state.fakeId];
          const { scores, awarded } = awardPoints(state, winners, 2);
          const done = checkMatchDone(scores, state.round, state.maxRounds, state.targetScore);
          return {
            ...state,
            scores,
            fakeGuess: guess,
            fakeGuessedRight: true,
            roundWinners: winners,
            roundPointsAwarded: awarded,
            phase: 'reveal',
            done,
            lastOutcome: `${state.fakeId} guessed "${guess}" correctly! Fake Artist${state.qmId ? ' & QM' : ''} score +2!`,
          };
        }

        const realArtists = state.artists.filter((a) => a !== state.fakeId);
        const { scores, awarded } = awardPoints(state, realArtists, 1);
        const done = checkMatchDone(scores, state.round, state.maxRounds, state.targetScore);
        return {
          ...state,
          scores,
          fakeGuess: guess,
          fakeGuessedRight: false,
          roundWinners: realArtists,
          roundPointsAwarded: awarded,
          phase: 'reveal',
          done,
          lastOutcome: `${state.fakeId} guessed "${guess}" — wrong! Real Artists each score +1!`,
        };
      }

      case 'next_round': {
        return setupRoundState(
          state.players,
          state.scores,
          state.round + 1,
          state.maxRounds,
          state.targetScore,
          state.usedWords,
          rng
        );
      }
    }
  },

  view(state, viewer): FakeArtistViewData {
    const isReveal = state.phase === 'reveal' || state.done;
    const voteCompleted = state.phase === 'fake_guess' || isReveal;
    const isFake = viewer === state.fakeId;
    const isQm = state.qmId !== null && viewer === state.qmId;
    const isParticipant = state.players.includes(viewer);

    // Strictly hide secretWord from Fake Artist until reveal/done (including during fake_guess!).
    let visibleSecretWord: string | null = null;
    if (state.phase !== 'qm_pick') {
      if (isReveal) {
        visibleSecretWord = state.secretWord;
      } else if (isParticipant && !isFake) {
        visibleSecretWord = state.secretWord;
      }
    }

    const totalDrawTurns = state.artists.length * 2;
    const drawRound: 1 | 2 = state.drawTurnIndex < state.artists.length ? 1 : 2;

    return {
      players: [...state.players],
      scores: { ...state.scores },
      round: state.round,
      maxRounds: state.maxRounds,
      targetScore: state.targetScore,
      phase: state.phase,
      qmId: state.qmId,
      artists: [...state.artists],
      artistColors: { ...state.artistColors },
      myColor: state.artistColors[viewer] ?? null,
      isFake,
      isQm,
      fakeId: isReveal ? state.fakeId : null,
      category: state.phase === 'qm_pick' ? null : state.category,
      secretWord: visibleSecretWord,
      strokes: state.canvas.strokes,
      drawRound,
      drawTurnIndex: state.drawTurnIndex,
      totalDrawTurns,
      currentArtist: state.currentArtist,
      ownVote: state.votes[viewer] ?? null,
      votedPlayers: Object.keys(state.votes),
      votes: voteCompleted ? { ...state.votes } : null,
      accusedId: voteCompleted ? state.accusedId : null,
      voteTied: voteCompleted ? state.voteTied : false,
      fakeCaught: voteCompleted ? state.fakeCaught : false,
      fakeGuess: isReveal ? state.fakeGuess : null,
      fakeGuessedRight: isReveal ? state.fakeGuessedRight : false,
      roundWinners: isReveal ? [...state.roundWinners] : [],
      roundPointsAwarded: isReveal ? { ...state.roundPointsAwarded } : {},
      lastOutcome: state.lastOutcome,
      done: state.done,
    };
  },

  result(state): GameResult | null {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores);
  },

  onTimeout(state, rng) {
    if (state.done) return state;

    if (state.phase === 'qm_pick' && state.qmId !== null) {
      const prompt = pickPrompt(state.usedWords, rng);
      return fakeArtistGame.apply(
        state,
        state.qmId,
        { type: 'qm_set_prompt', category: prompt.category, word: prompt.word },
        rng
      );
    }

    if (state.phase === 'draw' && state.currentArtist !== null) {
      const color = state.artistColors[state.currentArtist] ?? '#38bdf8';
      const x1 = 0.15 + rng.next() * 0.7;
      const y1 = 0.15 + rng.next() * 0.7;
      const x2 = 0.15 + rng.next() * 0.7;
      const y2 = 0.15 + rng.next() * 0.7;
      return fakeArtistGame.apply(
        state,
        state.currentArtist,
        {
          type: 'draw_stroke',
          color,
          points: [
            { x: Number(x1.toFixed(3)), y: Number(y1.toFixed(3)) },
            { x: Number(x2.toFixed(3)), y: Number(y2.toFixed(3)) },
          ],
        },
        rng
      );
    }

    if (state.phase === 'vote') {
      let next = state;
      for (const voter of state.artists) {
        if (next.phase !== 'vote' || next.done) break;
        if (next.votes[voter] !== undefined) continue;
        const candidates = next.artists.filter((a) => a !== voter);
        const suspectId = rng.pick(candidates);
        next = fakeArtistGame.apply(next, voter, { type: 'vote_suspect', suspectId }, rng);
      }
      return next;
    }

    if (state.phase === 'fake_guess') {
      return fakeArtistGame.apply(
        state,
        state.fakeId,
        { type: 'guess_word', word: '(timed out)' },
        rng
      );
    }

    if (state.phase === 'reveal') {
      return fakeArtistGame.apply(state, state.players[0]!, { type: 'next_round' }, rng);
    }

    return state;
  },
};
