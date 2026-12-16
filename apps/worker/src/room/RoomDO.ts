import { DurableObject } from 'cloudflare:workers';
import {
  collectSeenCardIds,
  computeNightPoints,
  createCryptoRng,
  createSkipVote,
  createWinnerStaysQueue,
  castSkipVote,
  drawQuestionCard,
  isSingleTargetQuestionGame,
  rotateWinnerStays,
  SERVER_PROTOCOL_VERSION,
  type CardKind,
  type CardLevel,
  type CardMode,
  type ChatMessageDto,
  type GameMetadata,
  type GameResult,
  type LiveInputFrame,
  type LobbyPlayer,
  type LobbyPublicState,
  type PhysicalModeState,
  type QuestionCard,
  type QuestionPlayer,
  type SkipVoteState,
  type WinnerStaysState,
  type WsClientMessage,
  type WsServerMessage,
} from '@ngl/engines';
import type { AnyGame } from '@ngl/games';
import type { Env } from '../env';
import {
  getDailyQuotaLimit,
  getUtcDateKey,
  isQuotaError,
  QUOTA_EXCEEDED_MESSAGE,
} from '../quota';
import { CustomCardGame, type CustomGameRuntimeSettings } from './customGame';
import { resolveRegisteredGame } from './gameRegistry';

const DISCONNECT_HOLD_MS = 120_000; // 2 minutes
const MAX_WS_MESSAGE_BYTES = 65_536;
const textEncoder = new TextEncoder();

interface MatchPauseState {
  matchId: string;
  pausedBy: string;
  pausedAt: number;
  remainingMs: number | null;
}
const CHAT_HISTORY_LIMIT = 200;
const LIVE_RING_BUFFER_LIMIT = 300;
const LIVE_TICK_INTERVAL_MS = 50; // 20 Hz

const LIVE_PHYSICS_SLUGS = new Set<string>([
  'air-hockey',
  'tank-trouble',
  'puzzle-bobble',
]);

const QUESTION_CARD_GAME_SLUGS = new Set<string>([
  'truth-or-dare',
  'spin-the-bottle',
  'never-have-i-ever',
  'most-likely-to',
  'how-well-do-you-know-me',
  'two-truths-one-lie',
  'would-you-rather',
  'hot-seat',
  'fibbage',
  'yes-or-no',
  'this-or-that',
  'paranoia',
  'cards-against-humanity',
  'hot-takes',
  'heads-up',
  '20-questions',
  'compliment-roulette',
  'memory-lane',
]);

interface WsAttachment {
  userId: string;
  username: string;
  displayName: string;
  avatar: string;
  deviceName: string;
  deviceSeq: number;
  versionOk: boolean;
}

type RoomPlayerRow = {
  user_id: string;
  username: string;
  display_name: string;
  avatar: string;
  ready: number;
  nonveg_ok: number;
  connected: number;
  disconnected_at: number | null;
  active_device_seq: number;
};

type MatchStateRow = {
  match_id: string;
  game: string;
  settings_json: string;
  state_json: string;
  seq: number;
  turn_deadline: number | null;
  status: string;
  updated_at: number;
};

type MatchMoveRow = {
  match_id: string;
  seq: number;
  move_id: string;
  player_id: string;
  move_json: string;
  prev_state_json: string | null;
  created_at: number;
};

type ChatMessageRow = {
  id: string;
  user_id: string;
  display_name: string;
  avatar: string;
  kind: 'text' | 'reaction';
  body: string;
  created_at: number;
};

interface DailyUsageState {
  date: string;
  count: number;
}

interface SessionFiveGameState {
  gamesPlayed: number;
  pointsByUser: Record<string, number>;
  leaderId: string | null;
}

interface PendingUndoState {
  proposalId: string;
  proposedBy: string;
  targetSeq: number;
  eligibleVoterIds: string[];
  votes: Record<string, boolean>;
  status: 'pending' | 'accepted' | 'declined';
}

interface PendingSkipState {
  skipVote: SkipVoteState;
}

interface LiveRingFrame {
  ts: number;
  seq: number;
  playerId?: string;
  input?: LiveInputFrame;
  summary?: unknown;
}

