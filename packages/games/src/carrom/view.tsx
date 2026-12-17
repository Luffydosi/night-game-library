import React, { useState } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint } from '../shared/liveInput';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import {
  CARROM_COIN_R,
  CARROM_POCKET_R,
  CARROM_SIZE,
  playerSide,
  type CarromState,
} from './rules';

export function CarromView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const s = view as CarromState;
  const activePlayer = s.players[s.turnIndex]!;
  const isMyTurn = activePlayer === userId && !s.done && canAct && !movePending;
  const mySide = playerSide(s.players, activePlayer);
  const [baselineOffset, setBaselineOffset] = useState(0);

  const strikeToward = (targetX: number, targetY: number) => {
    if (!isMyTurn) return;
    playGameSfx('hit');
    vibrateGame(16);
    const pIdx = s.turnIndex;
    const total = s.players.length;
    const sx = total === 2 ? (pIdx === 0 ? 300 + baselineOffset : 300 - baselineOffset) : pIdx === 0 ? 300 + baselineOffset : pIdx === 2 ? 300 - baselineOffset : pIdx === 1 ? 502 : 98;
    const sy = total === 2 ? (pIdx === 0 ? 502 : 98) : pIdx === 0 ? 502 : pIdx === 2 ? 98 : pIdx === 1 ? 300 + baselineOffset : 300 - baselineOffset;
    const angleDeg = (Math.atan2(targetY - sy, targetX - sx) * 180) / Math.PI;
    onSendMove({ type: 'strike', baselineOffset, angleDeg, power: 0.85 });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0 }}>
      <div className="banner">
        <span>
          <strong>Carrom</strong> · White {s.whitePocketed}/9 · Black {s.blackPocketed}/9 ·{' '}
          {isMyTurn ? `Your strike (${mySide})` : `${playerLabel(lobby, activePlayer)}'s strike`}
        </span>
        <span style={{ fontSize: 'var(--text-xs)' }}>{s.lastMessage}</span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg
          viewBox={`0 0 ${CARROM_SIZE} ${CARROM_SIZE}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label="Carrom board"
          style={{ background: '#451a03', borderRadius: 18, border: '6px solid #78350f', cursor: isMyTurn ? 'crosshair' : 'default' }}
          onClick={(e) => {
            if (!isMyTurn) return;
            const pt = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
            if (!pt) return;
            strikeToward(pt.x * CARROM_SIZE, pt.y * CARROM_SIZE);
          }}
        >
          {/* Wooden playing surface */}
          <rect x={22} y={22} width={CARROM_SIZE - 44} height={CARROM_SIZE - 44} rx={14} fill="#f4d5a6" stroke="#92400e" strokeWidth={3} />
          {/* Center rosette & foul lines */}
          <circle cx={300} cy={300} r={74} fill="none" stroke="#991b1b" strokeWidth={2} opacity={0.6} />
          <circle cx={300} cy={300} r={18} fill="none" stroke="#991b1b" strokeWidth={2} opacity={0.6} />
          <line x1={120} y1={98} x2={480} y2={98} stroke="#78350f" strokeWidth={3} opacity={0.45} />
          <line x1={120} y1={502} x2={480} y2={502} stroke="#78350f" strokeWidth={3} opacity={0.45} />

          {/* Corner pockets */}
          {[
            [32, 32],
            [CARROM_SIZE - 32, 32],
            [32, CARROM_SIZE - 32],
            [CARROM_SIZE - 32, CARROM_SIZE - 32],
          ].map(([px, py], i) => (
            <circle key={i} cx={px} cy={py} r={CARROM_POCKET_R} fill="#111827" />
          ))}

          {/* Last striker path */}
          {s.lastShotPath.length >= 2 && (
            <polyline
              points={s.lastShotPath.map((pt) => `${pt.x},${pt.y}`).join(' ')}
              fill="none"
              stroke="#0284c7"
              strokeWidth={3}
              strokeDasharray="6 4"
            />
          )}

          {/* Coins */}
          {s.coins.map((c) =>
            !c.pocketed ? (
              <circle
                key={c.id}
                cx={c.x}
                cy={c.y}
                r={CARROM_COIN_R}
                fill={c.kind === 'queen' ? '#dc2626' : c.kind === 'white' ? '#f8fafc' : '#1e293b'}
                stroke={c.kind === 'white' ? '#94a3b8' : '#0f172a'}
                strokeWidth={2}
              />
            ) : null
          )}
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            <button type="button" disabled={!isMyTurn} onClick={() => setBaselineOffset((v) => Math.max(-140, v - 35))} style={{ minHeight: 44 }}>
              ◀ Slide
            </button>
            <button type="button" disabled={!isMyTurn} onClick={() => setBaselineOffset((v) => Math.min(140, v + 35))} style={{ minHeight: 44 }}>
              Slide ▶
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={!isMyTurn}
              onClick={() => {
                const target = s.coins.find((c) => !c.pocketed && (c.kind === mySide || c.kind === 'queen')) ?? { x: 300, y: 300 };
                strikeToward(target.x, target.y);
              }}
              style={{ minHeight: 44 }}
            >
              Aim & Strike
            </button>
          </div>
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
            s.players.map((p) => [
              p,
              playerSide(s.players, p) === 'white'
                ? s.whitePocketed + (s.queenState === 'covered-white' ? 3 : 0)
                : s.blackPocketed + (s.queenState === 'covered-black' ? 3 : 0),
            ])
          )}
          lobby={lobby}
        />
      )}
    </div>
  );
}
