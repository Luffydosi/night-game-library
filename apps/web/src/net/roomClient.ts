import {
  SERVER_PROTOCOL_VERSION,
  type ChatMessageDto,
  type GameResult,
  type LiveInputFrame,
  type LobbyPublicState,
  type WsClientMessage,
  type WsServerMessage,
} from '@ngl/engines';

export type ConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting';

export interface RoomLogEntry {
  readonly ts: number;
  readonly kind: string;
  readonly detail: string;
}

export interface UndoProposalState {
  readonly proposalId: string;
  readonly proposedBy: string;
  readonly targetSeq: number;
  readonly votes: Readonly<Record<string, boolean>>;
  readonly status: 'pending' | 'accepted' | 'declined';
}

export interface SkipProposalState {
  readonly requesterId: string;
  readonly votes: Readonly<Record<string, boolean>>;
  readonly status: 'pending' | 'accepted' | 'declined';
}

export interface MatchEndedSummary {
  readonly matchId: string;
  readonly game: string;
  readonly result: GameResult;
  readonly nightPoints: Readonly<Record<string, number>>;
  readonly sessionGamesPlayed: number;
  readonly sessionFiveGameLeaderId: string | null;
}

export interface RoomClientState {
  readonly connectionStatus: ConnectionStatus;
  readonly reconnectAttempt: number;
  readonly lobby: LobbyPublicState | null;
  readonly chatHistory: readonly ChatMessageDto[];
  readonly matchId: string | null;
  readonly game: string | null;
  readonly view: unknown;
  readonly seq: number;
  readonly turnDeadline: number | null;
  readonly serverClockOffsetMs: number;
  readonly role: string | null;
  readonly canAct: boolean;
  readonly selfNonvegOk: boolean;
  readonly versionMismatch: string | null;
  readonly supersededByDevice: string | null;
  readonly quotaExceededMessage: string | null;
  readonly lastError: string | null;
  readonly undoProposal: UndoProposalState | null;
  readonly skipProposal: SkipProposalState | null;
  readonly matchEnded: MatchEndedSummary | null;
  readonly pausedBy: string | null;
  readonly movePending: boolean;
  readonly recentLog: readonly RoomLogEntry[];
}

export function createInitialRoomState(): RoomClientState {
  return {
    connectionStatus: 'disconnected',
    reconnectAttempt: 0,
    lobby: null,
    chatHistory: [],
    matchId: null,
    game: null,
    view: null,
    seq: 0,
    turnDeadline: null,
    serverClockOffsetMs: 0,
    role: null,
    canAct: true,
    selfNonvegOk: false,
    versionMismatch: null,
    supersededByDevice: null,
    quotaExceededMessage: null,
    lastError: null,
    undoProposal: null,
    skipProposal: null,
    matchEnded: null,
    pausedBy: null,
    movePending: false,
    recentLog: [],
  };
}

/**
 * Exponential backoff delay with optional bounded jitter (default 0).
 */
export function computeReconnectDelayMs(
  attempt: number,
  jitterRatio = 0
): number {
  const safeAttempt = Math.max(0, Math.floor(attempt));
  const base = Math.min(15_000, 500 * 2 ** safeAttempt);
  const clampedJitter = Math.max(-0.25, Math.min(0.25, jitterRatio));
  return Math.max(250, Math.round(base * (1 + clampedJitter)));
}

/**
 * Computes remaining seconds against server deadline adjusted by server-client clock offset.
 */
export function computeServerRemainingSeconds(
  turnDeadlineMs: number | null,
  serverClockOffsetMs: number,
  nowMs: number = Date.now()
): number | null {
  if (turnDeadlineMs === null || !Number.isFinite(turnDeadlineMs)) {
    return null;
  }
  const estimatedServerNow = nowMs + serverClockOffsetMs;
  return Math.max(0, Math.ceil((turnDeadlineMs - estimatedServerNow) / 1000));
}

export function shouldShowVersionMismatch(
  clientVersion: string,
  serverVersion: string
): boolean {
  return clientVersion.trim() !== serverVersion.trim();
}

export function appendRingLog(
  log: readonly RoomLogEntry[],
  entry: RoomLogEntry,
  maxEntries = 200
): RoomLogEntry[] {
  const next = [...log, entry];
  if (next.length <= maxEntries) return next;
  return next.slice(next.length - maxEntries);
}

export function getOrCreateDeviceId(): string {
  const storageKey = 'ngl_device_id';
  try {
    const existing = window.localStorage.getItem(storageKey);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `dev-${Math.random().toString(36).slice(2)}-${Date.now()}`;
    window.localStorage.setItem(storageKey, generated);
    return generated;
  } catch {
    return `dev-${Date.now()}`;
  }
}

