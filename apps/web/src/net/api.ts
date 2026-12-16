import type {
  AuthUserDto,
  CardDto,
  CardKind,
  CardLevel,
  CardMode,
  CustomGameDto,
  CustomGameSettingsDto,
  LeaderboardEntryDto,
  MemoryAlbumEntryDto,
  ProblemReportRequest,
  TimeCapsuleDto,
} from '@ngl/engines';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryAfterMs?: number;

  constructor(
    status: number,
    code: string,
    message: string,
    retryAfterMs?: number
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.retryAfterMs = retryAfterMs;
  }
}

async function requestJson<T>(
  url: string,
  init?: RequestInit
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...init,
    headers,
    credentials: 'same-origin',
  });

  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = { message: text };
    }
  }

  if (!res.ok) {
    const code =
      typeof parsed.code === 'string'
        ? parsed.code
        : typeof parsed.error === 'string'
          ? parsed.error
          : `HTTP_${res.status}`;
    const message =
      typeof parsed.message === 'string'
        ? parsed.message
        : typeof parsed.error === 'string'
          ? parsed.error
          : `Request failed (${res.status})`;
    const retryAfterMs =
      typeof parsed.retryAfterMs === 'number' ? parsed.retryAfterMs : undefined;
    throw new ApiError(res.status, code, message, retryAfterMs);
  }

  return parsed as T;
}

export interface AuthSessionStatus {
  readonly initialized: boolean;
  readonly user: AuthUserDto | null;
  readonly accountCount?: number;
}

export async function fetchAuthStatus(): Promise<AuthSessionStatus> {
  const statusRes = await fetch('/api/auth/status', {
    credentials: 'same-origin',
  });
  let statusData: Record<string, unknown> = {};
  if (statusRes.ok) {
    try {
      statusData = (await statusRes.json()) as Record<string, unknown>;
    } catch {
      statusData = {};
    }
  }

  const initialized =
    typeof statusData.initialized === 'boolean' ? statusData.initialized : true;
  const accountCount =
    typeof statusData.memberCount === 'number'
      ? statusData.memberCount
      : typeof statusData.accountCount === 'number'
        ? statusData.accountCount
        : undefined;

  if (!initialized) {
    return { initialized: false, user: null, accountCount: accountCount ?? 0 };
  }

  const meRes = await fetch('/api/auth/me', { credentials: 'same-origin' });
  const text = await meRes.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = {};
    }
  }
  if (!meRes.ok) {
    if (meRes.status === 401) {
      return { initialized, user: null, accountCount };
    }
    throw new ApiError(
      meRes.status,
      typeof data.code === 'string' ? data.code : 'AUTH_CHECK_FAILED',
      typeof data.message === 'string' ? data.message : 'Unable to check session'
    );
  }
  return {
    initialized,
    user: (data.user as AuthUserDto | null | undefined) ?? null,
    accountCount,
  };
}

export interface AuthResponse {
  readonly user?: AuthUserDto;
  readonly ok?: boolean;
  readonly recoveryCode?: string;
}

export function setupInitialAccount(payload: {
  username: string;
  displayName: string;
  passphrase: string;
  avatar: string;
}): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/setup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function registerWithInvite(payload: {
  username: string;
  displayName: string;
  passphrase: string;
  inviteCode: string;
  avatar: string;
}): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginAccount(payload: {
  username: string;
  passphrase: string;
  deviceName?: string;
}): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function resetPassphrase(payload: {
  username: string;
  recoveryCode: string;
  newPassphrase: string;
}): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/reset-passphrase', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logoutAccount(): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
}

export function logoutAllDevices(): Promise<{ ok: boolean; revokedAllDevices: boolean }> {
  return requestJson<{ ok: boolean; revokedAllDevices: boolean }>(
    '/api/auth/logout-all',
    { method: 'POST' }
  );
}

export interface QuotaStatusDto {
  dateKey: string;
  requestsToday: number;
  dailyLimit: number;
  warningThreshold: number;
  nearLimit: boolean;
}

export function fetchQuotaStatus(): Promise<QuotaStatusDto> {
  return requestJson<QuotaStatusDto>('/api/admin/quota');
}

export async function createInviteCode(): Promise<{ inviteCode: string }> {
  const res = await requestJson<{ inviteCode?: string; code?: string }>(
    '/api/invites',
    { method: 'POST' }
  );
  return { inviteCode: res.inviteCode ?? res.code ?? '' };
}

