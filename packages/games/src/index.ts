import { createGameRegistry, type GameRegistry } from './registry';

export * from './registry';

/**
 * Default server-side game rules registry (pure TS, zero React dependency).
 * Populated as game modules are registered.
 */
import { registerGame } from './registry';
import { truthOrDareGame } from './truth-or-dare/rules';
import { spinTheBottleGame } from './spin-the-bottle/rules';
import { neverHaveIEverGame } from './never-have-i-ever/rules';
import { mostLikelyToGame } from './most-likely-to/rules';
import { wouldYouRatherGame } from './would-you-rather/rules';
import { yesOrNoGame } from './yes-or-no/rules';
import { thisOrThatGame } from './this-or-that/rules';
import { hotTakesGame } from './hot-takes/rules';
import { hotSeatGame } from './hot-seat/rules';
import { paranoiaGame } from './paranoia/rules';

export const DEFAULT_GAME_REGISTRY: GameRegistry = createGameRegistry();

registerGame(DEFAULT_GAME_REGISTRY, 'truth-or-dare', truthOrDareGame);
registerGame(DEFAULT_GAME_REGISTRY, 'spin-the-bottle', spinTheBottleGame);
registerGame(DEFAULT_GAME_REGISTRY, 'never-have-i-ever', neverHaveIEverGame);
registerGame(DEFAULT_GAME_REGISTRY, 'most-likely-to', mostLikelyToGame);
registerGame(DEFAULT_GAME_REGISTRY, 'would-you-rather', wouldYouRatherGame);
registerGame(DEFAULT_GAME_REGISTRY, 'yes-or-no', yesOrNoGame);
registerGame(DEFAULT_GAME_REGISTRY, 'this-or-that', thisOrThatGame);
registerGame(DEFAULT_GAME_REGISTRY, 'hot-takes', hotTakesGame);
registerGame(DEFAULT_GAME_REGISTRY, 'hot-seat', hotSeatGame);
registerGame(DEFAULT_GAME_REGISTRY, 'paranoia', paranoiaGame);

export {
  truthOrDareGame,
  spinTheBottleGame,
  neverHaveIEverGame,
  mostLikelyToGame,
  wouldYouRatherGame,
  yesOrNoGame,
  thisOrThatGame,
  hotTakesGame,
  hotSeatGame,
  paranoiaGame,
};
