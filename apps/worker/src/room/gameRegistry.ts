import {
  createGameRegistry,
  getGame,
  getGameMetadata,
  registerGame,
  type AnyGame,
  type GameRegistry,
} from '@ngl/games';
import type { GameMetadata } from '@ngl/engines';
import * as gamesPackage from '@ngl/games';

const roomRegistry: GameRegistry = createGameRegistry();

// Pick up any default registry exported by @ngl/games once M3-M6 games are added
const pkgAny = gamesPackage as Record<string, unknown>;
const prebuiltRegistry =
  (pkgAny.DEFAULT_GAME_REGISTRY as GameRegistry | undefined) ??
  (pkgAny.GAME_REGISTRY as GameRegistry | undefined);

if (prebuiltRegistry && typeof prebuiltRegistry.entries === 'function') {
  for (const [slug, entry] of prebuiltRegistry.entries()) {
    roomRegistry.set(slug, entry);
  }
}

export function getRoomGameRegistry(): GameRegistry {
  return roomRegistry;
}

export function registerRoomGame(
  slug: string,
  game: AnyGame,
  metadataOverride?: GameMetadata
): void {
  registerGame(roomRegistry, slug, game, metadataOverride);
}

export function resolveRegisteredGame(slug: string): {
  game: AnyGame | undefined;
  metadata: GameMetadata | undefined;
} {
  return {
    game: getGame(roomRegistry, slug),
    metadata: getGameMetadata(slug, roomRegistry),
  };
}
