import cards20QuestionsRaw from '../cards/20-questions.json' with { type: 'json' };
import cardsAgainstHumanityRaw from '../cards/cards-against-humanity.json' with { type: 'json' };
import complimentRouletteRaw from '../cards/compliment-roulette.json' with { type: 'json' };
import fibbageRaw from '../cards/fibbage.json' with { type: 'json' };
import headsUpRaw from '../cards/heads-up.json' with { type: 'json' };
import hotSeatRaw from '../cards/hot-seat.json' with { type: 'json' };
import hotTakesRaw from '../cards/hot-takes.json' with { type: 'json' };
import howWellDoYouKnowMeRaw from '../cards/how-well-do-you-know-me.json' with { type: 'json' };
import memoryLaneRaw from '../cards/memory-lane.json' with { type: 'json' };
import mostLikelyToRaw from '../cards/most-likely-to.json' with { type: 'json' };
import neverHaveIEverRaw from '../cards/never-have-i-ever.json' with { type: 'json' };
import paranoiaRaw from '../cards/paranoia.json' with { type: 'json' };
import thisOrThatRaw from '../cards/this-or-that.json' with { type: 'json' };
import truthOrDareRaw from '../cards/truth-or-dare.json' with { type: 'json' };
import twoTruthsOneLieRaw from '../cards/two-truths-one-lie.json' with { type: 'json' };
import wouldYouRatherRaw from '../cards/would-you-rather.json' with { type: 'json' };
import yesOrNoRaw from '../cards/yes-or-no.json' with { type: 'json' };
import cahWhiteRaw from '../packs/cards-against-humanity-white.json' with { type: 'json' };
import lifeboatPackRaw from '../packs/lifeboat-story.json' with { type: 'json' };
import kingsCupPackRaw from '../packs/kings-cup.json' with { type: 'json' };

import {
  normalizeCardPack,
  type NormalizedQuestionCard,
  type QuestionCardInput,
} from './utils';

export * from './utils';

export const TRUTH_OR_DARE_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  truthOrDareRaw as QuestionCardInput[]
);
export const NEVER_HAVE_I_EVER_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  neverHaveIEverRaw as QuestionCardInput[]
);
export const WOULD_YOU_RATHER_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  wouldYouRatherRaw as QuestionCardInput[]
);
export const MOST_LIKELY_TO_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  mostLikelyToRaw as QuestionCardInput[]
);
export const HOW_WELL_DO_YOU_KNOW_ME_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  howWellDoYouKnowMeRaw as QuestionCardInput[]
);
export const TWO_TRUTHS_ONE_LIE_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  twoTruthsOneLieRaw as QuestionCardInput[]
);
export const HOT_SEAT_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  hotSeatRaw as QuestionCardInput[]
);
export const FIBBAGE_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  fibbageRaw as QuestionCardInput[]
);
export const YES_OR_NO_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  yesOrNoRaw as QuestionCardInput[]
);
export const THIS_OR_THAT_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  thisOrThatRaw as QuestionCardInput[]
);
export const PARANOIA_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  paranoiaRaw as QuestionCardInput[]
);
export const CARDS_AGAINST_HUMANITY_BLACK_CARDS: readonly NormalizedQuestionCard[] =
  normalizeCardPack(cardsAgainstHumanityRaw as QuestionCardInput[]);
export const HEADS_UP_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  headsUpRaw as QuestionCardInput[]
);
export const HOT_TAKES_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  hotTakesRaw as QuestionCardInput[]
);
export const TWENTY_QUESTIONS_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  cards20QuestionsRaw as QuestionCardInput[]
);
export const COMPLIMENT_ROULETTE_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  complimentRouletteRaw as QuestionCardInput[]
);
export const MEMORY_LANE_CARDS: readonly NormalizedQuestionCard[] = normalizeCardPack(
  memoryLaneRaw as QuestionCardInput[]
);

export const QUESTION_CARD_PACKS: Readonly<Record<string, readonly NormalizedQuestionCard[]>> = {
  'truth-or-dare': TRUTH_OR_DARE_CARDS,
  'never-have-i-ever': NEVER_HAVE_I_EVER_CARDS,
  'would-you-rather': WOULD_YOU_RATHER_CARDS,
  'most-likely-to': MOST_LIKELY_TO_CARDS,
  'how-well-do-you-know-me': HOW_WELL_DO_YOU_KNOW_ME_CARDS,
  'two-truths-one-lie': TWO_TRUTHS_ONE_LIE_CARDS,
  'hot-seat': HOT_SEAT_CARDS,
  fibbage: FIBBAGE_CARDS,
  'yes-or-no': YES_OR_NO_CARDS,
  'this-or-that': THIS_OR_THAT_CARDS,
  paranoia: PARANOIA_CARDS,
  'cards-against-humanity': CARDS_AGAINST_HUMANITY_BLACK_CARDS,
  'heads-up': HEADS_UP_CARDS,
  'hot-takes': HOT_TAKES_CARDS,
  '20-questions': TWENTY_QUESTIONS_CARDS,
  'compliment-roulette': COMPLIMENT_ROULETTE_CARDS,
  'memory-lane': MEMORY_LANE_CARDS,
};

export const ALL_QUESTION_CARDS: readonly NormalizedQuestionCard[] = Object.values(
  QUESTION_CARD_PACKS
).flat();

export const CAH_WHITE_CARDS_PACK = cahWhiteRaw as {
  readonly veg: readonly string[];
  readonly nonveg: readonly string[];
};

export const LIFEBOAT_STORY_PACK = lifeboatPackRaw as {
  readonly disasters: readonly string[];
  readonly items: {
    readonly easy: readonly string[];
    readonly medium: readonly string[];
    readonly hard: readonly string[];
  };
};

export const KINGS_CUP_RULES_PACK = kingsCupPackRaw as {
  readonly rules: Readonly<Record<string, { readonly title: string; readonly desc: string }>>;
};
