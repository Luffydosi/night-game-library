import type { GameResult } from '@ngl/engines';

export function buildScoreResult(
  players: string[],
  scores: Record<string, number>,
  options?: { rankOrder?: 'desc' | 'asc'; nonCompetitive?: boolean; coopWin?: boolean }
): GameResult {
  const rankOrder = options?.rankOrder ?? 'desc';
  if (options?.nonCompetitive) {
    return {
      scores: { ...scores },
      nonCompetitive: true,
    };
  }
  if (options?.coopWin !== undefined) {
    return {
      scores: { ...scores },
      coopWin: options.coopWin,
      winnerIds: options.coopWin ? players.slice() : [],
    };
  }
  const vals = players.map((p) => scores[p] ?? 0);
  const best = rankOrder === 'desc' ? Math.max(...vals) : Math.min(...vals);
  const winnerIds = players.filter((p) => (scores[p] ?? 0) === best);
  return {
    scores: { ...scores },
    rankOrder,
    winnerIds,
  };
}
