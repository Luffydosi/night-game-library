import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export interface LifeboatState {
  players: string[];
  scores: Record<string, number>;
  round: number;
  maxRounds: number;
  phase: 'pitch' | 'vote' | 'reveal' | 'finished';
  disaster: string;
  items: Record<string, string>;
  pitches: Record<string, string>;
  votes: Record<string, string>;
  roundSurvivors: string[];
  usedDisasters: string[];
  level: 'easy' | 'medium' | 'hard';
  done: boolean;
}

export type LifeboatMove =
  | { type: 'submit_pitch'; pitch: string }
  | { type: 'vote_save'; targetId: string }
  | { type: 'next_disaster' };

const DISASTERS = [
  'Stuck in a skyscraper elevator for a week with only flickering emergency lights',
  'Stranded on a tiny rocky island with two palm trees and an unimpressed seagull',
  'Snowed into a remote mountain cabin during a 10-day blizzard with dead Wi-Fi',
  'Floating down a calm river on an inflatable kiddie pool toward mild rapids',
  'Locked overnight inside a giant closed furniture warehouse with baffling shortcuts',
  'Emergency landing in an empty desert town where only a broken vending machine works',
  'Trapped on a broken Ferris wheel during a breezy autumn festival',
  'Adrift on a wooden dock after forgetting to tie the rope to the pier',
  'Locked inside a bizarre 24-hour laundromat during a city-wide power outage',
  'Stuck in a traffic jam on an endless bridge during a sudden heatwave',
  'Accidentally locked in a museum wing after hours with zero phone signal',
  'Stranded in an ice-skating rink overnight with the Zamboni out of fuel',
];

const ITEMS_BY_LEVEL: Record<'easy' | 'medium' | 'hard', string[]> = {
  easy: [
    'Swiss Army knife',
    'Solar-powered flashlight',
    'Waterproof matches',
    'Heavy wool blanket',
    '20-liter water filter bottle',
    'First-aid kit',
    'Roll of silver duct tape',
    'Portable power bank',
    '50 feet of paracord rope',
    'Box of protein bars',
  ],
  medium: [
    'Half-charged walkie-talkie',
    'Giant bag of uncooked rice',
    'Slightly bent frying pan',
    'Three lemons and salt',
    'Deck of waterproof playing cards',
    'Scented lavender candle',
    '200 plastic zip ties',
    'Broken umbrella with good fabric',
    'Empty glass mason jar',
    'Roll of aluminum foil',
  ],
  hard: [
    'A single left roller skate',
    'Inflatable flamingo cup holder',
    'Manual for a 1998 microwave',
    'Bag of soggy confetti',
    'Broken cassette player with one polka tape',
    'Plastic toy lightsaber (no batteries)',
    'Jar of decorative marbles',
    'Deflated whoopee cushion',
    'Unmatched fuzzy oven mitt',
    'Tiny plastic kazoo',
  ],
};

function setupRound(
  players: string[],
  level: 'easy' | 'medium' | 'hard',
  usedDisasters: string[],
  rng: Rng
): { disaster: string; items: Record<string, string>; usedDisasters: string[] } {
  const remaining = DISASTERS.filter((d) => !usedDisasters.includes(d));
  const dPool = remaining.length > 0 ? remaining : DISASTERS;
  const disaster = dPool[rng.int(dPool.length)]!;
  const shuffledItems = rng.shuffle(ITEMS_BY_LEVEL[level]);
  const items: Record<string, string> = {};
  players.forEach((p, idx) => {
    items[p] = shuffledItems[idx % shuffledItems.length]!;
  });
  return {
    disaster,
    items,
    usedDisasters: [...usedDisasters, disaster],
  };
}

function resolveVotes(state: LifeboatState): LifeboatState {
  const tally: Record<string, number> = Object.fromEntries(state.players.map((p) => [p, 0]));
  for (const target of Object.values(state.votes)) {
    if (target in tally) tally[target] = (tally[target] ?? 0) + 1;
  }
  const ranked = [...state.players].sort((a, b) => (tally[b] ?? 0) - (tally[a] ?? 0));
  const seats = Math.max(1, state.players.length - 1);
  const cutoffVotes = tally[ranked[seats - 1]!] ?? 0;
  const survivors = state.players.filter((p) => (tally[p] ?? 0) >= cutoffVotes && (tally[p] ?? 0) > 0);

  const nextScores = { ...state.scores };
  for (const p of state.players) {
    nextScores[p] = (nextScores[p] ?? 0) + (tally[p] ?? 0) + (survivors.includes(p) ? 2 : 0);
  }
  const done = state.round >= state.maxRounds;
  return {
    ...state,
    scores: nextScores,
    roundSurvivors: survivors,
    phase: done ? 'finished' : 'reveal',
    done,
  };
}

