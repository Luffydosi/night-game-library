import type { GameResult } from './types';

/**
 * Compute Night Points for a finished match per SPEC.md §2.4 & game-bible.md §11:
 * - nonCompetitive: 0 points for every player
 * - coopWin (boolean): 2 points on win, 0 points on loss for every player
 * - competitive (N players): 1st gets N, 2nd gets N-1, ..., Nth gets 1;
 *   tied players share the sum of positions they span divided equally.
 */
export function computeNightPoints(
  players: readonly string[],
  result: GameResult
): Record<string, number> {
  const uniquePlayers: string[] = [];
  const seen = new Set<string>();
  for (const player of players) {
    if (!seen.has(player)) {
      seen.add(player);
      uniquePlayers.push(player);
    }
  }

  const out: Record<string, number> = {};
  if (uniquePlayers.length === 0) {
    return out;
  }

  if (result.nonCompetitive) {
    for (const player of uniquePlayers) {
      out[player] = 0;
    }
    return out;
  }

  if (typeof result.coopWin === 'boolean') {
    const pts = result.coopWin ? 2 : 0;
    for (const player of uniquePlayers) {
      out[player] = pts;
    }
    return out;
  }

  const n = uniquePlayers.length;
  let groups: string[][] = [];

  if (result.placements && result.placements.length > 0) {
    const placed = new Set<string>();
    for (const group of result.placements) {
      const filtered: string[] = [];
      for (const id of group) {
        if (seen.has(id) && !placed.has(id)) {
          placed.add(id);
          filtered.push(id);
        }
      }
      if (filtered.length > 0) {
        groups.push(filtered);
      }
    }
    const missing = uniquePlayers.filter((p) => !placed.has(p));
    if (missing.length > 0) {
      groups.push(missing);
    }
  } else {
    const order = result.rankOrder ?? 'desc';
    const sorted = uniquePlayers
      .slice()
      .sort((a, b) => {
        const sa = result.scores[a] ?? 0;
        const sb = result.scores[b] ?? 0;
        if (sa === sb) return 0;
        return order === 'asc' ? sa - sb : sb - sa;
      });

    for (const player of sorted) {
      const score = result.scores[player] ?? 0;
      const prevGroup = groups[groups.length - 1];
      if (prevGroup && (result.scores[prevGroup[0]!] ?? 0) === score) {
        prevGroup.push(player);
      } else {
        groups.push([player]);
      }
    }
  }

  let rank = 1; // 1-based position
  for (const group of groups) {
    const k = group.length;
    let total = 0;
    for (let pos = rank; pos < rank + k; pos++) {
      total += n - pos + 1;
    }
    const shared = total / k;
    for (const player of group) {
      out[player] = shared;
    }
    rank += k;
  }

  return out;
}
