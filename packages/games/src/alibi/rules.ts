import type { Game, Rng } from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export type AlibiPhase = 'telling' | 'voting' | 'confirm' | 'reveal' | 'finished';
export type AlibiLevel = 'easy' | 'medium' | 'hard';

export interface AlibiScenario {
  readonly topic: string;
  readonly details: readonly string[];
}

export const ALIBI_SCENARIOS: readonly AlibiScenario[] = [
  {
    topic: 'Where were you last Sunday afternoon?',
    details: [
      'You accidentally borrowed a neighbor’s goat for an hour',
      'You spent forty minutes arguing with a self-checkout machine',
      'You got locked inside a botanical garden gift shop',
      'You joined a stranger’s dog birthday party in the park',
      'You tried to return a half-eaten watermelon with a receipt',
      'You mistook a fire drill for a flash mob',
    ],
  },
  {
    topic: 'Why were you two hours late to dinner?',
    details: [
      'You followed the wrong person’s luggage off an airport shuttle',
      'You helped a toddler negotiate with a duck over a croissant',
      'You got stuck behind a parade of vintage tractors',
      'You went to the wrong branch of the restaurant in another neighborhood',
      'You tried to parallel park for twenty-five minutes and gave up',
      'You rescued a runaway inflatable flamingo from an intersection',
    ],
  },
  {
    topic: 'What really happened on that overnight train?',
    details: [
      'You traded seats with a magician who practiced card tricks nonstop',
      'You ate an entire family-sized box of cereal dry in the hallway',
      'You mistook the conductor’s whistle for your alarm ringtone',
      'You befriended someone traveling with three bowling balls in a stroller',
      'You locked yourself out of your sleeper cabin in fuzzy slippers',
      'You spent two hours trying to open a jam packet with a room key',
    ],
  },
  {
    topic: 'How did you end up in the wrong wedding photo?',
    details: [
      'You thought the open bar was part of the hotel lobby',
      'You were chasing a stray balloon across the lawn',
      'You mistook the groom’s cousin for your old dentist',
      'You stood still because someone yelled "free cake after this"',
      'You walked in looking for a restroom and panicked when everyone smiled',
      'You were holding a stranger’s bouquet while they tied their shoe',
    ],
  },
  {
    topic: 'Why does the mall security guard know your first name?',
    details: [
      'You tested every single massage chair for forty-five minutes straight',
      'You got trapped inside a revolving door with two giant potted plants',
      'You tried to pay for pretzels entirely in arcade tokens',
      'You lost your parked car three times on the same afternoon',
      'You accidentally set off the alarm on a display tent',
      'You led a lost group of tourists to the wrong food court',
    ],
  },
  {
    topic: 'What were you doing in the hardware store at 7 AM?',
    details: [
      'You needed a plunger urgently before your roommate woke up',
      'You were buying zip ties to fix your backpack strap mid-commute',
      'You wanted to test whether a leaf blower could dry your wet jacket',
      'You went in for one lightbulb and left with three gallons of yellow paint',
      'You tried to match a mystery screw you found inside your washing machine',
      'You asked the clerk which tape works best on a broken toaster',
    ],
  },
  {
    topic: 'Why did your suitcase smell like cinnamon and wet dog?',
    details: [
      'A bakery box exploded next to your damp beach towel in transit',
      'A friendly golden retriever sat on your open bag at the bus stop',
      'You packed loose chai spice bags without sealing the zip pouch',
      'Rain leaked through the trunk onto your gym socks and scented candle',
      'You stored warm churros inside your jacket pocket overnight',
      'You borrowed your cousin’s duffel bag after a camping trip',
    ],
  },
  {
    topic: 'How did your phone end up in the aquarium gift shop?',
    details: [
      'You set it down to try on a giant plush shark hat',
      'You dropped it behind a display of glow-in-the-dark keychains',
      'You handed it to a kid to take your picture by the penguin statue',
      'You slipped it into a souvenir tote bag by mistake',
      'You left it on the counter while counting pressed pennies',
      'You distractedly swapped it with a display calculator',
    ],
  },
  {
    topic: 'What happened during your "quick" coffee run?',
    details: [
      'You accidentally ordered in a fake accent and felt committed to keep it up',
      'You spilled oat milk on your shoes and bought socks from a pharmacy',
      'You waited fifteen minutes at the wrong counter before realizing it was closed',
      'You got roped into taste-testing four flavors of pickle lemonade',
      'You dropped your loyalty card down a sidewalk grate and fished it out',
      'You walked two blocks holding someone else’s decaf tea',
    ],
  },
  {
    topic: 'Why were you sprinting down Main Street in dress shoes?',
    details: [
      'You saw the ice cream truck pulling away from the curb',
      'Your umbrella turned inside out and started rolling down the avenue',
      'You thought you missed the last bus, which was actually twenty minutes early',
      'You were chasing a hat that blew off your head in slow motion',
      'You realized you left your front door wide open with groceries inside',
      'You tried to catch a friend before they got on the wrong train',
    ],
  },
  {
    topic: 'How did you get politely asked to leave trivia night?',
    details: [
      'You argued loudly that Pluto still deserved full credit',
      'You accidentally rang the tiebreaker bell while reaching for nachos',
      'You kept whispering the wrong answers so confidently the host laughed',
      'You celebrated a tied fourth-place finish by standing on your booth',
      'You submitted every team answer on a napkin covered in doodles',
      'You challenged the host to rock-paper-scissors over a geography question',
    ],
  },
  {
    topic: 'What actually caused the power outage in your apartment?',
    details: [
      'You plugged a waffle iron, hair dryer, and space heater into one strip',
      'You tried to toast a bagel with butter already melted on it',
      'You knocked the breaker switch while hanging a crooked poster',
      'You ran a blender full of frozen mango until the kitchen blinked out',
      'You tested an antique lamp you bought off a folding table',
      'You vacuumed up a stray foil wrapper that sparked dramatically',
    ],
  },
  {
    topic: 'Why did you bring three traffic cones home from the beach?',
    details: [
      'You used them to mark where you buried your flip-flops in the sand',
      'You built an obstacle course for a toddler and forgot to put them back',
      'You stacked them over a leaky cooler in the backseat',
      'You found them floating in the tide and thought they looked lonely',
      'You wore one on your head as a megaphone during volleyball',
      'You used them to reserve a picnic table for snacks',
    ],
  },
  {
    topic: 'What happened when you tried to fix the kitchen sink yourself?',
    details: [
      'You turned the wrong valve and soaked the ceiling lamp above you',
      'You dropped a wrench down the drain and bought a magnet on a string',
      'You wrapped the whole pipe in neon green painter’s tape',
      'You watched a three-minute tutorial and somehow ended up with extra parts',
      'You flooded the cabinet while testing if the leak had stopped',
      'You unscrewed the faucet handle and couldn’t get the water off',
    ],
  },
  {
    topic: 'Why were you whispering to a vending machine in the hotel lobby?',
    details: [
      'Your bag of pretzels was hanging by one corner and you tried cheering it down',
      'You thought it was a voice-activated concierge kiosk',
      'You were trying not to wake a sleeping security dog nearby',
      'You lost your last dollar coin and asked it nicely for a refund',
      'You were practicing a wedding toast while waiting for hot chocolate',
      'You accidentally pressed B4 instead of B7 and negotiated with the spiral',
    ],
  },
  {
    topic: 'How did you accidentally volunteer to judge a chili cook-off?',
    details: [
      'You raised your hand to ask where the napkins were',
      'You stood in the wrong line hoping for a free sample cup',
      'You wore a clip-on name tag from a completely different event',
      'You complimented the mayor’s apron and got handed a clipboard',
      'You sat at the empty judges’ table just to rest your feet',
      'You nodded enthusiastically when someone asked if you liked spicy food',
    ],
  },
  {
    topic: 'What happened during your detour through the countryside?',
    details: [
      'Your GPS routed you onto a dirt road straight into an apple orchard',
      'You stopped for five minutes at a roadside stand and bought twelve pumpkins',
      'You had to wait for a flock of geese to cross a one-lane bridge',
      'You got lost looking for the world’s largest ball of twine',
      'You pulled over to take a selfie with a suspiciously round cow',
      'You ran out of windshield fluid during a swarm of moths',
    ],
  },
  {
    topic: 'Why did the delivery driver ask for your autograph?',
    details: [
      'You answered the door wearing a velvet bathrobe and swim goggles',
      'They thought you were a local weather reporter from morning TV',
      'You signed the tablet with an elaborate smiley face and a crown',
      'You caught a falling pizza box one-handed off the porch rail',
      'Your dog tried to sign the clipboard with a muddy paw first',
      'You accidentally ordered thirty-two garlic knots for one person',
    ],
  },
];

