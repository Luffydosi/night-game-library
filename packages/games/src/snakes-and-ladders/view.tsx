import type { GameViewProps } from '../views';
import { BOARD_PLAYER_HEX, DieSvg, getDisplayName } from '../shared/BoardArt';
import { formatOutcomeWithNames } from '../shared/ScorePodium';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import { LADDERS, SNAKES, type SnakesAndLaddersMove } from './rules';

function sqToCenter(sq: number): { x: number; y: number } {
  const clamped = Math.max(1, Math.min(100, sq));
  const zero = clamped - 1;
  const rowFromBottom = Math.floor(zero / 10);
  const colInRow = zero % 10;
  const col = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow;
  const row = 9 - rowFromBottom;
  return { x: col * 50 + 25, y: row * 50 + 25 };
}

const SQ_PALETTE = ['#fef9c3', '#dbeafe', '#dcfce7', '#fce7f3', '#fef3c7'];

export function SnakesAndLaddersView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    positions: number[];
    currentPlayer: string;
    lastRoll: number | null;
    lastEvent: string | null;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;

  return (
    <div className="game-stage-col">
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Snakes &amp; Ladders</strong> ·{' '}
          {v.done
            ? `Winner: ${getDisplayName(lobby, v.winner)}`
            : isMyTurn
              ? 'Your turn — Roll the die!'
              : `Turn: ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
        {v.lastEvent && (
          <span className="badge badge-warn">{formatOutcomeWithNames(lobby, v.lastEvent)}</span>
        )}
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0, maxWidth: 440 }}>
        <svg viewBox="0 0 500 500" preserveAspectRatio="xMidYMid meet" aria-label="Snakes and Ladders 10x10 board">
          <rect x={0} y={0} width={500} height={500} rx={12} fill="#78350f" />
          {/* Squares 1..100 */}
          {Array.from({ length: 100 }, (_, i) => {
            const sq = i + 1;
            const c = sqToCenter(sq);
            const x = c.x - 25;
            const y = c.y - 25;
            return (
              <g key={sq}>
                <rect
                  x={x + 1}
                  y={y + 1}
                  width={48}
                  height={48}
                  fill={sq === 100 ? '#facc15' : SQ_PALETTE[(sq * 7 + Math.floor((sq - 1) / 10)) % SQ_PALETTE.length]}
                  stroke="#92400e"
                  strokeWidth={1}
                />
                <text
                  x={x + 5}
                  y={y + 14}
                  fontSize="10"
                  fontWeight="700"
                  fill="#334155"
                >
                  {sq}
                </text>
              </g>
            );
          })}

          {/* Ladders */}
          {Object.entries(LADDERS).map(([fromStr, to]) => {
            const a = sqToCenter(Number(fromStr));
            const b = sqToCenter(to);
            const angle = Math.atan2(b.y - a.y, b.x - a.x);
            const nx = -Math.sin(angle) * 6;
            const ny = Math.cos(angle) * 6;
            const steps = Math.max(3, Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / 22));
            return (
              <g key={`lad-${fromStr}`} opacity={0.9}>
                <line x1={a.x - nx} y1={a.y - ny} x2={b.x - nx} y2={b.y - ny} stroke="#92400e" strokeWidth={3.5} strokeLinecap="round" />
                <line x1={a.x + nx} y1={a.y + ny} x2={b.x + nx} y2={b.y + ny} stroke="#92400e" strokeWidth={3.5} strokeLinecap="round" />
                {Array.from({ length: steps - 1 }, (_, k) => {
                  const t = (k + 1) / steps;
                  const rx = a.x + (b.x - a.x) * t;
                  const ry = a.y + (b.y - a.y) * t;
                  return (
                    <line key={k} x1={rx - nx} y1={ry - ny} x2={rx + nx} y2={ry + ny} stroke="#b45309" strokeWidth={2.5} />
                  );
                })}
              </g>
            );
          })}

          {/* Snakes */}
          {Object.entries(SNAKES).map(([fromStr, to], idx) => {
            const a = sqToCenter(Number(fromStr));
            const b = sqToCenter(to);
            const mx = (a.x + b.x) / 2 + (idx % 2 === 0 ? 22 : -22);
            const my = (a.y + b.y) / 2 - 14;
            const color = idx % 2 === 0 ? '#dc2626' : '#7c3aed';
            return (
              <g key={`snk-${fromStr}`} opacity={0.88}>
                <path
                  d={`M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`}
                  fill="none"
                  stroke={color}
                  strokeWidth={6}
                  strokeLinecap="round"
                />
                <path
                  d={`M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`}
                  fill="none"
                  stroke="#fde047"
                  strokeWidth={2}
                  strokeDasharray="4 6"
                />
                <circle cx={a.x} cy={a.y} r={7} fill={color} stroke="#0f172a" strokeWidth={1.5} />
              </g>
            );
          })}

          {/* Player pawns */}
          {v.players.map((p, i) => {
            const pos = v.positions[i] ?? 0;
            const center = pos <= 0 ? { x: 18 + i * 16, y: 486 } : sqToCenter(pos);
            const offX = ((i % 2) - 0.5) * 14;
            const offY = (Math.floor(i / 2) - 0.5) * 12;
            const color = BOARD_PLAYER_HEX[i % BOARD_PLAYER_HEX.length]!;
            return (
              <g key={p} transform={`translate(${center.x + (pos > 0 ? offX : 0)}, ${center.y + (pos > 0 ? offY : 0)})`}>
                <circle r={9.5} fill={color} stroke="#ffffff" strokeWidth={2.5} />
                <text y={3.5} textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="800">
                  {getDisplayName(lobby, p).slice(0, 1).toUpperCase()}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="wrap-controls" style={{ gap: '0.6rem' }}>
        {v.lastRoll !== null && <DieSvg face={v.lastRoll} size={42} />}
        <button
          type="button"
          className="btn-primary"
          disabled={!isMyTurn}
          onClick={() => {
            playGameSfx('dice');
            vibrateGame(16);
            onSendMove({ type: 'roll' } satisfies SnakesAndLaddersMove);
          }}
        >
          Roll Die {v.lastRoll ? `(Last: ${v.lastRoll})` : ''}
        </button>
        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          {v.players.map((p, i) => (
            <span key={p} className="badge" style={{ borderColor: BOARD_PLAYER_HEX[i % BOARD_PLAYER_HEX.length] }}>
              {getDisplayName(lobby, p)}: Sq {v.positions[i] ?? 0}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
