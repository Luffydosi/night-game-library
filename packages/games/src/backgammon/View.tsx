import type { GameViewProps } from '../views';
import { DieSvg, getDisplayName } from '../shared/BoardArt';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import { getLegalBackgammonMoves, type BackgammonMove, type BackgammonState } from './rules';

export function BackgammonView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    points: number[];
    bar: [number, number];
    borneOff: [number, number];
    dice: number[];
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;
  const turnIndex = v.players.indexOf(v.currentPlayer);
  const legal =
    isMyTurn && v.dice.length > 0
      ? getLegalBackgammonMoves({
          ...v,
          turnIndex,
          winnerIndex: null,
        } as BackgammonState)
      : [];

  // Map board point 0..23 -> top row (12..23 left-to-right) & bottom row (11..0 left-to-right)
  const renderPoint = (ptIdx: number, xPos: number, isTop: boolean) => {
    const countVal = v.points[ptIdx] ?? 0;
    const owner = countVal > 0 ? 0 : countVal < 0 ? 1 : null;
    const absCount = Math.abs(countVal);
    const triFill = ptIdx % 2 === 0 ? '#991b1b' : '#fef3c7';
    const baseY = isTop ? 16 : 364;
    const tipY = isTop ? 162 : 218;

    return (
      <g key={`pt-${ptIdx}`}>
        <polygon points={`${xPos},${baseY} ${xPos + 38},${baseY} ${xPos + 19},${tipY}`} fill={triFill} opacity={0.92} />
        {owner !== null &&
          Array.from({ length: Math.min(5, absCount) }, (_, k) => {
            const cy = isTop ? baseY + 16 + k * 25 : baseY - 16 - k * 25;
            return (
              <g key={k}>
                <circle
                  cx={xPos + 19}
                  cy={cy}
                  r={12}
                  fill={owner === 0 ? '#f8fafc' : '#1e293b'}
                  stroke={owner === 0 ? '#334155' : '#94a3b8'}
                  strokeWidth={2}
                />
                {k === 4 && absCount > 5 && (
                  <text x={xPos + 19} y={cy + 4} textAnchor="middle" fill={owner === 0 ? '#0f172a' : '#ffffff'} fontSize="10" fontWeight="900">
                    {absCount}
                  </text>
                )}
              </g>
            );
          })}
      </g>
    );
  };

  return (
    <div className="game-stage-col">
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Backgammon</strong> ·{' '}
          {v.done
            ? `Winner: ${getDisplayName(lobby, v.winner)}`
            : isMyTurn
              ? v.dice.length === 0
                ? 'Your turn — roll dice'
                : `Dice: ${v.dice.join(', ')}`
              : `Turn: ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
        <span style={{ display: 'flex', gap: '0.4rem' }}>
          <span className="badge">Bar {v.bar[0]}/{v.bar[1]}</span>
          <span className="badge badge-ok">Off {v.borneOff[0]}/{v.borneOff[1]}</span>
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0, maxWidth: 560 }}>
        <svg viewBox="0 0 580 380" preserveAspectRatio="xMidYMid meet" aria-label="Backgammon board">
          {/* Outer mahogany frame */}
          <rect x={0} y={0} width={580} height={380} rx={12} fill="#451a03" />
          {/* Left & Right inner felt halves */}
          <rect x={14} y={14} width={250} height={352} rx={6} fill="#14532d" stroke="#78350f" strokeWidth={2} />
          <rect x={316} y={14} width={250} height={352} rx={6} fill="#14532d" stroke="#78350f" strokeWidth={2} />
          {/* Center Bar */}
          <rect x={268} y={14} width={44} height={352} fill="#78350f" />
          <text x={290} y={194} textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="800">
            BAR
          </text>

          {/* Top 12..17 (left) & 18..23 (right) */}
          {[12, 13, 14, 15, 16, 17].map((pt, i) => renderPoint(pt, 22 + i * 39, true))}
          {[18, 19, 20, 21, 22, 23].map((pt, i) => renderPoint(pt, 324 + i * 39, true))}
          {/* Bottom 11..6 (left) & 5..0 (right) */}
          {[11, 10, 9, 8, 7, 6].map((pt, i) => renderPoint(pt, 22 + i * 39, false))}
          {[5, 4, 3, 2, 1, 0].map((pt, i) => renderPoint(pt, 324 + i * 39, false))}
        </svg>
      </div>

      <div className="wrap-controls" style={{ gap: '0.4rem' }}>
        {v.dice.map((d, i) => (
          <DieSvg key={i} face={d} size={36} />
        ))}
        {isMyTurn && v.dice.length === 0 && (
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              playGameSfx('dice');
              vibrateGame(14);
              onSendMove({ type: 'roll' } satisfies BackgammonMove);
            }}
          >
            Roll Dice
          </button>
        )}
        {isMyTurn && v.dice.length > 0 && (
          legal.length === 0 ? (
            <button
              type="button"
              className="btn-warn"
              onClick={() => onSendMove({ type: 'pass' } satisfies BackgammonMove)}
            >
              Pass (No Legal Moves)
            </button>
          ) : (
            legal.slice(0, 8).map((m, i) => (
              <button
                key={i}
                type="button"
                className="btn-teal btn-compact"
                onClick={() => {
                  playGameSfx('move');
                  vibrateGame(12);
                  onSendMove({ type: 'move', from: m.from, to: m.to, die: m.die } satisfies BackgammonMove);
                }}
              >
                {String(m.from)} → {String(m.to)} ({m.die})
              </button>
            ))
          )
        )}
      </div>
    </div>
  );
}
