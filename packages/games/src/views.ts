import type { ComponentType } from 'react';
import type { GameViewProps } from './viewTypes';

export type { GameViewProps };
export * from './shared/CardSvg';

/**
 * Registry mapping game slugs to their dedicated React SVG/Canvas view components.
 * Populated as game batches are implemented; imported only by `apps/web` (never `apps/worker`).
 */
export const GAME_VIEW_REGISTRY: Map<string, ComponentType<GameViewProps>> = new Map();
