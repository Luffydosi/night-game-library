import { useState } from 'react';
import { Chess } from 'chess.js';
import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import type { ChessMove } from './rules';

function StauntonPieceSvg({ color, type }: { color: 'w' | 'b'; type: string }) {
  const fill = color === 'w' ? '#ffffff' : '#111827';
  const stroke = color === 'w' ? '#1e293b' : '#f8fafc';
  const detail = color === 'w' ? '#334155' : '#94a3b8';

  return (
    <svg viewBox="0 0 45 45" width="84%" height="84%" aria-hidden="true">
      {type === 'p' && (
        <path
          d="M22.5,9 C19.5,9 17.5,11.2 17.5,14 C17.5,15.8 18.4,17.3 19.7,18.2 C16.9,19.7 15,23 15,26.5 L15,30 C13.5,31.2 12.5,33.5 12.5,36 L32.5,36 C32.5,33.5 31.5,31.2 30,30 L30,26.5 C30,23 28.1,19.7 25.3,18.2 C26.6,17.3 27.5,15.8 27.5,14 C27.5,11.2 25.5,9 22.5,9 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
      )}
      {type === 'r' && (
        <g fill={fill} stroke={stroke} strokeWidth={1.8} strokeLinejoin="round">
          <path d="M11,14 L11,9 L15,9 L15,11.5 L19.5,11.5 L19.5,9 L25.5,9 L25.5,11.5 L30,11.5 L30,9 L34,9 L34,14 L31,17 L31,29.5 L34,32 L34,36 L11,36 L11,32 L14,29.5 L14,17 Z" />
          <line x1="14" y1="17" x2="31" y2="17" stroke={detail} strokeWidth={1.3} />
          <line x1="14" y1="29.5" x2="31" y2="29.5" stroke={detail} strokeWidth={1.3} />
        </g>
      )}
      {type === 'n' && (
        <g fill={fill} stroke={stroke} strokeWidth={1.8} strokeLinejoin="round">
          <path d="M22,10 C32.5,11 36,18 35,36 L13,36 C13,31 19,28 19,24 C17,24.5 14,26 11,24 C9.5,22.5 10.5,19 13,17 L18,12 C18,9.5 19.5,8 22,10 Z" />
          <circle cx="15" cy="17.5" r="1.3" fill={stroke} stroke="none" />
        </g>
      )}
      {type === 'b' && (
        <g fill={fill} stroke={stroke} strokeWidth={1.8} strokeLinejoin="round">
          <path d="M22.5,7 C20.5,7 19.5,8.5 20.5,10 C15,13 13,20 15.5,26.5 C13.5,28 12.5,32 12.5,36 L32.5,36 C32.5,32 31.5,28 29.5,26.5 C32,20 30,13 24.5,10 C25.5,8.5 24.5,7 22.5,7 Z" />
          <line x1="19" y1="19" x2="26" y2="23" stroke={detail} strokeWidth={1.6} />
          <line x1="22.5" y1="16" x2="22.5" y2="24" stroke={detail} strokeWidth={1.6} />
        </g>
      )}
      {type === 'q' && (
        <g fill={fill} stroke={stroke} strokeWidth={1.8} strokeLinejoin="round">
          <path d="M9,14 L14,27 L19,12 L22.5,26 L26,12 L31,27 L36,14 L33,31 L33,36 L12,36 L12,31 Z" />
          {[9, 19, 26, 36].map((cx, i) => (
            <circle key={i} cx={cx} cy={i === 1 || i === 2 ? 10 : 12} r="2" fill={fill} stroke={stroke} />
          ))}
        </g>
      )}
      {type === 'k' && (
        <g fill={fill} stroke={stroke} strokeWidth={1.8} strokeLinejoin="round">
          <line x1="22.5" y1="6" x2="22.5" y2="14" stroke={stroke} strokeWidth={2.4} />
          <line x1="18.5" y1="9.5" x2="26.5" y2="9.5" stroke={stroke} strokeWidth={2.4} />
          <path d="M11.5,20 C11.5,14 17,12 22.5,17 C28,12 33.5,14 33.5,20 C33.5,25 30,29 31,32 L33,36 L12,36 L14,32 C15,29 11.5,25 11.5,20 Z" />
        </g>
      )}
    </svg>
  );
}

export function ChessView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    fen: string;
    inCheck: boolean;
    currentPlayer: string;
    winner: string | null;
    isDraw: boolean;
    done: boolean;
  };
  const [selected, setSelected] = useState<string | null>(null);
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;
  const chess = new Chess(v.fen);
  const board = chess.board();
  const legalTargets = selected && isMyTurn
    ? new Set(chess.moves({ square: selected as never, verbose: true }).map((m) => m.to))
    : new Set<string>();

  return (
    <div className="game-stage-col">
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Chess</strong> ·{' '}
          {v.done
            ? v.isDraw
              ? 'Draw!'
              : `Winner: ${getDisplayName(lobby, v.winner)}`
            : isMyTurn
              ? `Your turn${v.inCheck ? ' (CHECK!)' : ''}`
              : `Turn: ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
        {v.inCheck && !v.done && <span className="badge badge-danger">CHECK</span>}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(8, minmax(0, 1fr))',
          width: '100%',
          maxWidth: 360,
          aspectRatio: '1 / 1',
          borderRadius: 10,
          overflow: 'hidden',
          border: '3px solid #78350f',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {board.map((row, r) =>
          row.map((sq, c) => {
            const file = 'abcdefgh'[c]!;
            const rank = String(8 - r);
            const square = `${file}${rank}`;
            const isDark = (r + c) % 2 === 1;
            const isSel = selected === square;
            const isTarget = legalTargets.has(square);
            return (
              <button
                key={square}
                type="button"
                className="board-tile-btn"
                data-square={square}
                aria-label={`${square}${sq ? ` ${sq.color === 'w' ? 'white' : 'black'} ${sq.type}` : ''}`}
                onClick={() => {
                  if (!isMyTurn) return;
                  if (!selected) {
                    if (sq && sq.color === chess.turn()) {
                      playGameSfx('tap');
                      setSelected(square);
                    } else if (sq) {
                      setSelected(square);
                    }
                  } else if (selected === square) {
                    setSelected(null);
                  } else {
                    playGameSfx('move');
                    vibrateGame(14);
                    onSendMove({ type: 'move', from: selected, to: square } satisfies ChessMove);
                    setSelected(null);
                  }
                }}
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  borderRadius: 0,
                  background: isSel ? '#eab308' : isDark ? '#b58863' : '#f0d9b5',
                  opacity: 1,
                }}
              >
                {sq && <StauntonPieceSvg color={sq.color} type={sq.type} />}
                {isTarget && !sq && (
                  <span
                    style={{
                      width: '28%',
                      height: '28%',
                      borderRadius: '50%',
                      background: 'rgba(15, 23, 42, 0.35)',
                    }}
                  />
                )}
              </button>
            );
          })
        )}
      </div>

      {isMyTurn && (
        <button
          type="button"
          className="btn-danger"
          onClick={() => onSendMove({ type: 'resign' } satisfies ChessMove)}
        >
          Resign
        </button>
      )}
    </div>
  );
}
