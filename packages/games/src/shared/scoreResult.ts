import type { GameResult } from '@ngl/engines';

export function buildScoreResult(players: string[], scores: Record<string, number>): GameResult {
  const sorted = [...players].sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0));
  const topScore = scores[sorted[0]!] ?? 0;
  const winners = sorted.filter((p) => (scores[p] ?? 0) === topScore);
  return { winners, scores };
}
