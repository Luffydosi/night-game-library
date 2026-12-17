import React, { useEffect, useRef } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint, useLiveController } from '../shared/liveInput';
import { playGameSfx, vibrateGame } from '../shared/sfx';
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

const CORRIDORS: ReadonlyArray<readonly [number, number, number, number]> = [
  [210, 210, 35, 50], // Reactor <-> MedBay
  [370, 210, 40, 40], // MedBay <-> Central hallway
  [380, 160, 40, 145], // Cafeteria <-> Storage spine
  [290, 295, 45, 25], // MedBay <-> Electrical
  [385, 360, 30, 50], // Electrical <-> Storage
  [490, 75, 130, 38], // Cafeteria -> Nav upper wing
  [575, 305, 85, 40], // Storage -> Nav lower wing
  [650, 110, 40, 55], // Nav vertical connector
];

const STARS: ReadonlyArray<readonly [number, number, number]> = [
  [28, 34, 1.5], [140, 24, 1.2], [250, 48, 1.8], [560, 30, 1.5], [750, 44, 1.4],
  [24, 420, 1.6], [120, 455, 1.2], [620, 445, 1.7], [770, 390, 1.3], [740, 115, 1.5],
];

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
  const prevPhaseRef = useRef<AmongUsViewState['phase'] | null>(null);
  const prevTasksRef = useRef<number | null>(null);

  useEffect(() => {
    if (prevPhaseRef.current === 'roam' && s.phase === 'meeting') {
      playGameSfx('alert');
      vibrateGame([30, 50, 30]);
    }
    if (prevTasksRef.current !== null && s.completedTaskCount > prevTasksRef.current) {
      playGameSfx('score');
    }
    prevPhaseRef.current = s.phase;
    prevTasksRef.current = s.completedTaskCount;
  }, [s.phase, s.completedTaskCount]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', height: '100%', minHeight: 0, width: '100%', maxWidth: '100%', minWidth: 0 }}>
      <div className="banner">
        <span>
          <strong>The Skeld</strong> ·{' '}
          <strong style={{ color: s.myRole === 'impostor' ? '#f87171' : '#38bdf8' }}>
            {s.myRole === 'impostor' ? 'Impostor' : 'Crewmate'}
          </strong>{' '}
          · Tasks {s.completedTaskCount}/{s.totalTaskCount}
        </span>
        <span style={{ fontSize: 'var(--text-xs)' }}>{s.lastMessage}</span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg
          viewBox={`0 0 ${AU_W} ${AU_H}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="The Skeld map"
          style={{ background: '#04060d', borderRadius: 12, touchAction: 'none' }}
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
          {/* Space Stars */}
          {STARS.map(([sx, sy, sr], idx) => (
            <circle key={idx} cx={sx} cy={sy} r={sr} fill="#e2e8f0" opacity={0.65} />
          ))}

          {/* Skeld Hull Corridors */}
          {CORRIDORS.map(([cx, cy, cw, ch], i) => (
            <rect key={`cor-${i}`} x={cx} y={cy} width={cw} height={ch} fill="#334155" stroke="#475569" strokeWidth={1.5} />
          ))}

          {/* Skeld Rooms & Interactive Task Consoles */}
          {SKELD_ROOMS.map((r) => {
            const needTask = s.myTasks.includes(r.id);
            return (
              <g key={r.id}>
                <rect
                  x={r.x}
                  y={r.y}
                  width={r.w}
                  height={r.h}
                  rx={12}
                  fill="#1e293b"
                  stroke={needTask ? '#facc15' : '#64748b'}
                  strokeWidth={needTask ? 3 : 2}
                />
                {/* Metallic floor tiles accent */}
                <rect x={r.x + 8} y={r.y + 26} width={r.w - 16} height={r.h - 34} rx={6} fill="#263348" opacity={0.7} />
                <text x={r.x + 12} y={r.y + 19} fill="#e2e8f0" fontSize={11.5} fontWeight={800}>
                  {r.name}
                </text>
                {/* Vent grate inside corner rooms */}
                {(r.id === 'reactor' || r.id === 'medbay' || r.id === 'electrical' || r.id === 'navigation') && (
                  <rect x={r.x + r.w - 24} y={r.y + r.h - 18} width={14} height={9} rx={2} fill="#0f172a" stroke="#64748b" strokeWidth={1} />
                )}
                {/* Emergency Cafeteria Button */}
                {r.id === 'cafeteria' && (
                  <g>
                    <circle cx={r.x + r.w / 2} cy={r.y + r.h / 2 + 6} r={18} fill="#475569" stroke="#cbd5e1" strokeWidth={1.5} />
                    <circle cx={r.x + r.w / 2} cy={r.y + r.h / 2 + 6} r={8} fill="#dc2626" />
                  </g>
                )}
                {/* Task indicator console */}
                <circle cx={r.taskX} cy={r.taskY} r={10} fill={needTask ? '#facc15' : '#334155'} stroke="#0f172a" strokeWidth={1.5} />
                {needTask && (
                  <text x={r.taskX} y={r.taskY + 4} textAnchor="middle" fill="#0f172a" fontSize={12} fontWeight={900}>
                    !
                  </text>
                )}
              </g>
            );
          })}

          {/* Reported Dead Body Markers (halved bean + bone) */}
          {s.bodies.map((b) => (
            <g key={b.victimId} transform={`translate(${b.x}, ${b.y})`}>
              <ellipse cx={0} cy={3} rx={11} ry={7} fill={b.color} stroke="#ef4444" strokeWidth={2} />
              <rect x={-2} y={-8} width={4} height={8} rx={1.5} fill="#f8fafc" />
              <circle cx={-3} cy={-8} r={2.5} fill="#f8fafc" />
              <circle cx={3} cy={-8} r={2.5} fill="#f8fafc" />
            </g>
          ))}

          {/* Crewmate / Impostor Bean Sprites */}
          {s.avatars.map((a) => (
            <g key={a.playerId} transform={`translate(${a.x}, ${a.y})`} opacity={a.alive ? 1 : 0.42}>
              {/* Backpack */}
              <rect x={-13} y={-5} width={5} height={11} rx={2.5} fill={a.color} stroke="#0f172a" strokeWidth={1.2} />
              {/* Bean Body */}
              <rect x={-9} y={-11} width={18} height={21} rx={8} fill={a.color} stroke={a.playerId === userId ? '#ffffff' : '#0f172a'} strokeWidth={2} />
              {/* Visor Goggle */}
              <rect x={-2} y={-7} width={12} height={7} rx={3.5} fill="#bae6fd" stroke="#0f172a" strokeWidth={1.2} />
              <rect x={1} y={-5.5} width={6} height={2} rx={1} fill="#ffffff" opacity={0.85} />
              {/* Nameplate */}
              <text
                y={-16}
                textAnchor="middle"
                fill={a.playerId === s.revealedImpostorId || (s.myRole === 'impostor' && a.playerId === userId) ? '#f87171' : '#f8fafc'}
                fontSize={10.5}
                fontWeight={800}
              >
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
              <button
                type="button"
                className="btn-teal"
                disabled={!canRoam}
                onPointerDown={() => {
                  playGameSfx('tap');
                  sendInput({ ability: true }, true);
                }}
                onPointerUp={() => sendInput({ ability: false }, true)}
                onClick={() => sendInput({ ability: true }, true)}
                style={{ minHeight: 44 }}
              >
                Task
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={!canRoam || !me?.alive}
                onPointerDown={() => {
                  playGameSfx(s.myRole === 'impostor' ? 'hit' : 'alert');
                  sendInput({ fire: true }, true);
                }}
                onPointerUp={() => sendInput({ fire: false }, true)}
                onClick={() => sendInput({ fire: true }, true)}
                style={{ minHeight: 44 }}
              >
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
                  onClick={() => {
                    playGameSfx('tap');
                    onSendMove({ type: 'vote', targetId: a.playerId });
                  }}
                  style={{ minHeight: 44 }}
                >
                  Vote {playerLabel(lobby, a.playerId)}
                </button>
              ))}
              <button
                type="button"
                disabled={!me?.alive || !canAct || movePending || Boolean(s.votes[userId])}
                onClick={() => {
                  playGameSfx('tap');
                  onSendMove({ type: 'vote', targetId: 'skip' });
                }}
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
