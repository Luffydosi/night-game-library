import type { GameViewProps } from '../views';
import { BOARD_PLAYER_HEX, getDisplayName } from '../shared/BoardArt';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import type { BookCricketMove } from './rules';

export function BookCricketView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    runs: number[];
    wickets: number[];
    balls: number[];
    currentPlayer: string;
    lastPage: number | null;
    lastOutcome: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;
  const digit = v.lastPage !== null ? v.lastPage % 10 : null;

  return (
    <div className="game-stage-col" style={{ justifyContent: 'center' }}>
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Book Cricket</strong> ·{' '}
          {v.done ? 'Innings Complete!' : isMyTurn ? 'Your turn to bat!' : `Batting: ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
        {v.lastOutcome && <span className="badge badge-warn">{v.lastOutcome}</span>}
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0, width: '100%', maxWidth: 360 }}>
        <svg viewBox="0 0 360 190" preserveAspectRatio="xMidYMid meet" aria-label="Open book page">
          <rect x={8} y={12} width={344} height={166} rx={12} fill="#78350f" stroke="#451a03" strokeWidth={3} />
          <rect x={20} y={20} width={158} height={150} rx={4} fill="#fffbeb" stroke="#d6d3d1" />
          <rect x={182} y={20} width={158} height={150} rx={4} fill="#fefce8" stroke="#d6d3d1" />
          <line x1={180} y1={16} x2={180} y2={174} stroke="#94a3b8" strokeWidth={3} />
          {[46, 66, 86, 106, 126].map((ly) => (
            <g key={ly} opacity={0.35}>
              <line x1={34} y1={ly} x2={162} y2={ly} stroke="#64748b" strokeWidth={2} />
              <line x1={196} y1={ly} x2={324} y2={ly} stroke="#64748b" strokeWidth={2} />
            </g>
          ))}
          <text x={34} y={38} fill="#64748b" fontSize="11" fontWeight="700">
            Pg {v.lastPage !== null ? v.lastPage - 1 : '—'}
          </text>
          <text x={324} y={38} textAnchor="end" fill="#0f172a" fontSize="15" fontWeight="900">
            {v.lastPage !== null ? `Pg ${v.lastPage}` : 'Open Book'}
          </text>
          <text x={260} y={115} textAnchor="middle" fill={digit === 0 || digit === 8 ? '#dc2626' : '#059669'} fontSize="28" fontWeight="900">
            {v.lastPage === null ? 'Ready' : digit === 0 ? 'OUT!' : digit === 8 ? 'DOT' : `+${digit}`}
          </text>
        </svg>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(115px, 1fr))', gap: '0.25rem', width: '100%', maxWidth: 460, flexShrink: 0 }}>
        {v.players.map((p, i) => (
          <div
            key={p}
            className="card"
            style={{
              padding: '0.28rem 0.45rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderColor: p === v.currentPlayer && !v.done ? BOARD_PLAYER_HEX[i % BOARD_PLAYER_HEX.length] : undefined,
            }}
          >
            <strong style={{ fontSize: 'var(--text-xs)' }}>{getDisplayName(lobby, p)}</strong>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--accent-teal)' }}>
              {v.runs[i] ?? 0}/{v.wickets[i] ?? 0} ({v.balls[i] ?? 0}b)
            </span>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="btn-primary"
        disabled={!isMyTurn}
        onClick={() => {
          playGameSfx('card');
          vibrateGame(12);
          onSendMove({ type: 'bat' } satisfies BookCricketMove);
        }}
      >
        Open Page (Bat)
      </button>
    </div>
  );
}
