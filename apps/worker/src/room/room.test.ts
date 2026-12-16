import {
  SELF,
  env,
  evictDurableObject,
  runDurableObjectAlarm,
  runInDurableObject,
} from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  SERVER_PROTOCOL_VERSION,
  drawQuestionCard,
  type Game,
  type LobbyPublicState,
  type QuestionCard,
  type QuestionPlayer,
} from '@ngl/engines';
import { registerRoomGame } from './gameRegistry';
import type { RoomDO } from './RoomDO';

interface MsgBox {
  ws: WebSocket;
  messages: unknown[];
  waitFor<T = Record<string, unknown>>(
    predicate: (m: Record<string, unknown>) => boolean,
    timeoutMs?: number
  ): Promise<T>;
  waitForRaw(expected: string, timeoutMs?: number): Promise<string>;
}

function attachBox(ws: WebSocket): MsgBox {
  const messages: unknown[] = [];
  const waiters: Array<() => void> = [];

  ws.addEventListener('message', (ev) => {
    const raw = typeof ev.data === 'string' ? ev.data : '';
    try {
      messages.push(JSON.parse(raw));
    } catch {
      messages.push(raw);
    }
    for (const w of waiters.splice(0)) w();
  });
  ws.accept();

  const waitFor = <T = Record<string, unknown>>(
    predicate: (m: Record<string, unknown>) => boolean,
    timeoutMs = 2000
  ): Promise<T> => {
    const existingIdx = messages.findIndex(
      (m) => typeof m === 'object' && m !== null && predicate(m as Record<string, unknown>)
    );
    if (existingIdx !== -1) {
      const [found] = messages.splice(existingIdx, 1);
      return Promise.resolve(found as T);
    }

    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Timed out waiting for WS message. Buffered: ${JSON.stringify(messages)}`));
      }, timeoutMs);

      const check = () => {
        const idx = messages.findIndex(
          (m) => typeof m === 'object' && m !== null && predicate(m as Record<string, unknown>)
        );
        if (idx !== -1) {
          clearTimeout(timer);
          const [found] = messages.splice(idx, 1);
          resolve(found as T);
          return;
        }
        waiters.push(check);
      };
      waiters.push(check);
    });
  };

  const waitForRaw = (expected: string, timeoutMs = 2000): Promise<string> => {
    const existingIdx = messages.findIndex((m) => m === expected);
    if (existingIdx !== -1) {
      const [found] = messages.splice(existingIdx, 1);
      return Promise.resolve(found as string);
    }
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Timed out waiting for raw "${expected}"`));
      }, timeoutMs);
      const check = () => {
        const idx = messages.findIndex((m) => m === expected);
        if (idx !== -1) {
          clearTimeout(timer);
          const [found] = messages.splice(idx, 1);
          resolve(found as string);
          return;
        }
        waiters.push(check);
      };
      waiters.push(check);
    });
  };

  return { ws, messages, waitFor, waitForRaw };
}

async function connectWs(cookie: string, deviceName = 'TestPhone'): Promise<MsgBox> {
  const res = await SELF.fetch(
    `https://example.com/ws?deviceName=${encodeURIComponent(deviceName)}`,
    {
      headers: {
        Upgrade: 'websocket',
        Cookie: cookie,
      },
    }
  );
  expect(res.status).toBe(101);
  expect(res.webSocket).toBeDefined();
  return attachBox(res.webSocket!);
}

function cookieFrom(res: Response): string {
  return (res.headers.get('Set-Cookie') ?? '').split(';')[0]!;
}

async function resetRoomAndDb() {
  const stub = env.ROOM.get(env.ROOM.idFromName('main-room'));
  await runInDurableObject(stub, async (_instance: RoomDO, state: DurableObjectState) => {
    for (const ws of state.getWebSockets()) {
      try {
        ws.close(1000, 'test reset');
      } catch {
        // ignore
      }
    }
    state.storage.sql.exec('DELETE FROM room_kv');
    state.storage.sql.exec('DELETE FROM room_players');
    state.storage.sql.exec('DELETE FROM match_state');
    state.storage.sql.exec('DELETE FROM match_moves');
    state.storage.sql.exec('DELETE FROM chat_messages');
    await state.storage.deleteAlarm();
  });

  await env.DB.batch([
    env.DB.prepare('DELETE FROM problem_reports'),
    env.DB.prepare('DELETE FROM custom_games'),
    env.DB.prepare('DELETE FROM card_history'),
    env.DB.prepare('DELETE FROM card_seen'),
    env.DB.prepare('DELETE FROM matches'),
    env.DB.prepare('DELETE FROM sessions'),
    env.DB.prepare('DELETE FROM invites'),
    env.DB.prepare('DELETE FROM users'),
    env.DB.prepare("DELETE FROM cards WHERE author_id IS NOT NULL"),
  ]);
}

