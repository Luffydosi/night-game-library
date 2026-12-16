import type { GameViewProps } from '../views';
import { HEX_SIZE, type HexMove } from './rules';

export function HexView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    board: (number | null)[];
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '0.4rem',
      }}
    >
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', flexShrink: 0 }}>
        {v.done ? `Winner: ${v.winner}` : isMyTurn ? 'Your turn — place a hex' : `Waiting for ${v.currentPlayer}`}
      </div>
      <div className="svg-board-wrap">
        <svg viewBox="-12 -12 284 190" role="img" aria-label="Hex 9x9 board">
          <rect x="-12" y="-12" width="284" height="190" rx="12" fill="#0f172a" />
          {/* Top & Bottom Red borders (Player 0) */}
          <line x1="10" y1="3" x2="170" y2="3" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
          <line x1="82" y1="155" x2="242" y2="155" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
          {/* Left & Right Blue borders (Player 1) */}
          <line x1="6" y1="10" x2="78" y2="148" stroke="#3b82f6" strokeWidth="4" strokeLinecap="round" />
          <line x1="174" y1="10" x2="246" y2="148" stroke="#3b82f6" strokeWidth="4" strokeLinecap="round" />
          {v.board.map((owner, idx) => {
            const r = Math.floor(idx / HEX_SIZE);
            const c = idx % HEX_SIZE;
            const cx = 18 + c * 18 + r * 9;
            const cy = 15 + r * 16;
            return (
              <circle
                key={idx}
                data-cell={idx}
                cx={cx}
                cy={cy}
                r={7.5}
                fill={owner === 0 ? '#ef4444' : owner === 1 ? '#3b82f6' : '#334155'}
                stroke="#64748b"
                strokeWidth={1}
                style={{ cursor: isMyTurn && owner === null ? 'pointer' : 'default' }}
                onClick={() => {
                  if (isMyTurn && owner === null) {
                    onSendMove({ type: 'place', row: r, col: c } satisfies HexMove);
                  }
                }}
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
}