export const lifeboatStoryGame: Game<
  LifeboatState,
  LifeboatMove,
  { level?: string; targetRounds?: number }
> = {
  setup(players, settings, rng) {
    const rawLevel = settings?.level;
    const level: 'easy' | 'medium' | 'hard' =
      rawLevel === 'easy' || rawLevel === 'hard' ? rawLevel : 'medium';
    const maxRounds = Math.min(5, Math.max(1, settings?.targetRounds ?? 3));
    const dealt = setupRound(players, level, [], rng);
    return {
      players: players.slice(),
      scores: Object.fromEntries(players.map((p) => [p, 0])),
      round: 1,
      maxRounds,
      phase: 'pitch',
      disaster: dealt.disaster,
      items: dealt.items,
      pitches: {},
      votes: {},
      roundSurvivors: [],
      usedDisasters: dealt.usedDisasters,
      level,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (!state.players.includes(player)) return 'Not a seated player';
    if (state.phase === 'pitch') {
      if (move.type !== 'submit_pitch') return 'Submit your survival pitch';
      if (!move.pitch || move.pitch.trim().length === 0) return 'Pitch cannot be empty';
      if (player in state.pitches) return 'Already pitched';
      return null;
    }
    if (state.phase === 'vote') {
      if (move.type !== 'vote_save') return 'Vote for who earns a lifeboat seat';
      if (!state.players.includes(move.targetId)) return 'Invalid vote target';
      if (state.players.length >= 3 && move.targetId === player) {
        return 'Cannot vote for yourself in 3+ player mode';
      }
      if (player in state.votes) return 'Already voted';
      return null;
    }
    if (state.phase === 'reveal') {
      return move.type === 'next_disaster' ? null : 'Advance to next disaster';
    }
    return 'Invalid phase';
  },

  apply(state, player, move, rng) {
    if (move.type === 'submit_pitch') {
      const pitches = { ...state.pitches, [player]: move.pitch.trim().slice(0, 140) };
      const allIn = state.players.every((p) => p in pitches);
      return allIn ? { ...state, pitches, phase: 'vote' } : { ...state, pitches };
    }
    if (move.type === 'vote_save') {
      const votes = { ...state.votes, [player]: move.targetId };
      const allVoted = state.players.every((p) => p in votes);
      return allVoted ? resolveVotes({ ...state, votes }) : { ...state, votes };
    }
    const dealt = setupRound(state.players, state.level, state.usedDisasters, rng);
    return {
      ...state,
      round: state.round + 1,
      phase: 'pitch',
      disaster: dealt.disaster,
      items: dealt.items,
      pitches: {},
      votes: {},
      roundSurvivors: [],
      usedDisasters: dealt.usedDisasters,
    };
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    if (state.phase === 'pitch') {
      const filled = { ...state.pitches };
      for (const p of state.players) {
        if (!(p in filled)) filled[p] = `My ${state.items[p]} saves the whole crew!`;
      }
      return { ...state, pitches: filled, phase: 'vote' };
    }
    if (state.phase === 'vote') {
      const filled = { ...state.votes };
      for (const p of state.players) {
        if (!(p in filled)) {
          const legal = state.players.filter((t) => state.players.length < 3 || t !== p);
          filled[p] = legal[rng.int(Math.max(1, legal.length))]!;
        }
      }
      return resolveVotes({ ...state, votes: filled });
    }
    return lifeboatStoryGame.apply(state, state.players[0]!, { type: 'next_disaster' }, rng);
  },

  view(state, viewer) {
    const isReveal = state.phase === 'reveal' || state.phase === 'finished';
    const result = state.done ? buildScoreResult(state.players, state.scores) : null;
    return {
      players: state.players,
      scores: state.scores,
      round: state.round,
      maxRounds: state.maxRounds,
      phase: state.phase,
      currentPlayerId: null,
      disaster: state.disaster,
      items: state.items,
      ownPitch: viewer in state.pitches ? state.pitches[viewer] : null,
      pitchedPlayers: Object.keys(state.pitches),
      pitches: state.phase === 'pitch' ? null : state.pitches,
      ownVote: viewer in state.votes ? state.votes[viewer] : null,
      votedPlayers: Object.keys(state.votes),
      votes: isReveal ? state.votes : null,
      roundSurvivors: isReveal ? state.roundSurvivors : [],
      level: state.level,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores);
  },
};
