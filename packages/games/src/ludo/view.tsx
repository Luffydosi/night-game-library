import type { GameViewProps } from '../views';
import { DieSvg, getDisplayName } from '../shared/BoardArt';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import { getLegalLudoTokens, getOuterSquare, LUDO_SAFE_SQUARES, type LudoMove } from './rules';

const LUDO_COLORS = ['#ef4444', '#22c55e', '#eab308', '#3b82f6'] as const;

// Official 15x15 Ludo outer perimeter 52 squares [row, col]
const OUTER_CELLS: ReadonlyArray<readonly [number, number]> = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0], [6, 0],
];

const HOME_LANES: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]], // P0 Left-Red
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]], // P1 Top-Green
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]], // P2 Right-Yellow
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]], // P3 Bottom-Blue
];

const YARD_OFFSETS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[1.7, 1.7], [4.3, 1.7], [1.7, 4.3], [4.3, 4.3]],
  [[1.7, 10.7], [4.3, 10.7], [1.7, 13.3], [4.3, 13.3]],
  [[10.7, 10.7], [13.3, 10.7], [10.7, 13.3], [13.3, 13.3]],
  [[10.7, 1.7], [13.3, 1.7], [10.7, 4.3], [13.3, 4.3]],
];

function tokenCoords(pIdx: number, tokenIdx: number, prog: number): { x: number; y: number } {
  const cell = 30;
  if (prog < 0) {
    const [r, c] = YARD_OFFSETS[pIdx % 4]![tokenIdx % 4]!;
    return { x: c * cell, y: r * cell };
  }
  if (prog >= 56) {
    const homeOffsets = [
      [7 * cell, 6.4 * cell],
      [7.6 * cell, 7 * cell],
      [8.2 * cell, 7.6 * cell],
      [6.4 * cell, 7.6 * cell],
    ];
    const [hx, hy] = homeOffsets[pIdx % 4]!;
    return { x: hx + (tokenIdx - 1.5) * 4, y: hy };
  }
  if (prog >= 51) {
    const [r, c] = HOME_LANES[pIdx % 4]![prog - 51]!;
    return { x: c * cell + cell / 2, y: r * cell + cell / 2 };
  }
  const sq = getOuterSquare(pIdx % 4, prog) ?? 0;
  const [r, c] = OUTER_CELLS[sq % 52]!;
  return { x: c * cell + cell / 2, y: r * cell + cell / 2 };
}

