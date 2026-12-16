import { describe, expect, it } from 'vitest';
import { SERVER_PROTOCOL_VERSION } from '@ngl/engines';
import {
  appendRingLog,
  applyWsServerMessage,
  computeReconnectDelayMs,
  computeServerRemainingSeconds,
  createInitialRoomState,
  shouldShowVersionMismatch,
} from './roomClient';

describe('roomClient state & timing helpers', () => {
  it('computes bounded exponential reconnect delays', () => {
    expect(computeReconnectDelayMs(0, 0)).toBe(500);
    expect(computeReconnectDelayMs(1, 0)).toBe(1000);
    expect(computeReconnectDelayMs(2, 0)).toBe(2000);
    expect(computeReconnectDelayMs(10, 0)).toBe(15_000);
    expect(computeReconnectDelayMs(0, -0.5)).toBeGreaterThanOrEqual(250);
  });

  it('adjusts countdown timer for server-client clock skew', () => {
    // Client clock is 10s behind server: serverNow - clientNow = +10_000
    const serverOffset = 10_000;
    const deadline = 100_000;
    // At client now = 80_000, server time is 90_000 -> 10s remaining
    expect(computeServerRemainingSeconds(deadline, serverOffset, 80_000)).toBe(10);
    // Past deadline -> 0
    expect(computeServerRemainingSeconds(deadline, serverOffset, 95_000)).toBe(0);
    expect(computeServerRemainingSeconds(null, serverOffset, 80_000)).toBeNull();
  });

  it('detects protocol version mismatch cleanly', () => {
    expect(shouldShowVersionMismatch(SERVER_PROTOCOL_VERSION, SERVER_PROTOCOL_VERSION)).toBe(false);
    expect(shouldShowVersionMismatch(SERVER_PROTOCOL_VERSION, '9.9.9')).toBe(true);
  });

  it('handles sync, session_superseded, quota_exceeded, version_mismatch, and match_ended', () => {
    let state = createInitialRoomState();
    state = applyWsServerMessage(
      state,
      {
        type: 'sync',
        lobby: {
          hostUserId: 'u1',
          selectedGame: 'truth-or-dare',
          selectedSettings: {},
          effectiveNonvegActive: false,
          winnerStaysQueue: null,
          sessionGamesPlayed: 2,
          sessionFiveGameLeaderId: 'u1',
          physicalMode: { active: false, scores: {}, houseRules: '' },
          players: [],
        },
        chatHistory: [],
        matchId: 'm1',
        game: 'truth-or-dare',
        view: { phase: 'active' },
        seq: 3,
        turnDeadline: 50_000,
        serverNow: 40_000,
        role: 'player',
        canAct: true,
        selfNonvegOk: false,
      },
      35_000
    );

    expect(state.matchId).toBe('m1');
    expect(state.seq).toBe(3);
    expect(state.serverClockOffsetMs).toBe(5_000);
    expect(state.canAct).toBe(true);

    state = applyWsServerMessage(state, {
      type: 'session_superseded',
      activeDeviceName: 'iPhone',
      canAct: false,
    });
    expect(state.canAct).toBe(false);
    expect(state.supersededByDevice).toBe('iPhone');

    state = applyWsServerMessage(state, {
      type: 'quota_exceeded',
      message: 'Free quota used up for today.',
    });
    expect(state.quotaExceededMessage).toContain('Free quota');

    state = applyWsServerMessage(state, {
      type: 'version_mismatch',
      serverVersion: '2.0.0',
    });
    expect(state.versionMismatch).toBe('2.0.0');

    state = applyWsServerMessage(state, {
      type: 'match_ended',
      matchId: 'm1',
      game: 'truth-or-dare',
      result: { scores: { u1: 10, u2: 5 } },
      nightPoints: { u1: 2, u2: 1 },
      sessionGamesPlayed: 3,
      sessionFiveGameLeaderId: 'u1',
    });
    expect(state.matchEnded?.nightPoints.u1).toBe(2);
    expect(state.matchEnded?.sessionGamesPlayed).toBe(3);
  });

  it('caps recent ring log without unbounded growth', () => {
    let log = createInitialRoomState().recentLog;
    for (let i = 0; i < 250; i++) {
      log = appendRingLog(log, { ts: i, kind: 'tick', detail: String(i) }, 200);
    }
    expect(log).toHaveLength(200);
    expect(log[0]?.ts).toBe(50);
    expect(log[199]?.ts).toBe(249);
  });
});
