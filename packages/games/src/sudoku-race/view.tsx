import React, { useMemo, useState } from 'react';
import type { GameViewProps } from '../views';
import { UiIcon } from '../shared/BoardArt';
import { playerLabel } from '../shared/ScorePodium';
import { SUDOKU_SIZE, type SudokuMove, type SudokuRaceViewState } from './rules';

const CELL_SIZE = 30;
const BOARD_PX = 270;
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

function findConflicts(board: readonly (readonly number[])[]): boolean[][] {
  const conflicts = Array.from({ length: SUDOKU_SIZE }, () => Array<boolean>(SUDOKU_SIZE).fill(false));
  for (let r = 0; r < SUDOKU_SIZE; r++) {
    for (let c = 0; c < SUDOKU_SIZE; c++) {
      const val = board[r]?.[c] ?? 0;
      if (val <= 0) continue;

      for (let cc = 0; cc < SUDOKU_SIZE; cc++) {
        if (cc !== c && board[r]?.[cc] === val) {
          conflicts[r]![c] = true;
          break;
        }
      }
      if (conflicts[r]![c]) continue;

      for (let rr = 0; rr < SUDOKU_SIZE; rr++) {
        if (rr !== r && board[rr]?.[c] === val) {
          conflicts[r]![c] = true;
          break;
        }
      }
      if (conflicts[r]![c]) continue;

      const br = Math.floor(r / 3) * 3;
      const bc = Math.floor(c / 3) * 3;
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          const rr = br + dr;
          const cc = bc + dc;
          if ((rr !== r || cc !== c) && board[rr]?.[cc] === val) {
            conflicts[r]![c] = true;
          }
        }
      }
    }
  }
  return conflicts;
}

