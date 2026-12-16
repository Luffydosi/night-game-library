import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import type { DotsAndBoxesMove } from './rules';

const PLAYER_COLORS = ['#fb7185', '#38bdf8', '#34d399', '#fbbf24', '#c084fc'] as const;

export function DotsAndBoxesView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    hEdges: (number | null)[];
    vEdges: (number | null)[];
    boxes: (number | null)[];
    scores: Record<string, number>;
    currentPlayer: string;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;

  const openMoves: Array<{ label: string; kind: 'h' | 'v'; index: number }> = [];
  v.hEdges.forEach((val, idx) => {
    if (val === null) openMoves.push({ label: `H${idx + 1}`, kind: 'h', index: idx });
  });
  v.vEdges.forEach((val, idx) => {
    if (val === null) openMoves.push({ label: `V${idx + 1}`, kind: 'v', index: idx });
  });

  const claimEdge = (kind: 'h' | 'v', index: number) => {
    const claimed = kind === 'h' ? v.hEdges[index] !== null : v.vEdges[index] !== null;
    if (!isMyTurn || claimed) return;
    playGameSfx('tap');
    vibrateGame(12);
    onSendMove({ type: 'edge', kind, index } satisfies DotsAndBoxesMove);
  };

  const spacing = 64;
  const pad = 42;
  const size = pad * 2 + spacing * 4;

  return (
    <div className="game-stage-col">
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Dots &amp; Boxes</strong> ·{' '}
          {v.done ? 'Match Complete' : isMyTurn ? 'Your turn — tap any line' : `Turn: ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
        <span style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
          {v.players.map((p, idx) => (
            <span
              key={p}
              className="badge"
              style={{
                borderColor: PLAYER_COLORS[idx % PLAYER_COLORS.length],
                color: p === v.currentPlayer && !v.done ? PLAYER_COLORS[idx % PLAYER_COLORS.length] : 'var(--text-primary)',
              }}
            >
              {getDisplayName(lobby, p)}: {v.scores[p] ?? 0}
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0, maxWidth: 400 }}>
        <svg viewBox={`0 0 ${size} ${size}`} preserveAspectRatio="xMidYMid meet" aria-label="Dots and Boxes board">
          <rect x={8} y={8} width={size - 16} height={size - 16} rx={16} fill="#fefce8" stroke="#cbd5e1" strokeWidth={3} />
          {/* Subtle notebook grid lines */}
          {Array.from({ length: 5 }, (_, i) => (
            <g key={`grid-${i}`} opacity={0.18}>
              <line x1={pad} y1={pad + i * spacing} x2={pad + spacing * 4} y2={pad + i * spacing} stroke="#64748b" strokeDasharray="3 3" />
              <line x1={pad + i * spacing} y1={pad} x2={pad + i * spacing} y2={pad + spacing * 4} stroke="#64748b" strokeDasharray="3 3" />
            </g>
          ))}

          {/* Completed Boxes */}
          {v.boxes.map((owner, bIdx) => {
            if (owner === null) return null;
            const r = Math.floor(bIdx / 4);
            const c = bIdx % 4;
            const color = PLAYER_COLORS[owner % PLAYER_COLORS.length]!;
            const label = getDisplayName(lobby, v.players[owner])[0]?.toUpperCase() ?? `P${owner + 1}`;
            return (
              <g key={`box-${bIdx}`}>
                <rect
                  x={pad + c * spacing + 4}
                  y={pad + r * spacing + 4}
                  width={spacing - 8}
                  height={spacing - 8}
                  rx={6}
                  fill={color}
                  fillOpacity={0.28}
                />
                <text
                  x={pad + c * spacing + spacing / 2}
                  y={pad + r * spacing + spacing / 2 + 6}
                  textAnchor="middle"
                  fill={color}
                  fontSize="20"
                  fontWeight="800"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* Horizontal Edges */}
          {v.hEdges.map((owner, idx) => {
            const r = Math.floor(idx / 4);
            const c = idx % 4;
            const x1 = pad + c * spacing;
            const y = pad + r * spacing;
            const claimed = owner !== null;
            return (
              <g
                key={`he-${idx}`}
                style={{ cursor: isMyTurn && !claimed ? 'pointer' : 'default' }}
                onClick={() => claimEdge('h', idx)}
              >
                <line
                  x1={x1 + 8}
                  y1={y}
                  x2={x1 + spacing - 8}
                  y2={y}
                  stroke={claimed ? PLAYER_COLORS[owner! % PLAYER_COLORS.length] : '#cbd5e1'}
                  strokeWidth={claimed ? 7 : 4}
                  strokeLinecap="round"
                  strokeDasharray={claimed ? undefined : '4 5'}
                />
                <line x1={x1 + 6} y1={y} x2={x1 + spacing - 6} y2={y} stroke="transparent" strokeWidth={22} />
              </g>
            );
          })}

          {/* Vertical Edges */}
          {v.vEdges.map((owner, idx) => {
            const r = Math.floor(idx / 5);
            const c = idx % 5;
            const x = pad + c * spacing;
            const y1 = pad + r * spacing;
            const claimed = owner !== null;
            return (
              <g
                key={`ve-${idx}`}
                style={{ cursor: isMyTurn && !claimed ? 'pointer' : 'default' }}
                onClick={() => claimEdge('v', idx)}
              >
                <line
                  x1={x}
                  y1={y1 + 8}
                  x2={x}
                  y2={y1 + spacing - 8}
                  stroke={claimed ? PLAYER_COLORS[owner! % PLAYER_COLORS.length] : '#cbd5e1'}
                  strokeWidth={claimed ? 7 : 4}
                  strokeLinecap="round"
                  strokeDasharray={claimed ? undefined : '4 5'}
                />
                <line x1={x} y1={y1 + 6} x2={x} y2={y1 + spacing - 6} stroke="transparent" strokeWidth={22} />
              </g>
            );
          })}

          {/* Ink Dots */}
          {Array.from({ length: 25 }, (_, i) => {
            const r = Math.floor(i / 5);
            const c = i % 5;
            return (
              <circle
                key={`dot-${i}`}
                cx={pad + c * spacing}
                cy={pad + r * spacing}
                r={6}
                fill="#0f172a"
              />
            );
          })}
        </svg>
      </div>

      {openMoves.length > 0 && (
        <div className="wrap-controls" aria-label="Quick line buttons">
          {openMoves.slice(0, 6).map((m) => (
            <button
              key={m.label}
              type="button"
              className="btn-compact"
              disabled={!isMyTurn}
              onClick={() => claimEdge(m.kind, m.index)}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
