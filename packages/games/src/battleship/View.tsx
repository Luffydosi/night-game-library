import type { GameViewProps } from '../views';
import { getDisplayName } from '../shared/BoardArt';
import { playGameSfx, vibrateGame } from '../shared/sfx';
import type { BattleshipMove } from './rules';

const COLS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] as const;

export function BattleshipView({ view, userId, lobby, canAct, movePending, onSendMove }: GameViewProps) {
  const v = view as {
    players: string[];
    myShips: boolean[] | null;
    myShots: ('hit' | 'miss' | null)[] | null;
    opponentShots: ('hit' | 'miss' | null)[] | null;
    currentPlayer: string;
    winner: string | null;
    done: boolean;
  };
  const isMyTurn = v.currentPlayer === userId && !v.done && canAct && !movePending;
  const shots = v.myShots ?? Array<'hit' | 'miss' | null>(100).fill(null);
  const nextOpenIdx = shots.findIndex((s) => s === null);

  const fireAt = (idx: number) => {
    if (!isMyTurn || idx < 0 || shots[idx] !== null) return;
    playGameSfx('laser');
    vibrateGame(14);
    onSendMove({ type: 'fire', row: Math.floor(idx / 10), col: idx % 10 } satisfies BattleshipMove);
  };

  const radarCell = 30;
  const radarPad = 24;
  const fleetCell = 14;
  const fleetX = 342;
  const fleetY = 92;
  const svgW = v.myShips ? 504 : 336;
  const svgH = 336;

  return (
    <div className="game-stage-col">
      <div className="banner" style={{ width: '100%' }}>
        <span>
          <strong>Battleship</strong> ·{' '}
          {v.done
            ? `Winner: ${getDisplayName(lobby, v.winner)}`
            : isMyTurn
              ? 'Your turn — Tap sonar grid to fire!'
              : `Turn: ${getDisplayName(lobby, v.currentPlayer)}`}
        </span>
        <span className="badge badge-warn">
          Hits: {shots.filter((s) => s === 'hit').length}
        </span>
      </div>

      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0, maxWidth: 620 }}>
        <svg viewBox={`0 0 ${svgW} ${svgH}`} preserveAspectRatio="xMidYMid meet" aria-label="Battleship naval radar">
          <defs>
            <radialGradient id="bs-sonar" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#0e4866" />
              <stop offset="100%" stopColor="#051728" />
            </radialGradient>
          </defs>
          {/* Enemy Radar Frame */}
          <rect x={2} y={2} width={332} height={332} rx={12} fill="url(#bs-sonar)" stroke="#0284c7" strokeWidth={2.5} />
          {/* Sonar Rings */}
          <circle cx={radarPad + 150} cy={radarPad + 150} r={120} fill="none" stroke="#0369a1" strokeWidth={1} strokeDasharray="5 5" opacity={0.45} />
          <circle cx={radarPad + 150} cy={radarPad + 150} r={70} fill="none" stroke="#0369a1" strokeWidth={1} strokeDasharray="4 4" opacity={0.45} />

          {/* Column A-J & Row 1-10 Headers */}
          {COLS.map((ch, idx) => (
            <g key={ch}>
              <text x={radarPad + idx * radarCell + 15} y={16} textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="800">
                {ch}
              </text>
              <text x={12} y={radarPad + idx * radarCell + 19} textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="800">
                {idx + 1}
              </text>
            </g>
          ))}

          {/* 10x10 Enemy Sonar Targets */}
          {shots.map((shot, i) => {
            const r = Math.floor(i / 10);
            const c = i % 10;
            const x = radarPad + c * radarCell;
            const y = radarPad + r * radarCell;
            const fired = shot !== null;
            return (
              <g
                key={`shot-${i}`}
                data-cell={i}
                data-fired={fired ? 'true' : 'false'}
                style={{ cursor: isMyTurn && !fired ? 'pointer' : 'default' }}
                onClick={() => fireAt(i)}
              >
                <rect
                  x={x + 1}
                  y={y + 1}
                  width={radarCell - 2}
                  height={radarCell - 2}
                  rx={4}
                  fill={shot === 'hit' ? '#991b1b' : shot === 'miss' ? '#172554' : 'rgba(12, 45, 72, 0.72)'}
                  stroke={shot === 'hit' ? '#fca5a5' : '#0ea5e9'}
                  strokeOpacity={shot === 'hit' ? 0.95 : 0.4}
                  strokeWidth={1.2}
                />
                {shot === 'hit' && (
                  <g pointerEvents="none">
                    <circle cx={x + 15} cy={y + 15} r={8} fill="#ef4444" stroke="#fef08a" strokeWidth={1.5} />
                    <line x1={x + 10} y1={y + 10} x2={x + 20} y2={y + 20} stroke="#ffffff" strokeWidth={2} />
                    <line x1={x + 20} y1={y + 10} x2={x + 10} y2={y + 20} stroke="#ffffff" strokeWidth={2} />
                  </g>
                )}
                {shot === 'miss' && (
                  <circle cx={x + 15} cy={y + 15} r={4} fill="#e2e8f0" opacity={0.85} pointerEvents="none" />
                )}
              </g>
            );
          })}

          {/* Player Fleet Status Panel */}
          {v.myShips && (
            <g>
              <rect x={fleetX - 8} y={60} width={160} height={192} rx={10} fill="#071b24" stroke="#059669" strokeWidth={2} />
              <text x={fleetX + 72} y={80} textAnchor="middle" fill="#34d399" fontSize="11" fontWeight="800">
                YOUR FLEET
              </text>
              {v.myShips.map((hasShip, i) => {
                const r = Math.floor(i / 10);
                const c = i % 10;
                const oppShot = v.opponentShots?.[i];
                return (
                  <g key={`fleet-${i}`}>
                    <rect
                      x={fleetX + c * (fleetCell + 0.6)}
                      y={fleetY + r * (fleetCell + 0.6)}
                      width={fleetCell - 1}
                      height={fleetCell - 1}
                      rx={2.5}
                      fill={
                        oppShot === 'hit'
                          ? '#dc2626'
                          : oppShot === 'miss'
                            ? '#334155'
                            : hasShip
                              ? '#10b981'
                              : '#0f172a'
                      }
                      stroke={hasShip ? '#6ee7b7' : '#1e293b'}
                      strokeWidth={0.8}
                    />
                    {oppShot === 'hit' && (
                      <circle
                        cx={fleetX + c * (fleetCell + 0.6) + (fleetCell - 1) / 2}
                        cy={fleetY + r * (fleetCell + 0.6) + (fleetCell - 1) / 2}
                        r={2.8}
                        fill="#fef08a"
                      />
                    )}
                  </g>
                );
              })}
            </g>
          )}
        </svg>
      </div>

      {!v.done && nextOpenIdx >= 0 && (
        <div className="wrap-controls">
          <button
            type="button"
            className={isMyTurn ? 'btn-primary' : ''}
            disabled={!isMyTurn}
            onClick={() => fireAt(nextOpenIdx)}
          >
            Fire at {COLS[nextOpenIdx % 10]}{Math.floor(nextOpenIdx / 10) + 1}
          </button>
        </div>
      )}
    </div>
  );
}
