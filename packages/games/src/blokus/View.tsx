import { useState } from 'react';
import type { GameViewProps } from '../views';
import { BLOKUS_PIECES, BLOKUS_SIZE, type BlokusMove } from './rules';

const COLORS = ['#0ea5e9', '#f43f5e', '#10b981', '#f59e0b'];

export function BlokusView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    board: (number | null)[];
    remaining: number[][];
    currentPlayer: string;
    done: boolean;
  };
  const myIdx = v.players.indexOf(userId);
  const myRem = myIdx >= 0 ? (v.remaining[myIdx] ?? []) : [];
  const [selectedPiece, setSelectedPiece] = useState<number>(0);
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const activePiece = myRem.includes(selectedPiece) ? selectedPiece : (myRem[0] ?? 0);

  const cellSize = 14;
  const gap = 1;
  const pad = 8;
  const boardSize = pad * 2 + BLOKUS_SIZE * cellSize + (BLOKUS_SIZE - 1) * gap;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '0.35rem',
      }}
    >
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', flexShrink: 0 }}>
        {v.done
          ? 'Game Over!'
          : isMyTurn
            ? 'Your turn — select piece & tap board or pass'
            : `Waiting for ${v.currentPlayer}`}
      </div>
      <div className="svg-board-wrap">
        <svg viewBox={`0 0 ${boardSize} ${boardSize}`} role="img" aria-label="Blokus 20x20 board">
          <rect x="0" y="0" width={boardSize} height={boardSize} rx="8" fill="#1e293b" />
          {v.board.map((cell, idx) => {
            const r = Math.floor(idx / BLOKUS_SIZE);
            const c = idx % BLOKUS_SIZE;
            const x = pad + c * (cellSize + gap);
            const y = pad + r * (cellSize + gap);
            return (
              <rect
                key={idx}
                data-cell={idx}
                x={x}
                y={y}
                width={cellSize}
                height={cellSize}
                rx="1.5"
                fill={cell !== null ? COLORS[cell % COLORS.length] : '#0f172a'}
                stroke="#334155"
                strokeWidth="0.5"
                style={{ cursor: isMyTurn && cell === null ? 'pointer' : 'default' }}
                onClick={() => {
                  if (isMyTurn && cell === null) {
                    onSendMove({ type: 'place', pieceIndex: activePiece, row: r, col: c } satisfies BlokusMove);
                  }
                }}
              />
            );
          })}
        </svg>
      </div>
      {isMyTurn && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.3rem',
            flexShrink: 0,
          }}
        >
          {myRem.slice(0, 5).map((pIdx) => (
            <button
              key={pIdx}
              type="button"
              className={`btn-compact ${activePiece === pIdx ? 'btn-primary' : ''}`}
              onClick={() => setSelectedPiece(pIdx)}
            >
              P{pIdx} ({BLOKUS_PIECES[pIdx]!.length})
            </button>
          ))}
          <button
            type="button"
            className="btn-compact btn-teal"
            onClick={() => onSendMove({ type: 'pass' } satisfies BlokusMove)}
          >
            Pass
          </button>
        </div>
      )}
    </div>
  );
}