export function LudoView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    tokens: number[][];
    currentPlayer: string;
    phase: 'roll' | 'move';
    lastRoll: number | null;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;
  const myIdx = v.players.indexOf(userId);
  const myTokens = myIdx >= 0 ? v.tokens[myIdx] ?? [] : [];
  const legalTokens =
    isMyTurn && v.phase === 'move' && v.lastRoll !== null
      ? getLegalLudoTokens(myTokens, v.lastRoll)
      : [];

  const cell = 30;
  const boardPx = 15 * cell;

  return (
    <div className="game-stage-col">
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Ludo</strong> ·{' '}
          {v.done
            ? `Winner: ${getDisplayName(lobby, v.winner)}`
            : isMyTurn
              ? v.phase === 'roll'
                ? 'Your turn — Roll the die'
                : `Rolled ${v.lastRoll} — Pick a token`
              : `Turn: ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
        <span style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
          {v.players.map((p, idx) => (
            <span key={p} className="badge" style={{ borderColor: LUDO_COLORS[idx % 4] }}>
              {getDisplayName(lobby, p)}
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0, maxWidth: 420 }}>
        <svg viewBox={`0 0 ${boardPx} ${boardPx}`} preserveAspectRatio="xMidYMid meet" aria-label="Ludo board">
          <rect x={0} y={0} width={boardPx} height={boardPx} rx={10} fill="#ffffff" stroke="#0f172a" strokeWidth={4} />

          {/* 4 Corner Yards */}
          <rect x={0} y={0} width={6 * cell} height={6 * cell} fill={LUDO_COLORS[0]} stroke="#0f172a" strokeWidth={2} />
          <rect x={9 * cell} y={0} width={6 * cell} height={6 * cell} fill={LUDO_COLORS[1]} stroke="#0f172a" strokeWidth={2} />
          <rect x={9 * cell} y={9 * cell} width={6 * cell} height={6 * cell} fill={LUDO_COLORS[2]} stroke="#0f172a" strokeWidth={2} />
          <rect x={0} y={9 * cell} width={6 * cell} height={6 * cell} fill={LUDO_COLORS[3]} stroke="#0f172a" strokeWidth={2} />
          {[[cell, cell], [10 * cell, cell], [10 * cell, 10 * cell], [cell, 10 * cell]].map(([yx, yy], idx) => (
            <rect key={idx} x={yx} y={yy} width={4 * cell} height={4 * cell} rx={10} fill="#ffffff" stroke="#0f172a" strokeWidth={2} />
          ))}

          {/* 52 Outer Cells */}
          {OUTER_CELLS.map(([r, c], sqIdx) => {
            const startOwner = [0, 13, 26, 39].indexOf(sqIdx);
            const isSafe = LUDO_SAFE_SQUARES.has(sqIdx);
            return (
              <g key={`sq-${sqIdx}`}>
                <rect
                  x={c * cell}
                  y={r * cell}
                  width={cell}
                  height={cell}
                  fill={startOwner >= 0 ? LUDO_COLORS[startOwner] : isSafe ? '#f1f5f9' : '#ffffff'}
                  stroke="#64748b"
                  strokeWidth={1}
                />
                {isSafe && (
                  <polygon
                    points="0,-7 2,-2 7,-2 3,1 4.5,6.5 0,3.2 -4.5,6.5 -3,1 -7,-2 -2,-2"
                    transform={`translate(${c * cell + cell / 2}, ${r * cell + cell / 2})`}
                    fill={startOwner >= 0 ? '#ffffff' : '#64748b'}
                  />
                )}
              </g>
            );
          })}

          {/* 4 Colored Home Columns */}
          {HOME_LANES.map((cells, pIdx) =>
            cells.map(([r, c], k) => (
              <rect
                key={`hl-${pIdx}-${k}`}
                x={c * cell}
                y={r * cell}
                width={cell}
                height={cell}
                fill={LUDO_COLORS[pIdx]}
                fillOpacity={0.85}
                stroke="#475569"
                strokeWidth={1}
              />
            ))
          )}

          {/* Center Home Triangles */}
          <polygon points={`${6 * cell},${6 * cell} ${9 * cell},${6 * cell} ${7.5 * cell},${7.5 * cell}`} fill={LUDO_COLORS[1]} stroke="#0f172a" />
          <polygon points={`${9 * cell},${6 * cell} ${9 * cell},${9 * cell} ${7.5 * cell},${7.5 * cell}`} fill={LUDO_COLORS[2]} stroke="#0f172a" />
          <polygon points={`${6 * cell},${9 * cell} ${9 * cell},${9 * cell} ${7.5 * cell},${7.5 * cell}`} fill={LUDO_COLORS[3]} stroke="#0f172a" />
          <polygon points={`${6 * cell},${6 * cell} ${6 * cell},${9 * cell} ${7.5 * cell},${7.5 * cell}`} fill={LUDO_COLORS[0]} stroke="#0f172a" />

          {/* Tokens */}
          {v.players.map((p, pIdx) =>
            (v.tokens[pIdx] ?? []).map((prog, ti) => {
              const pt = tokenCoords(pIdx, ti, prog);
              const color = LUDO_COLORS[pIdx % 4]!;
              const isMine = pIdx === myIdx && legalTokens.includes(ti);
              return (
                <g
                  key={`tk-${p}-${ti}`}
                  transform={`translate(${pt.x}, ${pt.y})`}
                  style={{ cursor: isMine ? 'pointer' : 'default' }}
                  onClick={() => {
                    if (!isMine) return;
                    playGameSfx('move');
                    vibrateGame(14);
                    onSendMove({ type: 'move', tokenIndex: ti } satisfies LudoMove);
                  }}
                >
                  <circle
                    r={isMine ? 11.5 : 9}
                    fill={color}
                    stroke={isMine ? '#fef08a' : '#0f172a'}
                    strokeWidth={isMine ? 3 : 2}
                  />
                  <text y={3.5} textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="800">
                    {ti + 1}
                  </text>
                </g>
              );
            })
          )}
        </svg>
      </div>

      <div className="wrap-controls" style={{ gap: '0.5rem' }}>
        {v.lastRoll !== null && <DieSvg face={v.lastRoll} size={42} />}
        {v.phase === 'roll' ? (
          <button
            type="button"
            className="btn-primary"
            disabled={!isMyTurn}
            onClick={() => {
              playGameSfx('dice');
              vibrateGame(16);
              onSendMove({ type: 'roll' } satisfies LudoMove);
            }}
          >
            Roll Die {v.lastRoll ? `(Last: ${v.lastRoll})` : ''}
          </button>
        ) : (
          [0, 1, 2, 3].map((ti) => (
            <button
              key={ti}
              type="button"
              className={isMyTurn && legalTokens.includes(ti) ? 'btn-primary' : ''}
              disabled={!isMyTurn || !legalTokens.includes(ti)}
              onClick={() => {
                playGameSfx('move');
                vibrateGame(14);
                onSendMove({ type: 'move', tokenIndex: ti } satisfies LudoMove);
              }}
            >
              Token {ti + 1}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
