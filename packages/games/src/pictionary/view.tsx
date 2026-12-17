import React, { useRef, useState } from 'react';
import type { StrokePoint } from '@ngl/engines';
import type { GameViewProps } from '../views';
import { formatOutcomeWithNames, playerLabel } from '../shared/ScorePodium';
import type { PictionaryMove, PictionaryViewState } from './rules';

const PALETTE: ReadonlyArray<{ label: string; hex: string }> = [
  { label: 'Ink', hex: '#111827' },
  { label: 'Red', hex: '#dc2626' },
  { label: 'Blue', hex: '#2563eb' },
  { label: 'Green', hex: '#16a34a' },
  { label: 'Amber', hex: '#d97706' },
  { label: 'Purple', hex: '#9333ea' },
];

const BRUSH_SIZES: ReadonlyArray<{ label: string; width: number }> = [
  { label: 'Fine', width: 3 },
  { label: 'Med', width: 5 },
  { label: 'Bold', width: 9 },
];

const QUICK_DOODLES: ReadonlyArray<readonly StrokePoint[]> = [
  // House outline
  [
    { x: 0.3, y: 0.5 },
    { x: 0.5, y: 0.25 },
    { x: 0.7, y: 0.5 },
    { x: 0.7, y: 0.8 },
    { x: 0.3, y: 0.8 },
    { x: 0.3, y: 0.5 },
    { x: 0.7, y: 0.5 },
  ],
  // Star
  [
    { x: 0.5, y: 0.18 },
    { x: 0.62, y: 0.78 },
    { x: 0.25, y: 0.42 },
    { x: 0.75, y: 0.42 },
    { x: 0.38, y: 0.78 },
    { x: 0.5, y: 0.18 },
  ],
  // Wave / Sail
  [
    { x: 0.25, y: 0.68 },
    { x: 0.75, y: 0.68 },
    { x: 0.65, y: 0.82 },
    { x: 0.35, y: 0.82 },
    { x: 0.25, y: 0.68 },
    { x: 0.5, y: 0.68 },
    { x: 0.5, y: 0.22 },
    { x: 0.72, y: 0.56 },
    { x: 0.5, y: 0.56 },
  ],
  // Spiral
  [
    { x: 0.5, y: 0.5 },
    { x: 0.55, y: 0.45 },
    { x: 0.6, y: 0.52 },
    { x: 0.52, y: 0.62 },
    { x: 0.38, y: 0.56 },
    { x: 0.36, y: 0.38 },
    { x: 0.56, y: 0.28 },
    { x: 0.72, y: 0.44 },
  ],
];

type RectLike = { left: number; top: number; width: number; height: number };
type SvgTargetLike = {
  getBoundingClientRect?: () => RectLike;
  setPointerCapture?: (pointerId: number) => void;
};

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function readNormalizedPoint(
  target: unknown,
  clientX: number,
  clientY: number
): StrokePoint | null {
  const el = target as SvgTargetLike | null;
  const rect = el?.getBoundingClientRect?.();
  if (!rect || rect.width <= 0 || rect.height <= 0) return null;
  return {
    x: clamp01((clientX - rect.left) / rect.width),
    y: clamp01((clientY - rect.top) / rect.height),
  };
}

function formatPoints(points: readonly StrokePoint[]): string {
  return points
    .map((pt) => `${(pt.x * 320).toFixed(1)},${(pt.y * 180).toFixed(1)}`)
    .join(' ');
}

