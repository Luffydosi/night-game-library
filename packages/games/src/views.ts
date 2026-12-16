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
