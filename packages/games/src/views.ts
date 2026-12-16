import type { ComponentType } from 'react';
import type { GameViewProps } from './viewTypes';

export type { GameViewProps };
export * from './shared/CardSvg';

/**
 * Registry mapping game slugs to their dedicated React SVG/Canvas view components.
 * Populated as game batches are implemented; imported only by `apps/web` (never `apps/worker`).
 */
import { TruthOrDareView } from './truth-or-dare/view';
import { SpinTheBottleView } from './spin-the-bottle/view';
import { NeverHaveIEverView } from './never-have-i-ever/view';
import { MostLikelyToView } from './most-likely-to/view';
import { WouldYouRatherView } from './would-you-rather/view';
import { YesOrNoView } from './yes-or-no/view';
import { ThisOrThatView } from './this-or-that/view';
import { HotTakesView } from './hot-takes/view';
import { HotSeatView } from './hot-seat/view';
import { ParanoiaView } from './paranoia/view';
import { HowWellView } from './how-well-do-you-know-me/view';
import { TwoTruthsView } from './two-truths-one-lie/view';
import { FibbageView } from './fibbage/view';
import { HeadsUpView } from './heads-up/view';
import { LifeboatStoryView } from './lifeboat-story/view';
import { ComplimentRouletteView } from './compliment-roulette/view';
import { MemoryLaneView } from './memory-lane/view';
import { TimeCapsuleView } from './time-capsule/view';
import { RajaChorSipahiView } from './raja-chor-sipahi/view';
import { SplitOrStealView } from './split-or-steal/view';
import { HandCricketView } from './hand-cricket/view';
import { MafiaView } from './mafia/view';
import { WarView } from './war/view';
import { MemoryMatchView } from './memory-match/view';
import { CrazyEightsView } from './crazy-eights/view';
import { CheatView } from './cheat/view';
import { KingsCupView } from './kings-cup/view';
import { HeartsView } from './hearts/view';
import { RummyView } from './rummy/view';
import { TeenPattiView } from './teen-patti/view';
import { SattePeSattaView } from './satte-pe-satta/view';
import { MendicotView } from './mendicot/view';
import { SetView } from './set/view';
import { UnoView } from './uno/view';
import { ExplodingKittensView } from './exploding-kittens/view';
import { CardsAgainstHumanityView } from './cards-against-humanity/view';

export const GAME_VIEW_REGISTRY: Map<string, ComponentType<GameViewProps>> = new Map();

GAME_VIEW_REGISTRY.set('truth-or-dare', TruthOrDareView);
GAME_VIEW_REGISTRY.set('spin-the-bottle', SpinTheBottleView);
GAME_VIEW_REGISTRY.set('never-have-i-ever', NeverHaveIEverView);
GAME_VIEW_REGISTRY.set('most-likely-to', MostLikelyToView);
GAME_VIEW_REGISTRY.set('would-you-rather', WouldYouRatherView);
GAME_VIEW_REGISTRY.set('yes-or-no', YesOrNoView);
GAME_VIEW_REGISTRY.set('this-or-that', ThisOrThatView);
GAME_VIEW_REGISTRY.set('hot-takes', HotTakesView);
GAME_VIEW_REGISTRY.set('hot-seat', HotSeatView);
GAME_VIEW_REGISTRY.set('paranoia', ParanoiaView);
GAME_VIEW_REGISTRY.set('how-well-do-you-know-me', HowWellView);
GAME_VIEW_REGISTRY.set('two-truths-one-lie', TwoTruthsView);
GAME_VIEW_REGISTRY.set('fibbage', FibbageView);
GAME_VIEW_REGISTRY.set('heads-up', HeadsUpView);
GAME_VIEW_REGISTRY.set('lifeboat-story', LifeboatStoryView);
GAME_VIEW_REGISTRY.set('compliment-roulette', ComplimentRouletteView);
GAME_VIEW_REGISTRY.set('memory-lane', MemoryLaneView);
GAME_VIEW_REGISTRY.set('time-capsule', TimeCapsuleView);
GAME_VIEW_REGISTRY.set('raja-chor-sipahi', RajaChorSipahiView);
GAME_VIEW_REGISTRY.set('split-or-steal', SplitOrStealView);
GAME_VIEW_REGISTRY.set('hand-cricket', HandCricketView);
GAME_VIEW_REGISTRY.set('mafia', MafiaView);
GAME_VIEW_REGISTRY.set('war', WarView);
GAME_VIEW_REGISTRY.set('memory-match', MemoryMatchView);
GAME_VIEW_REGISTRY.set('crazy-eights', CrazyEightsView);
GAME_VIEW_REGISTRY.set('cheat', CheatView);
GAME_VIEW_REGISTRY.set('kings-cup', KingsCupView);
GAME_VIEW_REGISTRY.set('hearts', HeartsView);
GAME_VIEW_REGISTRY.set('rummy', RummyView);
GAME_VIEW_REGISTRY.set('teen-patti', TeenPattiView);
GAME_VIEW_REGISTRY.set('satte-pe-satta', SattePeSattaView);
GAME_VIEW_REGISTRY.set('mendicot', MendicotView);
GAME_VIEW_REGISTRY.set('set', SetView);
GAME_VIEW_REGISTRY.set('uno', UnoView);
GAME_VIEW_REGISTRY.set('exploding-kittens', ExplodingKittensView);
GAME_VIEW_REGISTRY.set('cards-against-humanity', CardsAgainstHumanityView);
