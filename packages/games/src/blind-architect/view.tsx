import React, { useState } from 'react';
import type { GameViewProps } from '../viewTypes';
import { playerLabel } from '../shared/ScorePodium';
import {
  ARCHITECT_COLORS,
  ARCHITECT_SHAPES,
  type ArchitectColor,
  type ArchitectShape,
  type BlindArchitectMove,
  type BlindArchitectViewData,
  type BlueprintCell,
  type CellDiffStatus,
} from './rules';

const COLOR_HEX: Record<ArchitectColor, string> = {
  red: '#ef4444',
  blue: '#3b82f6',
  gold: '#eab308',
  green: '#22c55e',
  purple: '#a855f7',
};

const COLOR_LABEL: Record<ArchitectColor, string> = {
  red: 'Red',
  blue: 'Blue',
  gold: 'Gold',
  green: 'Green',
  purple: 'Purple',
};

const SHAPE_LABEL: Record<ArchitectShape, string> = {
  circle: 'Circle',
  square: 'Square',
  triangle: 'Triangle',
  diamond: 'Diamond',
  star: 'Star',
};

function starPoints(cx: number, cy: number, outerR: number): string {
  const innerR = outerR * 0.44;
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? outerR : innerR;
    pts.push(`${(cx + Math.cos(angle) * rad).toFixed(2)},${(cy + Math.sin(angle) * rad).toFixed(2)}`);
  }
  return pts.join(' ');
}

function renderShapeSvg(
  shape: ArchitectShape,
  color: string,
  cx: number,
  cy: number,
  r: number,
): React.ReactElement {
  const stroke = '#f8fafc';
  const strokeWidth = Math.max(1, r * 0.1);

  if (shape === 'circle') {
    return <circle cx={cx} cy={cy} r={r * 0.88} fill={color} stroke={stroke} strokeWidth={strokeWidth} />;
  }
  if (shape === 'square') {
    const side = r * 1.56;
    return (
      <rect
        x={cx - side / 2}
        y={cy - side / 2}
        width={side}
        height={side}
        rx={Math.max(1.5, r * 0.18)}
        fill={color}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    );
  }
  if (shape === 'triangle') {
    const pts = `${cx},${(cy - r * 0.92).toFixed(2)} ${(cx + r * 0.9).toFixed(2)},${(cy + r * 0.78).toFixed(2)} ${(cx - r * 0.9).toFixed(2)},${(cy + r * 0.78).toFixed(2)}`;
    return <polygon points={pts} fill={color} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
  }
  if (shape === 'diamond') {
    const pts = `${cx},${(cy - r * 0.95).toFixed(2)} ${(cx + r * 0.86).toFixed(2)},${cy} ${cx},${(cy + r * 0.95).toFixed(2)} ${(cx - r * 0.86).toFixed(2)},${cy}`;
    return <polygon points={pts} fill={color} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />;
  }
  return (
    <polygon
      points={starPoints(cx, cy, r * 0.96)}
      fill={color}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
  );
}

interface GridSvgProps {
  grid: (BlueprintCell | null)[][];
  gridSize: number;
  originX: number;
  originY: number;
  boardSize: number;
  title: string;
  interactive?: boolean;
  diffGrid?: CellDiffStatus[][] | null;
  isTargetSide?: boolean;
  onCellClick?: (row: number, col: number, current: BlueprintCell | null) => void;
}

