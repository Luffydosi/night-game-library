import { useRef, useState, type FormEvent, type PointerEvent } from 'react';
import type { StrokePoint } from '@ngl/engines';
import type { GameViewProps } from '../viewTypes';
import type { SkribblMove, SkribblViewState } from './rules';

const BOARD_W = 320;
const BOARD_H = 180;

const PALETTE: readonly { label: string; hex: string }[] = [
  { label: 'Ink', hex: '#0f172a' },
  { label: 'Red', hex: '#ef4444' },
  { label: 'Blue', hex: '#2563eb' },
  { label: 'Green', hex: '#16a34a' },
  { label: 'Gold', hex: '#eab308' },
  { label: 'Orange', hex: '#f97316' },
  { label: 'Purple', hex: '#9333ea' },
  { label: 'Eraser', hex: '#ffffff' },
];

const BRUSH_WIDTHS = [3, 6, 10] as const;

const QUICK_DOODLE_SETS: readonly (readonly StrokePoint[])[] = [
  [
    { x: 0.3, y: 0.65 },
    { x: 0.35, y: 0.38 },
    { x: 0.5, y: 0.25 },
    { x: 0.65, y: 0.38 },
    { x: 0.7, y: 0.65 },
    { x: 0.3, y: 0.65 },
  ],
  [
    { x: 0.25, y: 0.55 },
    { x: 0.38, y: 0.32 },
    { x: 0.5, y: 0.52 },
    { x: 0.62, y: 0.3 },
    { x: 0.76, y: 0.55 },
  ],
  [
    { x: 0.35, y: 0.35 },
    { x: 0.65, y: 0.35 },
    { x: 0.65, y: 0.68 },
    { x: 0.35, y: 0.68 },
    { x: 0.35, y: 0.35 },
  ],
];