export interface AlibiState {
  players: string[];
  scores: Record<string, number>;
  roundBaseScores: Record<string, number>;
  roundDeltas: Record<string, number>;
  round: number;
  totalRounds: number;
  phase: AlibiPhase;
  level: AlibiLevel;
  storySeconds: number;
  tellerId: string;
  scenarioIndex: number;
  usedScenarioIndices: number[];
  topic: string;
  choices: string[];
  secretDetailIndex: number;
  secretDetail: string;
  guesses: Record<string, number>;
  tellerSaidIt: boolean | null;
  effectiveSaidIt: boolean | null;
  overruleVotes: Record<string, boolean>;
  done: boolean;
}

export type AlibiMove =
  | { type: 'finish_story' }
  | { type: 'guess_detail'; choiceIndex: number }
  | { type: 'confirm_said'; saidIt: boolean }
  | { type: 'overrule'; acceptTellerSaid: boolean }
  | { type: 'next_round' };

export interface AlibiViewState {
  players: string[];
  scores: Record<string, number>;
  round: number;
  totalRounds: number;
  phase: AlibiPhase;
  level: AlibiLevel;
  storySeconds: number;
  tellerId: string;
  currentPlayerId: string | null;
  topic: string | null;
  choices: string[] | null;
  secretDetailIndex: number | null;
  secretDetail: string | null;
  ownGuess: number | null;
  guessedPlayers: string[];
  guesses: Record<string, number> | null;
  tellerSaidIt: boolean | null;
  effectiveSaidIt: boolean | null;
  overruleVotes: Record<string, boolean> | null;
  ownOverruleVote: boolean | null;
  roundDeltas: Record<string, number> | null;
  done: boolean;
  winnerIds: string[] | null;
}

