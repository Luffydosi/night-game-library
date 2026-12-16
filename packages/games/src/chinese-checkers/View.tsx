import { useState } from 'react';
import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import { STAR_COORDS, getReachableHoles, type ChineseCheckersMove } from './rules';

const PEG_COLORS = ['#ef4444', '#38bdf8', '#10b981', '#facc15', '#c084fc'] as const;

export function ChineseCheckersView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    board: (number | null)[];
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const [selected, setSelected] = useState<number | null>(null);
  const myIdx = v.players.indexOf(userId);
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;
  const reachable = selected !== null && isMyTurn ? getReachableHoles(v.board, selected) : new Set<number>();

  return (
    <div className="game-stage-col">
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Chinese Checkers</strong> ·{' '}
          {v.done
            ? `Winner: ${getDisplayName(lobby, v.winner)}`
            : isMyTurn
              ? 'Your turn — tap a marble then destination'
              : `Turn: ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
        <span style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
          {v.players.map((p, i) => (
            <span key={p} className="badge" style={{ borderColor: PEG_COLORS[i % PEG_COLORS.length] }}>
              {getDisplayName(lobby, p)}
            </span>
          ))}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0, maxWidth: 440 }}>
        <svg viewBox="-156 -156 312 312" preserveAspectRatio="xMidYMid meet" aria-label="Chinese Checkers hex star board">
          <defs>
            <radialGradient id="cc-wood" cx="50%" cy="45%" r="60%">
              <stop offset="0%" stopColor="#d97706" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#1e1b18" />
            </radialGradient>
          </defs>
          <circle cx={0} cy={0} r={148} fill="url(#cc-wood)" stroke="#b45309" strokeWidth={4} />
          {/* Six-pointed hex star backing */}
          <polygon points="0,-138 119,69 -119,69" fill="#92400e" fillOpacity={0.35} stroke="#d97706" strokeWidth={1.5} />
          <polygon points="0,138 119,-69 -119,-69" fill="#92400e" fillOpacity={0.35} stroke="#d97706" strokeWidth={1.5} />

          {STAR_COORDS.map((c, idx) => {
            const x = (c.q + c.r * 0.5) * 16;
            const y = c.r * 14;
            const owner = v.board[idx];
            const isSel = selected === idx;
            const isReach = reachable.has(idx);
            const hasPeg = owner !== null && owner !== undefined;
            const fill = hasPeg ? PEG_COLORS[owner % PEG_COLORS.length]! : '#1e293b';
            return (
              <g key={idx}>
                <circle
                  data-hole={idx}
                  data-owner={hasPeg ? owner : ''}
                  data-reachable={isReach ? 'true' : undefined}
                  cx={x}
                  cy={y}
                  r={isSel ? 6.8 : 5.7}
                  fill={fill}
                  stroke={isSel ? '#ffffff' : isReach ? '#fde047' : '#475569'}
                  strokeWidth={isSel || isReach ? 2 : 0.8}
                  style={{ cursor: isMyTurn && (owner === myIdx || (selected !== null && isReach)) ? 'pointer' : 'default' }}
                  onClick={() => {
                    if (!isMyTurn) return;
                    if (owner === myIdx) {
                      playGameSfx('tap');
                      setSelected(idx);
                    } else if (selected !== null && isReach) {
                      playGameSfx('move');
                      vibrateGame(14);
                      onSendMove({ type: 'move', from: selected, to: idx } satisfies ChineseCheckersMove);
                      setSelected(null);
                    }
                  }}
                />
                {hasPeg && (
                  <circle cx={x - 1.6} cy={y - 1.6} r={1.6} fill="rgba(255,255,255,0.45)" pointerEvents="none" />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {isMyTurn && (
        <button
          type="button"
          className="btn-danger"
          onClick={() => onSendMove({ type: 'resign' } satisfies ChineseCheckersMove)}
        >
          Resign
        </button>
      )}
    </div>
  );
}