export function SudokuRaceView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as SudokuRaceViewState;
  const [selected, setSelected] = useState<{ row: number; col: number } | null>(null);

  const conflicts = useMemo(() => findConflicts(v.board), [v.board]);
  const isStopped = v.forfeited || v.done;
  const controlsDisabled = isStopped || !canAct || movePending;

  const selectedValue = selected ? (v.board[selected.row]?.[selected.col] ?? 0) : 0;
  const selectedIsGiven = selected ? Boolean(v.givens[selected.row]?.[selected.col]) : false;
  const canEditSelected = !controlsDisabled && selected !== null && !selectedIsGiven;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!canEditSelected || !selected) return;
    const tag = (e.target as { tagName?: string } | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key >= '1' && e.key <= '9') {
      e.preventDefault();
      onSendMove({
        type: 'set_cell',
        row: selected.row,
        col: selected.col,
        value: Number(e.key),
      } satisfies SudokuMove);
    } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
      e.preventDefault();
      onSendMove({
        type: 'clear_cell',
        row: selected.row,
        col: selected.col,
      } satisfies SudokuMove);
    }
  };

  const selfProgress = v.progressCounts[userId];
  let statusHeadline = `${selfProgress?.filledCount ?? 0}/81 filled`;
  if (v.done) {
    if (v.winnerId) {
      statusHeadline = `${playerLabel(lobby, v.winnerId)} solved the Sudoku!`;
    } else {
      statusHeadline = 'All players forfeited — highest correct count wins!';
    }
  } else if (v.forfeited) {
    statusHeadline = 'Forfeited — waiting for others';
  }

  return (
    <div
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.35rem',
        overflow: 'hidden',
        padding: '0.15rem',
        outline: 'none',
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
            data-testid="sdk-status"
            style={{
              fontWeight: 700,
              fontSize: 'var(--text-sm)',
              color: v.done ? 'var(--accent-primary)' : 'var(--text-primary)',
            }}
          >
            {statusHeadline}
          </span>
          <span>9×9 Sudoku Race</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
          {v.players.map((p) => {
            const sum = v.progressCounts[p];
            const isSelf = p === userId;
            const isWinner = v.winnerId === p;
            const badgeName = isWinner ? 'crown' : sum?.forfeited ? 'flag' : null;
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
                {playerLabel(lobby, p)}: {sum?.blankFilled ?? 0}/{sum?.totalBlanks ?? 43} {badgeName && <UiIcon name={badgeName} size={12} />}
              </span>
            );
          })}
        </div>
      </div>

      {/* SVG 9x9 Sudoku Grid */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 90 }}>
        <svg
          viewBox={`0 0 ${BOARD_PX} ${BOARD_PX}`}
          role="img"
          aria-label="Sudoku Race Board"
          style={{
            background: '#ffffff',
            borderRadius: '10px',
            border: '2px solid var(--border-strong)',
            userSelect: 'none',
            touchAction: 'manipulation',
          }}
        >
          {v.board.map((rowArr, r) =>
            rowArr.map((val, c) => {
              const x = c * CELL_SIZE;
              const y = r * CELL_SIZE;
              const isGiven = Boolean(v.givens[r]?.[c]);
              const isSelected = selected?.row === r && selected?.col === c;
              const isConflict = Boolean(conflicts[r]?.[c]);
              const inSamePeer =
                selected !== null &&
                (selected.row === r ||
                  selected.col === c ||
                  (Math.floor(selected.row / 3) === Math.floor(r / 3) &&
                    Math.floor(selected.col / 3) === Math.floor(c / 3)));
              const isSameDigit = selectedValue > 0 && val === selectedValue;

              let fill = '#ffffff';
              if (isConflict) fill = '#fee2e2';
              else if (isSelected) fill = '#fef3c7';
              else if (isSameDigit) fill = '#dbeafe';
              else if (isGiven) fill = '#e2e8f0';
              else if (inSamePeer) fill = '#f1f5f9';

              let textFill = '#2563eb';
              if (isGiven) textFill = '#0f172a';
              else if (isConflict) textFill = '#dc2626';

              return (
                <g
                  key={`${r}-${c}`}
                  data-sdk-cell={`${r},${c}`}
                  onClick={() => {
                    if (!isStopped) setSelected({ row: r, col: c });
                  }}
                  style={{ cursor: isStopped ? 'default' : 'pointer' }}
                >
                  <rect
                    x={x}
                    y={y}
                    width={CELL_SIZE}
                    height={CELL_SIZE}
                    fill={fill}
                    stroke="#cbd5e1"
                    strokeWidth={0.75}
                  />
                  {val > 0 && (
                    <text
                      x={x + CELL_SIZE / 2}
                      y={y + CELL_SIZE / 2 + 5.5}
                      textAnchor="middle"
                      fontSize="15.5"
                      fontWeight={isGiven ? '800' : '700'}
                      fill={textFill}
                      pointerEvents="none"
                    >
                      {val}
                    </text>
                  )}
                </g>
              );
            })
          )}

          {/* Thick 3x3 box boundaries */}
          {[0, 1, 2, 3].map((i) => {
            const pos = i * 3 * CELL_SIZE;
            return (
              <React.Fragment key={`box-${i}`}>
                <line
                  x1={pos}
                  y1={0}
                  x2={pos}
                  y2={BOARD_PX}
                  stroke="#0f172a"
                  strokeWidth={i === 0 || i === 3 ? 3 : 2.25}
                  pointerEvents="none"
                />
                <line
                  x1={0}
                  y1={pos}
                  x2={BOARD_PX}
                  y2={pos}
                  stroke="#0f172a"
                  strokeWidth={i === 0 || i === 3 ? 3 : 2.25}
                  pointerEvents="none"
                />
              </React.Fragment>
            );
          })}

          {/* Selected cell highlight frame */}
          {selected && (
            <rect
              x={selected.col * CELL_SIZE + 1}
              y={selected.row * CELL_SIZE + 1}
              width={CELL_SIZE - 2}
              height={CELL_SIZE - 2}
              fill="none"
              stroke="#d97706"
              strokeWidth={2.2}
              pointerEvents="none"
            />
          )}
        </svg>
      </div>

      {/* Number Pad & Actions Drawer */}
      <div
        style={{
          maxHeight: '46%',
          overflowY: 'auto',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.35rem',
          padding: '0.4rem',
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
            justifyContent: 'center',
            gap: '0.3rem',
          }}
        >
          {DIGITS.map((n) => (
            <button
              key={n}
              type="button"
              data-sdk-num={n}
              className={selectedValue === n ? 'btn-primary btn-compact' : 'btn-compact'}
              disabled={!canEditSelected}
              onClick={() => {
                if (selected) {
                  onSendMove({
                    type: 'set_cell',
                    row: selected.row,
                    col: selected.col,
                    value: n,
                  } satisfies SudokuMove);
                }
              }}
              style={{
                minWidth: 44,
                minHeight: 44,
                fontSize: 'var(--text-base)',
                fontWeight: 700,
              }}
            >
              {n}
            </button>
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.4rem',
          }}
        >
          <button
            type="button"
            data-action="sdk-erase"
            className="btn-compact"
            disabled={!canEditSelected || selectedValue === 0}
            onClick={() => {
              if (selected) {
                onSendMove({
                  type: 'clear_cell',
                  row: selected.row,
                  col: selected.col,
                } satisfies SudokuMove);
              }
            }}
            style={{ minWidth: 44, minHeight: 44 }}
          >
            Erase
          </button>

          <button
            type="button"
            data-action="sdk-forfeit"
            className="btn-danger btn-compact"
            disabled={controlsDisabled}
            onClick={() => onSendMove({ type: 'forfeit' } satisfies SudokuMove)}
            style={{ minWidth: 44, minHeight: 44 }}
          >
            Forfeit
          </button>
        </div>
      </div>
    </div>
  );
}
