import type { GameResult } from '@ngl/engines';

export function buildScoreResult(
  players: string[],
  scores: Record<string, number>,
  options?: { rankOrder?: 'desc' | 'asc'; winnerIds?: string[]; nonCompetitive?: boolean }
): GameResult {
  const rankOrder = options?.rankOrder ?? 'desc';
  const sorted = [...players].sort((a, b) =>
    rankOrder === 'asc'
      ? (scores[a] ?? 0) - (scores[b] ?? 0)
      : (scores[b] ?? 0) - (scores[a] ?? 0)
  );
  const topScore = scores[sorted[0]!] ?? 0;
  const winnerIds = options?.winnerIds ?? sorted.filter((p) => (scores[p] ?? 0) === topScore);
  return {
    scores,
    rankOrder,
    winnerIds,
    ...(options?.nonCompetitive !== undefined ? { nonCompetitive: options.nonCompetitive } : {}),
  };
}