export class RoomDO extends DurableObject<Env> {
  private liveTimer: ReturnType<typeof setInterval> | null = null;
  private liveMatchId: string | null = null;
  private liveGameSlug: string | null = null;
  private liveGameImpl: AnyGame | null = null;
  private liveState: unknown = null;
  private liveSeq = 0;
  private livePlayers: string[] = [];
  private liveSettings: Record<string, unknown> = {};
  private liveRingBuffer: LiveRingFrame[] = [];
  private liveLastInputAt = new Map<string, number>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair('ping', 'pong')
    );
    this.initSchema();
    this.recoverFromEvictionSync();
  }

  private initSchema(): void {
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS room_kv (
        key TEXT PRIMARY KEY,
        val TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS room_players (
        user_id TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        display_name TEXT NOT NULL,
        avatar TEXT NOT NULL,
        ready INTEGER NOT NULL DEFAULT 0,
        nonveg_ok INTEGER NOT NULL DEFAULT 0,
        connected INTEGER NOT NULL DEFAULT 0,
        disconnected_at INTEGER,
        active_device_seq INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS match_state (
        match_id TEXT PRIMARY KEY,
        game TEXT NOT NULL,
        settings_json TEXT NOT NULL,
        state_json TEXT NOT NULL,
        seq INTEGER NOT NULL,
        turn_deadline INTEGER,
        status TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS match_moves (
        match_id TEXT NOT NULL,
        seq INTEGER NOT NULL,
        move_id TEXT NOT NULL,
        player_id TEXT NOT NULL,
        move_json TEXT NOT NULL,
        prev_state_json TEXT,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (match_id, seq),
        UNIQUE (match_id, move_id)
      );
      CREATE TABLE IF NOT EXISTS chat_messages (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        display_name TEXT NOT NULL DEFAULT '',
        avatar TEXT NOT NULL DEFAULT '',
        kind TEXT NOT NULL,
        body TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
    `);
  }

  private recoverFromEvictionSync(): void {
    const activeMatchId = this.getKv<string | null>('activeMatchId', null);
    const liveRows = this.ctx.storage.sql
      .exec<MatchStateRow>(
        "SELECT * FROM match_state WHERE status = 'live_active'"
      )
      .toArray();

    if (liveRows.length > 0 && !this.liveTimer) {
      const now = Date.now();
      for (const row of liveRows) {
        this.ctx.storage.sql.exec(
          "UPDATE match_state SET status = 'aborted_eviction', turn_deadline = NULL, updated_at = ? WHERE match_id = ?",
          now,
          row.match_id
        );
        if (activeMatchId === row.match_id) {
          this.setKv('activeMatchId', null);
        }
      }
      this.setKv('lastEvictionRecoveryAt', now);
    }
  }

  private getKv<T>(key: string, fallback: T): T {
    const rows = this.ctx.storage.sql
      .exec<{ val: string }>('SELECT val FROM room_kv WHERE key = ?', key)
      .toArray();
    if (rows.length === 0) return fallback;
    try {
      return JSON.parse(rows[0]!.val) as T;
    } catch {
      return fallback;
    }
  }

  private setKv(key: string, value: unknown): void {
    this.ctx.storage.sql.exec(
      'INSERT INTO room_kv (key, val) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET val = excluded.val',
      key,
      JSON.stringify(value)
    );
  }

  private getServerVersion(): string {
    return this.env.APP_VERSION || SERVER_PROTOCOL_VERSION;
  }

  private bumpDailyUsage(cost = 1): boolean {
    const today = getUtcDateKey();
    const limit = getDailyQuotaLimit(this.env.DAILY_QUOTA_LIMIT);
    const current = this.getKv<DailyUsageState>('dailyUsageJson', {
      date: today,
      count: 0,
    });
    const nextCount = current.date === today ? current.count + cost : cost;
    this.setKv('dailyUsageJson', { date: today, count: nextCount });
    return nextCount <= limit;
  }

  private sendWs(ws: WebSocket, msg: WsServerMessage): void {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // socket may already be closing
    }
  }

  private getAttachment(ws: WebSocket): WsAttachment | null {
    try {
      const att = ws.deserializeAttachment() as WsAttachment | null;
      return att ?? null;
    } catch {
      return null;
    }
  }

  private getPlayerRows(): RoomPlayerRow[] {
    return this.ctx.storage.sql
      .exec<RoomPlayerRow>('SELECT * FROM room_players ORDER BY rowid ASC')
      .toArray();
  }

  private getPlayerRow(userId: string): RoomPlayerRow | null {
    const rows = this.ctx.storage.sql
      .exec<RoomPlayerRow>('SELECT * FROM room_players WHERE user_id = ?', userId)
      .toArray();
    return rows[0] ?? null;
  }

  private getActiveLobbyPlayers(): RoomPlayerRow[] {
    const now = Date.now();
    return this.getPlayerRows().filter(
      (p) =>
        p.connected === 1 ||
        (p.disconnected_at !== null && p.disconnected_at + DISCONNECT_HOLD_MS > now)
    );
  }

  private getLobbyPublicState(): LobbyPublicState {
    const activePlayers = this.getActiveLobbyPlayers();
    const hostUserId = this.getKv<string | null>('hostUserId', null);
    const selectedGame = this.getKv<string | null>('selectedGame', null);
    const selectedSettings = this.getKv<Record<string, unknown>>(
      'lobbySettingsJson',
      {}
    );
    const winnerStaysQueue = this.getKv<WinnerStaysState | null>(
      'winnerStaysQueueJson',
      null
    );
    const sessionFiveGame = this.getKv<SessionFiveGameState>(
      'sessionFiveGameJson',
      { gamesPlayed: 0, pointsByUser: {}, leaderId: null }
    );
    const physicalMode = this.getKv<PhysicalModeState>('physicalModeJson', {
      active: false,
      scores: {},
      houseRules: '',
    });

    const effectiveNonvegActive =
      activePlayers.length > 0 && activePlayers.every((p) => p.nonveg_ok === 1);

    const players: LobbyPlayer[] = activePlayers.map((p) => ({
      userId: p.user_id,
      username: p.username,
      displayName: p.display_name,
      avatar: p.avatar,
      ready: p.ready === 1,
      connected: p.connected === 1,
      disconnectedAt: p.disconnected_at,
      canAct: p.connected === 1,
    }));

    return {
      hostUserId,
      selectedGame,
      selectedSettings,
      effectiveNonvegActive,
      winnerStaysQueue,
      sessionGamesPlayed: sessionFiveGame.gamesPlayed,
      sessionFiveGameLeaderId: sessionFiveGame.leaderId,
      physicalMode,
      players,
    };
  }

  private getChatHistory(): ChatMessageDto[] {
    const rows = this.ctx.storage.sql
      .exec<ChatMessageRow>(
        'SELECT * FROM chat_messages ORDER BY created_at DESC LIMIT ?',
        CHAT_HISTORY_LIMIT
      )
      .toArray()
      .reverse();

    return rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      displayName: r.display_name || r.user_id,
      avatar: r.avatar || 'coral-circle',
      kind: r.kind,
      body: r.body,
      createdAt: r.created_at,
    }));
  }

  private broadcastMessage(msg: WsServerMessage, excludeWs?: WebSocket): void {
    for (const ws of this.ctx.getWebSockets()) {
      if (excludeWs && ws === excludeWs) continue;
      const att = this.getAttachment(ws);
      if (!att || !att.versionOk) continue;
      this.sendWs(ws, msg);
    }
  }

  private broadcastLobbyUpdate(): void {
    const lobby = this.getLobbyPublicState();
    this.broadcastMessage({ type: 'lobby_update', lobby });
  }

  private getActiveMatchRow(): MatchStateRow | null {
    const activeMatchId = this.getKv<string | null>('activeMatchId', null);
    if (!activeMatchId) return null;
    const rows = this.ctx.storage.sql
      .exec<MatchStateRow>(
        'SELECT * FROM match_state WHERE match_id = ?',
        activeMatchId
      )
      .toArray();
    return rows[0] ?? null;
  }

  private async resolveGameBySlug(
    slug: string
  ): Promise<{ game: AnyGame; metadata: GameMetadata } | null> {
    if (slug.startsWith('custom:')) {
      const customId = slug.slice('custom:'.length);
      const row = await this.env.DB.prepare(
        'SELECT * FROM custom_games WHERE id = ?'
      )
        .bind(customId)
        .first<{
          id: string;
          name: string;
          rules_text: string;
          settings_json: string;
        }>();
      if (!row) return null;
      return {
        game: CustomCardGame,
        metadata: {
          slug,
          name: row.name,
          section: '20',
          engine: 'cards',
          minPlayers: 2,
          maxPlayers: 5,
          adaptationMode: 'native',
          status: 'ready',
        },
      };
    }

    const { game, metadata } = resolveRegisteredGame(slug);
    if (!game || !metadata) return null;
    return { game, metadata };
  }

  private computeRoleForUser(
    userId: string,
    lobby: LobbyPublicState,
    matchPlayers: string[] | null
  ): string | null {
    if (matchPlayers && matchPlayers.includes(userId)) {
      return userId === lobby.hostUserId ? 'host-player' : 'player';
    }
    if (matchPlayers && !matchPlayers.includes(userId)) {
      return 'spectator';
    }
    return userId === lobby.hostUserId ? 'host' : 'member';
  }

  private buildSyncForSocket(ws: WebSocket): WsServerMessage | null {
    const att = this.getAttachment(ws);
    if (!att) return null;

    const playerRow = this.getPlayerRow(att.userId);
    const canAct =
      att.versionOk &&
      playerRow !== null &&
      att.deviceSeq === playerRow.active_device_seq;

    const lobby = this.getLobbyPublicState();
    const chatHistory = this.getChatHistory();
    const activeMatch = this.getActiveMatchRow();
    const now = Date.now();

    let matchId: string | null = null;
    let gameSlug: string | null = null;
    let view: unknown = null;
    let seq = 0;
    let turnDeadline: number | null = null;
    let matchPlayers: string[] | null = null;
    const paused = this.getKv<MatchPauseState | null>('matchPauseJson', null);
    let pausedBy: string | null = null;

    if (activeMatch && (activeMatch.status === 'active' || activeMatch.status === 'live_active')) {
      matchId = activeMatch.match_id;
      gameSlug = activeMatch.game;
      seq = activeMatch.seq;
      turnDeadline = activeMatch.turn_deadline;
      pausedBy = paused && paused.matchId === matchId ? paused.pausedBy : null;

      if (activeMatch.status === 'live_active' && this.liveGameImpl && this.liveState) {
        view = this.liveGameImpl.view(this.liveState, att.userId);
        seq = this.liveSeq;
        matchPlayers = this.livePlayers;
      } else {
        const parsedState = JSON.parse(activeMatch.state_json) as Record<string, unknown>;
        if (Array.isArray(parsedState.players)) {
          matchPlayers = parsedState.players as string[];
        }
        const resolved = resolveRegisteredGame(activeMatch.game);
        if (activeMatch.game.startsWith('custom:')) {
          view = CustomCardGame.view(parsedState as never, att.userId);
        } else if (resolved.game) {
          view = resolved.game.view(parsedState, att.userId);
        } else {
          view = parsedState;
        }
      }
    }

    return {
      type: 'sync',
      lobby,
      chatHistory,
      matchId,
      game: gameSlug,
      view,
      seq,
      turnDeadline,
      serverNow: now,
      role: this.computeRoleForUser(att.userId, lobby, matchPlayers),
      canAct,
      selfNonvegOk: playerRow?.nonveg_ok === 1,
      pausedBy,
    };
  }

  private async broadcastMatchState(
    matchId: string,
    gameSlug: string,
    gameImpl: AnyGame,
    state: unknown,
    seq: number,
    turnDeadline: number | null
  ): Promise<void> {
    const serverNow = Date.now();
    for (const ws of this.ctx.getWebSockets()) {
      const att = this.getAttachment(ws);
      if (!att || !att.versionOk) continue;
      const view = gameImpl.view(state, att.userId);
      this.sendWs(ws, {
        type: 'state_update',
        matchId,
        game: gameSlug,
        view,
        seq,
        turnDeadline,
        serverNow,
      });
    }
  }

  private async scheduleNextAlarm(): Promise<void> {
    const candidates: number[] = [];

    const activeMatch = this.getActiveMatchRow();
    if (
      activeMatch &&
      activeMatch.status === 'active' &&
      activeMatch.turn_deadline !== null &&
      activeMatch.turn_deadline > 0
    ) {
      candidates.push(activeMatch.turn_deadline);
    }

    const discRows = this.ctx.storage.sql
      .exec<{ min_disc: number | null }>(
        'SELECT MIN(disconnected_at) AS min_disc FROM room_players WHERE connected = 0 AND disconnected_at IS NOT NULL'
      )
      .toArray();
    const minDisc = discRows[0]?.min_disc;
    if (typeof minDisc === 'number' && Number.isFinite(minDisc)) {
      candidates.push(minDisc + DISCONNECT_HOLD_MS);
    }

    const phaseDeadline = this.getKv<number | null>('phaseDeadline', null);
    if (typeof phaseDeadline === 'number' && phaseDeadline > 0) {
      candidates.push(phaseDeadline);
    }

    if (candidates.length === 0) {
      await this.ctx.storage.deleteAlarm();
      return;
    }

    const nextTs = Math.min(...candidates);
    await this.ctx.storage.setAlarm(nextTs);
  }

  private ensureHostAssigned(): void {
    const currentHost = this.getKv<string | null>('hostUserId', null);
    const active = this.getActiveLobbyPlayers();
    const connected = active.filter((p) => p.connected === 1);

    if (currentHost && connected.some((p) => p.user_id === currentHost)) {
      return;
    }

    if (connected.length > 0) {
      this.setKv('hostUserId', connected[0]!.user_id);
      return;
    }

    if (active.length > 0) {
      this.setKv('hostUserId', active[0]!.user_id);
      return;
    }

    this.setKv('hostUserId', null);
  }

  private getTurnDurationMs(settings: Record<string, unknown>): number | null {
    if (typeof settings.turnTimerMs === 'number') {
      if (settings.turnTimerMs <= 0) return null;
      return Math.max(1000, Math.min(300_000, Math.trunc(settings.turnTimerMs)));
    }
    const diff = settings.difficulty;
    if (diff === 'hard') return 12_000;
    if (diff === 'medium') return 30_000;
    if (diff === 'easy') return 60_000;
    return 30_000;
  }

  private async prefetchQuestionCards(
    slug: string,
    players: string[]
  ): Promise<{
    questionBank: QuestionCard[];
    seenByUser: Record<string, string[]>;
    questionPlayers: QuestionPlayer[];
  }> {
    const cardGameSlug = slug === 'spin-the-bottle' ? 'truth-or-dare' : slug;
    const [cardRows, seenRows] = await Promise.all([
      this.env.DB.prepare(
        'SELECT id, game, level, mode, kind, text, norm_text, is_reserve FROM cards WHERE game = ?'
      )
        .bind(cardGameSlug)
        .all<{
          id: string;
          game: string;
          level: CardLevel;
          mode: CardMode;
          kind: CardKind;
          text: string;
          norm_text: string;
          is_reserve: number;
        }>(),
      players.length > 0
        ? this.env.DB.prepare(
            `SELECT user_id, card_id FROM card_seen WHERE user_id IN (${players
              .map(() => '?')
              .join(',')})`
          )
            .bind(...players)
            .all<{ user_id: string; card_id: string }>()
        : Promise.resolve({ results: [] as Array<{ user_id: string; card_id: string }> }),
    ]);

    const questionBank: QuestionCard[] = (cardRows.results ?? []).map((r) => ({
      id: r.id,
      game: r.game,
      level: r.level,
      mode: r.mode,
      kind: r.kind,
      text: r.text,
      normText: r.norm_text,
      isReserve: r.is_reserve === 1,
    }));

    const seenByUser: Record<string, string[]> = {};
    for (const p of players) seenByUser[p] = [];
    for (const row of seenRows.results ?? []) {
      const list = seenByUser[row.user_id] ?? (seenByUser[row.user_id] = []);
      list.push(row.card_id);
    }

    const playerRows = this.getPlayerRows();
    const byId = new Map(playerRows.map((p) => [p.user_id, p]));
    const questionPlayers: QuestionPlayer[] = players.map((id) => ({
      id,
      nonvegOk: byId.get(id)?.nonveg_ok === 1,
    }));

    return { questionBank, seenByUser, questionPlayers };
  }

  private extractDrawnCards(
    prevState: unknown,
    nextState: unknown,
    settings: Record<string, unknown>
  ): Array<{ card: QuestionCard; targetPlayerId?: string }> {
    const out: Array<{ card: QuestionCard; targetPlayerId?: string }> = [];
    if (typeof nextState !== 'object' || nextState === null) return out;
    const nextObj = nextState as Record<string, unknown>;
    const prevObj =
      typeof prevState === 'object' && prevState !== null
        ? (prevState as Record<string, unknown>)
        : null;

    const prevCardId =
      prevObj && typeof prevObj.currentCard === 'object' && prevObj.currentCard !== null
        ? (prevObj.currentCard as { id?: string }).id
        : undefined;
    const nextCard = nextObj.currentCard as QuestionCard | null | undefined;

    let targetPlayerId: string | undefined;
    if (typeof nextObj.targetPlayerId === 'string') {
      targetPlayerId = nextObj.targetPlayerId;
    } else if (
      Array.isArray(nextObj.players) &&
      typeof nextObj.activeIndex === 'number'
    ) {
      targetPlayerId = nextObj.players[nextObj.activeIndex] as string | undefined;
    } else if (
      Array.isArray(nextObj.players) &&
      typeof nextObj.seatIndex === 'number'
    ) {
      targetPlayerId = nextObj.players[nextObj.seatIndex] as string | undefined;
    } else if (
      Array.isArray(nextObj.players) &&
      typeof nextObj.holderIndex === 'number'
    ) {
      targetPlayerId = nextObj.players[nextObj.holderIndex] as string | undefined;
    }

    if (
      nextCard &&
      typeof nextCard.id === 'string' &&
      typeof nextCard.game === 'string' &&
      typeof nextCard.level === 'string' &&
      typeof nextCard.mode === 'string' &&
      typeof nextCard.kind === 'string' &&
      nextCard.id !== prevCardId
    ) {
      out.push({ card: nextCard, targetPlayerId });
      return out;
    }

    // Fallback: diff seenCardIds if state tracks drawn IDs
    if (Array.isArray(nextObj.seenCardIds)) {
      const prevSet = new Set(
        Array.isArray(prevObj?.seenCardIds) ? (prevObj!.seenCardIds as string[]) : []
      );
      const bank = Array.isArray(settings.questionBank)
        ? (settings.questionBank as QuestionCard[])
        : [];
      const byId = new Map(bank.map((c) => [c.id, c]));
      for (const id of nextObj.seenCardIds as string[]) {
        if (!prevSet.has(id)) {
          const card = byId.get(id);
          if (card) {
            out.push({ card, targetPlayerId });
          }
        }
      }
    }

    return out;
  }

  private async persistDrawnCardsToD1(
    gameSlug: string,
    matchId: string,
    matchPlayers: string[],
    actorUserId: string,
    drawnList: Array<{ card: QuestionCard; targetPlayerId?: string }>
  ): Promise<void> {
    if (drawnList.length === 0) return;

    const now = Date.now();
    const stmts: D1PreparedStatement[] = [];
    const singleTarget =
      isSingleTargetQuestionGame(gameSlug) || gameSlug === 'compliment-roulette';

    for (const { card, targetPlayerId } of drawnList) {
      const recipients = singleTarget
        ? [targetPlayerId || actorUserId]
        : matchPlayers;

      for (const uid of recipients) {
        stmts.push(
          this.env.DB.prepare(
            `INSERT OR IGNORE INTO card_seen (user_id, card_id, seen_at)
             SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM cards WHERE id = ?)`
          ).bind(uid, card.id, now, card.id)
        );
      }

      stmts.push(
        this.env.DB.prepare(
          `INSERT INTO card_history (card_id, match_id, played_at)
           SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM cards WHERE id = ?)`
        ).bind(card.id, matchId, now, card.id)
      );

      // Kind-aware reserve release: promote 1 matching reserve card to active bank
      stmts.push(
        this.env.DB.prepare(
          `UPDATE cards
           SET is_reserve = 0
           WHERE id = (
             SELECT id FROM cards
             WHERE game = ? AND level = ? AND mode = ? AND kind = ? AND is_reserve = 1
             ORDER BY id
             LIMIT 1
           )`
        ).bind(card.game, card.level, card.mode, card.kind)
      );
    }

    await this.env.DB.batch(stmts);
  }

  private async finalizeMatch(
    matchId: string,
    gameSlug: string,
    settings: Record<string, unknown>,
    players: string[],
    result: GameResult
  ): Promise<void> {
    this.stopLiveLoop();

    const now = Date.now();
    this.ctx.storage.sql.exec(
      "UPDATE match_state SET status = 'finished', turn_deadline = NULL, updated_at = ? WHERE match_id = ?",
      now,
      matchId
    );
    this.setKv('activeMatchId', null);
    this.setKv('pendingUndoJson', null);
    this.setKv('pendingSkipJson', null);
    this.setKv('matchPauseJson', null);

    const nightPoints = computeNightPoints(players, result);

    // Strip large injected questionBank before saving match settings to D1
    const cleanSettings = { ...settings };
    delete cleanSettings.questionBank;
    delete cleanSettings.seenByUser;

    await this.env.DB.prepare(
      `INSERT INTO matches (id, game, settings_json, scores_json, night_points_json, played_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(
        matchId,
        gameSlug,
        JSON.stringify(cleanSettings),
        JSON.stringify(result.scores),
        JSON.stringify(nightPoints),
        now
      )
      .run();

    // Update 5-game session champion tracker
    const prevSession = this.getKv<SessionFiveGameState>('sessionFiveGameJson', {
      gamesPlayed: 0,
      pointsByUser: {},
      leaderId: null,
    });
    const basePoints =
      prevSession.gamesPlayed >= 5 ? {} : { ...prevSession.pointsByUser };
    const nextGamesPlayed =
      prevSession.gamesPlayed >= 5 ? 1 : prevSession.gamesPlayed + 1;

    for (const [uid, pts] of Object.entries(nightPoints)) {
      basePoints[uid] = (basePoints[uid] ?? 0) + pts;
    }

    let leaderId: string | null = null;
    let bestPts = -Infinity;
    for (const [uid, pts] of Object.entries(basePoints)) {
      if (pts > bestPts) {
        bestPts = pts;
        leaderId = uid;
      }
    }

    const nextSession: SessionFiveGameState = {
      gamesPlayed: nextGamesPlayed,
      pointsByUser: basePoints,
      leaderId,
    };
    this.setKv('sessionFiveGameJson', nextSession);

    // Rotate Winner Stays queue if active
    const queue = this.getKv<WinnerStaysState | null>('winnerStaysQueueJson', null);
    if (queue) {
      let winnerIds = result.winnerIds;
      if (!winnerIds || winnerIds.length === 0) {
        let bestNp = -Infinity;
        for (const pts of Object.values(nightPoints)) {
          if (pts > bestNp) bestNp = pts;
        }
        winnerIds = Object.entries(nightPoints)
          .filter(([, pts]) => pts === bestNp)
          .map(([uid]) => uid);
      }
      const rotated = rotateWinnerStays(queue, winnerIds);
      this.setKv('winnerStaysQueueJson', rotated);
    }

    this.broadcastMessage({
      type: 'match_ended',
      matchId,
      game: gameSlug,
      result,
      nightPoints,
      sessionGamesPlayed: nextGamesPlayed,
      sessionFiveGameLeaderId: leaderId,
    });
    this.broadcastLobbyUpdate();
    await this.scheduleNextAlarm();
  }

  private startLiveLoop(): void {
    if (this.liveTimer) {
      clearTimeout(this.liveTimer);
      this.liveTimer = null;
    }
    this.liveTimer = setTimeout(() => {
      this.liveTimer = null;
      void this.tickLiveMatch();
    }, LIVE_TICK_INTERVAL_MS);
  }

  private stopLiveLoop(): void {
    if (this.liveTimer) {
      clearTimeout(this.liveTimer);
      this.liveTimer = null;
    }
    this.liveMatchId = null;
    this.liveGameSlug = null;
    this.liveGameImpl = null;
    this.liveState = null;
  }

  private pushLiveRingFrame(frame: LiveRingFrame): void {
    this.liveRingBuffer.push(frame);
    if (this.liveRingBuffer.length > LIVE_RING_BUFFER_LIMIT) {
      this.liveRingBuffer.splice(
        0,
        this.liveRingBuffer.length - LIVE_RING_BUFFER_LIMIT
      );
    }
  }

  private async tickLiveMatch(): Promise<void> {
    if (
      !this.liveGameImpl ||
      !this.liveState ||
      !this.liveMatchId ||
      !this.liveGameSlug
    ) {
      this.stopLiveLoop();
      return;
    }

    if (this.ctx.getWebSockets().length === 0) {
      // Pause ticking when no sockets are attached so the DO can hibernate/evict cleanly
      return;
    }

    const rng = createCryptoRng();
    if (typeof this.liveGameImpl.tick === 'function') {
      this.liveState = this.liveGameImpl.tick(
        this.liveState,
        LIVE_TICK_INTERVAL_MS,
        rng
      );
    }
    this.liveSeq += 1;

    this.pushLiveRingFrame({
      ts: Date.now(),
      seq: this.liveSeq,
      summary: { tick: true },
    });

    await this.broadcastMatchState(
      this.liveMatchId,
      this.liveGameSlug,
      this.liveGameImpl,
      this.liveState,
      this.liveSeq,
      null
    );

    const res = this.liveGameImpl.result(this.liveState);
    if (res) {
      const mId = this.liveMatchId;
      const gSlug = this.liveGameSlug;
      const gSettings = this.liveSettings;
      const gPlayers = this.livePlayers;
      this.ctx.storage.sql.exec(
        'UPDATE match_state SET state_json = ?, seq = ?, updated_at = ? WHERE match_id = ?',
        JSON.stringify(this.liveState),
        this.liveSeq,
        Date.now(),
        mId
      );
      await this.finalizeMatch(mId, gSlug, gSettings, gPlayers, res);
      return;
    }

    if (this.liveMatchId && this.ctx.getWebSockets().length > 0) {
      this.startLiveLoop();
    }
  }

  override async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/internal/quota') {
      const today = getUtcDateKey();
      const limit = getDailyQuotaLimit(this.env.DAILY_QUOTA_LIMIT);
      const current = this.getKv<{ date: string; count: number }>('dailyUsageJson', {
        date: today,
        count: 0,
      });
      const requestsToday = current.date === today ? current.count : 0;
      const warningThreshold = Math.floor(limit * 0.8);
      return new Response(
        JSON.stringify({
          dateKey: today,
          requestsToday,
          dailyLimit: limit,
          warningThreshold,
          nearLimit: requestsToday >= warningThreshold,
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (url.pathname === '/internal/report-snapshot') {
      const matchIdParam = url.searchParams.get('matchId');
      const activeMatch = this.getActiveMatchRow();
      const targetMatchId = matchIdParam || activeMatch?.match_id || null;

      let moves: MatchMoveRow[] = [];
      let matchRow: MatchStateRow | null = activeMatch;
      if (targetMatchId) {
        if (!matchRow || matchRow.match_id !== targetMatchId) {
          matchRow =
            this.ctx.storage.sql
              .exec<MatchStateRow>(
                'SELECT * FROM match_state WHERE match_id = ?',
                targetMatchId
              )
              .toArray()[0] ?? null;
        }
        moves = this.ctx.storage.sql
          .exec<MatchMoveRow>(
            'SELECT match_id, seq, move_id, player_id, move_json, created_at FROM match_moves WHERE match_id = ? ORDER BY seq ASC',
            targetMatchId
          )
          .toArray();
      }

      return new Response(
        JSON.stringify({
          lobby: this.getLobbyPublicState(),
          match: matchRow
            ? {
                matchId: matchRow.match_id,
                game: matchRow.game,
                seq: matchRow.seq,
                status: matchRow.status,
                updatedAt: matchRow.updated_at,
              }
            : null,
          moves: moves.map((m) => ({
            seq: m.seq,
            moveId: m.move_id,
            playerId: m.player_id,
            move: JSON.parse(m.move_json) as unknown,
            createdAt: m.created_at,
          })),
          liveRingBuffer: this.liveRingBuffer.slice(),
          lastEvictionRecoveryAt: this.getKv<number | null>(
            'lastEvictionRecoveryAt',
            null
          ),
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('Expected WebSocket upgrade', { status: 426 });
    }

    const userId = request.headers.get('X-NGL-User-Id');
    const username = request.headers.get('X-NGL-Username');
    const displayName = request.headers.get('X-NGL-Display-Name') || username || '';
    const avatar = request.headers.get('X-NGL-Avatar') || 'coral-circle';
    const deviceName = request.headers.get('X-NGL-Device-Name') || 'Web Browser';

    if (!userId || !username) {
      return new Response('Missing authenticated user headers', { status: 401 });
    }

    if (!this.bumpDailyUsage(1)) {
      return new Response(
        JSON.stringify({
          error: 'QUOTA_EXCEEDED',
          message: QUOTA_EXCEEDED_MESSAGE,
        }),
        {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    const existingPlayer = this.getPlayerRow(userId);
    const newDeviceSeq = (existingPlayer?.active_device_seq ?? 0) + 1;

    this.ctx.storage.sql.exec(
      `INSERT INTO room_players (
        user_id, username, display_name, avatar, ready, nonveg_ok, connected, disconnected_at, active_device_seq
      ) VALUES (?, ?, ?, ?, 0, 0, 1, NULL, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        username = excluded.username,
        display_name = excluded.display_name,
        avatar = excluded.avatar,
        connected = 1,
        disconnected_at = NULL,
        active_device_seq = excluded.active_device_seq`,
      userId,
      username,
      displayName,
      avatar,
      newDeviceSeq
    );

    this.ensureHostAssigned();

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair) as [WebSocket, WebSocket];

    const attachment: WsAttachment = {
      userId,
      username,
      displayName,
      avatar,
      deviceName,
      deviceSeq: newDeviceSeq,
      versionOk: true,
    };

    // Supersede older sockets for the same user (newest-device-active policy)
    for (const existingWs of this.ctx.getWebSockets(userId)) {
      const oldAtt = this.getAttachment(existingWs);
      if (oldAtt && oldAtt.deviceSeq < newDeviceSeq) {
        this.sendWs(existingWs, {
          type: 'session_superseded',
          activeDeviceName: deviceName,
          canAct: false,
        });
      }
    }

    this.ctx.acceptWebSocket(server, [userId]);
    server.serializeAttachment(attachment);

    const pauseState = this.getKv<MatchPauseState | null>('matchPauseJson', null);
    const isPausedLive = Boolean(pauseState && pauseState.matchId === this.liveMatchId);
    if (this.liveMatchId && this.liveGameImpl && this.liveState && !this.liveTimer && !isPausedLive) {
      this.startLiveLoop();
    }

    await this.scheduleNextAlarm();
    this.broadcastLobbyUpdate();

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  override async webSocketMessage(
    ws: WebSocket,
    message: string | ArrayBuffer
  ): Promise<void> {
    const att = this.getAttachment(ws);
    if (!att) {
      this.sendWs(ws, {
        type: 'error',
        code: 'UNAUTHENTICATED',
        message: 'Missing socket session attachment',
      });
      return;
    }

    if (typeof message !== 'string') {
      this.sendWs(ws, {
        type: 'error',
        code: 'INVALID_MESSAGE',
        message: 'Expected JSON text message',
      });
      return;
    }

    if (message.length > MAX_WS_MESSAGE_BYTES || textEncoder.encode(message).byteLength > MAX_WS_MESSAGE_BYTES) {
      this.sendWs(ws, {
        type: 'error',
        code: 'PAYLOAD_TOO_LARGE',
        message: `WebSocket payload exceeds ${MAX_WS_MESSAGE_BYTES} byte limit`,
      });
      return;
    }

    let msg: WsClientMessage;
    try {
      msg = JSON.parse(message) as WsClientMessage;
    } catch {
      this.sendWs(ws, {
        type: 'error',
        code: 'INVALID_JSON',
        message: 'Malformed JSON payload',
      });
      return;
    }

    if (msg.type === 'ping') {
      ws.send('pong');
      return;
    }

    if (msg.type === 'hello') {
      const serverVersion = this.getServerVersion();
      if (msg.clientVersion !== serverVersion) {
        ws.serializeAttachment({ ...att, versionOk: false } satisfies WsAttachment);
        this.sendWs(ws, {
          type: 'version_mismatch',
          serverVersion,
        });
        return;
      }

      const updatedAtt: WsAttachment = {
        ...att,
        versionOk: true,
        deviceName: msg.deviceName?.trim() || att.deviceName,
      };
      ws.serializeAttachment(updatedAtt);

      const syncMsg = this.buildSyncForSocket(ws);
      if (syncMsg) this.sendWs(ws, syncMsg);
      return;
    }

    if (!att.versionOk) {
      this.sendWs(ws, {
        type: 'version_mismatch',
        serverVersion: this.getServerVersion(),
      });
      return;
    }

    if (msg.type === 'resync') {
      const syncMsg = this.buildSyncForSocket(ws);
      if (syncMsg) this.sendWs(ws, syncMsg);
      return;
    }

    const playerRow = this.getPlayerRow(att.userId);
    if (!playerRow || att.deviceSeq < playerRow.active_device_seq) {
      this.sendWs(ws, {
        type: 'error',
        code: 'VIEW_ONLY_DEVICE',
        message: '403 VIEW_ONLY_DEVICE: Newer device is active',
      });
      return;
    }

    if (!this.bumpDailyUsage(1)) {
      this.sendWs(ws, {
        type: 'quota_exceeded',
        message: QUOTA_EXCEEDED_MESSAGE,
      });
      return;
    }

    try {
      await this.handleClientAction(ws, att, msg);
    } catch (err) {
      if (isQuotaError(err)) {
        this.sendWs(ws, {
          type: 'quota_exceeded',
          message: QUOTA_EXCEEDED_MESSAGE,
        });
        return;
      }
      this.sendWs(ws, {
        type: 'error',
        code: 'INTERNAL_ERROR',
        message: err instanceof Error ? err.message : 'Unexpected room error',
      });
    }
  }

  private async handleClientAction(
    ws: WebSocket,
    att: WsAttachment,
    msg: Exclude<WsClientMessage, { type: 'hello' | 'resync' | 'ping' }>
  ): Promise<void> {
    const userId = att.userId;

    switch (msg.type) {
      case 'chat': {
        const body = msg.body.trim().slice(0, 500);
        if (!body) return;
        const kind = msg.kind === 'reaction' ? 'reaction' : 'text';
        const id = crypto.randomUUID();
        const now = Date.now();
        this.ctx.storage.sql.exec(
          `INSERT INTO chat_messages (id, user_id, display_name, avatar, kind, body, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          id,
          userId,
          att.displayName,
          att.avatar,
          kind,
          body,
          now
        );
        // Cap chat history at 200 rows
        this.ctx.storage.sql.exec(
          `DELETE FROM chat_messages
           WHERE id NOT IN (
             SELECT id FROM chat_messages ORDER BY created_at DESC LIMIT ?
           )`,
          CHAT_HISTORY_LIMIT
        );
        this.broadcastMessage({
          type: 'chat_message',
          message: {
            id,
            userId,
            displayName: att.displayName,
            avatar: att.avatar,
            kind,
            body,
            createdAt: now,
          },
        });
        return;
      }

      case 'lobby_set_ready': {
        this.ctx.storage.sql.exec(
          'UPDATE room_players SET ready = ? WHERE user_id = ?',
          msg.ready ? 1 : 0,
          userId
        );
        this.broadcastLobbyUpdate();
        return;
      }

      case 'lobby_set_nonveg': {
        this.ctx.storage.sql.exec(
          'UPDATE room_players SET nonveg_ok = ? WHERE user_id = ?',
          msg.nonvegOk ? 1 : 0,
          userId
        );
        // Send updated private selfNonvegOk only to this user's sockets
        for (const userWs of this.ctx.getWebSockets(userId)) {
          const syncMsg = this.buildSyncForSocket(userWs);
          if (syncMsg) this.sendWs(userWs, syncMsg);
        }
        // Broadcast only aggregate effectiveNonvegActive in lobby_update
        this.broadcastLobbyUpdate();
        return;
      }

      case 'lobby_select_game': {
        const hostUserId = this.getKv<string | null>('hostUserId', null);
        if (hostUserId && hostUserId !== userId) {
          this.sendWs(ws, {
            type: 'error',
            code: 'NOT_HOST',
            message: 'Only the host can select the game',
          });
          return;
        }
        this.setKv('selectedGame', msg.game);
        if (msg.settings !== undefined) {
          this.setKv('lobbySettingsJson', msg.settings);
        }
        this.setKv('winnerStaysQueueJson', null);
        this.broadcastLobbyUpdate();
        return;
      }

      case 'physical_score_update': {
        const prev = this.getKv<PhysicalModeState>('physicalModeJson', {
          active: false,
          scores: {},
          houseRules: '',
        });
        const nextScores = msg.reset ? {} : { ...prev.scores };
        if (msg.deltas) {
          for (const [uid, delta] of Object.entries(msg.deltas)) {
            if (typeof delta === 'number' && Number.isFinite(delta)) {
              nextScores[uid] = (nextScores[uid] ?? 0) + delta;
            }
          }
        }
        const next: PhysicalModeState = {
          active: msg.active ?? prev.active,
          scores: nextScores,
          houseRules:
            msg.houseRules !== undefined ? msg.houseRules.slice(0, 4000) : prev.houseRules,
        };
        this.setKv('physicalModeJson', next);
        this.broadcastLobbyUpdate();
        return;
      }

      case 'lobby_start_match': {
        const hostUserId = this.getKv<string | null>('hostUserId', null);
        if (hostUserId && hostUserId !== userId) {
          this.sendWs(ws, {
            type: 'error',
            code: 'NOT_HOST',
            message: 'Only the host can start the match',
          });
          return;
        }

        const existingMatch = this.getActiveMatchRow();
        if (
          existingMatch &&
          (existingMatch.status === 'active' || existingMatch.status === 'live_active')
        ) {
          this.sendWs(ws, {
            type: 'error',
            code: 'MATCH_IN_PROGRESS',
            message: 'A match is already active',
          });
          return;
        }

        const gameSlug =
          msg.game ?? this.getKv<string | null>('selectedGame', null);
        if (!gameSlug) {
          this.sendWs(ws, {
            type: 'error',
            code: 'NO_GAME_SELECTED',
            message: 'Select a game before starting',
          });
          return;
        }

        const resolved = await this.resolveGameBySlug(gameSlug);
        if (!resolved) {
          this.sendWs(ws, {
            type: 'error',
            code: 'GAME_NOT_AVAILABLE',
            message: `Game "${gameSlug}" is not registered on the server`,
          });
          return;
        }

        const connectedPlayers = this.getActiveLobbyPlayers()
          .filter((p) => p.connected === 1)
          .map((p) => p.user_id);

        if (connectedPlayers.length < resolved.metadata.minPlayers) {
          this.sendWs(ws, {
            type: 'error',
            code: 'NOT_ENOUGH_PLAYERS',
            message: `${resolved.metadata.name} requires at least ${resolved.metadata.minPlayers} players`,
          });
          return;
        }

        let matchPlayers = connectedPlayers.slice();
        if (matchPlayers.length > resolved.metadata.maxPlayers) {
          if (resolved.metadata.adaptationMode === 'winner-stays') {
            const seatCap =
              resolved.metadata.winnerStaysCap ?? resolved.metadata.maxPlayers;
            let queue = this.getKv<WinnerStaysState | null>(
              'winnerStaysQueueJson',
              null
            );
            if (!queue || queue.seatCount !== seatCap) {
              queue = createWinnerStaysQueue(connectedPlayers, seatCap);
              this.setKv('winnerStaysQueueJson', queue);
            }
            matchPlayers = queue.activePlayers.slice();
          } else {
            matchPlayers = matchPlayers.slice(0, resolved.metadata.maxPlayers);
          }
        }

        const rawSettings: Record<string, unknown> = {
          ...this.getKv<Record<string, unknown>>('lobbySettingsJson', {}),
          ...(msg.settings ?? {}),
        };

        if (gameSlug.startsWith('custom:')) {
          const customId = gameSlug.slice('custom:'.length);
          const row = await this.env.DB.prepare(
            'SELECT * FROM custom_games WHERE id = ?'
          )
            .bind(customId)
            .first<{
              id: string;
              name: string;
              rules_text: string;
              settings_json: string;
            }>();
          if (row) {
            const parsedCustom = JSON.parse(row.settings_json) as CustomGameRuntimeSettings;
            Object.assign(rawSettings, parsedCustom, {
              gameId: row.id,
              name: row.name,
              rulesText: row.rules_text,
            });
          }
        }

        if (QUESTION_CARD_GAME_SLUGS.has(gameSlug)) {
          const prefetched = await this.prefetchQuestionCards(
            gameSlug,
            matchPlayers
          );
          rawSettings.questionBank = prefetched.questionBank;
          rawSettings.seenByUser = prefetched.seenByUser;
          rawSettings.questionPlayers = prefetched.questionPlayers;
          rawSettings.effectiveNonvegActive =
            prefetched.questionPlayers.length > 0 &&
            prefetched.questionPlayers.every((p) => p.nonvegOk);
        }

        const rng = createCryptoRng();
        const initialState = resolved.game.setup(matchPlayers, rawSettings, rng);
        const matchId = crypto.randomUUID();
        const now = Date.now();
        const isLive =
          resolved.metadata.engine === 'live' || LIVE_PHYSICS_SLUGS.has(gameSlug);

        const turnDuration =
          !isLive && typeof resolved.game.onTimeout === 'function'
            ? this.getTurnDurationMs(rawSettings)
            : null;
        const turnDeadline = turnDuration !== null ? now + turnDuration : null;

        this.ctx.storage.sql.exec(
          `INSERT INTO match_state (
            match_id, game, settings_json, state_json, seq, turn_deadline, status, updated_at
          ) VALUES (?, ?, ?, ?, 0, ?, ?, ?)`,
          matchId,
          gameSlug,
          JSON.stringify(rawSettings),
          JSON.stringify(initialState),
          turnDeadline,
          isLive ? 'live_active' : 'active',
          now
        );
        this.setKv('activeMatchId', matchId);
        this.setKv('selectedGame', gameSlug);
        this.setKv('pendingUndoJson', null);
        this.setKv('pendingSkipJson', null);

        // If setup() itself drew a question card, persist D1 card_seen/reserve immediately
        if (QUESTION_CARD_GAME_SLUGS.has(gameSlug)) {
          const initialDrawn = this.extractDrawnCards(
            null,
            initialState,
            rawSettings
          );
          await this.persistDrawnCardsToD1(
            gameSlug,
            matchId,
            matchPlayers,
            userId,
            initialDrawn
          );
        }

        if (isLive) {
          this.liveMatchId = matchId;
          this.liveGameSlug = gameSlug;
          this.liveGameImpl = resolved.game;
          this.liveState = initialState;
          this.liveSeq = 0;
          this.livePlayers = matchPlayers;
          this.liveSettings = rawSettings;
          this.liveRingBuffer = [];
          this.liveLastInputAt.clear();
          this.startLiveLoop();
        }

        await this.broadcastMatchState(
          matchId,
          gameSlug,
          resolved.game,
          initialState,
          0,
          turnDeadline
        );
        this.broadcastLobbyUpdate();
        await this.scheduleNextAlarm();
        return;
      }

      case 'live_input': {
        if (!this.liveGameImpl || !this.liveState || !this.liveMatchId) {
          return;
        }
        const pauseState = this.getKv<MatchPauseState | null>('matchPauseJson', null);
        if (pauseState && pauseState.matchId === this.liveMatchId) {
          return;
        }
        const now = Date.now();
        const lastAt = this.liveLastInputAt.get(userId) ?? 0;
        if (now - lastAt < 33) {
          // Bound input rate (~30 Hz max per client)
          return;
        }
        this.liveLastInputAt.set(userId, now);

        const movePayload = { type: 'input', frame: msg.frame };
        const err = this.liveGameImpl.validate(
          this.liveState,
          userId,
          movePayload
        );
        if (err === null) {
          this.liveState = this.liveGameImpl.apply(
            this.liveState,
            userId,
            movePayload,
            createCryptoRng()
          );
          this.pushLiveRingFrame({
            ts: now,
            seq: this.liveSeq,
            playerId: userId,
            input: msg.frame,
          });
        }
        return;
      }

      case 'move': {
        const activeMatch = this.getActiveMatchRow();
        if (
          activeMatch &&
          activeMatch.status === 'live_active' &&
          this.liveGameImpl &&
          this.liveState &&
          typeof msg.move === 'object' &&
          msg.move !== null &&
          (msg.move as { type?: unknown }).type === 'forfeit'
        ) {
          const liveErr = this.liveGameImpl.validate(
            this.liveState,
            userId,
            msg.move
          );
          if (liveErr !== null) {
            this.sendWs(ws, {
              type: 'move_rejected',
              moveId: msg.moveId,
              reason: liveErr,
              seq: this.liveSeq,
            });
            return;
          }
          const now = Date.now();
          this.liveState = this.liveGameImpl.apply(
            this.liveState,
            userId,
            msg.move,
            createCryptoRng()
          );
          this.liveSeq += 1;
          this.ctx.storage.sql.exec(
            'UPDATE match_state SET state_json = ?, seq = ?, updated_at = ? WHERE match_id = ?',
            JSON.stringify(this.liveState),
            this.liveSeq,
            now,
            activeMatch.match_id
          );
          await this.broadcastMatchState(
            activeMatch.match_id,
            activeMatch.game,
            this.liveGameImpl,
            this.liveState,
            this.liveSeq,
            null
          );
          const liveRes = this.liveGameImpl.result(this.liveState);
          if (liveRes !== null) {
            await this.finalizeMatch(
              activeMatch.match_id,
              activeMatch.game,
              this.liveSettings,
              this.livePlayers,
              liveRes
            );
          }
          return;
        }
        if (!activeMatch || activeMatch.status !== 'active') {
          this.sendWs(ws, {
            type: 'move_rejected',
            moveId: msg.moveId,
            reason: 'NO_ACTIVE_MATCH',
          });
          return;
        }

        const pauseState = this.getKv<MatchPauseState | null>('matchPauseJson', null);
        if (pauseState && pauseState.matchId === activeMatch.match_id) {
          this.sendWs(ws, {
            type: 'move_rejected',
            moveId: msg.moveId,
            reason: 'MATCH_PAUSED',
            seq: activeMatch.seq,
          });
          return;
        }

        // Idempotency check via match_moves
        const dupRows = this.ctx.storage.sql
          .exec<{ seq: number }>(
            'SELECT seq FROM match_moves WHERE match_id = ? AND move_id = ?',
            activeMatch.match_id,
            msg.moveId
          )
          .toArray();
        if (dupRows.length > 0) {
          // Re-ack duplicate moveId with current view
          const resolvedDup = await this.resolveGameBySlug(activeMatch.game);
          if (resolvedDup) {
            const state = JSON.parse(activeMatch.state_json) as unknown;
            this.sendWs(ws, {
              type: 'state_update',
              matchId: activeMatch.match_id,
              game: activeMatch.game,
              view: resolvedDup.game.view(state, userId),
              seq: activeMatch.seq,
              turnDeadline: activeMatch.turn_deadline,
              serverNow: Date.now(),
            });
          }
          return;
        }

        if (msg.seq !== activeMatch.seq + 1) {
          this.sendWs(ws, {
            type: 'move_rejected',
            moveId: msg.moveId,
            reason: 'SEQ_MISMATCH',
            seq: activeMatch.seq,
          });
          return;
        }

        const resolved = await this.resolveGameBySlug(activeMatch.game);
        if (!resolved) {
          this.sendWs(ws, {
            type: 'move_rejected',
            moveId: msg.moveId,
            reason: 'GAME_NOT_FOUND',
          });
          return;
        }

        const currentState = JSON.parse(activeMatch.state_json) as unknown;
        const settings = JSON.parse(activeMatch.settings_json) as Record<
          string,
          unknown
        >;
        const validationError = resolved.game.validate(
          currentState,
          userId,
          msg.move
        );
        if (validationError !== null) {
          this.sendWs(ws, {
            type: 'move_rejected',
            moveId: msg.moveId,
            reason: validationError,
            seq: activeMatch.seq,
          });
          return;
        }

        const rng = createCryptoRng();
        const nextState = resolved.game.apply(currentState, userId, msg.move, rng);
        const nextSeq = activeMatch.seq + 1;
        const now = Date.now();
        const result = resolved.game.result(nextState);
        const turnDuration =
          result === null && typeof resolved.game.onTimeout === 'function'
            ? this.getTurnDurationMs(settings)
            : null;
        const nextDeadline = turnDuration !== null ? now + turnDuration : null;

        // Persist match_state + match_moves BEFORE broadcasting view
        this.ctx.storage.sql.exec(
          `INSERT INTO match_moves (match_id, seq, move_id, player_id, move_json, prev_state_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          activeMatch.match_id,
          nextSeq,
          msg.moveId,
          userId,
          JSON.stringify(msg.move),
          activeMatch.state_json,
          now
        );
        this.ctx.storage.sql.exec(
          'UPDATE match_state SET state_json = ?, seq = ?, turn_deadline = ?, updated_at = ? WHERE match_id = ?',
          JSON.stringify(nextState),
          nextSeq,
          nextDeadline,
          now,
          activeMatch.match_id
        );

        // Post-apply D1 card_seen / card_history / kind-aware reserve release
        const matchPlayers = Array.isArray(
          (nextState as { players?: unknown }).players
        )
          ? ((nextState as { players: string[] }).players)
          : this.getActiveLobbyPlayers().map((p) => p.user_id);

        if (QUESTION_CARD_GAME_SLUGS.has(activeMatch.game)) {
          const drawn = this.extractDrawnCards(currentState, nextState, settings);
          await this.persistDrawnCardsToD1(
            activeMatch.game,
            activeMatch.match_id,
            matchPlayers,
            userId,
            drawn
          );
        }

        await this.broadcastMatchState(
          activeMatch.match_id,
          activeMatch.game,
          resolved.game,
          nextState,
          nextSeq,
          nextDeadline
        );

        if (result !== null) {
          await this.finalizeMatch(
            activeMatch.match_id,
            activeMatch.game,
            settings,
            matchPlayers,
            result
          );
        } else {
          await this.scheduleNextAlarm();
        }
        return;
      }

      case 'propose_undo': {
        const activeMatch = this.getActiveMatchRow();
        if (!activeMatch || activeMatch.status !== 'active' || activeMatch.seq < 1) {
          this.sendWs(ws, {
            type: 'error',
            code: 'UNDO_UNAVAILABLE',
            message: 'Nothing to undo in current match',
          });
          return;
        }
        const settings = JSON.parse(activeMatch.settings_json) as Record<
          string,
          unknown
        >;
        const undoAllowed =
          activeMatch.game.startsWith('custom:') || settings.allowUndo === true;
        if (!undoAllowed) {
          this.sendWs(ws, {
            type: 'error',
            code: 'UNDO_NOT_ALLOWED',
            message: 'Undo by vote is only enabled for custom or manual games',
          });
          return;
        }

        const stateObj = JSON.parse(activeMatch.state_json) as { players?: string[] };
        const eligibleVoterIds = Array.isArray(stateObj.players)
          ? stateObj.players
          : this.getActiveLobbyPlayers()
              .filter((p) => p.connected === 1)
              .map((p) => p.user_id);

        const votes: Record<string, boolean> = { [userId]: true };
        const needed = Math.floor(eligibleVoterIds.length / 2) + 1;
        const status: 'pending' | 'accepted' | 'declined' =
          1 >= needed ? 'accepted' : 'pending';

        const proposal: PendingUndoState = {
          proposalId: crypto.randomUUID(),
          proposedBy: userId,
          targetSeq: activeMatch.seq - 1,
          eligibleVoterIds,
          votes,
          status,
        };

        if (status === 'accepted') {
          await this.applyAcceptedUndo(activeMatch, proposal);
        } else {
          this.setKv('pendingUndoJson', proposal);
          this.broadcastMessage({
            type: 'undo_proposed',
            proposalId: proposal.proposalId,
            proposedBy: proposal.proposedBy,
            targetSeq: proposal.targetSeq,
            votes: proposal.votes,
            status: 'pending',
          });
        }
        return;
      }

      case 'vote_undo': {
        const proposal = this.getKv<PendingUndoState | null>('pendingUndoJson', null);
        const activeMatch = this.getActiveMatchRow();
        if (!proposal || proposal.status !== 'pending' || !activeMatch) return;
        if (!proposal.eligibleVoterIds.includes(userId)) return;

        proposal.votes[userId] = msg.accept;
        const total = proposal.eligibleVoterIds.length;
        const needed = Math.floor(total / 2) + 1;
        const accepts = proposal.eligibleVoterIds.filter(
          (id) => proposal.votes[id] === true
        ).length;
        const declines = proposal.eligibleVoterIds.filter(
          (id) => proposal.votes[id] === false
        ).length;
        const remaining = total - accepts - declines;

        if (accepts >= needed) {
          proposal.status = 'accepted';
          this.setKv('pendingUndoJson', null);
          await this.applyAcceptedUndo(activeMatch, proposal);
        } else if (accepts + remaining < needed) {
          proposal.status = 'declined';
          this.setKv('pendingUndoJson', null);
          this.broadcastMessage({
            type: 'undo_proposed',
            proposalId: proposal.proposalId,
            proposedBy: proposal.proposedBy,
            targetSeq: proposal.targetSeq,
            votes: proposal.votes,
            status: 'declined',
          });
        } else {
          this.setKv('pendingUndoJson', proposal);
          this.broadcastMessage({
            type: 'undo_proposed',
            proposalId: proposal.proposalId,
            proposedBy: proposal.proposedBy,
            targetSeq: proposal.targetSeq,
            votes: proposal.votes,
            status: 'pending',
          });
        }
        return;
      }

      case 'propose_skip': {
        const activeMatch = this.getActiveMatchRow();
        if (!activeMatch || activeMatch.status !== 'active') return;

        const stateObj = JSON.parse(activeMatch.state_json) as { players?: string[] };
        const players = Array.isArray(stateObj.players)
          ? stateObj.players
          : this.getActiveLobbyPlayers()
              .filter((p) => p.connected === 1)
              .map((p) => p.user_id);

        const skipVote = createSkipVote(userId, players);
        if (skipVote.status === 'accepted') {
          await this.applyAcceptedSkip(activeMatch, skipVote);
        } else {
          this.setKv('pendingSkipJson', { skipVote } satisfies PendingSkipState);
          this.broadcastMessage({
            type: 'skip_proposed',
            requesterId: skipVote.requesterId,
            votes: skipVote.votes,
            status: skipVote.status,
          });
        }
        return;
      }

      case 'vote_skip': {
        const pending = this.getKv<PendingSkipState | null>('pendingSkipJson', null);
        const activeMatch = this.getActiveMatchRow();
        if (!pending || !activeMatch || pending.skipVote.status !== 'pending') {
          return;
        }
        const nextSkip = castSkipVote(pending.skipVote, userId, msg.accept);
        if (nextSkip.status === 'accepted') {
          this.setKv('pendingSkipJson', null);
          await this.applyAcceptedSkip(activeMatch, nextSkip);
        } else if (nextSkip.status === 'declined') {
          this.setKv('pendingSkipJson', null);
          this.broadcastMessage({
            type: 'skip_proposed',
            requesterId: nextSkip.requesterId,
            votes: nextSkip.votes,
            status: 'declined',
          });
        } else {
          this.setKv('pendingSkipJson', { skipVote: nextSkip });
          this.broadcastMessage({
            type: 'skip_proposed',
            requesterId: nextSkip.requesterId,
            votes: nextSkip.votes,
            status: 'pending',
          });
        }
        return;
      }

      case 'match_pause': {
        const activeMatch = this.getActiveMatchRow();
        if (!activeMatch || (activeMatch.status !== 'active' && activeMatch.status !== 'live_active')) {
          return;
        }
        const now = Date.now();
        const existingPause = this.getKv<MatchPauseState | null>('matchPauseJson', null);

        if (msg.paused) {
          if (existingPause && existingPause.matchId === activeMatch.match_id) {
            return;
          }
          const remainingMs =
            activeMatch.turn_deadline !== null
              ? Math.max(1_000, activeMatch.turn_deadline - now)
              : null;
          this.setKv('matchPauseJson', {
            matchId: activeMatch.match_id,
            pausedBy: userId,
            pausedAt: now,
            remainingMs,
          } satisfies MatchPauseState);

          if (this.liveTimer) {
            clearTimeout(this.liveTimer);
            this.liveTimer = null;
          }
          this.ctx.storage.sql.exec(
            'UPDATE match_state SET turn_deadline = NULL, updated_at = ? WHERE match_id = ?',
            now,
            activeMatch.match_id
          );
          this.broadcastMessage({
            type: 'match_paused',
            matchId: activeMatch.match_id,
            pausedBy: userId,
            paused: true,
            turnDeadline: null,
            serverNow: now,
          });
          await this.scheduleNextAlarm();
          return;
        }

        if (!existingPause || existingPause.matchId !== activeMatch.match_id) {
          return;
        }
        const restoredDeadline =
          activeMatch.status === 'active' && existingPause.remainingMs !== null
            ? now + existingPause.remainingMs
            : null;
        this.setKv('matchPauseJson', null);
        this.ctx.storage.sql.exec(
          'UPDATE match_state SET turn_deadline = ?, updated_at = ? WHERE match_id = ?',
          restoredDeadline,
          now,
          activeMatch.match_id
        );
        if (activeMatch.status === 'live_active' && this.liveGameImpl && this.liveState && !this.liveTimer) {
          this.startLiveLoop();
        }
        this.broadcastMessage({
          type: 'match_paused',
          matchId: activeMatch.match_id,
          pausedBy: null,
          paused: false,
          turnDeadline: restoredDeadline,
          serverNow: now,
        });
        await this.scheduleNextAlarm();
        return;
      }

      case 'match_abort': {
        const activeMatch = this.getActiveMatchRow();
        if (!activeMatch || (activeMatch.status !== 'active' && activeMatch.status !== 'live_active')) {
          return;
        }
        const resolved = await this.resolveGameBySlug(activeMatch.game);
        const settings = JSON.parse(activeMatch.settings_json) as Record<string, unknown>;
        const stateObj =
          activeMatch.status === 'live_active' && this.liveState
            ? this.liveState
            : (JSON.parse(activeMatch.state_json) as unknown);
        const players = Array.isArray((stateObj as { players?: unknown })?.players)
          ? ((stateObj as { players: string[] }).players)
          : this.getActiveLobbyPlayers().map((p) => p.user_id);

        if (resolved && resolved.game.validate(stateObj, userId, { type: 'forfeit' }) === null) {
          const nextState = resolved.game.apply(stateObj, userId, { type: 'forfeit' }, createCryptoRng());
          const nextSeq =
            activeMatch.status === 'live_active' ? this.liveSeq + 1 : activeMatch.seq + 1;
          this.ctx.storage.sql.exec(
            'UPDATE match_state SET state_json = ?, seq = ?, turn_deadline = NULL, updated_at = ? WHERE match_id = ?',
            JSON.stringify(nextState),
            nextSeq,
            Date.now(),
            activeMatch.match_id
          );
          if (activeMatch.status === 'live_active') {
            this.liveState = nextState;
            this.liveSeq = nextSeq;
          }
          await this.broadcastMatchState(
            activeMatch.match_id,
            activeMatch.game,
            resolved.game,
            nextState,
            nextSeq,
            null
          );
          const finalRes = resolved.game.result(nextState) ?? {
            winnerIds: players.filter((p) => p !== userId),
            scores: Object.fromEntries(players.map((p) => [p, p === userId ? 0 : 1])),
          };
          await this.finalizeMatch(activeMatch.match_id, activeMatch.game, settings, players, finalRes);
          return;
        }

        const abortScores = Object.fromEntries(players.map((p) => [p, 0]));
        await this.finalizeMatch(activeMatch.match_id, activeMatch.game, settings, players, {
          winnerIds: [],
          scores: abortScores,
          nonCompetitive: true,
        });
        return;
      }
    }
  }

  private async applyAcceptedUndo(
    activeMatch: MatchStateRow,
    proposal: PendingUndoState
  ): Promise<void> {
    const moveRows = this.ctx.storage.sql
      .exec<MatchMoveRow>(
        'SELECT * FROM match_moves WHERE match_id = ? AND seq = ?',
        activeMatch.match_id,
        activeMatch.seq
      )
      .toArray();
    const moveRow = moveRows[0];
    if (!moveRow || !moveRow.prev_state_json) return;

    const restoredSeq = activeMatch.seq - 1;
    const now = Date.now();
    this.ctx.storage.sql.exec(
      'DELETE FROM match_moves WHERE match_id = ? AND seq = ?',
      activeMatch.match_id,
      activeMatch.seq
    );
    this.ctx.storage.sql.exec(
      'UPDATE match_state SET state_json = ?, seq = ?, updated_at = ? WHERE match_id = ?',
      moveRow.prev_state_json,
      restoredSeq,
      now,
      activeMatch.match_id
    );

    this.broadcastMessage({
      type: 'undo_proposed',
      proposalId: proposal.proposalId,
      proposedBy: proposal.proposedBy,
      targetSeq: restoredSeq,
      votes: proposal.votes,
      status: 'accepted',
    });

    const resolved = await this.resolveGameBySlug(activeMatch.game);
    if (resolved) {
      const restoredState = JSON.parse(moveRow.prev_state_json) as unknown;
      await this.broadcastMatchState(
        activeMatch.match_id,
        activeMatch.game,
        resolved.game,
        restoredState,
        restoredSeq,
        activeMatch.turn_deadline
      );
    }
  }

  private async applyAcceptedSkip(
    activeMatch: MatchStateRow,
    skipVote: SkipVoteState
  ): Promise<void> {
    const resolved = await this.resolveGameBySlug(activeMatch.game);
    if (!resolved) return;

    const currentState = JSON.parse(activeMatch.state_json) as Record<string, unknown>;
    const settings = JSON.parse(activeMatch.settings_json) as Record<string, unknown>;
    const rng = createCryptoRng();

    let nextState: Record<string, unknown> | null = null;
    const skipMove = { type: 'skip_accepted', requesterId: skipVote.requesterId };
    if (resolved.game.validate(currentState, skipVote.requesterId, skipMove) === null) {
      nextState = resolved.game.apply(
        currentState,
        skipVote.requesterId,
        skipMove,
        rng
      ) as Record<string, unknown>;
    } else if (
      Array.isArray(settings.questionBank) &&
      typeof currentState.currentCard === 'object' &&
      currentState.currentCard !== null
    ) {
      const prevCard = currentState.currentCard as QuestionCard;
      const bank = settings.questionBank as QuestionCard[];
      const matchPlayers = Array.isArray(currentState.players)
        ? (currentState.players as string[])
        : [];
      const seenByUser = (settings.seenByUser ?? {}) as Record<string, string[]>;
      const seenSet = collectSeenCardIds(
        activeMatch.game,
        skipVote.requesterId,
        matchPlayers,
        seenByUser
      );
      if (Array.isArray(currentState.seenCardIds)) {
        for (const id of currentState.seenCardIds as string[]) seenSet.add(id);
      }
      seenSet.add(prevCard.id);

      const qPlayers = (settings.questionPlayers ??
        matchPlayers.map((id) => ({ id, nonvegOk: false }))) as QuestionPlayer[];

      const drawRes = drawQuestionCard(
        bank,
        {
          game: prevCard.game,
          level: (settings.level as CardLevel) ?? prevCard.level,
          mode: (settings.mode as CardMode) ?? prevCard.mode,
          kind: prevCard.kind,
        },
        qPlayers,
        seenSet,
        rng
      );

      if (drawRes.card) {
        const seenCardIds = Array.isArray(currentState.seenCardIds)
          ? [...(currentState.seenCardIds as string[]), drawRes.card.id]
          : [drawRes.card.id];
        nextState = {
          ...currentState,
          currentCard: drawRes.card,
          seenCardIds,
          lowCardWarning: drawRes.lowCardWarning,
          skipVote: null,
        };
      }
    }

    this.broadcastMessage({
      type: 'skip_proposed',
      requesterId: skipVote.requesterId,
      votes: skipVote.votes,
      status: 'accepted',
    });

    if (nextState) {
      const nextSeq = activeMatch.seq + 1;
      const now = Date.now();
      this.ctx.storage.sql.exec(
        `INSERT INTO match_moves (match_id, seq, move_id, player_id, move_json, prev_state_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        activeMatch.match_id,
        nextSeq,
        `skip-${crypto.randomUUID()}`,
        skipVote.requesterId,
        JSON.stringify({ type: 'skip_accepted' }),
        activeMatch.state_json,
        now
      );
      this.ctx.storage.sql.exec(
        'UPDATE match_state SET state_json = ?, seq = ?, updated_at = ? WHERE match_id = ?',
        JSON.stringify(nextState),
        nextSeq,
        now,
        activeMatch.match_id
      );

      const matchPlayers = Array.isArray(nextState.players)
        ? (nextState.players as string[])
        : [];
      const drawn = this.extractDrawnCards(currentState, nextState, settings);
      await this.persistDrawnCardsToD1(
        activeMatch.game,
        activeMatch.match_id,
        matchPlayers,
        skipVote.requesterId,
        drawn
      );

      await this.broadcastMatchState(
        activeMatch.match_id,
        activeMatch.game,
        resolved.game,
        nextState,
        nextSeq,
        activeMatch.turn_deadline
      );
    }
  }

  override async webSocketClose(ws: WebSocket): Promise<void> {
    if (this.ctx.getWebSockets().length === 0 && this.liveTimer) {
      clearTimeout(this.liveTimer);
      this.liveTimer = null;
    }
    const att = this.getAttachment(ws);
    if (!att) return;

    const playerRow = this.getPlayerRow(att.userId);
    if (!playerRow) return;

    // Check if another active/current socket for this user remains open
    const remainingForUser = this.ctx
      .getWebSockets(att.userId)
      .filter((other) => {
        if (other === ws) return false;
        const otherAtt = this.getAttachment(other);
        return (
          otherAtt !== null && otherAtt.deviceSeq >= playerRow.active_device_seq
        );
      });

    if (remainingForUser.length > 0) {
      return;
    }

    const now = Date.now();
    this.ctx.storage.sql.exec(
      'UPDATE room_players SET connected = 0, disconnected_at = ? WHERE user_id = ?',
      now,
      att.userId
    );

    this.ensureHostAssigned();
    this.broadcastLobbyUpdate();
    await this.scheduleNextAlarm();
  }

  override async webSocketError(ws: WebSocket): Promise<void> {
    await this.webSocketClose(ws);
  }

  override async alarm(): Promise<void> {
    const now = Date.now();

    // 1. Process ALL expired 2-minute disconnect holds
    const expiredPlayers = this.ctx.storage.sql
      .exec<RoomPlayerRow>(
        'SELECT * FROM room_players WHERE connected = 0 AND disconnected_at IS NOT NULL AND disconnected_at + ? <= ?',
        DISCONNECT_HOLD_MS,
        now
      )
      .toArray();

    if (expiredPlayers.length > 0) {
      for (const p of expiredPlayers) {
        this.ctx.storage.sql.exec(
          'DELETE FROM room_players WHERE user_id = ?',
          p.user_id
        );
      }
      this.ensureHostAssigned();
      this.broadcastLobbyUpdate();
    }

    // 2. Process expired turn deadline if an active match is running
    const activeMatch = this.getActiveMatchRow();
    if (
      activeMatch &&
      activeMatch.status === 'active' &&
      activeMatch.turn_deadline !== null &&
      activeMatch.turn_deadline <= now
    ) {
      const resolved = await this.resolveGameBySlug(activeMatch.game);
      const settings = JSON.parse(activeMatch.settings_json) as Record<
        string,
        unknown
      >;
      if (resolved && typeof resolved.game.onTimeout === 'function') {
        const currentState = JSON.parse(activeMatch.state_json) as unknown;
        const rng = createCryptoRng();
        const nextState = resolved.game.onTimeout(currentState, rng);
        const nextSeq = activeMatch.seq + 1;
        const result = resolved.game.result(nextState);
        const turnDuration =
          result === null ? this.getTurnDurationMs(settings) : null;
        const nextDeadline = turnDuration !== null ? now + turnDuration : null;

        this.ctx.storage.sql.exec(
          `INSERT INTO match_moves (match_id, seq, move_id, player_id, move_json, prev_state_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          activeMatch.match_id,
          nextSeq,
          `timeout-${nextSeq}-${now}`,
          '__server__',
          JSON.stringify({ type: '__timeout__' }),
          activeMatch.state_json,
          now
        );
        this.ctx.storage.sql.exec(
          'UPDATE match_state SET state_json = ?, seq = ?, turn_deadline = ?, updated_at = ? WHERE match_id = ?',
          JSON.stringify(nextState),
          nextSeq,
          nextDeadline,
          now,
          activeMatch.match_id
        );

        await this.broadcastMatchState(
          activeMatch.match_id,
          activeMatch.game,
          resolved.game,
          nextState,
          nextSeq,
          nextDeadline
        );

        const matchPlayers = Array.isArray(
          (nextState as { players?: unknown }).players
        )
          ? (nextState as { players: string[] }).players
          : this.getActiveLobbyPlayers().map((p) => p.user_id);

        if (QUESTION_CARD_GAME_SLUGS.has(activeMatch.game)) {
          const drawn = this.extractDrawnCards(currentState, nextState, settings);
          await this.persistDrawnCardsToD1(
            activeMatch.game,
            activeMatch.match_id,
            matchPlayers,
            '__server__',
            drawn
          );
        }

        if (result !== null) {
          await this.finalizeMatch(
            activeMatch.match_id,
            activeMatch.game,
            settings,
            matchPlayers,
            result
          );
        }
      } else {
        this.ctx.storage.sql.exec(
          'UPDATE match_state SET turn_deadline = NULL, updated_at = ? WHERE match_id = ?',
          now,
          activeMatch.match_id
        );
      }
    }

    // 3. Clear expired phaseDeadline if set
    const phaseDeadline = this.getKv<number | null>('phaseDeadline', null);
    if (typeof phaseDeadline === 'number' && phaseDeadline <= now) {
      this.setKv('phaseDeadline', null);
    }

    // 4. Schedule next earliest pending deadline
    await this.scheduleNextAlarm();
  }
}
