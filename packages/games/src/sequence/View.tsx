import { useState } from 'react';
import type { GameViewProps } from '../views';
import { SEQUENCE_BOARD, type SequenceMove } from './rules';

const CHIP_COLORS = ['#0ea5e9', '#f43f5e', '#10b981', '#f59e0b'];

function formatCardLabel(code: string): string {
  if (code === 'FREE') return '★';
  const suit = code.slice(-1);
  const rank = code.slice(0, -1);
  const glyph = suit === 'S' ? '♠' : suit === 'H' ? '♥' : suit === 'D' ? '♦' : '♣';
  return `${rank}${glyph}`;
}

export function SequenceView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    chips: (number | null)[];
    myHand: string[];
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const [selectedCard, setSelectedCard] = useState<number>(0);
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const activeCardIdx = selectedCard < v.myHand.length ? selectedCard : 0;
  const activeCard = v.myHand[activeCardIdx];

  const cellSize = 32;
  const gap = 3;
  const pad = 8;
  const boardSize = pad * 2 + 10 * cellSize + 9 * gap;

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
          ? `Winner: ${v.winner}`
          : isMyTurn
            ? 'Your turn — select card & tap board'
            : `Waiting for ${v.currentPlayer}`}
      </div>
      <div className="svg-board-wrap">
        <svg viewBox={`0 0 ${boardSize} ${boardSize}`} role="img" aria-label="Sequence 10x10 board">
          <rect x="0" y="0" width={boardSize} height={boardSize} rx="10" fill="#1e293b" />
          {SEQUENCE_BOARD.map((label, idx) => {
            const r = Math.floor(idx / 10);
            const c = idx % 10;
            const x = pad + c * (cellSize + gap);
            const y = pad + r * (cellSize + gap);
            const chip = v.chips[idx];
            const isFree = label === 'FREE';
            const isRed = label.endsWith('H') || label.endsWith('D');
            return (
              <g
                key={idx}
                data-cell={idx}
                data-label={label}
                data-chip={chip !== null && chip !== undefined ? String(chip) : ''}
                style={{ cursor: isMyTurn && !isFree ? 'pointer' : 'default' }}
                onClick={() => {
                  if (isMyTurn && !isFree) {
                    onSendMove({ type: 'play', cardIndex: activeCardIdx, cell: idx } satisfies SequenceMove);
                  }
                }}
              >
                <rect
                  x={x}
                  y={y}
                  width={cellSize}
                  height={cellSize}
                  rx="4"
                  fill={isFree ? '#b45309' : '#f8fafc'}
                  stroke="#334155"
                  strokeWidth="1"
                />
                <text
                  x={x + cellSize / 2}
                  y={y + cellSize / 2 + 4}
                  textAnchor="middle"
                  fontSize={isFree ? '14' : '10'}
                  fontWeight="700"
                  fill={isFree ? '#ffffff' : isRed ? '#dc2626' : '#0f172a'}
                >
                  {formatCardLabel(label)}
                </text>
                {chip !== null && chip !== undefined && (
                  <circle
                    cx={x + cellSize / 2}
                    cy={y + cellSize / 2}
                    r={11}
                    fill={CHIP_COLORS[chip % CHIP_COLORS.length]}
                    fillOpacity="0.88"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '0.3rem',
          flexShrink: 0,
        }}
      >
        {v.myHand.map((c, idx) => (
          <button
            key={idx}
            type="button"
            data-hand-idx={idx}
            data-card-code={c}
            className={`btn-compact ${activeCardIdx === idx ? 'btn-primary' : ''}`}
            onClick={() => setSelectedCard(idx)}
          >
            {formatCardLabel(c)}
          </button>
        ))}
        {isMyTurn && activeCard && (
          <button
            type="button"
            className="btn-compact btn-teal"
            onClick={() => onSendMove({ type: 'discard_dead', cardIndex: activeCardIdx } satisfies SequenceMove)}
          >
            Discard Dead
          </button>
        )}
      </div>
    </div>
  );
}