export async function fetchCards(filters?: {
  game?: string;
  level?: CardLevel;
  mode?: CardMode;
  kind?: CardKind;
  search?: string;
}): Promise<{ cards: CardDto[] }> {
  const params = new URLSearchParams();
  if (filters?.game) params.set('game', filters.game);
  if (filters?.level) params.set('level', filters.level);
  if (filters?.mode) params.set('mode', filters.mode);
  if (filters?.kind) params.set('kind', filters.kind);
  if (filters?.search) params.set('search', filters.search);
  const qs = params.toString();
  return requestJson<{ cards: CardDto[] }>(`/api/cards${qs ? `?${qs}` : ''}`);
}

export function createCard(payload: {
  game: string;
  level: CardLevel;
  mode: CardMode;
  kind: CardKind;
  text: string;
  isReserve?: boolean;
}): Promise<{ card: CardDto }> {
  return requestJson<{ card: CardDto }>('/api/cards', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateCard(
  id: string,
  payload: {
    text: string;
    level?: CardLevel;
    mode?: CardMode;
    kind?: CardKind;
    isReserve?: boolean;
  }
): Promise<{ card: CardDto }> {
  return requestJson<{ card: CardDto }>(`/api/cards/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteCard(id: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(`/api/cards/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchCustomGames(): Promise<{ games: CustomGameDto[] }> {
  const res = await requestJson<{
    customGames?: CustomGameDto[];
    games?: CustomGameDto[];
  }>('/api/custom-games');
  return { games: res.customGames ?? res.games ?? [] };
}

export async function createCustomGame(payload: {
  name: string;
  rulesText: string;
  settings: CustomGameSettingsDto;
}): Promise<{ game: CustomGameDto }> {
  const res = await requestJson<{
    customGame?: CustomGameDto;
    game?: CustomGameDto;
  }>('/api/custom-games', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return { game: (res.customGame ?? res.game)! };
}

export async function updateCustomGame(
  id: string,
  payload: {
    name: string;
    rulesText: string;
    settings: CustomGameSettingsDto;
  }
): Promise<{ game: CustomGameDto }> {
  const res = await requestJson<{
    customGame?: CustomGameDto;
    game?: CustomGameDto;
  }>(`/api/custom-games/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return { game: (res.customGame ?? res.game)! };
}

export function deleteCustomGame(id: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(
    `/api/custom-games/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );
}

export function fetchCapsules(): Promise<{
  capsules: TimeCapsuleDto[];
  serverNow?: number;
}> {
  return requestJson<{ capsules: TimeCapsuleDto[]; serverNow?: number }>(
    '/api/capsules'
  );
}

export function createCapsule(payload: {
  title: string;
  unlockAt: number;
}): Promise<{ capsule: TimeCapsuleDto }> {
  return requestJson<{ capsule: TimeCapsuleDto }>('/api/capsules', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function addCapsuleEntry(
  capsuleId: string,
  payload: {
    kind: 'letter' | 'prediction';
    content: unknown;
  }
): Promise<{ capsule: TimeCapsuleDto }> {
  return requestJson<{ capsule: TimeCapsuleDto }>(
    `/api/capsules/${encodeURIComponent(capsuleId)}/entries`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export function voteDeleteCapsule(
  capsuleId: string
): Promise<{ capsule: TimeCapsuleDto; deleted?: boolean }> {
  return requestJson<{ capsule: TimeCapsuleDto; deleted?: boolean }>(
    `/api/capsules/${encodeURIComponent(capsuleId)}/vote-delete`,
    { method: 'POST' }
  );
}

export function judgeCapsuleEntry(
  capsuleId: string,
  payload: {
    entryId: string;
    predictionIndex?: number;
    verdict: boolean;
  }
): Promise<{ capsule: TimeCapsuleDto }> {
  return requestJson<{ capsule: TimeCapsuleDto }>(
    `/api/capsules/${encodeURIComponent(capsuleId)}/judge`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export function fetchMemoryAlbum(): Promise<{ entries: MemoryAlbumEntryDto[] }> {
  return requestJson<{ entries: MemoryAlbumEntryDto[] }>('/api/memory-album');
}

export function fetchLeaderboard(): Promise<{
  leaderboard: LeaderboardEntryDto[];
}> {
  return requestJson<{ leaderboard: LeaderboardEntryDto[] }>(
    '/api/stats/leaderboard'
  );
}

export function submitProblemReport(
  payload: ProblemReportRequest
): Promise<{ id: string; ok: boolean }> {
  return requestJson<{ id: string; ok: boolean }>('/api/reports', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
