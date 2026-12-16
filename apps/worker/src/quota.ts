import { errorJson } from './http';

export const QUOTA_EXCEEDED_MESSAGE =
  'Free quota used up for today. Please wait for the daily reset.';

export const DEFAULT_DAILY_QUOTA_LIMIT = 90_000;

export function getDailyQuotaLimit(rawLimit?: string): number {
  if (!rawLimit) return DEFAULT_DAILY_QUOTA_LIMIT;
  const parsed = Number(rawLimit);
  if (Number.isInteger(parsed) && parsed > 0) {
    return parsed;
  }
  return DEFAULT_DAILY_QUOTA_LIMIT;
}

export function getUtcDateKey(nowMs = Date.now()): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export function isQuotaError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes('quota') ||
    msg.includes('too many requests') ||
    msg.includes('rate limit') ||
    msg.includes('429') ||
    msg.includes('exceeded')
  );
}

export function quotaExceededHttpResponse(): Response {
  return errorJson(503, 'QUOTA_EXCEEDED', QUOTA_EXCEEDED_MESSAGE);
}
