import { describe, expect, it } from 'vitest';
import { PLAYER_BADGE_PALETTE } from '@ngl/engines';
import { resolvePlayerBadge } from './PlayerBadge';

describe('PlayerBadge palette resolution', () => {
  it('resolves all 5 distinct color+shape tokens and falls back deterministically', () => {
    const shapes = new Set<string>();
    const colors = new Set<string>();
    for (const entry of PLAYER_BADGE_PALETTE) {
      const resolved = resolvePlayerBadge(entry.token, 0);
      expect(resolved).toEqual(entry);
      shapes.add(resolved.shape);
      colors.add(resolved.color);
    }
    expect(shapes.size).toBe(5);
    expect(colors.size).toBe(5);

    expect(resolvePlayerBadge(undefined, 2)).toEqual(PLAYER_BADGE_PALETTE[2]);
    expect(resolvePlayerBadge('unknown-token', 7)).toEqual(
      PLAYER_BADGE_PALETTE[2]
    );
  });
});
