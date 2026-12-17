import React, { useMemo, useState } from 'react';
import type { GameViewProps } from '../views';
import { UiIcon } from '../shared/BoardArt';
import { playerLabel } from '../shared/ScorePodium';
import type { MinesweeperCellView, MinesweeperMove, MinesweeperRaceViewState } from './rules';

const CELL_SIZE = 30;
const BOARD_PX = 270;

const NUMBER_COLORS: Record<number, string> = {
  1: '#2563eb',
  2: '#16a34a',
  3: '#dc2626',
  4: '#1e3a8a',
  5: '#991b1b',
  6: '#0d9488',
  7: '#111827',
  8: '#475569',
};

function isChordableAt(grid: readonly (readonly MinesweeperCellView[])[], row: number, col: number): boolean {
  const val = grid[row]?.[col];
  if (typeof val !== 'number' || val <= 0) return false;
  let flags = 0;
  let hidden = 0;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (nr < 0 || nr >= grid.length || nc < 0 || nc >= (grid[0]?.length ?? 0)) continue;
      const neighbor = grid[nr]![nc]!;
      if (neighbor === 'flagged') flags++;
      else if (neighbor === 'hidden') hidden++;
    }
  }
  return flags === val && hidden > 0;
}

export function MinesweeperRaceView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as MinesweeperRaceViewState;
  const [flagMode, setFlagMode] = useState(false);
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number } | null>(null);

  const isStopped = v.busted || v.forfeited || v.done;
  const controlsDisabled = isStopped || !canAct || movePending;

  const chordTarget = useMemo(() => {
    if (selectedCell && isChordableAt(v.grid, selectedCell.row, selectedCell.col)) {
      return selectedCell;
    }
    for (let r = 0; r < v.rows; r++) {
      for (let c = 0; c < v.cols; c++) {
        if (isChordableAt(v.grid, r, c)) {
          return { row: r, col: c };
        }
      }
    }
    return null;
  }, [v.grid, v.rows, v.cols, selectedCell]);

  const handleCellClick = (row: number, col: number) => {
    if (controlsDisabled) return;
    const cell = v.grid[row]?.[col];
    if (cell === undefined) return;

    if (cell === 'hidden' || cell === 'flagged') {
      setSelectedCell({ row, col });
      if (flagMode) {
        onSendMove({ type: 'toggle_flag', row, col } satisfies MinesweeperMove);
      } else if (cell === 'hidden') {
        onSendMove({ type: 'reveal', row, col } satisfies MinesweeperMove);
      }
      return;
    }

    if (typeof cell === 'number' && cell > 0) {
      setSelectedCell({ row, col });
      if (isChordableAt(v.grid, row, col)) {
        onSendMove({ type: 'chord', row, col } satisfies MinesweeperMove);
      }
    }
  };

  const handleCellContextMenu = (e: React.MouseEvent, row: number, col: number) => {
    e.preventDefault();
    if (controlsDisabled) return;
    const cell = v.grid[row]?.[col];
    if (cell === 'hidden' || cell === 'flagged') {
      onSendMove({ type: 'toggle_flag', row, col } satisfies MinesweeperMove);
    }
  };

  let statusHeadline = `${v.revealedCount}/${v.safeTotal} safe · Flags ${v.flagCount}/${v.mineCount}`;
  if (v.done) {
    if (v.winnerId) {
      statusHeadline = `${playerLabel(lobby, v.winnerId)} cleared all ${v.safeTotal} safe tiles!`;
    } else {
      statusHeadline = 'All players stopped — highest safe count wins!';
    }
  } else if (v.busted) {
    statusHeadline = `Boom! Hit a mine (${v.revealedCount}/${v.safeTotal}) — waiting for others`;
  } else if (v.forfeited) {
    statusHeadline = `Forfeited (${v.revealedCount}/${v.safeTotal}) — waiting for others`;
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.35rem',
        overflow: 'hidden',
        padding: '0.15rem',
      }}
    >
      {/* Top Status Bar */}
      <div
        style={{
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.25rem',
          padding: '0.35rem 0.5rem',
          borderRadius: '8px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.3rem',
            fontSize: 'var(--text-xs)',
            color: 'var(--text-secondary)',
          }}
        >
          <span
            data-testid="ms-status"
            style={{
              fontWeight: 700,
              fontSize: 'var(--text-sm)',
              color: v.done ? 'var(--accent-primary)' : v.busted ? '#f87171' : 'var(--text-primary)',
            }}
          >
            {statusHeadline}
          </span>
          <span>9×9 · {v.mineCount} Mines</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
          {v.players.map((p) => {
            const sum = v.opponents[p];
            const isSelf = p === userId;
            const isWinner = v.winnerId === p;
            const badgeName = isWinner ? 'crown' : sum?.busted ? 'explosion' : sum?.forfeited ? 'flag' : null;
            return (
              <span
                key={p}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  fontSize: 'var(--text-xs)',
                  padding: '0.15rem 0.45rem',
                  borderRadius: '999px',
                  background: isWinner
                    ? 'rgba(16, 185, 129, 0.2)'
                    : isSelf
                      ? 'rgba(59, 130, 246, 0.2)'
                      : 'var(--bg-elevated)',
                  border: isSelf
                    ? '1px solid var(--accent-primary)'
                    : '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                  fontWeight: isSelf ? 700 : 500,
                }}
              >
                {playerLabel(lobby, p)}: {sum?.revealedCount ?? 0}/{v.safeTotal} {badgeName && <UiIcon name={badgeName} size={12} />}
              </span>
            );
          })}
        </div>
      </div>

      {/* SVG 9x9 Minefield */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 90 }}>
        <svg
          viewBox={`0 0 ${BOARD_PX} ${BOARD_PX}`}
          role="img"
          aria-label="Minesweeper Race Board"
          style={{
            background: '#0f172a',
            borderRadius: '10px',
            border: '2px solid var(--border-strong)',
            userSelect: 'none',
            touchAction: 'manipulation',
          }}
        >
          {v.grid.map((rowArr, r) =>
            rowArr.map((cell, c) => {
              const x = c * CELL_SIZE;
              const y = r * CELL_SIZE;
              const isSelected = selectedCell?.row === r && selectedCell?.col === c;
              const isHitMine = v.hitMine?.row === r && v.hitMine?.col === c;
              const isRevealed = typeof cell === 'number';
              const isMine = cell === 'mine';
              const isFlagged = cell === 'flagged';

              let fill = '#334155';
              if (isRevealed) fill = '#e2e8f0';
              else if (isMine) fill = isHitMine ? '#dc2626' : '#7f1d1d';

              return (
                <g
                  key={`${r}-${c}`}
                  data-ms-cell={`${r},${c}`}
                  onClick={() => handleCellClick(r, c)}
                  onContextMenu={(e) => handleCellContextMenu(e, r, c)}
                  style={{ cursor: controlsDisabled ? 'default' : 'pointer' }}
                >
                  <rect
                    x={x + 0.75}
                    y={y + 0.75}
                    width={CELL_SIZE - 1.5}
                    height={CELL_SIZE - 1.5}
                    rx={3}
                    fill={fill}
                    stroke={isSelected ? '#f59e0b' : isRevealed ? '#cbd5e1' : '#475569'}
                    strokeWidth={isSelected ? 2 : 1}
                  />

                  {!isRevealed && !isMine && (
                    <polyline
                      points={`${x + 2},${y + CELL_SIZE - 3} ${x + 2},${y + 2} ${x + CELL_SIZE - 3},${y + 2}`}
                      fill="none"
                      stroke="rgba(255,255,255,0.16)"
                      strokeWidth={1.2}
                      pointerEvents="none"
                    />
                  )}

                  {isRevealed && cell > 0 && (
                    <text
                      x={x + CELL_SIZE / 2}
                      y={y + CELL_SIZE / 2 + 5}
                      textAnchor="middle"
                      fontSize="15"
                      fontWeight="800"
                      fill={NUMBER_COLORS[cell] ?? '#0f172a'}
                      pointerEvents="none"
                    >
                      {cell}
                    </text>
                  )}

                  {isFlagged && (
                    <g pointerEvents="none">
                      <line
                        x1={x + 11}
                        y1={y + 7}
                        x2={x + 11}
                        y2={y + 23}
                        stroke="#f8fafc"
                        strokeWidth={2}
                        strokeLinecap="round"
                      />
                      <polygon
                        points={`${x + 12},${y + 7} ${x + 23},${y + 12} ${x + 12},${y + 17}`}
                        fill="#ef4444"
                      />
                      <line
                        x1={x + 8}
                        y1={y + 23}
                        x2={x + 16}
                        y2={y + 23}
                        stroke="#f8fafc"
                        strokeWidth={2}
                        strokeLinecap="round"
                      />
                    </g>
                  )}

                  {isMine && (
                    <g pointerEvents="none">
                      <circle cx={x + 15} cy={y + 15} r={6.5} fill="#0f172a" />
                      <line x1={x + 15} y1={y + 6} x2={x + 15} y2={y + 24} stroke="#0f172a" strokeWidth={2} />
                      <line x1={x + 6} y1={y + 15} x2={x + 24} y2={y + 15} stroke="#0f172a" strokeWidth={2} />
                      <circle cx={x + 13} cy={y + 13} r={1.8} fill="#f8fafc" />
                    </g>
                  )}
                </g>
              );
            })
          )}
        </svg>
      </div>

      {/* Controls Drawer */}
      <div
        style={{
          maxHeight: '46%',
          overflowY: 'auto',
          flexShrink: 0,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.4rem',
          padding: '0.4rem',
          borderRadius: '8px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <button
          type="button"
          data-action="ms-safe-reveal"
          className={!flagMode ? 'btn-primary btn-compact' : 'btn-compact'}
          disabled={controlsDisabled}
          onClick={() => setFlagMode(false)}
          style={{ minHeight: 44, minWidth: 44 }}
        >
          Safe Reveal
        </button>

        <button
          type="button"
          data-action="ms-flag-mode"
          aria-pressed={flagMode}
          className={flagMode ? 'btn-teal btn-compact' : 'btn-compact'}
          disabled={controlsDisabled}
          onClick={() => setFlagMode((prev) => !prev)}
          style={{ minHeight: 44, minWidth: 44 }}
        >
          {flagMode ? 'Flag Mode: ON' : 'Flag Mode: OFF'}
        </button>

        <button
          type="button"
          data-action="ms-chord"
          className="btn-compact"
          disabled={controlsDisabled || !chordTarget}
          onClick={() => {
            if (chordTarget) {
              onSendMove({ type: 'chord', row: chordTarget.row, col: chordTarget.col } satisfies MinesweeperMove);
            }
          }}
          style={{ minHeight: 44, minWidth: 44 }}
        >
          Chord
        </button>

        <button
          type="button"
          data-action="ms-forfeit"
          className="btn-danger btn-compact"
          disabled={controlsDisabled}
          onClick={() => onSendMove({ type: 'forfeit' } satisfies MinesweeperMove)}
          style={{ minHeight: 44, minWidth: 44 }}
        >
          Forfeit
        </button>
      </div>
    </div>
  );
}
