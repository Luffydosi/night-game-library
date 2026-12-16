import type { ComponentType } from 'react';
import { GAME_VIEW_REGISTRY, type GameViewProps } from '@ngl/games/views';
import { CustomCardGameView, GenericMatchView } from './GenericViews';

export type { GameViewProps };
export type GameViewComponent = ComponentType<GameViewProps>;

const VIEW_REGISTRY = new Map<string, GameViewComponent>();

export function registerGameView(
  slug: string,
  component: GameViewComponent
): void {
  VIEW_REGISTRY.set(slug, component);
}

export function getGameView(slug: string): GameViewComponent {
  const exact = VIEW_REGISTRY.get(slug) ?? GAME_VIEW_REGISTRY.get(slug);
  if (exact) return exact;
  if (slug.startsWith('custom:')) {
    return CustomCardGameView;
  }
  return GenericMatchView;
}