async function setupPlayers(count = 2) {
  const users: Array<{ id: string; username: string; cookie: string }> = [];
  const s1 = await SELF.fetch('https://example.com/api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'player1',
      displayName: 'Player One',
      passphrase: 'alpha bravo charlie delta',
    }),
  });
  const c1 = cookieFrom(s1);
  const d1 = (await s1.json()) as { user: { id: string; username: string } };
  users.push({ id: d1.user.id, username: d1.user.username, cookie: c1 });

  for (let i = 2; i <= count; i++) {
    const invRes = await SELF.fetch('https://example.com/api/invites', {
      method: 'POST',
      headers: { Cookie: c1 },
    });
    const { inviteCode } = (await invRes.json()) as { inviteCode: string };
    const reg = await SELF.fetch('https://example.com/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: `player${i}`,
        displayName: `Player ${i}`,
        passphrase: `passphrase-num-${i}`,
        inviteCode,
      }),
    });
    const ci = cookieFrom(reg);
    const di = (await reg.json()) as { user: { id: string; username: string } };
    users.push({ id: di.user.id, username: di.user.username, cookie: ci });
  }
  return users;
}

// Register lightweight test games for RoomDO integration tests
function registerTestGames() {
  const turnGame: Game<
    { players: string[]; turn: number; moves: number; timedOut: boolean; done: boolean; winner?: string },
    { type: 'step' | 'win' },
    Record<string, unknown>
  > = {
    setup: (players) => ({
      players: players.slice(),
      turn: 0,
      moves: 0,
      timedOut: false,
      done: false,
    }),
    validate: (s, player) => {
      if (s.done) return 'Finished';
      if (s.players[s.turn] !== player) return 'Not your turn';
      return null;
    },
    apply: (s, player, move) => ({
      ...s,
      turn: (s.turn + 1) % s.players.length,
      moves: s.moves + 1,
      done: move.type === 'win',
      ...(move.type === 'win' ? { winner: player } : {}),
    }),
    view: (s) => s,
    result: (s) => {
      if (!s.done) return null;
      const scores: Record<string, number> = {};
      for (const p of s.players) scores[p] = p === s.winner ? 10 : 0;
      return { scores, winnerIds: s.winner ? [s.winner] : undefined };
    },
    onTimeout: (s) => ({
      ...s,
      turn: (s.turn + 1) % s.players.length,
      timedOut: true,
    }),
  };

  registerRoomGame('tic-tac-toe', turnGame);

  const promptGame: Game<
    {
      players: string[];
      activeIndex: number;
      currentCard: QuestionCard | null;
      seenCardIds: string[];
      done: boolean;
    },
    { type: 'draw' | 'skip_accepted' | 'finish'; kind?: 'truth' | 'dare' | 'prompt' },
    {
      questionBank?: QuestionCard[];
      seenByUser?: Record<string, string[]>;
      questionPlayers?: QuestionPlayer[];
      level?: 'easy' | 'medium' | 'hard' | 'wild';
      mode?: 'veg' | 'nonveg';
      kind?: 'truth' | 'dare' | 'prompt';
    }
  > = {
    setup: (players, settings, rng) => {
      const bank = settings.questionBank ?? [];
      const qPlayers =
        settings.questionPlayers ?? players.map((id) => ({ id, nonvegOk: false }));
      const seen = new Set<string>(settings.seenByUser?.[players[0]!] ?? []);
      const draw = drawQuestionCard(
        bank,
        {
          game: bank[0]?.game ?? 'truth-or-dare',
          level: settings.level ?? 'easy',
          mode: settings.mode ?? 'veg',
          kind: settings.kind ?? bank[0]?.kind ?? 'truth',
        },
        qPlayers,
        seen,
        rng
      );
      return {
        players: players.slice(),
        activeIndex: 0,
        currentCard: draw.card,
        seenCardIds: draw.card ? [draw.card.id] : [],
        done: false,
      };
    },
    validate: (_s, _p, move) => (move.type === 'finish' ? null : 'Unsupported move'),
    apply: (s) => ({ ...s, done: true }),
    view: (s) => s,
    result: (s) =>
      s.done ? { scores: Object.fromEntries(s.players.map((p) => [p, 1])), nonCompetitive: true } : null,
  };

  registerRoomGame('truth-or-dare', promptGame);
  registerRoomGame('never-have-i-ever', promptGame);

  const liveGame: Game<
    { players: string[]; ticks: number; inputs: number; done: boolean },
    { type: 'input'; frame: unknown },
    Record<string, unknown>
  > = {
    setup: (players) => ({ players: players.slice(), ticks: 0, inputs: 0, done: false }),
    validate: () => null,
    apply: (s) => ({ ...s, inputs: s.inputs + 1 }),
    view: (s) => s,
    result: (s) => (s.done ? { scores: Object.fromEntries(s.players.map((p) => [p, 1])) } : null),
    tick: (s) => ({ ...s, ticks: s.ticks + 1 }),
  };

  registerRoomGame('pong', liveGame);
}