function parseLevel(raw: unknown): { level: AlibiLevel; choiceCount: number; storySeconds: number } {
  if (raw === 'easy') return { level: 'easy', choiceCount: 3, storySeconds: 90 };
  if (raw === 'hard') return { level: 'hard', choiceCount: 6, storySeconds: 60 };
  return { level: 'medium', choiceCount: 4, storySeconds: 90 };
}

function setupRound(
  players: string[],
  round: number,
  choiceCount: number,
  usedScenarioIndices: number[],
  rng: Rng
): {
  tellerId: string;
  scenarioIndex: number;
  usedScenarioIndices: number[];
  topic: string;
  choices: string[];
  secretDetailIndex: number;
  secretDetail: string;
} {
  const allIndices = ALIBI_SCENARIOS.map((_, idx) => idx);
  const available = allIndices.filter((idx) => !usedScenarioIndices.includes(idx));
  const pool = available.length > 0 ? available : allIndices;
  const scenarioIndex = pool[rng.int(pool.length)]!;
  const scenario = ALIBI_SCENARIOS[scenarioIndex]!;
  const shuffled = rng.shuffle(scenario.details);
  const choices = shuffled.slice(0, Math.min(choiceCount, shuffled.length));
  const secretDetailIndex = rng.int(choices.length);
  const secretDetail = choices[secretDetailIndex]!;
  const tellerId = players[(round - 1) % players.length]!;
  return {
    tellerId,
    scenarioIndex,
    usedScenarioIndices: available.length > 0 ? [...usedScenarioIndices, scenarioIndex] : [scenarioIndex],
    topic: scenario.topic,
    choices,
    secretDetailIndex,
    secretDetail,
  };
}

function computeRoundScores(
  players: string[],
  tellerId: string,
  guesses: Record<string, number>,
  secretDetailIndex: number,
  effectiveSaidIt: boolean,
  baseScores: Record<string, number>
): { scores: Record<string, number>; roundDeltas: Record<string, number> } {
  const roundDeltas: Record<string, number> = Object.fromEntries(players.map((p) => [p, 0]));
  if (effectiveSaidIt) {
    let anyCorrect = false;
    for (const p of players) {
      if (p === tellerId) continue;
      if (guesses[p] === secretDetailIndex) {
        roundDeltas[p] = 2;
        anyCorrect = true;
      }
    }
    if (!anyCorrect) {
      roundDeltas[tellerId] = 3;
    }
  }
  const scores: Record<string, number> = {};
  for (const p of players) {
    scores[p] = (baseScores[p] ?? 0) + (roundDeltas[p] ?? 0);
  }
  return { scores, roundDeltas };
}

