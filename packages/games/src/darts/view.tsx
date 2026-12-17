import React, { useState } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, playerLabel } from '../shared/ScorePodium';
import { readNormalizedSvgPoint } from '../shared/liveInput';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import {
  DARTBOARD_SECTORS,
  sectorTargetPoint,
  type DartsState,
} from './rules';

function polarToSvg(normX: number, normY: number): { cx: number; cy: number } {
  return { cx: 210 + normX * 175, cy: 210 + normY * 175 };
}

function wedgePath(idx: number, innerR: number, outerR: number): string {
  const startDeg = idx * 18 - 9;
  const endDeg = idx * 18 + 9;
  const rad = (d: number) => (d * Math.PI) / 180;
  const x1 = 210 + Math.sin(rad(startDeg)) * outerR;
  const y1 = 210 - Math.cos(rad(startDeg)) * outerR;
  const x2 = 210 + Math.sin(rad(endDeg)) * outerR;
  const y2 = 210 - Math.cos(rad(endDeg)) * outerR;
  const x3 = 210 + Math.sin(rad(endDeg)) * innerR;
  const y3 = 210 - Math.cos(rad(endDeg)) * innerR;
  const x4 = 210 + Math.sin(rad(startDeg)) * innerR;
  const y4 = 210 - Math.cos(rad(startDeg)) * innerR;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${outerR} ${outerR} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} L ${x3.toFixed(1)} ${y3.toFixed(1)} A ${innerR} ${innerR} 0 0 0 ${x4.toFixed(1)} ${y4.toFixed(1)} Z`;
}

export function DartsView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const s = view as DartsState;
  const activePlayer = s.players[s.turnIndex]!;
  const isMyTurn = activePlayer === userId && !s.done && canAct && !movePending;
  const [aim, setAim] = useState<{ x: number; y: number }>(() => sectorTargetPoint(20, 0.565));

  const throwAt = (x: number, y: number) => {
    if (!isMyTurn) return;
    playGameSfx(x === 0 && y === 0 ? 'score' : 'hit');
    vibrateGame(12);
    setAim({ x, y });
    onSendMove({ type: 'throw', targetX: x, targetY: y });
  };

  const handleBoardClick = (e: { currentTarget: unknown; clientX: number; clientY: number }) => {
    const norm = readNormalizedSvgPoint(e.currentTarget, e.clientX, e.clientY);
    if (!norm) return;
    const x = ((norm.x * 420) - 210) / 175;
    const y = ((norm.y * 420) - 210) / 175;
    throwAt(Number(x.toFixed(3)), Number(y.toFixed(3)));
  };

  const aimSvg = polarToSvg(aim.x, aim.y);
  const checkoutVal = s.remaining[activePlayer] ?? 501;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', height: '100%', minHeight: 0 }}>
      <div className="banner">
        <span>
          <strong>Darts 501</strong> ({s.doubleOut ? 'Double-Out' : 'Straight-Out'}) · Rd {s.round} ·{' '}
          {isMyTurn ? 'Your turn' : `${playerLabel(lobby, activePlayer)}'s turn`} ({s.dartsLeftInTurn} left)
        </span>
        <span style={{ fontSize: 'var(--text-xs)' }}>{s.lastMessage}</span>
      </div>

      {/* Player remaining scoreboard */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', flexShrink: 0 }}>
        {s.players.map((p) => (
          <div
            key={p}
            className="badge"
            style={{
              background: p === activePlayer && !s.done ? 'rgba(224, 159, 62, 0.2)' : undefined,
              borderColor: p === activePlayer && !s.done ? '#e09f3e' : undefined,
            }}
          >
            <span>{playerLabel(lobby, p)}:</span>
            <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{s.remaining[p] ?? 501}</strong>
          </div>
        ))}
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg
          viewBox="0 0 420 420"
          preserveAspectRatio="xMidYMid meet"
          aria-label="501 Dartboard"
          style={{ background: '#0f172a', borderRadius: 16, cursor: isMyTurn ? 'crosshair' : 'default' }}
          onClick={handleBoardClick}
        >
          <circle cx={210} cy={210} r={195} fill="#090d16" stroke="#334155" strokeWidth={3} />
          {DARTBOARD_SECTORS.map((sector, idx) => {
            const dark = idx % 2 === 0;
            const labelAngle = (idx * 18 * Math.PI) / 180;
            const lx = 210 + Math.sin(labelAngle) * 180;
            const ly = 210 - Math.cos(labelAngle) * 180;
            return (
              <g key={sector}>
                {/* Outer Single */}
                <path d={wedgePath(idx, 107, 147)} fill={dark ? '#111827' : '#f3ead8'} stroke="#475569" strokeWidth={0.7} />
                {/* Double Ring */}
                <path d={wedgePath(idx, 147, 163)} fill={dark ? '#dc2626' : '#16a34a'} stroke="#475569" strokeWidth={0.7} />
                {/* Inner Single */}
                <path d={wedgePath(idx, 24.5, 91)} fill={dark ? '#111827' : '#f3ead8'} stroke="#475569" strokeWidth={0.7} />
                {/* Triple Ring */}
                <path d={wedgePath(idx, 91, 107)} fill={dark ? '#dc2626' : '#16a34a'} stroke="#475569" strokeWidth={0.7} />
                <text
                  x={lx}
                  y={ly + 4}
                  textAnchor="middle"
                  fill="#e2e8f0"
                  fontSize={12}
                  fontWeight={700}
                  pointerEvents="none"
                >
                  {sector}
                </text>
              </g>
            );
          })}
          {/* Outer Bull (25) & Inner Bull (50) */}
          <circle cx={210} cy={210} r={24.5} fill="#16a34a" stroke="#475569" strokeWidth={1} />
          <circle cx={210} cy={210} r={10.5} fill="#dc2626" stroke="#475569" strokeWidth={1} />

          {/* Recent visit darts */}
          {s.lastVisit.map((d, idx) => {
            const pt = polarToSvg(d.x, d.y);
            return (
              <circle
                key={`${d.playerId}-${idx}`}
                cx={pt.cx}
                cy={pt.cy}
                r={5.5}
                fill={d.busted ? '#f87171' : '#38bdf8'}
                stroke="#ffffff"
                strokeWidth={2}
                pointerEvents="none"
              />
            );
          })}

          {/* Crosshair */}
          {isMyTurn && (
            <g pointerEvents="none">
              <circle cx={aimSvg.cx} cy={aimSvg.cy} r={8} fill="none" stroke="#fbbf24" strokeWidth={2} />
              <circle cx={aimSvg.cx} cy={aimSvg.cy} r={2} fill="#fbbf24" />
            </g>
          )}
        </svg>
      </div>

      {!s.done ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            <button
              type="button"
              className="btn-primary"
              disabled={!isMyTurn}
              onClick={() => {
                const pt = checkoutVal <= 40 && checkoutVal % 2 === 0
                  ? sectorTargetPoint(checkoutVal / 2, 0.885)
                  : checkoutVal === 50
                    ? { x: 0, y: 0 }
                    : sectorTargetPoint(20, 0.565);
                throwAt(pt.x, pt.y);
              }}
              style={{ minHeight: 44 }}
            >
              {checkoutVal <= 40 && checkoutVal % 2 === 0 ? `Aim D${checkoutVal / 2}` : checkoutVal === 50 ? 'Aim Bull (50)' : 'Aim T20'}
            </button>
            <button
              type="button"
              disabled={!isMyTurn}
              onClick={() => throwAt(0, 0)}
              style={{ minHeight: 44 }}
            >
              Bull
            </button>
            <button
              type="button"
              disabled={!isMyTurn}
              onClick={() => {
                const pt = sectorTargetPoint(19, 0.565);
                throwAt(pt.x, pt.y);
              }}
              style={{ minHeight: 44 }}
            >
              T19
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
              Forfeit
            </button>
          )}
        </div>
      ) : (
        <ScorePodium
          players={s.players}
          scores={Object.fromEntries(s.players.map((p) => [p, Math.max(0, 501 - (s.remaining[p] ?? 501))]))}
          lobby={lobby}
        />
      )}
    </div>
  );
}
