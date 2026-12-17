import React, { useMemo, useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import { formatOutcomeWithNames, playerLabel, ScorePodium } from '../shared/ScorePodium';
import {
  evaluateScrabblePlay,
  SCRABBLE_BOARD_BONUSES,
  SCRABBLE_BOARD_SIZE,
  type ScrabbleBonus,
  type ScrabbleMove,
  type ScrabblePlacement,
  type ScrabbleViewState,
} from './rules';

const CELL_SIZE = 24;
const BOARD_PX = SCRABBLE_BOARD_SIZE * CELL_SIZE; // 360
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function bonusFill(bonus: ScrabbleBonus | null): string {
  switch (bonus) {
    case 'TW':
      return '#dc2626';
    case 'DW':
    case 'CENTER':
      return '#f472b6';
    case 'TL':
      return '#0284c7';
    case 'DL':
      return '#7dd3fc';
    default:
      return '#e6dec8';
  }
}

function bonusTextColor(bonus: ScrabbleBonus | null): string {
  switch (bonus) {
    case 'TW':
    case 'TL':
      return '#ffffff';
    case 'DW':
    case 'CENTER':
      return '#831843';
    case 'DL':
      return '#0c4a6e';
    default:
      return '#78716c';
  }
}

function bonusLabel(bonus: ScrabbleBonus | null): string {
  switch (bonus) {
    case 'CENTER':
      return '*';
    case 'TW':
      return 'TW';
    case 'DW':
      return 'DW';
    case 'TL':
      return 'TL';
    case 'DL':
      return 'DL';
    default:
      return '';
  }
}

export function ScrabbleView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as ScrabbleViewState;
  const isMyTurn = !v.done && v.currentPlayerId === userId;

  const [selectedRackIdx, setSelectedRackIdx] = useState<number | null>(null);
  const [staged, setStaged] = useState<ScrabblePlacement[]>([]);
  const [pendingBlankCell, setPendingBlankCell] = useState<{ row: number; col: number; tileId: string } | null>(
    null
  );
  const [exchangeMode, setExchangeMode] = useState(false);
  const [exchangeIds, setExchangeIds] = useState<string[]>([]);

  // Filter out staged placements that no longer match current rack or already occupied cells
  const validStaged = useMemo(() => {
    const rackIds = new Set(v.myRack.map((t) => t.id));
    return staged.filter(
      (p) => rackIds.has(p.tileId) && v.board[p.row]?.[p.col] === null
    );
  }, [staged, v.myRack, v.board]);

  const stagedTileIds = useMemo(
    () => new Set(validStaged.map((p) => p.tileId)),
    [validStaged]
  );

  const stagedByCoord = useMemo(() => {
    const map = new Map<string, ScrabblePlacement>();
    for (const p of validStaged) map.set(`${p.row},${p.col}`, p);
    return map;
  }, [validStaged]);

  const lastMoveCoords = useMemo(() => {
    const set = new Set<string>();
    if (v.lastMove?.placements) {
      for (const c of v.lastMove.placements) set.add(`${c.row},${c.col}`);
    }
    return set;
  }, [v.lastMove]);

  const rackById = useMemo(
    () => new Map(v.myRack.map((t) => [t.id, t])),
    [v.myRack]
  );

  const preview = useMemo(() => {
    if (validStaged.length === 0) return null;
    return evaluateScrabblePlay(v.board, v.myRack, validStaged, userId, v.moveCount + 1);
  }, [v.board, v.myRack, validStaged, userId, v.moveCount]);

  const currentName = playerLabel(lobby, v.currentPlayerId);

  const badges: Record<string, string> = {};
  for (const p of v.players) {
    const count = v.rackCounts[p] ?? 0;
    badges[p] = `${count}t`;
  }

  const handleCellClick = (r: number, c: number) => {
    if (!isMyTurn || !canAct || movePending || exchangeMode) return;
    if (v.board[r]?.[c] !== null) return;

    const key = `${r},${c}`;
    const existingStaged = stagedByCoord.get(key);
    if (existingStaged) {
      // Clicking a staged tile recalls it (or if blank, allows re-picking)
      setStaged((prev) => prev.filter((p) => !(p.row === r && p.col === c)));
      if (pendingBlankCell && pendingBlankCell.row === r && pendingBlankCell.col === c) {
        setPendingBlankCell(null);
      }
      return;
    }

    if (selectedRackIdx === null) return;
    const tile = v.myRack[selectedRackIdx];
    if (!tile || stagedTileIds.has(tile.id)) return;

    if (tile.isBlank) {
      setStaged((prev) => [...prev, { row: r, col: c, tileId: tile.id }]);
      setPendingBlankCell({ row: r, col: c, tileId: tile.id });
    } else {
      setStaged((prev) => [...prev, { row: r, col: c, tileId: tile.id }]);
    }
    setSelectedRackIdx(null);
  };

  const handleRackClick = (idx: number) => {
    const tile = v.myRack[idx];
    if (!tile || !isMyTurn || !canAct || movePending) return;

    if (exchangeMode) {
      setExchangeIds((prev) =>
        prev.includes(tile.id) ? prev.filter((id) => id !== tile.id) : [...prev, tile.id]
      );
      return;
    }

    if (stagedTileIds.has(tile.id)) {
      // Recall this specific tile
      setStaged((prev) => prev.filter((p) => p.tileId !== tile.id));
      if (pendingBlankCell?.tileId === tile.id) setPendingBlankCell(null);
      return;
    }

    setSelectedRackIdx((prev) => (prev === idx ? null : idx));
  };

  const handleAssignBlank = (letter: string) => {
    if (!pendingBlankCell) return;
    setStaged((prev) =>
      prev.map((p) =>
        p.tileId === pendingBlankCell.tileId ? { ...p, assignedLetter: letter } : p
      )
    );
    setPendingBlankCell(null);
  };

  const handleRecall = () => {
    setStaged([]);
    setSelectedRackIdx(null);
    setPendingBlankCell(null);
  };

  const handlePlayWord = () => {
    if (!isMyTurn || !canAct || movePending || !preview?.ok) return;
    const ok = onSendMove({
      type: 'play_word',
      placements: validStaged,
    } satisfies ScrabbleMove);
    if (ok) {
      setStaged([]);
      setSelectedRackIdx(null);
      setPendingBlankCell(null);
    }
  };

  const handlePass = () => {
    if (!isMyTurn || !canAct || movePending) return;
    if (onSendMove({ type: 'pass_turn' } satisfies ScrabbleMove)) {
      setStaged([]);
      setSelectedRackIdx(null);
      setPendingBlankCell(null);
      setExchangeMode(false);
      setExchangeIds([]);
    }
  };

  const handleConfirmExchange = () => {
    if (!isMyTurn || !canAct || movePending || exchangeIds.length === 0) return;
    if (onSendMove({ type: 'exchange_tiles', tileIds: exchangeIds } satisfies ScrabbleMove)) {
      setExchangeMode(false);
      setExchangeIds([]);
      setStaged([]);
      setSelectedRackIdx(null);
    }
  };

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '100%',
        height: '100%',
        minHeight: 0,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.25rem',
        overflow: 'hidden',
        padding: '0.1rem',
      }}
    >
      <div style={{ width: '100%', maxWidth: '100%', minWidth: 0, overflowX: 'auto', flexShrink: 0, scrollbarWidth: 'none' }}>
        <ScorePodium
          players={[...v.players]}
          scores={v.scores}
          lobby={lobby}
          activePlayerId={v.done ? null : v.currentPlayerId}
          highlightMap={badges}
        />
      </div>

      {/* Compact Status Header */}
      <div
        style={{
          flexShrink: 0,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.3rem',
          padding: '0.3rem 0.55rem',
          borderRadius: '8px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          fontSize: 'var(--text-xs)',
          color: 'var(--text-secondary)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
          <span
            style={{
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--accent-primary)',
            }}
          >
            Scrabble
          </span>
          <span className="badge">Bag: {v.bagCount}</span>
          {v.done ? (
            <span className="badge badge-ok">Match Complete</span>
          ) : (
            <span style={{ fontWeight: 700, color: isMyTurn ? 'var(--accent-primary)' : 'var(--text-primary)' }}>
              {isMyTurn ? 'Your Turn' : `${currentName}'s Turn`}
            </span>
          )}
        </div>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
          {formatOutcomeWithNames(lobby, v.lastAction) ?? v.lastAction}
        </span>
      </div>

      {/* 15x15 SVG Board */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 0 }}>
        <svg
          viewBox={`0 0 ${BOARD_PX} ${BOARD_PX}`}
          role="img"
          aria-label="Scrabble 15 by 15 Board"
          style={{
            background: '#292524',
            borderRadius: '8px',
            border: '2px solid var(--border-strong)',
            userSelect: 'none',
          }}
        >
          {SCRABBLE_BOARD_BONUSES.map((rowBonuses, r) =>
            rowBonuses.map((bonus, c) => {
              const x = c * CELL_SIZE;
              const y = r * CELL_SIZE;
              const placed = v.board[r]?.[c] ?? null;
              const stagedCell = stagedByCoord.get(`${r},${c}`);
              const stagedTile = stagedCell ? rackById.get(stagedCell.tileId) : undefined;
              const isLastMove = lastMoveCoords.has(`${r},${c}`);
              const isClickable =
                isMyTurn && canAct && !movePending && !exchangeMode && placed === null;

              return (
                <g
                  key={`${r}-${c}`}
                  data-board-cell={`${r},${c}`}
                  onClick={() => handleCellClick(r, c)}
                  style={{ cursor: isClickable ? 'pointer' : 'default' }}
                >
                  <rect
                    x={x + 0.6}
                    y={y + 0.6}
                    width={CELL_SIZE - 1.2}
                    height={CELL_SIZE - 1.2}
                    rx={2.5}
                    fill={bonusFill(bonus)}
                    stroke="#a8a29e"
                    strokeWidth={0.5}
                  />
                  {bonus && !placed && !stagedCell && (
                    <text
                      x={x + CELL_SIZE / 2}
                      y={y + CELL_SIZE / 2 + 3}
                      textAnchor="middle"
                      fontSize={bonus === 'CENTER' ? 12 : 7.5}
                      fontWeight={800}
                      fill={bonusTextColor(bonus)}
                    >
                      {bonusLabel(bonus)}
                    </text>
                  )}

                  {placed && (
                    <>
                      <rect
                        x={x + 1.4}
                        y={y + 1.4}
                        width={CELL_SIZE - 2.8}
                        height={CELL_SIZE - 2.8}
                        rx={3}
                        fill={isLastMove ? '#fde68a' : '#fef3c7'}
                        stroke={isLastMove ? '#d97706' : '#92400e'}
                        strokeWidth={isLastMove ? 1.4 : 0.9}
                      />
                      <text
                        x={x + CELL_SIZE / 2 - 1}
                        y={y + CELL_SIZE / 2 + 4}
                        textAnchor="middle"
                        fontSize={12}
                        fontWeight={800}
                        fill={placed.isBlank ? '#2563eb' : '#1c1917'}
                      >
                        {placed.assignedLetter}
                      </text>
                      <text
                        x={x + CELL_SIZE - 3.2}
                        y={y + CELL_SIZE - 3.2}
                        textAnchor="end"
                        fontSize={6.2}
                        fontWeight={700}
                        fill="#57534e"
                      >
                        {placed.points}
                      </text>
                    </>
                  )}

                  {stagedCell && stagedTile && (
                    <>
                      <rect
                        x={x + 1.4}
                        y={y + 1.4}
                        width={CELL_SIZE - 2.8}
                        height={CELL_SIZE - 2.8}
                        rx={3}
                        fill="#ecfdf5"
                        stroke="#10b981"
                        strokeWidth={1.6}
                      />
                      <text
                        x={x + CELL_SIZE / 2 - 1}
                        y={y + CELL_SIZE / 2 + 4}
                        textAnchor="middle"
                        fontSize={12}
                        fontWeight={800}
                        fill={stagedTile.isBlank ? '#0284c7' : '#064e3b'}
                      >
                        {stagedCell.assignedLetter ?? (stagedTile.isBlank ? '?' : stagedTile.letter)}
                      </text>
                      <text
                        x={x + CELL_SIZE - 3.2}
                        y={y + CELL_SIZE - 3.2}
                        textAnchor="end"
                        fontSize={6.2}
                        fontWeight={700}
                        fill="#047857"
                      >
                        {stagedTile.points}
                      </text>
                    </>
                  )}
                </g>
              );
            })
          )}
        </svg>
      </div>

      {/* Rack & Action Controls Drawer */}
      <div
        style={{
          maxHeight: pendingBlankCell ? '46%' : undefined,
          overflowY: pendingBlankCell ? 'auto' : 'visible',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.25rem',
          padding: '0.3rem 0.35rem',
          borderRadius: '8px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          width: '100%',
          minWidth: 0,
        }}
      >
        {/* Blank Tile Letter Picker */}
        {pendingBlankCell && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
              padding: '0.35rem',
              borderRadius: '6px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--accent-primary)',
            }}
          >
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--accent-primary)' }}>
              Choose letter for blank tile:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.2rem' }}>
              {ALPHABET.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  data-blank-letter={ch}
                  className="btn-compact"
                  onClick={() => handleAssignBlank(ch)}
                  style={{ minWidth: 28, padding: '0.15rem 0.3rem', fontWeight: 700 }}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Staged Play Preview / Validation */}
        {validStaged.length > 0 && preview && (
          <div
            data-testid="scr-preview"
            style={{
              fontSize: 'var(--text-xs)',
              fontWeight: 600,
              color: preview.ok ? '#10b981' : '#f87171',
            }}
          >
            {preview.ok
              ? `Ready: ${preview.value.words.join(' + ')} (+${preview.value.score} pts)`
              : preview.error}
          </div>
        )}

        {/* 7-Tile Rack */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'nowrap',
            overflowX: 'auto',
            alignItems: 'center',
            justifyContent: 'safe center',
            gap: '0.22rem',
            width: '100%',
            scrollbarWidth: 'none',
          }}
        >
          {v.myRack.map((tile, idx) => {
            const isStaged = stagedTileIds.has(tile.id);
            const isSelected = !exchangeMode && selectedRackIdx === idx;
            const isExchangeSelected = exchangeMode && exchangeIds.includes(tile.id);
            return (
              <button
                key={tile.id}
                type="button"
                data-rack-tile={idx}
                disabled={!isMyTurn || !canAct || movePending}
                onClick={() => handleRackClick(idx)}
                style={{
                  position: 'relative',
                  minWidth: 44,
                  minHeight: 44,
                  padding: '0.15rem 0.3rem',
                  flexShrink: 0,
                  borderRadius: '7px',
                  border: isSelected || isExchangeSelected
                    ? '2px solid #10b981'
                    : isStaged
                      ? '2px dashed #64748b'
                      : '1.5px solid #b45309',
                  background: isStaged
                    ? 'rgba(148,163,184,0.18)'
                    : isSelected || isExchangeSelected
                      ? '#d1fae5'
                      : '#fef3c7',
                  color: '#1c1917',
                  fontWeight: 800,
                  fontSize: '1rem',
                  opacity: isStaged ? 0.45 : 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '2px',
                  cursor: isMyTurn && canAct ? 'pointer' : 'default',
                }}
              >
                <span>{tile.isBlank ? '?' : tile.letter}</span>
                <sub style={{ fontSize: '0.62rem', fontWeight: 700, color: '#78350f' }}>
                  {tile.points}
                </sub>
              </button>
            );
          })}
          {v.myRack.length === 0 && (
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              Rack empty
            </span>
          )}
        </div>

        {/* Action Buttons */}
        {!v.done && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}>
            {!exchangeMode ? (
              <>
                <button
                  type="button"
                  data-action="scr-play"
                  className="btn-primary btn-compact"
                  disabled={!isMyTurn || !canAct || movePending || !preview?.ok}
                  onClick={handlePlayWord}
                >
                  Play Word
                </button>
                <button
                  type="button"
                  data-action="scr-recall"
                  className="btn-compact"
                  disabled={!isMyTurn || validStaged.length === 0 || movePending}
                  onClick={handleRecall}
                >
                  Recall Tiles
                </button>
                <button
                  type="button"
                  data-action="scr-exchange"
                  className="btn-teal btn-compact"
                  disabled={!isMyTurn || !canAct || movePending || v.bagCount < 7}
                  onClick={() => {
                    handleRecall();
                    setExchangeMode(true);
                    setExchangeIds([]);
                  }}
                >
                  Exchange
                </button>
                <button
                  type="button"
                  data-action="scr-pass"
                  className="btn-danger btn-compact"
                  disabled={!isMyTurn || !canAct || movePending}
                  onClick={handlePass}
                >
                  Pass
                </button>
              </>
            ) : (
              <>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                  Tap tiles to swap ({exchangeIds.length}):
                </span>
                <button
                  type="button"
                  data-action="scr-exchange-confirm"
                  className="btn-primary btn-compact"
                  disabled={!isMyTurn || !canAct || movePending || exchangeIds.length === 0}
                  onClick={handleConfirmExchange}
                >
                  Swap {exchangeIds.length}
                </button>
                <button
                  type="button"
                  data-action="scr-exchange-cancel"
                  className="btn-compact"
                  disabled={movePending}
                  onClick={() => {
                    setExchangeMode(false);
                    setExchangeIds([]);
                  }}
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
