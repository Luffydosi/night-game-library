import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import type { TambolaMove, TambolaTicket } from './rules';

export function TambolaView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    tickets: TambolaTicket[];
    marked: boolean[][][];
    lastCalled: number | null;
    scores: number[];
    currentPlayer: string;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;
  const myIdx = Math.max(0, v.players.indexOf(userId));
  const ticket = v.tickets[myIdx] ?? [];
  const myMarked = v.marked[myIdx] ?? [];

  return (
    <div className="game-stage-col" style={{ justifyContent: 'center' }}>
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Tambola / Housie</strong> ·{' '}
          {v.done
            ? 'Full House! Match Complete'
            : isMyTurn
              ? 'Your turn — Call next number'
              : `Turn: ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
        {v.lastCalled !== null && (
          <span className="badge badge-ok">Called: #{v.lastCalled}</span>
        )}
      </div>

      <div
        className="svg-board-wrap"
        style={{ flex: '0 1 auto', width: '100%', maxWidth: 460 }}
      >
        <svg viewBox="0 0 450 180" preserveAspectRatio="xMidYMid meet" aria-label="Tambola 3x9 ticket">
          <rect x={4} y={4} width={442} height={172} rx={12} fill="#fffbeb" stroke="#d97706" strokeWidth={4} />
          <rect x={12} y={12} width={426} height={24} rx={4} fill="#fef3c7" />
          <text x={225} y={28} textAnchor="middle" fill="#92400e" fontSize="12" fontWeight="800">
            TAMBOLA TICKET — {getDisplayName(lobby, userId).toUpperCase()}
          </text>
          {ticket.map((row, r) =>
            row.map((num, c) => {
              const marked = myMarked[r]?.[c] ?? false;
              const x = 14 + c * 47;
              const y = 44 + r * 42;
              return (
                <g key={`${r}-${c}`}>
                  <rect
                    x={x}
                    y={y}
                    width={45}
                    height={39}
                    rx={5}
                    fill={num === null ? '#fef3c7' : marked ? '#10b981' : '#ffffff'}
                    stroke="#b45309"
                    strokeWidth={1.5}
                  />
                  {num !== null && (
                    <text
                      x={x + 22.5}
                      y={y + 25}
                      textAnchor="middle"
                      fill={marked ? '#052e16' : '#0f172a'}
                      fontSize="16"
                      fontWeight="800"
                    >
                      {num}
                    </text>
                  )}
                </g>
              );
            })
          )}
        </svg>
      </div>

      <button
        type="button"
        className="btn-primary"
        disabled={!isMyTurn}
        onClick={() => {
          playGameSfx('tap');
          vibrateGame(14);
          onSendMove({ type: 'call' } satisfies TambolaMove);
        }}
      >
        Call Next Number
      </button>
    </div>
  );
}
