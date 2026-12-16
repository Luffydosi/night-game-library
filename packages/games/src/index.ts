import { createGameRegistry, type GameRegistry } from './registry';

export * from './registry';

/**
 * Default server-side game rules registry (pure TS, zero React dependency).
 * Populated as game modules are registered.
 */
export const DEFAULT_GAME_REGISTRY: GameRegistry = createGameRegistry();