function applyConfirm(state: AlibiState, saidIt: boolean): AlibiState {
  const roundBaseScores = { ...state.scores };
  const { scores, roundDeltas } = computeRoundScores(
    state.players,
    state.tellerId,
    state.guesses,
    state.secretDetailIndex,
    saidIt,
    roundBaseScores
  );
  return {
    ...state,
    phase: 'reveal',
    tellerSaidIt: saidIt,
    effectiveSaidIt: saidIt,
    overruleVotes: {},
    roundBaseScores,
    roundDeltas,
    scores,
  };
}

export const alibiGame: Game<AlibiState, AlibiMove, Record<string, never>> = {
  setup(players, settings, rng) {
    const rawLevel = (settings as { level?: string } | undefined)?.level;
    const { level, choiceCount, storySeconds } = parseLevel(rawLevel);
    const totalRounds = players.length * 2;
    const zeroScores = Object.fromEntries(players.map((p) => [p, 0]));
    const roundData = setupRound(players, 1, choiceCount, [], rng);

    return {
      players: players.slice(),
      scores: { ...zeroScores },
      roundBaseScores: { ...zeroScores },
      roundDeltas: { ...zeroScores },
      round: 1,
      totalRounds,
      phase: 'telling',
      level,
      storySeconds,
      tellerId: roundData.tellerId,
      scenarioIndex: roundData.scenarioIndex,
      usedScenarioIndices: roundData.usedScenarioIndices,
      topic: roundData.topic,
      choices: roundData.choices,
      secretDetailIndex: roundData.secretDetailIndex,
      secretDetail: roundData.secretDetail,
      guesses: {},
      tellerSaidIt: null,
      effectiveSaidIt: null,
      overruleVotes: {},
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done || state.phase === 'finished') return 'Match is finished';
    if (!state.players.includes(player)) return 'Not a seated player';

    if (state.phase === 'telling') {
      if (move.type !== 'finish_story') return 'Teller must finish the story first';
      if (player !== state.tellerId) return 'Only the Teller can finish the story';
      return null;
    }

    if (state.phase === 'voting') {
      if (move.type !== 'guess_detail') return 'Listeners must pick the planted detail';
      if (player === state.tellerId) return 'The Teller waits while listeners guess';
      if (player in state.guesses) return 'Already guessed';
      if (
        typeof move.choiceIndex !== 'number' ||
        !Number.isInteger(move.choiceIndex) ||
        move.choiceIndex < 0 ||
        move.choiceIndex >= state.choices.length
      ) {
        return 'Invalid choice index';
      }
      return null;
    }

    if (state.phase === 'confirm') {
      if (move.type !== 'confirm_said') return 'Teller must confirm whether they said the detail';
      if (player !== state.tellerId) return 'Only the Teller confirms whether they said it';
      if (typeof move.saidIt !== 'boolean') return 'Invalid confirmation';
      return null;
    }

    if (state.phase === 'reveal') {
      if (move.type === 'overrule') {
        if (player === state.tellerId) return 'Only listeners can vote to overrule';
        if (player in state.overruleVotes) return 'Already voted on overrule';
        if (typeof move.acceptTellerSaid !== 'boolean') return 'Invalid overrule vote';
        return null;
      }
      if (move.type === 'next_round') return null;
      return 'Vote to overrule or advance to next alibi';
    }

    return 'Invalid phase';
  },

  apply(state, player, move, rng) {
    if (move.type === 'finish_story') {
      return { ...state, phase: 'voting' };
    }

    if (move.type === 'guess_detail') {
      const guesses = { ...state.guesses, [player]: move.choiceIndex };
      const listeners = state.players.filter((p) => p !== state.tellerId);
      const allVoted = listeners.every((p) => p in guesses);
      return allVoted ? { ...state, guesses, phase: 'confirm' } : { ...state, guesses };
    }

    if (move.type === 'confirm_said') {
      return applyConfirm(state, move.saidIt);
    }

    if (move.type === 'overrule') {
      const overruleVotes = { ...state.overruleVotes, [player]: move.acceptTellerSaid };
      const listeners = state.players.filter((p) => p !== state.tellerId);
      const rejectCount = listeners.filter((p) => overruleVotes[p] === false).length;
      const isOverruled = rejectCount > listeners.length / 2;
      const tellerSaid = state.tellerSaidIt ?? false;
      const effectiveSaidIt = isOverruled ? !tellerSaid : tellerSaid;
      const { scores, roundDeltas } = computeRoundScores(
        state.players,
        state.tellerId,
        state.guesses,
        state.secretDetailIndex,
        effectiveSaidIt,
        state.roundBaseScores
      );
      return {
        ...state,
        overruleVotes,
        effectiveSaidIt,
        scores,
        roundDeltas,
      };
    }

    // move.type === 'next_round'
    if (state.round >= state.totalRounds) {
      return {
        ...state,
        phase: 'finished',
        done: true,
      };
    }

    const nextRound = state.round + 1;
    const { choiceCount } = parseLevel(state.level);
    const roundData = setupRound(state.players, nextRound, choiceCount, state.usedScenarioIndices, rng);
    const zeroDeltas = Object.fromEntries(state.players.map((p) => [p, 0]));

    return {
      ...state,
      round: nextRound,
      phase: 'telling',
      tellerId: roundData.tellerId,
      scenarioIndex: roundData.scenarioIndex,
      usedScenarioIndices: roundData.usedScenarioIndices,
      topic: roundData.topic,
      choices: roundData.choices,
      secretDetailIndex: roundData.secretDetailIndex,
      secretDetail: roundData.secretDetail,
      guesses: {},
      tellerSaidIt: null,
      effectiveSaidIt: null,
      overruleVotes: {},
      roundBaseScores: { ...state.scores },
      roundDeltas: zeroDeltas,
    };
  },

  onTimeout(state, rng) {
    if (state.done || state.phase === 'finished') return state;

    if (state.phase === 'telling') {
      return { ...state, phase: 'voting' };
    }

    if (state.phase === 'voting') {
      const guesses = { ...state.guesses };
      for (const p of state.players) {
        if (p !== state.tellerId && !(p in guesses)) {
          guesses[p] = rng.int(state.choices.length);
        }
      }
      return { ...state, guesses, phase: 'confirm' };
    }

    if (state.phase === 'confirm') {
      return applyConfirm(state, true);
    }

    // state.phase === 'reveal'
    return alibiGame.apply(state, state.players[0]!, { type: 'next_round' }, rng);
  },

  view(state, viewer): AlibiViewState {
    const isTeller = viewer === state.tellerId;
    const isPostVote =
      state.phase === 'confirm' ||
      state.phase === 'reveal' ||
      state.phase === 'finished' ||
      state.done;
    const isRevealOrDone = state.phase === 'reveal' || state.phase === 'finished' || state.done;
    const result = state.done ? buildScoreResult(state.players, state.scores) : null;

    const currentPlayerId =
      state.phase === 'telling' || state.phase === 'confirm' ? state.tellerId : null;

    return {
      players: state.players,
      scores: state.scores,
      round: state.round,
      totalRounds: state.totalRounds,
      phase: state.phase,
      level: state.level,
      storySeconds: state.storySeconds,
      tellerId: state.tellerId,
      currentPlayerId,
      topic: isTeller || state.phase !== 'telling' ? state.topic : null,
      choices: isTeller || state.phase !== 'telling' ? state.choices : null,
      secretDetailIndex: isTeller || isPostVote ? state.secretDetailIndex : null,
      secretDetail: isTeller || isPostVote ? state.secretDetail : null,
      ownGuess: viewer in state.guesses ? state.guesses[viewer]! : null,
      guessedPlayers: Object.keys(state.guesses),
      guesses: isPostVote ? state.guesses : null,
      tellerSaidIt: isRevealOrDone ? state.tellerSaidIt : null,
      effectiveSaidIt: isRevealOrDone ? state.effectiveSaidIt : null,
      overruleVotes: isRevealOrDone ? state.overruleVotes : null,
      ownOverruleVote:
        isRevealOrDone && viewer in state.overruleVotes ? state.overruleVotes[viewer]! : null,
      roundDeltas: isRevealOrDone ? state.roundDeltas : null,
      done: state.done,
      winnerIds: result?.winnerIds ?? null,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players, state.scores);
  },
};
