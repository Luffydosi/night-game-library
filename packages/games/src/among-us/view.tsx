import React from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint, useLiveController } from '../shared/liveInput';
import { AU_H, AU_W, SKELD_ROOMS, type CrewAvatar, type DeadBodyMarker } from './rules';

interface AmongUsViewState {
  players: string[];
  phase: 'roam' | 'meeting' | 'ended';
  myRole: 'impostor' | 'crewmate';
  revealedImpostorId: string | null;
  myTasks: string[];
  completedTaskCount: number;
  totalTaskCount: number;
  avatars: readonly CrewAvatar[];
  bodies: readonly DeadBodyMarker[];
  votes: Record<string, string>;
  meetingTicksLeft: number;
  ejectedId: string | null;
  winnerSide: 'crew' | 'impostor' | null;
  lastMessage: string;
}

export function AmongUsView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
  onLiveInput,
}: GameViewProps): React.ReactElement {
  const s = view as AmongUsViewState;
  const me = s.avatars.find((a) => a.playerId === userId);
  const canRoam = Boolean(me && s.phase === 'roam' && canAct);
  const { sendInput } = useLiveController({ enabled: canRoam, onLiveInput });
  const isDone = s.phase === 'ended';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>Among Us</strong> · Role: <strong>{s.myRole === 'impostor' ? 'Impostor' : 'Crewmate'}</strong> · Tasks{' '}
          {s.completedTaskCount}/{s.totalTaskCount}
        </span>
        <span style={{ fontSize: 'var(--text-xs)' }}>{s.lastMessage}</span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 110 }}>
        <svg
          viewBox={`0 0 ${AU_W} ${AU_H}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="The Skeld map"
          style={{ background: '#0b1020', borderRadius: 12, touchAction: 'none' }}
          onPointerDown={(e) => {
            if (!canRoam) return;
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (pt) sendInput({ aimX: pt.x, aimY: pt.y }, true);
          }}
          onPointerMove={(e) => {
            if (!canRoam || (e.buttons ?? 0) === 0) return;
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (pt) sendInput({ aimX: pt.x, aimY: pt.y });
          }}
        >
          {SKELD_ROOMS.map((r) => {
            const needTask = s.myTasks.includes(r.id);
            return (
              <g key={r.id}>
                <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={10} fill="#1e293b" stroke={needTask ? '#facc15' : '#475569'} strokeWidth={needTask ? 3 : 2} />
                <text x={r.x + 10} y={r.y + 20} fill="#94a3b8" fontSize={12} fontWeight={700}>
                  {r.name}
                </text>
                <circle cx={r.taskX} cy={r.taskY} r={10} fill={needTask ? '#facc15' : '#334155'} />
              </g>
            );
          })}

          {s.bodies.map((b) => (
            <rect key={b.victimId} x={b.x - 10} y={b.y - 6} width={20} height={12} rx={4} fill={b.color} stroke="#ef4444" strokeWidth={2} />
          ))}

          {s.avatars.map((a) => (
            <g key={a.playerId} opacity={a.alive ? 1 : 0.35}>
              <circle cx={a.x} cy={a.y} r={13} fill={a.color} stroke={a.playerId === userId ? '#ffffff' : '#0f172a'} strokeWidth={2.5} />
              <text x={a.x} y={a.y - 17} textAnchor="middle" fill="#e2e8f0" fontSize={10} fontWeight={700}>
                {playerLabel(lobby, a.playerId)}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {!isDone ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          {s.phase === 'roam' ? (
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
              <button type="button" disabled={!canRoam} onPointerDown={() => sendInput({ dx: -1, aimX: undefined, aimY: undefined }, true)} onPointerUp={() => sendInput({ dx: 0 }, true)} onClick={() => sendInput({ dx: -1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
                ◀
              </button>
              <button type="button" disabled={!canRoam} onPointerDown={() => sendInput({ dy: -1, aimX: undefined, aimY: undefined }, true)} onPointerUp={() => sendInput({ dy: 0 }, true)} onClick={() => sendInput({ dy: -1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
                ▲
              </button>
              <button type="button" disabled={!canRoam} onPointerDown={() => sendInput({ dy: 1, aimX: undefined, aimY: undefined }, true)} onPointerUp={() => sendInput({ dy: 0 }, true)} onClick={() => sendInput({ dy: 1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
                ▼
              </button>
              <button type="button" disabled={!canRoam} onPointerDown={() => sendInput({ dx: 1, aimX: undefined, aimY: undefined }, true)} onPointerUp={() => sendInput({ dx: 0 }, true)} onClick={() => sendInput({ dx: 1 }, true)} style={{ minWidth: 44, minHeight: 44 }}>
                ▶
              </button>
              <button type="button" className="btn-teal" disabled={!canRoam} onPointerDown={() => sendInput({ ability: true }, true)} onPointerUp={() => sendInput({ ability: false }, true)} onClick={() => sendInput({ ability: true }, true)} style={{ minHeight: 44 }}>
                Task
              </button>
              <button type="button" className="btn-primary" disabled={!canRoam || !me?.alive} onPointerDown={() => sendInput({ fire: true }, true)} onPointerUp={() => sendInput({ fire: false }, true)} onClick={() => sendInput({ fire: true }, true)} style={{ minHeight: 44 }}>
                {s.myRole === 'impostor' ? 'Kill' : 'Report'}
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
              {s.avatars.filter((a) => a.alive).map((a) => (
                <button
                  key={a.playerId}
                  type="button"
                  disabled={!me?.alive || !canAct || movePending || Boolean(s.votes[userId])}
                  onClick={() => onSendMove({ type: 'vote', targetId: a.playerId })}
                  style={{ minHeight: 44 }}
                >
                  Vote {playerLabel(lobby, a.playerId)}
                </button>
              ))}
              <button
                type="button"
                disabled={!me?.alive || !canAct || movePending || Boolean(s.votes[userId])}
                onClick={() => onSendMove({ type: 'vote', targetId: 'skip' })}
                style={{ minHeight: 44 }}
              >
                Skip Vote
              </button>
            </div>
          )}

          {s.players.includes(userId) && (
            <button
              type="button"
              className="btn-danger"
              data-action="sdk-forfeit"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'forfeit' })}
              style={{ minHeight: 44 }}
            >
              Concede
            </button>
          )}
        </div>
      ) : (
        <ScorePodium
          players={s.players}
          scores={Object.fromEntries(
            s.players.map((p) => {
              const isImp = p === s.revealedImpostorId;
              const won = (s.winnerSide === 'impostor' && isImp) || (s.winnerSide === 'crew' && !isImp);
              return [p, won ? 10 : 0];
            })
          )}
          lobby={lobby}
        />
      )}
    </div>
  );
}