function renderGridBoard({
  grid,
  gridSize,
  originX,
  originY,
  boardSize,
  title,
  interactive = false,
  diffGrid = null,
  isTargetSide = false,
  onCellClick,
}: GridSvgProps): React.ReactElement {
  const pad = 6;
  const gap = gridSize >= 6 ? 3 : 4;
  const inner = boardSize - pad * 2;
  const cellSize = (inner - gap * (gridSize - 1)) / gridSize;
  const shapeRadius = cellSize * 0.34;
  const centerX = originX + boardSize / 2;

  return (
    <g>
      <text
        x={centerX}
        y={originY - 7}
        textAnchor="middle"
        fill="#cbd5e1"
        fontSize="9"
        fontWeight="700"
        letterSpacing="0.4"
      >
        {title}
      </text>
      <rect
        x={originX}
        y={originY}
        width={boardSize}
        height={boardSize}
        rx={8}
        fill="#0f172a"
        stroke="#334155"
        strokeWidth="1.5"
      />
      {grid.map((row, r) =>
        row.map((cell, c) => {
          const x = originX + pad + c * (cellSize + gap);
          const y = originY + pad + r * (cellSize + gap);
          const cx = x + cellSize / 2;
          const cy = y + cellSize / 2;
          const diff = diffGrid?.[r]?.[c] ?? 'empty';

          let cellFill = '#1e293b';
          let cellStroke = '#334155';
          let cellStrokeWidth = 1;
          let dashArray: string | undefined;

          if (diff === 'match') {
            cellFill = 'rgba(34, 197, 94, 0.16)';
            cellStroke = '#22c55e';
            cellStrokeWidth = 1.8;
          } else if (diff === 'wrong' || diff === 'extra') {
            cellFill = 'rgba(239, 68, 68, 0.22)';
            cellStroke = '#ef4444';
            cellStrokeWidth = 2;
          } else if (diff === 'missing') {
            cellFill = isTargetSide ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.16)';
            cellStroke = '#f59e0b';
            cellStrokeWidth = 1.6;
            dashArray = '3 2';
          }

          return (
            <g
              key={`${r}-${c}`}
              data-cell={interactive ? `${r},${c}` : undefined}
              role={interactive ? 'button' : undefined}
              tabIndex={interactive ? 0 : undefined}
              aria-label={
                interactive
                  ? `Cell row ${r + 1} col ${c + 1}${cell ? `: ${cell.color} ${cell.shape}` : ': empty'}`
                  : undefined
              }
              style={interactive ? { cursor: 'pointer' } : undefined}
              onClick={
                interactive && onCellClick
                  ? () => onCellClick(r, c, cell)
                  : undefined
              }
              onKeyDown={
                interactive && onCellClick
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onCellClick(r, c, cell);
                      }
                    }
                  : undefined
              }
            >
              <rect
                x={x}
                y={y}
                width={cellSize}
                height={cellSize}
                rx={4}
                fill={cellFill}
                stroke={cellStroke}
                strokeWidth={cellStrokeWidth}
                strokeDasharray={dashArray}
                pointerEvents="all"
              />
              {cell && renderShapeSvg(cell.shape, COLOR_HEX[cell.color], cx, cy, shapeRadius)}
            </g>
          );
        }),
      )}
    </g>
  );
}

