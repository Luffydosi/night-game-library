import { useState } from 'react';
import type { GameViewProps } from '../views';
import { NMM_ADJ, type NineMensMorrisMove } from './rules';

const POINT_COORDS: [number, number][] = [
  [20, 20], [120, 20], [220, 20], [220, 120], [220, 220], [120, 220], [20, 220], [20, 120],
  [55, 55], [120, 55], [185, 55], [185, 120], [185, 185], [120, 185], [55, 185], [55, 120],
  [90, 90], [120, 90], [150, 90], [150, 120], [150, 150], [120, 150], [90, 150], [90, 120],
];

export function NineMensMorrisView({ view, userId, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    board: (number | null)[];
    toPlace: [number, number];
    mustRemove: boolean;
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const [selected, setSelected] = useState<number | null>(null);
  const myIdx = v.players.indexOf(userId);
  const isMyTurn = v.currentPlayer === userId && !v.done;
  const placing = myIdx >= 0 && v.toPlace[myIdx]! > 0;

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
        {v.done
          ? `Winner: ${v.winner}`
          : isMyTurn
            ? v.mustRemove
              ? 'Mill! Remove an opponent piece'
              : placing
                ? `Your turn — place a piece (${v.toPlace[myIdx]} left)`
                : 'Your turn — select and move a piece'
            : `Waiting for ${v.currentPlayer}`}
      </div>
      <div className="svg-board-wrap">
        <svg viewBox="0 0 240 240" role="img" aria-label="Nine Men's Morris board">
          <rect x="4" y="4" width="232" height="232" rx="14" fill="#451a03" />
          <rect x="20" y="20" width="200" height="200" fill="none" stroke="#d97706" strokeWidth="2" />
          <rect x="55" y="55" width="130" height="130" fill="none" stroke="#d97706" strokeWidth="2" />
          <rect x="90" y="90" width="60" height="60" fill="none" stroke="#d97706" strokeWidth="2" />
          <line x1="120" y1="20" x2="120" y2="90" stroke="#d97706" strokeWidth="2" />
          <line x1="120" y1="150" x2="120" y2="220" stroke="#d97706" strokeWidth="2" />
          <line x1="20" y1="120" x2="90" y2="120" stroke="#d97706" strokeWidth="2" />
          <line x1="150" y1="120" x2="220" y2="120" stroke="#d97706" strokeWidth="2" />
          {POINT_COORDS.map(([cx, cy], idx) => {
            const owner = v.board[idx];
            const isSel = selected === idx;
            return (
              <circle
                key={idx}
                data-point={idx}
                data-owner={owner !== null && owner !== undefined ? owner : ''}
                data-adj={NMM_ADJ[idx]!.join(',')}
                cx={cx}
                cy={cy}
                r={owner !== null ? 9 : 6.5}
                fill={owner === 0 ? '#f8fafc' : owner === 1 ? '#0f172a' : '#78350f'}
                stroke={isSel ? '#fde047' : '#d97706'}
                strokeWidth={isSel ? 2.5 : 1.5}
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  if (!isMyTurn) return;
                  if (v.mustRemove) {
                    if (owner === 1 - myIdx) {
                      onSendMove({ type: 'remove', point: idx } satisfies NineMensMorrisMove);
                    }
                  } else if (placing) {
                    if (owner === null) {
                      onSendMove({ type: 'place', point: idx } satisfies NineMensMorrisMove);
                    }
                  } else if (owner === myIdx) {
                    setSelected(idx);
                  } else if (selected !== null && owner === null) {
                    onSendMove({ type: 'move', from: selected, to: idx } satisfies NineMensMorrisMove);
                    setSelected(null);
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
