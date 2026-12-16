import { describe, expect, it } from 'vitest';
import {
  PLAYER_BADGE_PALETTE,
  SERVER_PROTOCOL_VERSION,
  type LobbyPlayer,
  type LobbyPublicState,
  type WsClientMessage,
  type WsServerMessage,
} from './protocol';

describe('protocol contracts', () => {
  it('defines distinct color + shape badges for all 5 player slots and protocol version', () => {
    expect(SERVER_PROTOCOL_VERSION).toBeTypeOf('string');
    expect(SERVER_PROTOCOL_VERSION.length).toBeGreaterThan(0);

    expect(PLAYER_BADGE_PALETTE).toHaveLength(5);
    const colors = new Set(PLAYER_BADGE_PALETTE.map((b) => b.color));
    const shapes = new Set(PLAYER_BADGE_PALETTE.map((b) => b.shape));
    const tokens = new Set(PLAYER_BADGE_PALETTE.map((b) => b.token));
    expect(colors.size).toBe(5);
    expect(shapes.size).toBe(5);
    expect(tokens.size).toBe(5);
  });

  it('supports typed WS client/server payloads without exposing per-player nonvegOk on LobbyPublicState', () => {
    const player: LobbyPlayer = {
      userId: 'u1',
      username: 'alice',
      displayName: 'Alice',
      avatar: 'coral-circle',
      ready: true,
      connected: true,
      disconnectedAt: null,
      canAct: true,
    };
    const lobby: LobbyPublicState = {
      hostUserId: 'u1',
      selectedGame: 'truth-or-dare',
      selectedSettings: {},
      effectiveNonvegActive: false,
      winnerStaysQueue: null,
      sessionGamesPlayed: 0,
      sessionFiveGameLeaderId: null,
      physicalMode: { active: false, scores: {}, houseRules: '' },
      players: [player],
    };
    const hello: WsClientMessage = {
      type: 'hello',
      clientVersion: SERVER_PROTOCOL_VERSION,
      deviceId: 'dev-1',
    };
    const sync: WsServerMessage = {
      type: 'sync',
      lobby,
      chatHistory: [],
      matchId: null,
      game: null,
      view: null,
      seq: 0,
      turnDeadline: null,
      serverNow: 1_700_000_000_000,
      role: null,
      canAct: true,
      selfNonvegOk: false,
    };

    expect(hello.type).toBe('hello');
    expect(sync.type).toBe('sync');
    expect('nonvegOk' in player).toBe(false);
  });
});
