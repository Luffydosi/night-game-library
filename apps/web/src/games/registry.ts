import type { ComponentType } from 'react';
import { getResolvedGameView, preloadGameView as preloadPackageGameView, type GameViewProps } from '@ngl/games/views';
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

export async function preloadGameView(slug: string): Promise<void> {
  if (VIEW_REGISTRY.has(slug) || slug.startsWith('custom:')) return;
  await preloadPackageGameView(slug);
}

export function getGameView(slug: string): GameViewComponent {
  const exact = VIEW_REGISTRY.get(slug) ?? getResolvedGameView(slug);
  if (exact) return exact;
  if (slug.startsWith('custom:')) {
    return CustomCardGameView;
  }
  return GenericMatchView;
}