describe('RoomDO WebSocket Hibernation, Devices, Alarms, Question Cards, Ring Buffer & Eviction Recovery', () => {
  beforeEach(async () => {
    registerTestGames();
    await resetRoomAndDb();
  });

  it('enforces version check, ping/pong auto-response, newest-device-active, and private selfNonvegOk', async () => {
    const [p1, p2] = await setupPlayers(2);

    // Connect p1 on Device A with wrong version -> version_mismatch
    const devA = await connectWs(p1!.cookie, 'OldPhone');
    devA.ws.send(
      JSON.stringify({
        type: 'hello',
        clientVersion: '0.0.1-stale',
        deviceId: 'dev-a',
      })
    );
    const mismatch = await devA.waitFor<{ type: string; serverVersion: string }>(
      (m) => m.type === 'version_mismatch'
    );
    expect(mismatch.serverVersion).toBe(SERVER_PROTOCOL_VERSION);

    // Re-hello with matching version -> sync
    devA.ws.send(
      JSON.stringify({
        type: 'hello',
        clientVersion: SERVER_PROTOCOL_VERSION,
        deviceId: 'dev-a',
      })
    );
    const syncA = await devA.waitFor<{ type: string; canAct: boolean; selfNonvegOk: boolean }>(
      (m) => m.type === 'sync'
    );
    expect(syncA.canAct).toBe(true);
    expect(syncA.selfNonvegOk).toBe(false);

    // Auto-response ping -> pong
    devA.ws.send('ping');
    const pong = await devA.waitForRaw('pong');
    expect(pong).toBe('pong');

    // Connect p1 on newer Device B -> Device A receives session_superseded and becomes view-only
    const devB = await connectWs(p1!.cookie, 'NewLaptop');
    const superseded = await devA.waitFor<{
      type: string;
      activeDeviceName: string;
      canAct: boolean;
    }>((m) => m.type === 'session_superseded');
    expect(superseded.activeDeviceName).toBe('NewLaptop');
    expect(superseded.canAct).toBe(false);

    // Actions from superseded Device A are rejected with VIEW_ONLY_DEVICE
    devA.ws.send(JSON.stringify({ type: 'lobby_set_ready', ready: true }));
    const viewOnlyErr = await devA.waitFor<{ type: string; code: string }>(
      (m) => m.type === 'error'
    );
    expect(viewOnlyErr.code).toBe('VIEW_ONLY_DEVICE');

    // Connect p2 and verify private nonveg privacy
    devB.ws.send(
      JSON.stringify({
        type: 'hello',
        clientVersion: SERVER_PROTOCOL_VERSION,
        deviceId: 'dev-b',
      })
    );
    await devB.waitFor((m) => m.type === 'sync');

    const p2Ws = await connectWs(p2!.cookie, 'P2Phone');
    p2Ws.ws.send(
      JSON.stringify({
        type: 'hello',
        clientVersion: SERVER_PROTOCOL_VERSION,
        deviceId: 'dev-p2',
      })
    );
    await p2Ws.waitFor((m) => m.type === 'sync');

    // p1 opts in to nonveg; p2 stays opted out -> effectiveNonvegActive remains false and individual choice is never leaked
    devB.ws.send(JSON.stringify({ type: 'lobby_set_nonveg', nonvegOk: true }));
    const p1SyncAfter = await devB.waitFor<{ type: string; selfNonvegOk: boolean }>(
      (m) => m.type === 'sync'
    );
    expect(p1SyncAfter.selfNonvegOk).toBe(true);

    const p2Lobby = await p2Ws.waitFor<{ type: string; lobby: LobbyPublicState }>(
      (m) => m.type === 'lobby_update'
    );
    expect(p2Lobby.lobby.effectiveNonvegActive).toBe(false);
    for (const lp of p2Lobby.lobby.players) {
      expect(lp).not.toHaveProperty('nonvegOk');
    }

    // p2 also opts in -> effectiveNonvegActive becomes true
    p2Ws.ws.send(JSON.stringify({ type: 'lobby_set_nonveg', nonvegOk: true }));
    const bothOpted = await p2Ws.waitFor<{ type: string; lobby: LobbyPublicState }>(
      (m) =>
        m.type === 'lobby_update' &&
        (m.lobby as LobbyPublicState).effectiveNonvegActive === true
    );
    expect(bothOpted.lobby.effectiveNonvegActive).toBe(true);

    // Chat survival check
    devB.ws.send(JSON.stringify({ type: 'chat', kind: 'text', body: 'Ready to play!' }));
    const chatEvt = await p2Ws.waitFor<{ type: string; message: { body: string } }>(
      (m) => m.type === 'chat_message'
    );
    expect(chatEvt.message.body).toBe('Ready to play!');

    devA.ws.close();
    devB.ws.close();
    p2Ws.ws.close();
  });

  it('handles 2-min disconnect hold, immediate host transfer, reconnect sync, and multiplexed alarms', async () => {
    const [p1, p2] = await setupPlayers(2);
    const ws1 = await connectWs(p1!.cookie, 'HostPhone');
    const ws2 = await connectWs(p2!.cookie, 'P2Phone');

    ws1.ws.send(JSON.stringify({ type: 'hello', clientVersion: SERVER_PROTOCOL_VERSION, deviceId: 'd1' }));
    ws2.ws.send(JSON.stringify({ type: 'hello', clientVersion: SERVER_PROTOCOL_VERSION, deviceId: 'd2' }));
    await ws1.waitFor((m) => m.type === 'sync');
    await ws2.waitFor((m) => m.type === 'sync');

    // Start tic-tac-toe match with short 2s turn timer
    ws1.ws.send(
      JSON.stringify({
        type: 'lobby_start_match',
        game: 'tic-tac-toe',
        settings: { turnTimerMs: 2000 },
      })
    );
    const startSync = await ws1.waitFor<{ type: string; matchId: string }>(
      (m) => m.type === 'state_update'
    );
    await ws2.waitFor((m) => m.type === 'state_update');

    // Host (p1) disconnects -> host immediately transfers to p2
    ws1.ws.close();
    const hostTransferred = await ws2.waitFor<{ type: string; lobby: LobbyPublicState }>(
      (m) =>
        m.type === 'lobby_update' &&
        (m.lobby as LobbyPublicState).hostUserId === p2!.id
    );
    expect(hostTransferred.lobby.hostUserId).toBe(p2!.id);

    // Verify alarm is scheduled (multiplexed min(turnDeadline, disconnectHold))
    const stub = env.ROOM.get(env.ROOM.idFromName('main-room'));

    // Simulate turn deadline expiry (while p1's 2-min hold is still valid!)
    await runInDurableObject(stub, async (_inst: RoomDO, state: DurableObjectState) => {
      state.storage.sql.exec(
        'UPDATE match_state SET turn_deadline = ? WHERE match_id = ?',
        Date.now() - 500,
        startSync.matchId
      );
    });

    const ranTurnAlarm = await runDurableObjectAlarm(stub);
    expect(ranTurnAlarm).toBe(true);

    // Turn timed out -> p2 receives state_update with timedOut=true, and p1 is STILL held (within 2 min)!
    const afterTimeout = await ws2.waitFor<{
      type: string;
      seq: number;
      view: { timedOut: boolean };
    }>((m) => m.type === 'state_update' && m.seq === 1);
    expect(afterTimeout.view.timedOut).toBe(true);

    // Reconnect p1 within 2 minutes -> gets full sync with matchId & chatHistory
    const ws1Re = await connectWs(p1!.cookie, 'HostPhoneReconnected');
    ws1Re.ws.send(
      JSON.stringify({ type: 'hello', clientVersion: SERVER_PROTOCOL_VERSION, deviceId: 'd1-re' })
    );
    const reSync = await ws1Re.waitFor<{
      type: string;
      matchId: string;
      seq: number;
      chatHistory: unknown[];
    }>((m) => m.type === 'sync');
    expect(reSync.matchId).toBe(startSync.matchId);
    expect(reSync.seq).toBe(1);

    // Now test multiplexed disconnect expiry: close ws1Re and push disconnected_at > 120s in past
    ws1Re.ws.close();
    await ws2.waitFor((m) => m.type === 'lobby_update');
    await runInDurableObject(stub, async (_inst: RoomDO, state: DurableObjectState) => {
      state.storage.sql.exec(
        'UPDATE room_players SET disconnected_at = ? WHERE user_id = ?',
        Date.now() - 130_000,
        p1!.id
      );
    });
    const ranDiscAlarm = await runDurableObjectAlarm(stub);
    expect(ranDiscAlarm).toBe(true);

    const lobbyAfterExpiry = await ws2.waitFor<{ type: string; lobby: LobbyPublicState }>(
      (m) =>
        m.type === 'lobby_update' &&
        (m.lobby as LobbyPublicState).players.length === 1
    );
    expect(lobbyAfterExpiry.lobby.players[0]!.userId).toBe(p2!.id);

    ws2.ws.close();
  });

  it('supports idempotent moves, custom-game undo by vote, Night Points, and 5-game session champion', async () => {
    const [p1, p2] = await setupPlayers(2);

    // Create a custom card game
    const cgRes = await SELF.fetch('https://example.com/api/custom-games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: p1!.cookie },
      body: JSON.stringify({
        name: 'Quick Draw',
        rulesText: 'Draw and reveal.',
        settings: {
          deckType: 'standard-52',
          handSize: 2,
          visibility: 'hidden',
          turnOrder: 'clockwise',
        },
      }),
    });
    const cgId = ((await cgRes.json()) as { customGame: { id: string } }).customGame.id;

    const ws1 = await connectWs(p1!.cookie, 'P1');
    const ws2 = await connectWs(p2!.cookie, 'P2');
    ws1.ws.send(JSON.stringify({ type: 'hello', clientVersion: SERVER_PROTOCOL_VERSION, deviceId: '1' }));
    ws2.ws.send(JSON.stringify({ type: 'hello', clientVersion: SERVER_PROTOCOL_VERSION, deviceId: '2' }));
    await ws1.waitFor((m) => m.type === 'sync');
    await ws2.waitFor((m) => m.type === 'sync');

    ws1.ws.send(JSON.stringify({ type: 'lobby_start_match', game: `custom:${cgId}` }));
    const s0 = await ws1.waitFor<{ type: string; seq: number }>((m) => m.type === 'state_update');
    const p2Start = await ws2.waitFor<{
      type: string;
      view: { hands: Record<string, unknown> };
    }>((m) => m.type === 'state_update');
    expect(s0.seq).toBe(0);
    // Hidden hand verified for custom game
    expect(p2Start.view.hands[p1!.id]).toEqual({ count: 2 });

    // Send move + duplicate moveId -> idempotent (seq stays 1)
    ws1.ws.send(
      JSON.stringify({ type: 'move', moveId: 'm-1', seq: 1, move: { action: 'pass' } })
    );
    await ws1.waitFor((m) => m.type === 'state_update' && m.seq === 1);
    await ws2.waitFor((m) => m.type === 'state_update' && m.seq === 1);

    ws1.ws.send(
      JSON.stringify({ type: 'move', moveId: 'm-1', seq: 1, move: { action: 'pass' } })
    );
    const dupAck = await ws1.waitFor<{ type: string; seq: number }>(
      (m) => m.type === 'state_update'
    );
    expect(dupAck.seq).toBe(1);

    // Out-of-order seq -> move_rejected
    ws2.ws.send(
      JSON.stringify({ type: 'move', moveId: 'm-bad', seq: 99, move: { action: 'pass' } })
    );
    const rej = await ws2.waitFor<{ type: string; reason: string }>(
      (m) => m.type === 'move_rejected'
    );
    expect(rej.reason).toBe('SEQ_MISMATCH');

    // Propose & vote undo -> rolls back seq 1 -> 0
    ws1.ws.send(JSON.stringify({ type: 'propose_undo' }));
    await ws2.waitFor((m) => m.type === 'undo_proposed' && m.status === 'pending');
    ws2.ws.send(JSON.stringify({ type: 'vote_undo', accept: true }));
    await ws1.waitFor((m) => m.type === 'undo_proposed' && m.status === 'accepted');
    const rolledBack = await ws1.waitFor<{ type: string; seq: number }>(
      (m) => m.type === 'state_update'
    );
    expect(rolledBack.seq).toBe(0);

    // Finish custom match & run 4 more quick tic-tac-toe matches to verify 5-game champion
    ws1.ws.send(
      JSON.stringify({ type: 'move', moveId: 'm-fin', seq: 1, move: { action: 'finish' } })
    );
    const end1 = await ws1.waitFor<{
      type: string;
      sessionGamesPlayed: number;
      nightPoints: Record<string, number>;
    }>((m) => m.type === 'match_ended');
    expect(end1.sessionGamesPlayed).toBe(1);

    for (let g = 2; g <= 5; g++) {
      ws1.ws.send(JSON.stringify({ type: 'lobby_start_match', game: 'tic-tac-toe' }));
      await ws1.waitFor((m) => m.type === 'state_update' && m.seq === 0);
      await ws2.waitFor((m) => m.type === 'state_update' && m.seq === 0);
      ws1.ws.send(
        JSON.stringify({ type: 'move', moveId: `w-${g}`, seq: 1, move: { type: 'win' } })
      );
      const ended = await ws1.waitFor<{
        type: string;
        sessionGamesPlayed: number;
        sessionFiveGameLeaderId: string;
      }>((m) => m.type === 'match_ended');
      expect(ended.sessionGamesPlayed).toBe(g);
      if (g === 5) {
        expect(ended.sessionFiveGameLeaderId).toBe(p1!.id);
      }
    }

    // Physical score pad sync
    ws1.ws.send(
      JSON.stringify({
        type: 'physical_score_update',
        active: true,
        deltas: { [p1!.id]: 3 },
        houseRules: 'No double jumps',
      })
    );
    const physLobby = await ws2.waitFor<{ type: string; lobby: LobbyPublicState }>(
      (m) =>
        m.type === 'lobby_update' &&
        (m.lobby as LobbyPublicState).physicalMode.active === true
    );
    expect(physLobby.lobby.physicalMode.scores[p1!.id]).toBe(3);

    ws1.ws.close();
    ws2.ws.close();
  });

  it('pre-fetches question cards, handles skip vote, single-target vs group-wide card_seen, and kind-aware reserve release', async () => {
    const [p1, p2] = await setupPlayers(2);

    // Seed isolated reserve cards of kind 'truth' and kind 'dare' for truth-or-dare
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO cards (id, game, level, mode, kind, text, norm_text, author_id, is_reserve, created_at) VALUES ('res-truth-1', 'truth-or-dare', 'easy', 'veg', 'truth', 'Reserve Truth One', 'reserve truth one', NULL, 1, 1765843200000)"
      ),
      env.DB.prepare(
        "INSERT INTO cards (id, game, level, mode, kind, text, norm_text, author_id, is_reserve, created_at) VALUES ('res-dare-1', 'truth-or-dare', 'easy', 'veg', 'dare', 'Reserve Dare One', 'reserve dare one', NULL, 1, 1765843200000)"
      ),
      env.DB.prepare(
        "INSERT INTO cards (id, game, level, mode, kind, text, norm_text, author_id, is_reserve, created_at) VALUES ('res-nhie-1', 'never-have-i-ever', 'easy', 'veg', 'prompt', 'Reserve NHIE One', 'reserve nhie one', NULL, 1, 1765843200000)"
      ),
    ]);

    const ws1 = await connectWs(p1!.cookie, 'P1');
    const ws2 = await connectWs(p2!.cookie, 'P2');
    ws1.ws.send(JSON.stringify({ type: 'hello', clientVersion: SERVER_PROTOCOL_VERSION, deviceId: '1' }));
    ws2.ws.send(JSON.stringify({ type: 'hello', clientVersion: SERVER_PROTOCOL_VERSION, deviceId: '2' }));
    await ws1.waitFor((m) => m.type === 'sync');
    await ws2.waitFor((m) => m.type === 'sync');

    // 1) Single-target game: truth-or-dare (marks card_seen for p1 ONLY, promotes res-truth-1 ONLY)
    ws1.ws.send(
      JSON.stringify({
        type: 'lobby_start_match',
        game: 'truth-or-dare',
        settings: { level: 'easy', mode: 'veg', kind: 'truth' },
      })
    );
    const todState = await ws1.waitFor<{
      type: string;
      view: { players: string[]; currentCard: QuestionCard };
    }>((m) => m.type === 'state_update');
    await ws2.waitFor((m) => m.type === 'state_update');
    const firstCard = todState.view.currentCard;
    expect(firstCard.kind).toBe('truth');
    const targetId = todState.view.players[0]!;
    const targetWs = targetId === p1!.id ? ws1 : ws2;
    const otherWs = targetId === p1!.id ? ws2 : ws1;

    // Verify card_seen only has target player (single-target!), NOT the other player
    const seenTod = await env.DB.prepare('SELECT user_id, card_id FROM card_seen WHERE card_id = ?')
      .bind(firstCard.id)
      .all<{ user_id: string; card_id: string }>();
    expect(seenTod.results).toHaveLength(1);
    expect(seenTod.results![0]!.user_id).toBe(targetId);

    // Verify kind-aware reserve release: res-truth-1 became is_reserve = 0, res-dare-1 stayed is_reserve = 1
    const resTruth = await env.DB.prepare('SELECT is_reserve FROM cards WHERE id = ?')
      .bind('res-truth-1')
      .first<{ is_reserve: number }>();
    const resDare = await env.DB.prepare('SELECT is_reserve FROM cards WHERE id = ?')
      .bind('res-dare-1')
      .first<{ is_reserve: number }>();
    expect(resTruth?.is_reserve).toBe(0);
    expect(resDare?.is_reserve).toBe(1);

    // Propose skip + accept -> draws a replacement card for same player
    targetWs.ws.send(JSON.stringify({ type: 'propose_skip' }));
    await otherWs.waitFor((m) => m.type === 'skip_proposed' && m.status === 'pending');
    otherWs.ws.send(JSON.stringify({ type: 'vote_skip', accept: true }));
    await targetWs.waitFor((m) => m.type === 'skip_proposed' && m.status === 'accepted');
    const replaced = await targetWs.waitFor<{
      type: string;
      seq: number;
      view: { currentCard: QuestionCard };
    }>((m) => m.type === 'state_update' && m.seq === 1);
    await otherWs.waitFor((m) => m.type === 'state_update' && m.seq === 1);
    expect(replaced.view.currentCard.id).not.toBe(firstCard.id);

    // Finish ToD
    ws1.ws.send(JSON.stringify({ type: 'move', moveId: 'tod-end', seq: 2, move: { type: 'finish' } }));
    await ws1.waitFor((m) => m.type === 'match_ended');
    await ws2.waitFor((m) => m.type === 'match_ended');

    // 2) Group-wide game: never-have-i-ever (marks card_seen for BOTH p1 and p2)
    ws1.ws.send(
      JSON.stringify({
        type: 'lobby_start_match',
        game: 'never-have-i-ever',
        settings: { level: 'easy', mode: 'veg', kind: 'prompt' },
      })
    );
    const nhieState = await ws1.waitFor<{
      type: string;
      game: string;
      view: { currentCard: QuestionCard };
    }>((m) => m.type === 'state_update' && m.game === 'never-have-i-ever');
    await ws2.waitFor((m) => m.type === 'state_update' && m.game === 'never-have-i-ever');
    const seenNhie = await env.DB.prepare('SELECT user_id FROM card_seen WHERE card_id = ?')
      .bind(nhieState.view.currentCard.id)
      .all<{ user_id: string }>();
    expect(seenNhie.results?.map((r) => r.user_id).sort()).toEqual([p1!.id, p2!.id].sort());

    ws1.ws.close();
    ws2.ws.close();
  });

  it('recovers cleanly from DO eviction during live_active, caps live ring buffer at 300, and enforces daily quota guard', async () => {
    const [p1, p2] = await setupPlayers(2);
    const ws1 = await connectWs(p1!.cookie, 'P1');
    const ws2 = await connectWs(p2!.cookie, 'P2');
    ws1.ws.send(JSON.stringify({ type: 'hello', clientVersion: SERVER_PROTOCOL_VERSION, deviceId: '1' }));
    ws2.ws.send(JSON.stringify({ type: 'hello', clientVersion: SERVER_PROTOCOL_VERSION, deviceId: '2' }));
    await ws1.waitFor((m) => m.type === 'sync');
    await ws2.waitFor((m) => m.type === 'sync');

    ws1.ws.send(JSON.stringify({ type: 'lobby_start_match', game: 'pong' }));
    const liveStart = await ws1.waitFor<{ type: string; matchId: string }>(
      (m) => m.type === 'state_update'
    );
    expect(liveStart.matchId).toBeTruthy();

    // Populate >300 ring buffer entries via RoomDO and verify 300-frame cap + Report a Problem snapshot
    const stub = env.ROOM.get(env.ROOM.idFromName('main-room'));
    await runInDurableObject(stub, async (instance: RoomDO) => {
      const anyInst = instance as unknown as {
        pushLiveRingFrame: (f: { ts: number; seq: number }) => void;
        liveRingBuffer: unknown[];
      };
      for (let i = 0; i < 315; i++) {
        anyInst.pushLiveRingFrame({ ts: Date.now(), seq: i });
      }
      expect(anyInst.liveRingBuffer.length).toBe(300);
    });

    const repRes = await SELF.fetch('https://example.com/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: p1!.cookie },
      body: JSON.stringify({
        game: 'pong',
        matchId: liveStart.matchId,
        note: 'Ring buffer check',
      }),
    });
    expect(repRes.status).toBe(201);
    const { id: reportId } = (await repRes.json()) as { id: string };
    const reportRow = await env.DB.prepare(
      'SELECT match_log_json FROM problem_reports WHERE id = ?'
    )
      .bind(reportId)
      .first<{ match_log_json: string }>();
    const parsedLog = JSON.parse(reportRow!.match_log_json) as {
      roomSnapshot: { liveRingBuffer: unknown[]; match: { status: string } };
    };
    expect(parsedLog.roomSnapshot.liveRingBuffer.length).toBe(300);
    expect(parsedLog.roomSnapshot.match.status).toBe('live_active');

    // Close sockets so live loop pauses while status remains 'live_active', then evict DO
    ws1.ws.close();
    ws2.ws.close();
    await new Promise((r) => setTimeout(r, 80));

    // Evict DO while live_active -> on wakeup, match must transition to aborted_eviction & activeMatchId cleared
    await evictDurableObject(stub);

    await runInDurableObject(stub, async (_instance: RoomDO, state: DurableObjectState) => {
      const row = state.storage.sql
        .exec<{ status: string }>('SELECT status FROM match_state WHERE match_id = ?', liveStart.matchId)
        .toArray()[0];
      expect(row?.status).toBe('aborted_eviction');
      const kvRow = state.storage.sql
        .exec<{ val: string }>("SELECT val FROM room_kv WHERE key = 'activeMatchId'")
        .toArray()[0];
      expect(JSON.parse(kvRow!.val)).toBeNull();
    });

    // Quota guard test: set dailyUsageJson to limit -> next WS action receives quota_exceeded
    const ws1After = await connectWs(p1!.cookie, 'P1-quota');
    ws1After.ws.send(
      JSON.stringify({ type: 'hello', clientVersion: SERVER_PROTOCOL_VERSION, deviceId: '1-q' })
    );
    await ws1After.waitFor((m) => m.type === 'sync');

    await runInDurableObject(stub, async (_inst: RoomDO, state: DurableObjectState) => {
      const today = new Date().toISOString().slice(0, 10);
      state.storage.sql.exec(
        "INSERT INTO room_kv (key, val) VALUES ('dailyUsageJson', ?) ON CONFLICT(key) DO UPDATE SET val = excluded.val",
        JSON.stringify({ date: today, count: 90_000 })
      );
    });

    ws1After.ws.send(JSON.stringify({ type: 'lobby_set_ready', ready: true }));
    const quotaMsg = await ws1After.waitFor<{ type: string; message: string }>(
      (m) => m.type === 'quota_exceeded'
    );
    expect(quotaMsg.message).toBe('Free quota used up for today. Please wait for the daily reset.');

    ws1.ws.close();
    ws2.ws.close();
    ws1After.ws.close();
  });

  it('rejects cross-origin WS upgrades, enforces 64 KiB WS size limit, supports match pause/abort, and preserves turn match across DO eviction', async () => {
    registerTestGames();
    const players = await setupPlayers(2);
    const [p1, p2] = players;

    // 1. Cross-origin /ws upgrade rejected with 403
    const badOriginRes = await SELF.fetch('https://example.com/ws', {
      headers: {
        Cookie: p1!.cookie,
        Origin: 'https://evil-attacker.example',
        Upgrade: 'websocket',
      },
    });
    expect(badOriginRes.status).toBe(403);

    const ws1 = await connectWs(p1!.cookie, 'P1');
    const ws2 = await connectWs(p2!.cookie, 'P2');
    ws1.ws.send(JSON.stringify({ type: 'hello', clientVersion: SERVER_PROTOCOL_VERSION, deviceId: 'o1' }));
    ws2.ws.send(JSON.stringify({ type: 'hello', clientVersion: SERVER_PROTOCOL_VERSION, deviceId: 'o2' }));
    await ws1.waitFor((m) => m.type === 'sync');
    await ws2.waitFor((m) => m.type === 'sync');

    // 2. Oversized WebSocket payload (> 64 KiB) rejected cleanly
    const bigPayload = JSON.stringify({ type: 'chat', kind: 'text', body: 'x'.repeat(70_000) });
    ws1.ws.send(bigPayload);
    const tooLargeErr = await ws1.waitFor<{ type: string; code: string }>(
      (m) => m.type === 'error' && m.code === 'PAYLOAD_TOO_LARGE'
    );
    expect(tooLargeErr.code).toBe('PAYLOAD_TOO_LARGE');

    // 3. Turn match: Pause freezes deadline & blocks moves; Resume restores deadline & allows moves; DO eviction preserves turn state
    ws1.ws.send(JSON.stringify({ type: 'lobby_start_match', game: 'tic-tac-toe' }));
    const startUpdate = await ws1.waitFor<{ type: string; matchId: string; seq: number }>(
      (m) => m.type === 'state_update'
    );
    expect(startUpdate.matchId).toBeTruthy();

    ws1.ws.send(JSON.stringify({ type: 'match_pause', paused: true }));
    const pausedEvt = await ws1.waitFor<{ type: string; paused: boolean; turnDeadline: number | null }>(
      (m) => m.type === 'match_paused' && m.paused === true
    );
    expect(pausedEvt.turnDeadline).toBeNull();

    // Move while paused rejected with MATCH_PAUSED
    ws1.ws.send(JSON.stringify({ type: 'move', moveId: 'm-paused', seq: 1, move: { type: 'step' } }));
    const rej = await ws1.waitFor<{ type: string; reason: string }>(
      (m) => m.type === 'move_rejected' && m.reason === 'MATCH_PAUSED'
    );
    expect(rej.reason).toBe('MATCH_PAUSED');

    // Resume restores turnDeadline and lets move succeed
    ws1.ws.send(JSON.stringify({ type: 'match_pause', paused: false }));
    const resumedEvt = await ws1.waitFor<{ type: string; paused: boolean; turnDeadline: number | null }>(
      (m) => m.type === 'match_paused' && m.paused === false
    );
    expect(resumedEvt.turnDeadline).not.toBeNull();

    ws1.ws.send(JSON.stringify({ type: 'move', moveId: 'm-step-1', seq: 1, move: { type: 'step' } }));
    const step1 = await ws2.waitFor<{ type: string; seq: number; view: { moves: number } }>(
      (m) => m.type === 'state_update' && m.seq === 1
    );
    expect(step1.view.moves).toBe(1);

    // 4. Evict DO during active turn match -> turn state persists cleanly from SQLite on reconnect
    ws1.ws.close();
    ws2.ws.close();
    await new Promise((r) => setTimeout(r, 80));
    const stub = env.ROOM.get(env.ROOM.idFromName('main-room'));
    await evictDurableObject(stub);

    const ws2Re = await connectWs(p2!.cookie, 'P2-re');
    ws2Re.ws.send(JSON.stringify({ type: 'hello', clientVersion: SERVER_PROTOCOL_VERSION, deviceId: 'o2-re' }));
    const resync = await ws2Re.waitFor<{ type: string; matchId: string | null; seq: number; view: { moves: number } }>(
      (m) => m.type === 'sync'
    );
    expect(resync.matchId).toBe(startUpdate.matchId);
    expect(resync.seq).toBe(1);
    expect(resync.view.moves).toBe(1);

    // 5. match_abort cleanly ends match and returns to lobby state
    ws2Re.ws.send(JSON.stringify({ type: 'match_abort' }));
    const ended = await ws2Re.waitFor<{ type: string; matchId: string }>(
      (m) => m.type === 'match_ended' && m.matchId === startUpdate.matchId
    );
    expect(ended.matchId).toBe(startUpdate.matchId);
    ws2Re.ws.close();
  });
});