export function BlindArchitectView({
  view,
  userId,
  canAct = true,
  movePending = false,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as BlindArchitectViewData;
  const [selectedShape, setSelectedShape] = useState<ArchitectShape>('circle');
  const [selectedColor, setSelectedColor] = useState<ArchitectColor>('red');
  const [eraserMode, setEraserMode] = useState(false);

  const isDescriber = v.role === 'describer' || v.describerId === userId;
  const isBuilder = v.role === 'builder';
  const locked = !canAct || movePending;
  const canBuild = isBuilder && v.phase === 'building' && !v.done && !locked;
  const describerName = playerLabel(lobby, v.describerId);

  const handleCellClick = (row: number, col: number, current: BlueprintCell | null) => {
    if (!canBuild) return;
    if (
      current !== null &&
      (eraserMode || (current.shape === selectedShape && current.color === selectedColor))
    ) {
      onSendMove({ type: 'clear_cell', row, col } satisfies BlindArchitectMove);
      return;
    }
    if (eraserMode) return;
    onSendMove({
      type: 'set_cell',
      row,
      col,
      shape: selectedShape,
      color: selectedColor,
    } satisfies BlindArchitectMove);
  };

  const roleLabel = isDescriber ? 'Describer' : isBuilder ? 'Builder' : 'Spectator';
  const phaseText = v.done
    ? v.coopWin
      ? `Team Win! (${v.totalScore}/${v.maxTotalScore})`
      : `Match Complete (${v.totalScore}/${v.maxTotalScore})`
    : v.phase === 'building'
      ? isDescriber
        ? 'Describe the blueprint aloud'
        : isBuilder
          ? 'Pick shape & colour, tap cells'
          : `${describerName} is describing`
      : `Round ${v.round}: ${v.roundScore ?? 0}/${v.maxRoundScore} (${v.roundWon ? '80%+ Win!' : `Need ${v.roundWinThreshold}`})`;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.35rem',
        overflow: 'hidden',
        padding: '0.15rem',
      }}
    >
      {/* Status Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.3rem',
          fontSize: 'var(--text-xs)',
          color: 'var(--text-secondary)',
          flexShrink: 0,
        }}
      >
        <span>
          <strong>
            R{v.round}/{v.maxRounds}
          </strong>{' '}
          · {v.gridSize}×{v.gridSize} ({v.shapeCount}) ·{' '}
          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{roleLabel}</span> ·{' '}
          {phaseText}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
          {v.level === 'hard' && (
            <span className="badge" style={{ color: '#fbbf24' }}>
              No left/right
            </span>
          )}
          <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
            Co-op: {v.totalScore}
          </span>
        </span>
      </div>

      {/* Main SVG Board */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 90 }}>
        <svg
          viewBox="0 0 320 200"
          role="img"
          aria-label="Blind Architect Blueprint Board"
        >
          <rect
            x="0"
            y="0"
            width="320"
            height="200"
            rx="10"
            fill="#020617"
            stroke="#1e293b"
            strokeWidth="1.5"
          />

          {(v.phase === 'reveal' || v.done) && v.targetGrid && v.builtGrid ? (
            <g>
              {renderGridBoard({
                grid: v.targetGrid,
                gridSize: v.gridSize,
                originX: 16,
                originY: 24,
                boardSize: 134,
                title: 'TARGET',
                diffGrid: v.diffGrid,
                isTargetSide: true,
              })}
              {renderGridBoard({
                grid: v.builtGrid,
                gridSize: v.gridSize,
                originX: 170,
                originY: 24,
                boardSize: 134,
                title: 'BUILT',
                diffGrid: v.diffGrid,
              })}
              <text
                x="160"
                y="180"
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="8.5"
                fontWeight="600"
              >
                Green: Exact (+1) · Red: Wrong/Extra (−1) · Amber: Missing (0)
              </text>
              <text
                x="160"
                y="193"
                textAnchor="middle"
                fill={v.roundWon ? '#4ade80' : '#f87171'}
                fontSize="9.5"
                fontWeight="700"
              >
                Round {v.round}: {v.roundScore ?? 0}/{v.maxRoundScore} (Target {v.roundWinThreshold}+)
              </text>
            </g>
          ) : v.phase === 'building' && isDescriber && v.targetGrid ? (
            <g>
              {renderGridBoard({
                grid: v.targetGrid,
                gridSize: v.gridSize,
                originX: 82,
                originY: 24,
                boardSize: 156,
                title: 'TARGET BLUEPRINT (SECRET)',
              })}
              <text
                x="160"
                y="193"
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="8.5"
              >
                Describer: {describerName} · Builders cannot see this grid
              </text>
            </g>
          ) : v.phase === 'building' && isBuilder && v.builtGrid ? (
            <g>
              {renderGridBoard({
                grid: v.builtGrid,
                gridSize: v.gridSize,
                originX: 82,
                originY: 24,
                boardSize: 156,
                title: 'SHARED BUILD GRID',
                interactive: true,
                onCellClick: handleCellClick,
              })}
              <text
                x="160"
                y="193"
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="8.5"
              >
                {eraserMode
                  ? 'Tap any placed piece to remove it'
                  : `Selected: ${COLOR_LABEL[selectedColor]} ${SHAPE_LABEL[selectedShape]} · Tap matching cell to remove`}
              </text>
            </g>
          ) : (
            <g>
              <rect
                x="60"
                y="56"
                width="200"
                height="88"
                rx="10"
                fill="#0f172a"
                stroke="#334155"
                strokeWidth="1.5"
              />
              <text
                x="160"
                y="96"
                textAnchor="middle"
                fill="#e2e8f0"
                fontSize="11"
                fontWeight="700"
              >
                Blueprint Hidden
              </text>
              <text
                x="160"
                y="114"
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="8.5"
              >
                Revealed when {describerName}&apos;s round ends
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Controls Tray */}
      <div
        style={{
          maxHeight: '46%',
          overflowY: 'auto',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.3rem',
        }}
      >
        {v.phase === 'building' && !v.done && isBuilder && (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center' }}>
              {ARCHITECT_SHAPES.map((shape) => {
                const active = !eraserMode && selectedShape === shape;
                return (
                  <button
                    key={shape}
                    type="button"
                    data-shape={shape}
                    disabled={locked}
                    onClick={() => {
                      setSelectedShape(shape);
                      setEraserMode(false);
                    }}
                    className={active ? 'btn-primary btn-compact' : 'btn-compact'}
                    style={{ padding: '0.25rem 0.5rem' }}
                  >
                    <svg width="14" height="14" viewBox="0 0 20 20" aria-hidden="true">
                      {renderShapeSvg(
                        shape,
                        active ? '#0f172a' : COLOR_HEX[selectedColor],
                        10,
                        10,
                        8,
                      )}
                    </svg>
                    <span>{SHAPE_LABEL[shape]}</span>
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center' }}>
              {ARCHITECT_COLORS.map((color) => {
                const active = !eraserMode && selectedColor === color;
                return (
                  <button
                    key={color}
                    type="button"
                    data-color={color}
                    disabled={locked}
                    onClick={() => {
                      setSelectedColor(color);
                      setEraserMode(false);
                    }}
                    className="btn-compact"
                    style={{
                      background: COLOR_HEX[color],
                      color: color === 'gold' ? '#0f172a' : '#ffffff',
                      border: active ? '2px solid #ffffff' : '1px solid rgba(255,255,255,0.3)',
                      boxShadow: active ? '0 0 0 1px #0f172a' : undefined,
                      padding: '0.25rem 0.5rem',
                    }}
                  >
                    {COLOR_LABEL[color]}
                  </button>
                );
              })}

              <button
                type="button"
                data-action="toggle-erase"
                disabled={locked}
                onClick={() => setEraserMode((prev) => !prev)}
                className={eraserMode ? 'btn-danger btn-compact' : 'btn-compact'}
                style={{ padding: '0.25rem 0.5rem' }}
              >
                {eraserMode ? 'Erasing' : 'Erase'}
              </button>

              <button
                type="button"
                data-action="finish-round"
                disabled={locked}
                onClick={() => onSendMove({ type: 'finish_round' } satisfies BlindArchitectMove)}
                className="btn-primary btn-compact"
                style={{ marginLeft: 'auto' }}
              >
                Done Building
              </button>
            </div>
          </>
        )}

        {v.phase === 'building' && !v.done && isDescriber && (
          <div
            className="card"
            style={{
              padding: '0.35rem 0.5rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.35rem',
            }}
          >
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              You are the Describer. Guide the builders verbally — you cannot see their grid!
            </span>
            <button
              type="button"
              data-action="finish-round"
              disabled={locked}
              onClick={() => onSendMove({ type: 'finish_round' } satisfies BlindArchitectMove)}
              className="btn-primary btn-compact"
            >
              Done Building
            </button>
          </div>
        )}

        {v.phase === 'reveal' && !v.done && (
          <div
            className="card"
            style={{
              padding: '0.35rem 0.5rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.35rem',
            }}
          >
            <span style={{ fontSize: 'var(--text-xs)' }}>
              <strong>
                {v.roundWon ? 'Blueprint Approved!' : 'Below 80% Target'}
              </strong>{' '}
              — Scored {v.roundScore ?? 0}/{v.maxRoundScore} (Total {v.totalScore}/{v.maxTotalScore})
            </span>
            {v.role !== 'spectator' && (
              <button
                type="button"
                data-action="next-round"
                disabled={locked}
                onClick={() => onSendMove({ type: 'next_round' } satisfies BlindArchitectMove)}
                className="btn-primary btn-compact"
              >
                {v.round >= v.maxRounds ? 'Finish Match' : 'Next Round'}
              </button>
            )}
          </div>
        )}

        {v.done && (
          <div
            className="card"
            style={{
              padding: '0.35rem 0.5rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.35rem',
            }}
          >
            <span style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: v.coopWin ? '#4ade80' : '#f87171' }}>
              {v.coopWin ? 'Cooperative Victory!' : 'Cooperative Loss'} · {v.totalScore}/{v.maxTotalScore}
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
              {v.roundHistory.map((rh) => (
                <span
                  key={rh.round}
                  className={rh.won ? 'badge badge-ok' : 'badge'}
                >
                  R{rh.round} ({playerLabel(lobby, rh.describerId)}): {rh.score}/{rh.maxScore}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