export function inferDeviceName(): string {
  if (typeof navigator === 'undefined') return 'Browser';
  const ua = navigator.userAgent;
  if (/iPhone/i.test(ua)) return 'iPhone';
  if (/iPad/i.test(ua)) return 'iPad';
  if (/Android/i.test(ua)) return 'Android';
  if (/Mac/i.test(ua)) return 'Mac';
  if (/Windows/i.test(ua)) return 'Windows';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Browser';
}

export function createMoveId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `mv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Pure reducer applying incoming WebSocket messages to RoomClientState.
 */
export function applyWsServerMessage(
  state: RoomClientState,
  msg: WsServerMessage,
  nowMs: number = Date.now()
): RoomClientState {
  switch (msg.type) {
    case 'version_mismatch':
      return {
        ...state,
        versionMismatch: shouldShowVersionMismatch(
          SERVER_PROTOCOL_VERSION,
          msg.serverVersion
        )
          ? msg.serverVersion
          : null,
        recentLog: appendRingLog(state.recentLog, {
          ts: nowMs,
          kind: 'version_mismatch',
          detail: msg.serverVersion,
        }),
      };

    case 'session_superseded':
      return {
        ...state,
        canAct: false,
        supersededByDevice: msg.activeDeviceName,
        recentLog: appendRingLog(state.recentLog, {
          ts: nowMs,
          kind: 'session_superseded',
          detail: msg.activeDeviceName,
        }),
      };

    case 'quota_exceeded':
      return {
        ...state,
        quotaExceededMessage: msg.message,
        recentLog: appendRingLog(state.recentLog, {
          ts: nowMs,
          kind: 'quota_exceeded',
          detail: msg.message,
        }),
      };

    case 'sync':
      return {
        ...state,
        lobby: msg.lobby,
        chatHistory: msg.chatHistory,
        matchId: msg.matchId,
        game: msg.game,
        view: msg.view,
        seq: msg.seq,
        turnDeadline: msg.turnDeadline,
        serverClockOffsetMs: msg.serverNow - nowMs,
        role: msg.role,
        canAct: msg.canAct,
        selfNonvegOk: msg.selfNonvegOk,
        supersededByDevice: msg.canAct ? null : state.supersededByDevice,
        movePending: false,
        matchEnded: msg.matchId ? state.matchEnded : null,
        pausedBy: msg.pausedBy ?? null,
        recentLog: appendRingLog(state.recentLog, {
          ts: nowMs,
          kind: 'sync',
          detail: `match=${msg.matchId ?? 'none'} seq=${msg.seq}`,
        }),
      };

    case 'lobby_update':
      return {
        ...state,
        lobby: msg.lobby,
        recentLog: appendRingLog(state.recentLog, {
          ts: nowMs,
          kind: 'lobby_update',
          detail: `game=${msg.lobby.selectedGame ?? 'none'} players=${msg.lobby.players.length}`,
        }),
      };

    case 'state_update':
      return {
        ...state,
        matchId: msg.matchId,
        game: msg.game,
        view: msg.view,
        seq: msg.seq,
        turnDeadline: msg.turnDeadline,
        serverClockOffsetMs: msg.serverNow - nowMs,
        movePending: false,
        matchEnded: null,
        pausedBy: msg.pausedBy ?? null,
        lastError: null,
        recentLog: appendRingLog(state.recentLog, {
          ts: nowMs,
          kind: 'state_update',
          detail: `${msg.game} seq=${msg.seq}`,
        }),
      };

    case 'move_rejected':
      return {
        ...state,
        movePending: false,
        seq: typeof msg.seq === 'number' ? msg.seq : state.seq,
        lastError: msg.reason,
        recentLog: appendRingLog(state.recentLog, {
          ts: nowMs,
          kind: 'move_rejected',
          detail: `${msg.moveId}: ${msg.reason}`,
        }),
      };

    case 'chat_message': {
      const exists = state.chatHistory.some((c) => c.id === msg.message.id);
      const chatHistory = exists
        ? state.chatHistory
        : [...state.chatHistory, msg.message].slice(-200);
      return {
        ...state,
        chatHistory,
      };
    }

    case 'undo_proposed':
      return {
        ...state,
        undoProposal:
          msg.status === 'pending'
            ? {
                proposalId: msg.proposalId,
                proposedBy: msg.proposedBy,
                targetSeq: msg.targetSeq,
                votes: msg.votes,
                status: msg.status,
              }
            : null,
        recentLog: appendRingLog(state.recentLog, {
          ts: nowMs,
          kind: 'undo_proposed',
          detail: `${msg.status} by=${msg.proposedBy}`,
        }),
      };

    case 'skip_proposed':
      return {
        ...state,
        skipProposal:
          msg.status === 'pending'
            ? {
                requesterId: msg.requesterId,
                votes: msg.votes,
                status: msg.status,
              }
            : null,
        recentLog: appendRingLog(state.recentLog, {
          ts: nowMs,
          kind: 'skip_proposed',
          detail: `${msg.status} by=${msg.requesterId}`,
        }),
      };

    case 'match_paused':
      return {
        ...state,
        pausedBy: msg.paused ? msg.pausedBy : null,
        turnDeadline: msg.turnDeadline,
        serverClockOffsetMs: msg.serverNow - nowMs,
        recentLog: appendRingLog(state.recentLog, {
          ts: nowMs,
          kind: msg.paused ? 'match_paused' : 'match_resumed',
          detail: `match=${msg.matchId} paused=${msg.paused}`,
        }),
      };

    case 'match_ended':
      return {
        ...state,
        movePending: false,
        pausedBy: null,
        undoProposal: null,
        skipProposal: null,
        matchEnded: {
          matchId: msg.matchId,
          game: msg.game,
          result: msg.result,
          nightPoints: msg.nightPoints,
          sessionGamesPlayed: msg.sessionGamesPlayed,
          sessionFiveGameLeaderId: msg.sessionFiveGameLeaderId,
        },
        recentLog: appendRingLog(state.recentLog, {
          ts: nowMs,
          kind: 'match_ended',
          detail: `${msg.game} match=${msg.matchId}`,
        }),
      };

    case 'error':
      return {
        ...state,
        movePending: false,
        lastError: msg.message,
        recentLog: appendRingLog(state.recentLog, {
          ts: nowMs,
          kind: 'error',
          detail: `${msg.code}: ${msg.message}`,
        }),
      };
  }
}

export type RoomStateListener = (state: RoomClientState) => void;

/**
 * WebSocket client for RoomDO with:
 * - exponential backoff reconnect
 * - 'ping' / 'pong' keepalive compatible with DO WebSocket Hibernation auto-response
 * - hello version handshake
 * - document.visibilitychange automatic resync
 */
export class RoomWsClient {
  private ws: WebSocket | null = null;
  private state: RoomClientState = createInitialRoomState();
  private listeners = new Set<RoomStateListener>();
  private reconnectTimer: number | null = null;
  private keepaliveTimer: number | null = null;
  private closedByUser = false;
  private readonly deviceId: string;
  private readonly deviceName: string;

  constructor(options?: { deviceId?: string; deviceName?: string }) {
    this.deviceId = options?.deviceId ?? getOrCreateDeviceId();
    this.deviceName = options?.deviceName ?? inferDeviceName();
  }

  getState(): RoomClientState {
    return this.state;
  }

  subscribe(listener: RoomStateListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setState(updater: (prev: RoomClientState) => RoomClientState): void {
    this.state = updater(this.state);
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  connect(): void {
    if (typeof window === 'undefined') return;
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    this.closedByUser = false;
    this.clearReconnectTimer();
    this.setState((prev) => ({
      ...prev,
      connectionStatus: prev.reconnectAttempt > 0 ? 'reconnecting' : 'connecting',
    }));

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const socket = new WebSocket(wsUrl);
    this.ws = socket;

    socket.addEventListener('open', () => {
      if (this.ws !== socket) return;
      this.setState((prev) => ({
        ...prev,
        connectionStatus: 'connected',
        reconnectAttempt: 0,
        lastError: null,
      }));
      this.send({
        type: 'hello',
        clientVersion: SERVER_PROTOCOL_VERSION,
        deviceId: this.deviceId,
        deviceName: this.deviceName,
      });
      this.startKeepalive();
    });

    socket.addEventListener('message', (event) => {
      if (this.ws !== socket) return;
      if (typeof event.data !== 'string') return;
      if (event.data === 'pong') return;

      let parsed: WsServerMessage;
      try {
        parsed = JSON.parse(event.data) as WsServerMessage;
      } catch {
        return;
      }
      this.setState((prev) => applyWsServerMessage(prev, parsed));
    });

    socket.addEventListener('close', () => {
      if (this.ws !== socket) return;
      this.ws = null;
      this.stopKeepalive();
      if (this.closedByUser) {
        this.setState((prev) => ({
          ...prev,
          connectionStatus: 'disconnected',
        }));
        return;
      }
      this.scheduleReconnect();
    });

    socket.addEventListener('error', () => {
      // Close handler schedules reconnect cleanly
    });

    this.attachVisibilityListener();
  }

  disconnect(): void {
    this.closedByUser = true;
    this.clearReconnectTimer();
    this.stopKeepalive();
    this.detachVisibilityListener();
    if (this.ws) {
      this.ws.close(1000, 'Client disconnect');
      this.ws = null;
    }
    this.setState(() => createInitialRoomState());
  }

  private scheduleReconnect(): void {
    this.clearReconnectTimer();
    const attempt = this.state.reconnectAttempt;
    const delay = computeReconnectDelayMs(attempt, (Math.random() - 0.5) * 0.3);
    this.setState((prev) => ({
      ...prev,
      connectionStatus: 'reconnecting',
      reconnectAttempt: prev.reconnectAttempt + 1,
    }));
    this.reconnectTimer = window.setTimeout(() => {
      if (!this.closedByUser) {
        this.connect();
      }
    }, delay);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private startKeepalive(): void {
    this.stopKeepalive();
    this.keepaliveTimer = window.setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        // Send raw 'ping' string to hit RoomDO setWebSocketAutoResponse without waking DO
        this.ws.send('ping');
      }
    }, 25_000);
  }

  private stopKeepalive(): void {
    if (this.keepaliveTimer !== null) {
      window.clearInterval(this.keepaliveTimer);
      this.keepaliveTimer = null;
    }
  }

  private visibilityHandler = () => {
    if (document.visibilityState !== 'visible' || this.closedByUser) return;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.send({ type: 'resync' });
    } else {
      this.connect();
    }
  };

  private visibilityAttached = false;

  private attachVisibilityListener(): void {
    if (this.visibilityAttached || typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', this.visibilityHandler);
    this.visibilityAttached = true;
  }

  private detachVisibilityListener(): void {
    if (!this.visibilityAttached || typeof document === 'undefined') return;
    document.removeEventListener('visibilitychange', this.visibilityHandler);
    this.visibilityAttached = false;
  }

  send(msg: WsClientMessage): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    this.ws.send(JSON.stringify(msg));
    return true;
  }

  requestResync(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.send({ type: 'resync' });
    } else {
      this.connect();
    }
  }

  selectGame(
    game: string | null,
    settings?: Readonly<Record<string, unknown>>
  ): void {
    this.send({ type: 'lobby_select_game', game, settings });
  }

  setReady(ready: boolean): void {
    this.send({ type: 'lobby_set_ready', ready });
  }

  setNonveg(nonvegOk: boolean): void {
    this.setState((prev) => ({ ...prev, selfNonvegOk: nonvegOk }));
    this.send({ type: 'lobby_set_nonveg', nonvegOk });
  }

  startMatch(
    game?: string,
    settings?: Readonly<Record<string, unknown>>
  ): void {
    this.send({ type: 'lobby_start_match', game, settings });
  }

  sendMove(move: unknown): boolean {
    if (!this.state.canAct || this.state.movePending) return false;
    const moveId = createMoveId();
    const seq = this.state.seq + 1;
    this.setState((prev) => ({
      ...prev,
      movePending: true,
      lastError: null,
      recentLog: appendRingLog(prev.recentLog, {
        ts: Date.now(),
        kind: 'move_sent',
        detail: `seq=${seq} id=${moveId}`,
      }),
    }));
    const sent = this.send({ type: 'move', moveId, seq, move });
    if (!sent) {
      this.setState((prev) => ({
        ...prev,
        movePending: false,
        lastError: 'Not connected to room — reconnecting...',
      }));
    }
    return sent;
  }

  sendLiveInput(frame: LiveInputFrame): boolean {
    if (!this.state.canAct) return false;
    return this.send({ type: 'live_input', frame });
  }

  sendChat(kind: 'text' | 'reaction', body: string): void {
    const trimmed = body.trim();
    if (!trimmed) return;
    this.send({ type: 'chat', kind, body: trimmed });
  }

  proposeUndo(): void {
    this.send({ type: 'propose_undo' });
  }

  voteUndo(accept: boolean): void {
    this.send({ type: 'vote_undo', accept });
  }

  proposeSkip(): void {
    this.send({ type: 'propose_skip' });
  }

  voteSkip(accept: boolean): void {
    this.send({ type: 'vote_skip', accept });
  }

  updatePhysicalScore(payload: {
    active?: boolean;
    deltas?: Readonly<Record<string, number>>;
    houseRules?: string;
    reset?: boolean;
  }): void {
    this.send({ type: 'physical_score_update', ...payload });
  }

  clearError(): void {
    this.setState((prev) => ({ ...prev, lastError: null }));
  }

  abortMatch(): void {
    this.send({ type: 'match_abort' });
  }

  pauseMatch(paused: boolean): void {
    this.send({ type: 'match_pause', paused });
  }

  leaveEndedMatch(): void {
    this.setState((prev) => {
      if (!prev.matchEnded) return prev;
      return {
        ...prev,
        matchId: null,
        game: null,
        view: null,
        seq: 0,
        turnDeadline: null,
        undoProposal: null,
        skipProposal: null,
        matchEnded: null,
        movePending: false,
      };
    });
  }
}
