import { describe, expect, it } from 'vitest';
import type { EngineId, Game } from '@ngl/engines';
import {
  GAME_CATALOG,
  GAME_CATALOG_BY_SLUG,
  createGameRegistry,
  getGame,
  getGameMetadata,
  listGamesForPlayerCount,
  registerGame,
} from './registry';

const VALID_ENGINES: ReadonlySet<EngineId> = new Set([
  'turn',
  'cards',
  'prompts',
  'secret',
  'draw',
  'word',
  'physics',
  'live',
]);

describe('@ngl/games catalog and registry', () => {
  it('contains all 117 unique playable game slugs with valid metadata', () => {
    expect(GAME_CATALOG).toHaveLength(117);
    expect(GAME_CATALOG_BY_SLUG.size).toBe(117);

    for (const meta of GAME_CATALOG) {
      expect(meta.slug).toMatch(/^[a-z0-9-]+$/);
      expect(meta.name.length).toBeGreaterThan(0);
      expect(VALID_ENGINES.has(meta.engine)).toBe(true);
      expect(meta.minPlayers).toBeGreaterThanOrEqual(2);
      expect(meta.maxPlayers).toBeLessThanOrEqual(5);
      expect(meta.minPlayers).toBeLessThanOrEqual(meta.maxPlayers);
      expect(['ready', 'beta', 'todo']).toContain(meta.status);
      if (meta.adaptationMode === 'winner-stays') {
        expect(meta.winnerStaysCap).toBeDefined();
        expect(meta.winnerStaysCap!).toBeLessThanOrEqual(meta.maxPlayers);
      }
    }

    const stars = GAME_CATALOG.filter((g) => g.isOriginalStar);
    expect(stars.map((g) => g.slug).sort()).toEqual([
      'alibi',
      'blind-architect',
      'compliment-roulette',
      'lifeboat-story',
      'memory-lane',
      'time-capsule',
      'zombie-last-stand',
    ]);

    const variants = GAME_CATALOG.filter((g) => g.isInventedVariant);
    expect(variants.map((g) => g.slug).sort()).toEqual([
      'connect-four-way',
      'hangman-duel',
      'minesweeper-race',
      'sudoku-race',
      'three-sided-pong',
      'triple-tac',
    ]);

    // Verify all 8 engines are represented across the 117-game catalog
    for (const engine of VALID_ENGINES) {
      expect(GAME_CATALOG.some((g) => g.engine === engine)).toBe(true);
    }
  });

  it('registers games and filters games by player count', () => {
    const registry = createGameRegistry();
    const dummyGame: Game<{ done: boolean }, { pass: true }, Record<string, never>> = {
      setup: () => ({ done: false }),
      validate: () => null,
      apply: () => ({ done: true }),
      view: (s) => s,
      result: (s) => (s.done ? { scores: { p1: 1, p2: 0 } } : null),
    };

    registerGame(registry, 'tic-tac-toe', dummyGame);
    expect(getGame(registry, 'tic-tac-toe')).toBe(dummyGame);
    expect(getGameMetadata('tic-tac-toe', registry)?.engine).toBe('turn');

    expect(() => registerGame(registry, 'not-a-real-game', dummyGame)).toThrow();

    // 2 players: mafia (5), among-us (4-5), connect-four-way (3-4) excluded; connect-four (2 winner-stays) included
    const for2 = listGamesForPlayerCount(2).map((g) => g.slug);
    expect(for2).toContain('connect-four');
    expect(for2).not.toContain('mafia');
    expect(for2).not.toContain('among-us');
    expect(for2).not.toContain('connect-four-way');

    // 5 players: mafia included, connect-four included via winner-stays, excluded when includeWinnerStays=false
    const for5All = listGamesForPlayerCount(5).map((g) => g.slug);
    expect(for5All).toContain('mafia');
    expect(for5All).toContain('connect-four');

    const for5NativeOnly = listGamesForPlayerCount(5, {
      includeWinnerStays: false,
    }).map((g) => g.slug);
    expect(for5NativeOnly).toContain('mafia');
    expect(for5NativeOnly).not.toContain('connect-four');

    const registeredOnly = listGamesForPlayerCount(2, {
      registry,
      registeredOnly: true,
    });
    expect(registeredOnly.map((g) => g.slug)).toEqual(['tic-tac-toe']);
  });
});
