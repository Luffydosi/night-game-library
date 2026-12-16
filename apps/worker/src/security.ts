export function applySecurityHeaders(response: Response): Response {
  if (response.status === 101) {
    return response;
  }

  const headers = new Headers(response.headers);
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()'
  );
  if (!headers.has('Content-Security-Policy')) {
    headers.set(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' ws: wss:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
    );
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function isAllowedWsOrigin(request: Request, url: URL): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) {
    // Non-browser test clients / CLI WebSockets may omit Origin; browsers always send Origin.
    return true;
  }
  try {
    return new URL(origin).origin === url.origin;
  } catch {
    return false;
  }
}

export function sanitizeReportExtraLog(extraLog: unknown): Record<string, unknown> {
  if (!extraLog || typeof extraLog !== 'object') {
    return {};
  }
  const obj = extraLog as Record<string, unknown>;
  const safeSeq =
    typeof obj.seq === 'number' && Number.isFinite(obj.seq) ? obj.seq : null;

  const recentLog = Array.isArray(obj.recentLog)
    ? obj.recentLog
        .slice(-40)
        .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
        .map((entry) => ({
          ts: typeof entry.ts === 'number' ? entry.ts : null,
          kind:
            typeof entry.kind === 'string'
              ? entry.kind.slice(0, 48)
              : 'unknown',
          // Never log raw chat message bodies, card prompts, or user answers
          detail:
            typeof entry.kind === 'string' &&
            (entry.kind === 'chat_message' || entry.kind === 'card' || entry.kind === 'answer')
              ? '[redacted]'
              : typeof entry.detail === 'string'
                ? entry.detail
                    .replace(/body=.*$/i, 'body=[redacted]')
                    .replace(/answer=.*$/i, 'answer=[redacted]')
                    .slice(0, 80)
                : '',
        }))
    : [];

  return {
    seq: safeSeq,
    device:
      obj.device && typeof obj.device === 'object'
        ? {
            platform:
              typeof (obj.device as Record<string, unknown>).platform === 'string'
                ? String((obj.device as Record<string, unknown>).platform).slice(0, 64)
                : null,
            touch:
              typeof (obj.device as Record<string, unknown>).touch === 'boolean'
                ? (obj.device as Record<string, unknown>).touch
                : null,
          }
        : null,
    recentLog,
  };
}