function toSvgPolylinePoints(points: readonly StrokePoint[]): string {
  return points
    .map((pt) => `${(pt.x * BOARD_W).toFixed(1)},${(pt.y * BOARD_H).toFixed(1)}`)
    .join(' ');
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

interface SvgMatrixLike {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
  inverse(): SvgMatrixLike;
}

interface SvgSurfaceLike {
  getScreenCTM?: () => SvgMatrixLike | null;
  getBoundingClientRect?: () => { left: number; top: number; width: number; height: number };
  setPointerCapture?: (pointerId: number) => void;
  hasPointerCapture?: (pointerId: number) => boolean;
  releasePointerCapture?: (pointerId: number) => void;
}

function getNormalizedPoint(
  svg: SVGSVGElement | null,
  clientX: number,
  clientY: number,
): StrokePoint | null {
  if (!svg) return null;
  const el = svg as unknown as SvgSurfaceLike;
  const ctm = typeof el.getScreenCTM === 'function' ? el.getScreenCTM() : null;
  if (ctm) {
    const inv = ctm.inverse();
    const x = inv.a * clientX + inv.c * clientY + inv.e;
    const y = inv.b * clientX + inv.d * clientY + inv.f;
    return {
      x: clamp01(x / BOARD_W),
      y: clamp01(y / BOARD_H),
    };
  }
  const rect = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
  if (!rect || rect.width <= 0 || rect.height <= 0) return null;
  return {
    x: clamp01((clientX - rect.left) / rect.width),
    y: clamp01((clientY - rect.top) / rect.height),
  };
}

export function SkribblView({
  view,
  userId,
  canAct = true,
  movePending = false,
  lobby,
  onSendMove,
}: GameViewProps) {
  const v = view as SkribblViewState;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const activePointerRef = useRef<number | null>(null);

  const [color, setColor] = useState<string>('#0f172a');
  const [brushWidth, setBrushWidth] = useState<number>(4);
  const [draftPoints, setDraftPoints] = useState<StrokePoint[] | null>(null);
  const [guessText, setGuessText] = useState<string>('');
  const [doodleIndex, setDoodleIndex] = useState<number>(0);

  const labelOf = (playerId: string): string => {
    const found = lobby?.players?.find((p) => p.userId === playerId);
    return found?.displayName || playerId;
  };

  const canDraw =
    v.phase === 'drawing' && v.isDrawer && canAct && !movePending && !v.done;

  const sendMove = (move: SkribblMove): boolean => onSendMove(move);

  const handlePointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (!canDraw) return;
    const pt = getNormalizedPoint(svgRef.current, e.clientX, e.clientY);
    if (!pt) return;
    activePointerRef.current = e.pointerId;
    const target = e.currentTarget as unknown as SvgSurfaceLike;
    target.setPointerCapture?.(e.pointerId);
    setDraftPoints([pt]);
  };

  const handlePointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!canDraw || activePointerRef.current !== e.pointerId) return;
    const pt = getNormalizedPoint(svgRef.current, e.clientX, e.clientY);
    if (!pt) return;
    setDraftPoints((prev) => {
      if (!prev) return [pt];
      const last = prev[prev.length - 1];
      if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 0.004) {
        return prev;
      }
      if (prev.length >= 500) return prev;
      return [...prev, pt];
    });
  };

  const finishStroke = (e: PointerEvent<SVGSVGElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    activePointerRef.current = null;
    const target = e.currentTarget as unknown as SvgSurfaceLike;
    if (target.hasPointerCapture?.(e.pointerId)) {
      target.releasePointerCapture?.(e.pointerId);
    }
    const pts = draftPoints;
    setDraftPoints(null);
    if (pts && pts.length > 0 && canDraw) {
      sendMove({
        type: 'add_stroke',
        color,
        width: brushWidth,
        points: pts,
      });
    }
  };

  const handleGuessSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = guessText.trim();
    if (!trimmed || v.isDrawer || v.hasGuessed || v.phase !== 'drawing' || !canAct || movePending) {
      return;
    }
    if (sendMove({ type: 'guess', text: trimmed })) {
      setGuessText('');
    }
  };

  const handleQuickDoodle = () => {
    if (!canDraw) return;
    const preset = QUICK_DOODLE_SETS[doodleIndex % QUICK_DOODLE_SETS.length]!;
    setDoodleIndex((idx) => idx + 1);
    sendMove({
      type: 'add_stroke',
      color,
      width: brushWidth,
      points: preset,
    });
  };

  const bannerText =
    v.phase === 'choose_word'
      ? v.isDrawer
        ? 'Pick 1 of 3 secret words below'
        : `${labelOf(v.drawer)} is choosing a word...`
      : v.phase === 'drawing'
        ? v.secretWord
          ? v.isDrawer
            ? `Draw: ${v.secretWord.toUpperCase()}  (${v.maskedWord})`
            : `Solved: ${v.secretWord.toUpperCase()}`
          : `Word (${v.wordLength}): ${v.maskedWord}`
        : v.phase === 'reveal'
          ? `Answer: ${(v.secretWord ?? '').toUpperCase()}`
          : `Final Answer: ${(v.secretWord ?? '').toUpperCase()}`;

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
      {/* Top Bar */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.25rem',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.3rem',
            fontSize: 'var(--text-xs)',
            color: 'var(--text-secondary)',
          }}
        >
          <span>
            Round {v.round}/{v.totalRounds} · Turn {v.turnNumber}/{v.totalTurns} ·{' '}
            {v.done
              ? `Winner: ${(v.winnerIds ?? []).map(labelOf).join(', ')}`
              : v.isDrawer
                ? 'You are drawing'
                : `Drawer: ${labelOf(v.drawer)}`}
          </span>
          <span
            style={{
              fontWeight: 700,
              letterSpacing: '0.06em',
              color: 'var(--accent-primary)',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.12rem 0.45rem',
            }}
          >
            {bannerText}
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.25rem',
            alignItems: 'center',
          }}
        >
          {v.players.map((p) => {
            const isDrawer = p === v.drawer;
            const guessed = v.guessedOrder.includes(p);
            const isSelf = p === userId;
            return (
              <span
                key={p}
                style={{
                  fontSize: 'var(--text-xs)',
                  padding: '0.1rem 0.4rem',
                  borderRadius: 'var(--radius-pill)',
                  background: guessed
                    ? 'rgba(46, 204, 113, 0.18)'
                    : isDrawer
                      ? 'rgba(224, 159, 62, 0.2)'
                      : 'var(--bg-elevated)',
                  border: isSelf
                    ? '1px solid var(--accent-primary)'
                    : '1px solid var(--border-subtle)',
                  color: guessed
                    ? 'var(--accent-ok)'
                    : isDrawer
                      ? 'var(--accent-primary)'
                      : 'var(--text-primary)',
                }}
              >
                {labelOf(p)}
                {isDrawer ? ' (Draw)' : guessed ? ' (Guessed)' : ''}: {v.scores[p] ?? 0}
              </span>
            );
          })}
        </div>
      </div>

      {/* Interactive SVG Drawing Canvas */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 90 }}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
          role="img"
          aria-label="skribbl.io drawing canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          style={{
            touchAction: 'none',
            cursor: canDraw ? 'crosshair' : 'default',
            userSelect: 'none',
          }}
        >
          <rect
            x="0"
            y="0"
            width={BOARD_W}
            height={BOARD_H}
            rx="8"
            fill="#f8fafc"
            stroke="#334155"
            strokeWidth="2"
          />

          {v.strokes.map((stroke) =>
            stroke.points.length === 1 ? (
              <circle
                key={stroke.id}
                cx={stroke.points[0]!.x * BOARD_W}
                cy={stroke.points[0]!.y * BOARD_H}
                r={Math.max(1.2, stroke.width / 2)}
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
                points={toSvgPolylinePoints(stroke.points)}
              />
            ),
          )}

          {draftPoints && draftPoints.length === 1 && (
            <circle
              cx={draftPoints[0]!.x * BOARD_W}
              cy={draftPoints[0]!.y * BOARD_H}
              r={Math.max(1.2, brushWidth / 2)}
              fill={color}
            />
          )}

          {draftPoints && draftPoints.length > 1 && (
            <polyline
              fill="none"
              stroke={color}
              strokeWidth={brushWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              points={toSvgPolylinePoints(draftPoints)}
            />
          )}

          {v.phase === 'choose_word' && (
            <g>
              <rect
                x="32"
                y="62"
                width="256"
                height="56"
                rx="8"
                fill="rgba(15, 23, 42, 0.88)"
              />
              <text
                x={BOARD_W / 2}
                y="95"
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="12"
                fontWeight="600"
              >
                {v.isDrawer
                  ? 'Select one of your 3 words below'
                  : `${labelOf(v.drawer)} is choosing a word...`}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Scrollable Controls */}
      <div
        style={{
          maxHeight: '46%',
          overflowY: 'auto',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.35rem',
        }}
      >
        {v.phase === 'choose_word' && (
          <div className="card" style={{ padding: '0.4rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            {v.isDrawer && v.wordChoices ? (
              <>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                  Choose your word:
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {v.wordChoices.map((word, idx) => (
                    <button
                      key={word}
                      type="button"
                      data-word-choice={idx}
                      className="btn-primary btn-compact"
                      disabled={!canAct || movePending}
                      onClick={() => sendMove({ type: 'pick_word', index: idx })}
                    >
                      {word}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                Waiting for {labelOf(v.drawer)} to choose a word...
              </span>
            )}
          </div>
        )}

        {v.phase === 'drawing' && (
          <>
            {v.isDrawer ? (
              <div
                className="card"
                style={{
                  padding: '0.35rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.3rem',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center' }}>
                  {PALETTE.map((swatch) => {
                    const selected = color === swatch.hex;
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        aria-label={`Color ${swatch.label}`}
                        title={swatch.label}
                        disabled={!canDraw}
                        onClick={() => setColor(swatch.hex)}
                        style={{
                          width: 24,
                          height: 24,
                          minWidth: 24,
                          minHeight: 24,
                          padding: 0,
                          borderRadius: 'var(--radius-pill)',
                          background: swatch.hex,
                          border: selected
                            ? '2px solid var(--accent-primary)'
                            : '1px solid var(--border-strong)',
                          boxShadow: selected ? '0 0 0 2px #0f172a' : 'none',
                        }}
                      />
                    );
                  })}
                  {BRUSH_WIDTHS.map((w) => (
                    <button
                      key={w}
                      type="button"
                      className={brushWidth === w ? 'btn-primary btn-compact' : 'btn-compact'}
                      disabled={!canDraw}
                      onClick={() => setBrushWidth(w)}
                    >
                      {w}px
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                  <button
                    type="button"
                    className="btn-compact"
                    disabled={!canDraw || v.strokes.length === 0}
                    onClick={() => sendMove({ type: 'undo_stroke' })}
                  >
                    Undo
                  </button>
                  <button
                    type="button"
                    className="btn-compact"
                    disabled={!canDraw || v.strokes.length === 0}
                    onClick={() => sendMove({ type: 'clear_canvas' })}
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    className="btn-teal btn-compact"
                    disabled={!canDraw || v.hintsUsed >= v.maxHints}
                    onClick={() => sendMove({ type: 'reveal_hint' })}
                  >
                    Reveal Hint ({v.hintsUsed}/{v.maxHints})
                  </button>
                  <button
                    type="button"
                    className="btn-primary btn-compact"
                    disabled={!canDraw}
                    onClick={handleQuickDoodle}
                  >
                    Quick Doodle
                  </button>
                  <button
                    type="button"
                    className="btn-danger btn-compact"
                    disabled={!canDraw}
                    onClick={() => sendMove({ type: 'skip_turn' })}
                  >
                    Skip Turn
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleGuessSubmit}
                style={{
                  display: 'flex',
                  gap: '0.3rem',
                  alignItems: 'center',
                }}
              >
                <input
                  type="text"
                  value={guessText}
                  onChange={(e) => {
                    const tgt = e.target as unknown as { value?: string };
                    setGuessText(tgt.value ?? '');
                  }}
                  disabled={v.hasGuessed || !canAct || movePending}
                  placeholder={
                    v.hasGuessed
                      ? 'You guessed it! Waiting for others...'
                      : 'Type your guess...'
                  }
                  style={{
                    flex: '1 1 0%',
                    minWidth: 0,
                  }}
                />
                <button
                  type="submit"
                  className="btn-primary btn-compact"
                  disabled={
                    v.hasGuessed || !canAct || movePending || guessText.trim().length === 0
                  }
                >
                  Send Guess
                </button>
              </form>
            )}

            {v.guesses.length > 0 && (
              <div
                className="card"
                style={{
                  padding: '0.3rem 0.4rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.18rem',
                  fontSize: 'var(--text-xs)',
                }}
              >
                {v.guesses.slice(-6).map((g, idx) => (
                  <div
                    key={`${g.playerId}-${idx}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '0.4rem',
                      color:
                        g.status === 'correct'
                          ? 'var(--accent-ok)'
                          : g.status === 'close'
                            ? 'var(--accent-warn)'
                            : 'var(--text-secondary)',
                    }}
                  >
                    <span>
                      <strong>{labelOf(g.playerId)}:</strong> {g.text}
                    </span>
                    {g.status === 'close' && <span>Close!</span>}
                    {g.status === 'correct' && <span>+{v.turnPoints[g.playerId] ?? 0}</span>}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {v.phase === 'reveal' && (
          <div
            className="card"
            style={{
              padding: '0.4rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.3rem',
            }}
          >
            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--accent-primary)' }}>
              The word was: {v.secretWord}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              {v.players.map((p) => (
                <span key={p}>
                  {labelOf(p)}: +{v.turnPoints[p] ?? 0} pts
                </span>
              ))}
            </div>
            <div>
              <button
                type="button"
                className="btn-primary btn-compact"
                disabled={!canAct || movePending}
                onClick={() => sendMove({ type: 'next_turn' })}
              >
                Next Turn
              </button>
            </div>
          </div>
        )}

        {v.phase === 'finished' && (
          <div
            className="card"
            style={{
              padding: '0.45rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
            }}
          >
            <div style={{ fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--accent-ok)' }}>
              Match Complete! Winner: {(v.winnerIds ?? []).map(labelOf).join(', ')}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', fontSize: 'var(--text-xs)' }}>
              {v.players
                .slice()
                .sort((a, b) => (v.scores[b] ?? 0) - (v.scores[a] ?? 0))
                .map((p) => (
                  <span key={p}>
                    {labelOf(p)}: {v.scores[p] ?? 0} pts
                  </span>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