export function PictionaryView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as PictionaryViewState;
  const [brushColor, setBrushColor] = useState<string>(PALETTE[0]!.hex);
  const [brushWidth, setBrushWidth] = useState<number>(BRUSH_SIZES[1]!.width);
  const [guessText, setGuessText] = useState<string>('');
  const [draftPoints, setDraftPoints] = useState<StrokePoint[]>([]);

  const activePointerRef = useRef<number | null>(null);
  const draftPointsRef = useRef<StrokePoint[]>([]);

  const isDrawer = v.drawerId === userId;
  const canDrawNow = isDrawer && v.phase === 'drawing' && !v.done && canAct && !movePending;
  const drawerName = playerLabel(lobby, v.drawerId);

  const commitDraftStroke = () => {
    const pts = draftPointsRef.current;
    activePointerRef.current = null;
    draftPointsRef.current = [];
    setDraftPoints([]);
    if (pts.length === 0) return;
    onSendMove({
      type: 'add_stroke',
      color: brushColor,
      width: brushWidth,
      points: pts,
    } satisfies PictionaryMove);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!canDrawNow) return;
    const pt = readNormalizedPoint(e.currentTarget, e.clientX, e.clientY);
    if (!pt) return;
    try {
      (e.currentTarget as unknown as SvgTargetLike).setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture errors
    }
    activePointerRef.current = e.pointerId;
    draftPointsRef.current = [pt];
    setDraftPoints([pt]);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (activePointerRef.current !== e.pointerId || !canDrawNow) return;
    const pt = readNormalizedPoint(e.currentTarget, e.clientX, e.clientY);
    if (!pt) return;
    const prev = draftPointsRef.current;
    const last = prev[prev.length - 1];
    if (last) {
      const dx = pt.x - last.x;
      const dy = pt.y - last.y;
      if (dx * dx + dy * dy < 0.000016) return;
    }
    if (prev.length >= 490) return;
    const next = [...prev, pt];
    draftPointsRef.current = next;
    setDraftPoints(next);
  };

  const handlePointerEnd = (e: React.PointerEvent) => {
    if (activePointerRef.current !== e.pointerId) return;
    commitDraftStroke();
  };

  const handleQuickDoodle = () => {
    if (!canDrawNow) return;
    const pattern = QUICK_DOODLES[v.strokes.length % QUICK_DOODLES.length]!;
    onSendMove({
      type: 'add_stroke',
      color: brushColor,
      width: brushWidth,
      points: pattern.map((p) => ({ x: p.x, y: p.y })),
    } satisfies PictionaryMove);
  };

  const handleGuessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = guessText.trim();
    if (!cleaned || !v.canGuess || !canAct || movePending) return;
    if (
      onSendMove({
        type: 'guess',
        text: cleaned,
      } satisfies PictionaryMove)
    ) {
      setGuessText('');
    }
  };

  const scoreSummary =
    v.teamMode && v.teamScores
      ? `Team A: ${v.teamScores.A} · Team B: ${v.teamScores.B} (to ${v.targetScore})`
      : v.players.map((p) => `${playerLabel(lobby, p)}: ${v.scores[p] ?? 0}`).join(' · ');

  let promptBanner = '';
  if (v.done || v.phase === 'finished') {
    promptBanner = `Match Complete! Word was "${v.secretWord ?? ''}"`;
  } else if (v.phase === 'reveal') {
    const outcomeNote = v.correctGuesser
      ? `${playerLabel(lobby, v.correctGuesser)} guessed it!`
      : v.roundOutcome === 'passed'
        ? 'Round skipped'
        : "Time's up!";
    promptBanner = `Answer: "${v.secretWord ?? ''}" · ${outcomeNote}`;
  } else if (isDrawer) {
    promptBanner = `Draw: "${v.secretWord ?? ''}"`;
  } else {
    promptBanner = `${drawerName} is drawing · ${v.wordLength} letters`;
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
          gap: '0.2rem',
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
            gap: '0.35rem',
            fontSize: 'var(--text-xs)',
            color: 'var(--text-secondary)',
          }}
        >
          <span>
            Round {v.round}/{v.maxRounds} · <strong>{v.category}</strong>
            {v.teamMode && v.activeTeam && v.category !== 'All Play'
              ? ` · Team ${v.activeTeam}`
              : v.category === 'All Play'
                ? ' · Everyone!'
                : ''}
          </span>
          <span style={{ fontWeight: 600 }}>{scoreSummary}</span>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.35rem',
            fontSize: 'var(--text-sm)',
            fontWeight: 700,
            color: isDrawer || v.phase !== 'drawing' ? 'var(--accent-primary)' : 'var(--text-primary)',
          }}
        >
          <span data-testid="pictionary-prompt">{promptBanner}</span>
          <span style={{ fontSize: 'var(--text-xs)', fontWeight: 500, color: 'var(--text-secondary)' }}>
            {v.strokes.length} stroke{v.strokes.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {/* Drawing Canvas */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 90 }}>
        <svg
          viewBox="0 0 320 180"
          role="img"
          aria-label="Pictionary Drawing Canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          style={{
            background: '#ffffff',
            borderRadius: '10px',
            border: '2px solid var(--border-strong)',
            touchAction: canDrawNow ? 'none' : 'auto',
            cursor: canDrawNow ? 'crosshair' : 'default',
            userSelect: 'none',
          }}
        >
          <rect x="0" y="0" width="320" height="180" rx="8" fill="#ffffff" />
          <line x1="0" y1="168" x2="320" y2="168" stroke="#f1f5f9" strokeWidth="1" />
          {v.strokes.map((stroke) =>
            stroke.points.length <= 1 ? (
              <circle
                key={stroke.id}
                cx={(stroke.points[0]?.x ?? 0.5) * 320}
                cy={(stroke.points[0]?.y ?? 0.5) * 180}
                r={Math.max(1.5, stroke.width / 2)}
                fill={stroke.color}
              />
            ) : (
              <polyline
                key={stroke.id}
                fill="none"
                stroke={stroke.color}
                strokeWidth={stroke.width}
                strokeLinecap="round"
                strokeLinejoin="round"
                points={formatPoints(stroke.points)}
              />
            )
          )}
          {draftPoints.length === 1 && (
            <circle
              cx={draftPoints[0]!.x * 320}
              cy={draftPoints[0]!.y * 180}
              r={Math.max(1.5, brushWidth / 2)}
              fill={brushColor}
            />
          )}
          {draftPoints.length > 1 && (
            <polyline
              fill="none"
              stroke={brushColor}
              strokeWidth={brushWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              points={formatPoints(draftPoints)}
            />
          )}
        </svg>
      </div>

      {/* Scrollable Control Drawer */}
      <div
        style={{
          maxHeight: '46%',
          overflowY: 'auto',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.4rem',
          padding: '0.35rem 0.4rem',
          borderRadius: '8px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {v.phase === 'drawing' && !v.done && isDrawer && (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.3rem' }}>
              {PALETTE.map((c) => {
                const selected = brushColor === c.hex;
                return (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={`Color ${c.label}`}
                    className={selected ? 'btn-primary btn-compact' : 'btn-compact'}
                    disabled={!canAct || movePending}
                    onClick={() => setBrushColor(c.hex)}
                    style={{
                      minWidth: 44,
                      minHeight: 44,
                      padding: '0.25rem',
                    }}
                  >
                    <span
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: '999px',
                        background: c.hex,
                        border: '2px solid #ffffff',
                        display: 'inline-block',
                      }}
                    />
                  </button>
                );
              })}

              {BRUSH_SIZES.map((b) => {
                const selected = brushWidth === b.width;
                return (
                  <button
                    key={b.label}
                    type="button"
                    className={selected ? 'btn-teal btn-compact' : 'btn-compact'}
                    disabled={!canAct || movePending}
                    onClick={() => setBrushWidth(b.width)}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.35rem' }}>
              <button
                type="button"
                className="btn-compact"
                disabled={!canAct || movePending || v.strokes.length === 0}
                onClick={() => onSendMove({ type: 'undo_stroke' } satisfies PictionaryMove)}
              >
                Undo
              </button>
              <button
                type="button"
                className="btn-compact"
                disabled={!canAct || movePending || v.strokes.length === 0}
                onClick={() => onSendMove({ type: 'clear_canvas' } satisfies PictionaryMove)}
              >
                Clear
              </button>
              <button
                type="button"
                data-action="quick-doodle"
                className="btn-primary btn-compact"
                disabled={!canAct || movePending}
                onClick={handleQuickDoodle}
              >
                Quick Doodle
              </button>
              <button
                type="button"
                data-action="pass-round"
                className="btn-danger btn-compact"
                disabled={!canAct || movePending}
                onClick={() => onSendMove({ type: 'pass_round' } satisfies PictionaryMove)}
              >
                Skip Round
              </button>
            </div>
          </>
        )}

        {v.phase === 'drawing' && !v.done && !isDrawer && (
          <>
            {v.canGuess ? (
              <form
                onSubmit={handleGuessSubmit}
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
              >
                <input
                  type="text"
                  className="input"
                  data-guess-input="1"
                  value={guessText}
                  disabled={!canAct || movePending}
                  placeholder="Type your guess..."
                  onChange={(e) => {
                    const tgt = e.target as unknown as { value?: string };
                    setGuessText(tgt.value ?? '');
                  }}
                  style={{ flex: '1 1 auto', minWidth: 0 }}
                />
                <button
                  type="submit"
                  className="btn-primary btn-compact"
                  disabled={!canAct || movePending || guessText.trim().length === 0}
                >
                  Guess
                </button>
              </form>
            ) : (
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', padding: '0.2rem 0' }}>
                Waiting for Team {v.activeTeam ?? 'A'} to guess this round...
              </div>
            )}
          </>
        )}

        {v.wrongGuesses.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.25rem',
              fontSize: 'var(--text-xs)',
              color: 'var(--text-secondary)',
            }}
          >
            {v.wrongGuesses.slice(-6).map((g, idx) => (
              <span
                key={`${g.player}-${idx}`}
                style={{
                  padding: '0.15rem 0.4rem',
                  borderRadius: '6px',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {playerLabel(lobby, g.player)}: {g.text}
              </span>
            ))}
          </div>
        )}

        {v.phase === 'reveal' && !v.done && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              {formatOutcomeWithNames(lobby, v.lastAction)}
            </span>
            <button
              type="button"
              data-action="next-round"
              className="btn-primary btn-compact"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'next_round' } satisfies PictionaryMove)}
            >
              Next Round
            </button>
          </div>
        )}

        {(v.done || v.phase === 'finished') && (
          <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--accent-primary)' }}>
            Final Scores — {scoreSummary}
          </div>
        )}
      </div>
    </div>
  );
}
