import { useState } from 'react';
import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { formatOutcomeWithNames } from '../shared/ScorePodium';
import {
  AZUL_COLORS,
  AZUL_WALL_PATTERN,
  canPlaceAzulColorOnLine,
  type AzulColor,
  type AzulMove,
  type AzulPlayerBoard,
} from './rules';

const TILE_COLOR: Record<AzulColor, string> = {
  blue: '#2563eb',
  yellow: '#eab308',
  red: '#dc2626',
  black: '#1e293b',
  teal: '#14b8a6',
};

export function AzulView({ view, userId, lobby, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    currentPlayer: string;
    factories: AzulColor[][];
    center: AzulColor[];
    firstMarkerAvailable: boolean;
    boards: Record<string, AzulPlayerBoard>;
    round: number;
    done: boolean;
    lastAction: string;
  };

  const [picked, setPicked] = useState<{ source: 'center' | number; color: AzulColor } | null>(null);
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const myBoard = v.boards[userId];

  const handlePlace = (targetLine: 'floor' | 0 | 1 | 2 | 3 | 4) => {
    if (!picked || !isMyTurn) return;
    onSendMove({
      type: 'draft',
      source: picked.source,
      color: picked.color,
      targetLine,
    } satisfies AzulMove);
    setPicked(null);
  };

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.35rem',
        overflow: 'hidden',
        padding: '0.15rem',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.3rem', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', flexShrink: 0 }}>
        <span>
          Round {v.round} ·{' '}
          {v.done
            ? 'Match Complete!'
            : isMyTurn
              ? picked
                ? `Picked ${picked.color} — choose row or Floor`
                : 'Your turn — pick factory/center color'
              : `Waiting for ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
        <span style={{ color: 'var(--accent-primary)' }}>{formatOutcomeWithNames(lobby, v.lastAction) ?? v.lastAction}</span>
      </div>

      {/* Player's 5x5 Wall SVG always visible in board area */}
      {myBoard && (
        <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
          <svg viewBox="0 0 160 160" role="img" aria-label="Azul 5x5 Wall">
            <rect x="0" y="0" width="160" height="160" rx="10" fill="#0f172a" stroke="#334155" strokeWidth="2" />
            {AZUL_WALL_PATTERN.map((rowPat, r) =>
              rowPat.map((color, c) => {
                const filled = myBoard.wall[r]![c]!;
                const x = 10 + c * 28;
                const y = 10 + r * 28;
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={x}
                    y={y}
                    width="24"
                    height="24"
                    rx="4"
                    fill={TILE_COLOR[color]}
                    fillOpacity={filled ? 1 : 0.22}
                    stroke={filled ? '#ffffff' : '#475569'}
                    strokeWidth={filled ? 2 : 1}
                  />
                );
              }),
            )}
          </svg>
        </div>
      )}

      {/* Scrollable Factories, Center & Pattern Line controls */}
      <div style={{ maxHeight: '55%', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.3rem', flexShrink: 0 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
          {v.factories.map((fac, fIdx) => (
            <div
              key={fIdx}
              className="card"
              style={{ padding: '0.25rem', display: 'flex', flexWrap: 'wrap', gap: '0.2rem', alignItems: 'center' }}
            >
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>F{fIdx + 1}</span>
              {fac.length === 0 ? (
                <span style={{ fontSize: '11px', opacity: 0.4 }}>—</span>
              ) : (
                Array.from(new Set(fac)).map((color) => {
                  const count = fac.filter((c) => c === color).length;
                  const isSel = picked?.source === fIdx && picked.color === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      data-factory={fIdx}
                      data-color={color}
                      disabled={!isMyTurn}
                      onClick={() => setPicked({ source: fIdx, color })}
                      style={{
                        background: TILE_COLOR[color],
                        color: color === 'yellow' ? '#0f172a' : '#ffffff',
                        border: isSel ? '3px solid #ffffff' : '1px solid rgba(255,255,255,0.35)',
                        padding: '0.2rem 0.45rem',
                      }}
                    >
                      {color.slice(0, 2).toUpperCase()}×{count}
                    </button>
                  );
                })
              )}
            </div>
          ))}

          <div className="card" style={{ padding: '0.25rem', display: 'flex', flexWrap: 'wrap', gap: '0.2rem', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              Ctr{v.firstMarkerAvailable ? '(-1)' : ''}
            </span>
            {v.center.length === 0 ? (
              <span style={{ fontSize: '11px', opacity: 0.4 }}>—</span>
            ) : (
              Array.from(new Set(v.center)).map((color) => {
                const count = v.center.filter((c) => c === color).length;
                const isSel = picked?.source === 'center' && picked.color === color;
                return (
                  <button
                    key={color}
                    type="button"
                    data-factory="center"
                    data-color={color}
                    disabled={!isMyTurn}
                    onClick={() => setPicked({ source: 'center', color })}
                    style={{
                      background: TILE_COLOR[color],
                      color: color === 'yellow' ? '#0f172a' : '#ffffff',
                      border: isSel ? '3px solid #ffffff' : '1px solid rgba(255,255,255,0.35)',
                      padding: '0.2rem 0.45rem',
                    }}
                  >
                    {color.slice(0, 2).toUpperCase()}×{count}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {myBoard && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
            {([0, 1, 2, 3, 4] as const).map((r) => {
              const line = myBoard.patternLines[r]!;
              const legal = picked ? canPlaceAzulColorOnLine(myBoard, r, picked.color) : false;
              return (
                <button
                  key={r}
                  type="button"
                  data-line={r}
                  disabled={!isMyTurn || !picked || !legal}
                  onClick={() => handlePlace(r)}
                  className={legal ? 'btn-primary btn-compact' : 'btn-compact'}
                >
                  R{r + 1}:{line.color ? line.color.slice(0, 2).toUpperCase() : ''}{line.count}/{r + 1}
                </button>
              );
            })}
            <button
              type="button"
              data-line="floor"
              className="btn-danger btn-compact"
              disabled={!isMyTurn || !picked}
              onClick={() => handlePlace('floor')}
            >
              Floor({myBoard.floorCount})
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
