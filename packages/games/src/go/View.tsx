import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import type { GoMove } from './rules';

export function GoView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    size: number;
    board: (number | null)[];
    currentPlayer: string;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;
  const pad = 28;
  const step = 34;
  const boardPx = pad * 2 + (v.size - 1) * step;
  const hoshiCoords =
    v.size === 9
      ? [[2, 2], [2, 6], [4, 4], [6, 2], [6, 6]]
      : v.size === 13
        ? [[3, 3], [3, 9], [6, 6], [9, 3], [9, 9]]
        : [[3, 3], [3, 9], [3, 15], [9, 3], [9, 9], [9, 15], [15, 3], [15, 9], [15, 15]];

  return (
    <div className="game-stage-col">
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Go ({v.size}×{v.size})</strong> ·{' '}
          {v.done
            ? 'Match Complete'
            : isMyTurn
              ? 'Your turn — place a stone or pass'
              : `Turn: ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0, maxWidth: 420 }}>
        <svg viewBox={`0 0 ${boardPx} ${boardPx}`} preserveAspectRatio="xMidYMid meet" aria-label={`Go ${v.size}x${v.size} board`}>
          {/* Kaya wood surface */}
          <rect x={0} y={0} width={boardPx} height={boardPx} rx={10} fill="#eab354" stroke="#78350f" strokeWidth={4} />
          {/* Grid lines */}
          {Array.from({ length: v.size }, (_, i) => (
            <g key={`lines-${i}`}>
              <line x1={pad} y1={pad + i * step} x2={pad + (v.size - 1) * step} y2={pad + i * step} stroke="#292524" strokeWidth={1.3} />
              <line x1={pad + i * step} y1={pad} x2={pad + i * step} y2={pad + (v.size - 1) * step} stroke="#292524" strokeWidth={1.3} />
            </g>
          ))}
          {/* Hoshi star points */}
          {hoshiCoords.map(([r, c], idx) => (
            <circle key={`hs-${idx}`} cx={pad + c! * step} cy={pad + r! * step} r={3.5} fill="#1c1917" />
          ))}

          {/* Intersections & Stones */}
          {v.board.map((cell, idx) => {
            const r = Math.floor(idx / v.size);
            const c = idx % v.size;
            const cx = pad + c * step;
            const cy = pad + r * step;
            return (
              <g
                key={idx}
                data-cell={idx}
                style={{ cursor: isMyTurn && cell === null ? 'pointer' : 'default' }}
                onClick={() => {
                  if (!isMyTurn || cell !== null) return;
                  playGameSfx('tap');
                  vibrateGame(12);
                  onSendMove({ type: 'place', row: r, col: c } satisfies GoMove);
                }}
              >
                <circle cx={cx} cy={cy} r={step * 0.44} fill="transparent" />
                {cell !== null && (
                  <g>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={step * 0.42}
                      fill={cell === 0 ? '#0f172a' : '#f8fafc'}
                      stroke={cell === 0 ? '#020617' : '#94a3b8'}
                      strokeWidth={1.5}
                    />
                    <circle cx={cx - step * 0.12} cy={cy - step * 0.12} r={step * 0.1} fill="rgba(255,255,255,0.3)" />
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {isMyTurn && (
        <button
          type="button"
          className="btn-teal"
          onClick={() => {
            playGameSfx('tap');
            onSendMove({ type: 'pass' } satisfies GoMove);
          }}
        >
          Pass
        </button>
      )}
    </div>
  );
}
