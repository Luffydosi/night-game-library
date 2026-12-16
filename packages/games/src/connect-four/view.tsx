import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import type { ConnectFourMove } from './rules';

const DISC_HEX = ['#ef4444', '#facc15', '#10b981', '#38bdf8'] as const;
const DISC_RING = ['#991b1b', '#a16207', '#047857', '#0369a1'] as const;

export function ConnectFourView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    rows: number;
    cols: number;
    board: (number | null)[];
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;

  const cell = 56;
  const pad = 16;
  const svgW = v.cols * cell + pad * 2;
  const svgH = v.rows * cell + pad * 2 + 28;

  const handleDrop = (col: number) => {
    if (!isMyTurn || v.board[col] !== null) return;
    playGameSfx('move');
    vibrateGame(14);
    onSendMove({ type: 'drop', col } satisfies ConnectFourMove);
  };

  return (
    <div className="game-stage-col">
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>{v.players.length > 2 ? 'Connect Four-Way' : 'Connect Four'}</strong> ·{' '}
          {v.done
            ? v.winner
              ? `Winner: ${getDisplayName(lobby, v.winner)}`
              : 'Draw!'
            : isMyTurn
              ? 'Your turn — tap a column'
              : `Waiting for ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
        <span style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
          {v.players.map((p, idx) => (
            <span
              key={p}
              className="badge"
              style={{
                borderColor: DISC_HEX[idx % DISC_HEX.length],
                color: p === v.currentPlayer && !v.done ? DISC_HEX[idx % DISC_HEX.length] : 'var(--text-secondary)',
              }}
            >
              {getDisplayName(lobby, p)}
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0, maxWidth: 460 }}>
        <svg viewBox={`0 0 ${svgW} ${svgH}`} preserveAspectRatio="xMidYMid meet" aria-label="Connect Four board">
          <defs>
            <linearGradient id="c4-rack" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>
          </defs>
          {/* Stand base */}
          <rect x={4} y={svgH - 18} width={svgW - 8} height={14} rx={7} fill="#1e3a8a" />
          {/* Blue rack */}
          <rect x={6} y={24} width={svgW - 12} height={v.rows * cell + pad * 2 - 4} rx={14} fill="url(#c4-rack)" stroke="#1e40af" strokeWidth={3} />

          {/* Column numbers & invisible column tap zones */}
          {Array.from({ length: v.cols }, (_, c) => {
            const cx = pad + c * cell + cell / 2;
            const open = v.board[c] === null && isMyTurn;
            return (
              <g
                key={`col-${c}`}
                style={{ cursor: open ? 'pointer' : 'default' }}
                onClick={() => handleDrop(c)}
              >
                <text
                  x={cx}
                  y={17}
                  textAnchor="middle"
                  fill={open ? '#fde047' : '#94a3b8'}
                  fontSize="13"
                  fontWeight="800"
                >
                  {open ? '▼' : c + 1}
                </text>
                <rect
                  x={pad + c * cell}
                  y={24}
                  width={cell}
                  height={v.rows * cell + pad * 2}
                  fill="transparent"
                />
              </g>
            );
          })}

          {/* Slots and discs */}
          {v.board.map((owner, idx) => {
            const r = Math.floor(idx / v.cols);
            const c = idx % v.cols;
            const cx = pad + c * cell + cell / 2;
            const cy = 24 + pad + r * cell + cell / 2;
            return (
              <g
                key={`slot-${idx}`}
                style={{ cursor: isMyTurn && v.board[c] === null ? 'pointer' : 'default' }}
                onClick={() => handleDrop(c)}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={21}
                  fill={owner === null ? '#0b1020' : DISC_HEX[owner % DISC_HEX.length]}
                  stroke={owner === null ? '#172554' : DISC_RING[owner % DISC_RING.length]}
                  strokeWidth={3}
                />
                {owner !== null && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={13}
                    fill="none"
                    stroke="rgba(255,255,255,0.3)"
                    strokeWidth={2}
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="wrap-controls">
        {Array.from({ length: v.cols }, (_, c) => (
          <button
            key={`drop-${c}`}
            type="button"
            className={isMyTurn && v.board[c] === null ? 'btn-primary' : ''}
            disabled={!isMyTurn || v.board[c] !== null}
            onClick={() => handleDrop(c)}
            aria-label={`Drop in column ${c + 1}`}
          >
            ↓ {c + 1}
          </button>
        ))}
      </div>
    </div>
  );
}
