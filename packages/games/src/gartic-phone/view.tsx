import React, { useEffect, useRef, useState } from 'react';
import type { DrawStroke, StrokePoint } from '@ngl/engines';
import type { GameViewProps } from '../viewTypes';
import { playerLabel } from '../shared/ScorePodium';
import type {
  DrawStrokeInput,
  GarticPhoneMove,
  GarticPhoneViewData,
} from './rules';

const SVG_W = 320;
const SVG_H = 180;

const BRUSH_COLORS = [
  '#f8fafc',
  '#ef4444',
  '#f59e0b',
  '#22c55e',
  '#38bdf8',
  '#a855f7',
] as const;

const QUICK_SKETCH_PRESETS: readonly (readonly DrawStrokeInput[])[] = [
  [
    {
      color: '#38bdf8',
      width: 4,
      points: [
        { x: 0.3, y: 0.25 },
        { x: 0.7, y: 0.25 },
        { x: 0.7, y: 0.78 },
        { x: 0.3, y: 0.78 },
        { x: 0.3, y: 0.25 },
      ],
    },
    {
      color: '#f59e0b',
      width: 4,
      points: [
        { x: 0.41, y: 0.43 },
        { x: 0.41, y: 0.45 },
      ],
    },
    {
      color: '#f59e0b',
      width: 4,
      points: [
        { x: 0.59, y: 0.43 },
        { x: 0.59, y: 0.45 },
      ],
    },
    {
      color: '#22c55e',
      width: 4,
      points: [
        { x: 0.4, y: 0.58 },
        { x: 0.5, y: 0.67 },
        { x: 0.6, y: 0.58 },
      ],
    },
  ],
];

function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

type SvgDomHandle = {
  getBoundingClientRect?: () => { left: number; top: number; width: number; height: number };
  getScreenCTM?: () => { inverse: () => unknown } | null;
  createSVGPoint?: () => {
    x: number;
    y: number;
    matrixTransform: (m: unknown) => { x: number; y: number };
  };
  setPointerCapture?: (pointerId: number) => void;
};

function getNormalizedPoint(
  e: React.PointerEvent<SVGSVGElement>,
  svg: SVGSVGElement
): StrokePoint {
  const dom = svg as unknown as SvgDomHandle;
  const ctm = dom.getScreenCTM?.();
  if (ctm && dom.createSVGPoint) {
    const pt = dom.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const local = pt.matrixTransform(ctm.inverse());
    return {
      x: clamp01(local.x / SVG_W),
      y: clamp01(local.y / SVG_H),
    };
  }
  const rect = dom.getBoundingClientRect?.();
  if (!rect) return { x: 0.5, y: 0.5 };
  return {
    x: rect.width > 0 ? clamp01((e.clientX - rect.left) / rect.width) : 0.5,
    y: rect.height > 0 ? clamp01((e.clientY - rect.top) / rect.height) : 0.5,
  };
}

function strokeToPath(points: readonly StrokePoint[]): string {
  if (points.length === 0) return '';
  const first = points[0]!;
  if (points.length === 1) {
    const x = (first.x * SVG_W).toFixed(1);
    const y = (first.y * SVG_H).toFixed(1);
    return `M ${x} ${y} L ${(first.x * SVG_W + 0.1).toFixed(1)} ${y}`;
  }
  return points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${(pt.x * SVG_W).toFixed(1)} ${(pt.y * SVG_H).toFixed(1)}`)
    .join(' ');
}

function wrapTextLines(text: string, maxCharsPerLine = 32, maxLines = 4): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['(empty)'];
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word.length > maxCharsPerLine ? `${word.slice(0, maxCharsPerLine - 1)}…` : word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function renderStrokes(strokes: readonly (DrawStroke | DrawStrokeInput)[]) {
  return strokes.map((s, idx) => (
    <path
      key={idx}
      d={strokeToPath(s.points)}
      stroke={s.color ?? '#f8fafc'}
      strokeWidth={s.width ?? 4}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  ));
}

export function GarticPhoneView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as GarticPhoneViewData;
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [text, setText] = useState('');
  const [strokes, setStrokes] = useState<DrawStrokeInput[]>([]);
  const [activeStroke, setActiveStroke] = useState<DrawStrokeInput | null>(null);
  const [brushColor, setBrushColor] = useState<string>(BRUSH_COLORS[0]);
  const [inspectChainIdx, setInspectChainIdx] = useState<number>(0);
  const [inspectEntryIdx, setInspectEntryIdx] = useState<number>(0);

  useEffect(() => {
    setText('');
    setStrokes([]);
    setActiveStroke(null);
  }, [v.round, v.phase]);

  useEffect(() => {
    if (v.phase === 'finished') {
      setInspectChainIdx(0);
      setInspectEntryIdx(0);
    }
  }, [v.phase]);

  const send = (move: GarticPhoneMove): boolean => onSendMove(move);

  const task = v.myAssignedTask;
  const isPlaying = v.phase === 'playing' && task !== null;
  const isDrawingMode =
    isPlaying &&
    task.stepKind === 'drawing' &&
    !task.submitted &&
    canAct &&
    !movePending;

  const activeChainIdx = v.phase === 'showcase' ? v.showcaseChainIdx : inspectChainIdx;
  const activeEntryIdx = v.phase === 'showcase' ? v.showcaseEntryIdx : inspectEntryIdx;
  const showcaseOwner = v.players[activeChainIdx] ?? v.players[0]!;
  const activeChain = v.chains ? v.chains[showcaseOwner] : undefined;
  const activeEntry = activeChain?.entries[activeEntryIdx] ?? null;

  const isLastShowcaseFrame =
    v.phase === 'showcase' &&
    activeChainIdx >= v.players.length - 1 &&
    activeEntryIdx >= (activeChain?.entries.length ?? 1) - 1;

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawingMode || !svgRef.current) return;
    e.preventDefault();
    try {
      (svgRef.current as unknown as SvgDomHandle).setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic events without pointer capture support
    }
    const pt = getNormalizedPoint(e, svgRef.current);
    setActiveStroke({ color: brushColor, width: 4, points: [pt] });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawingMode || !activeStroke || !svgRef.current) return;
    e.preventDefault();
    const pt = getNormalizedPoint(e, svgRef.current);
    setActiveStroke((prev) =>
      prev ? { ...prev, points: [...prev.points, pt] } : null
    );
  };

  const finishActiveStroke = () => {
    if (!activeStroke) return;
    setStrokes((prev) => [...prev, activeStroke]);
    setActiveStroke(null);
  };

  const handleSubmit = () => {
    if (!isPlaying || !task || task.submitted || !canAct || movePending) return;
    if (task.stepKind === 'prompt') {
      const trimmed = text.trim();
      if (!trimmed) return;
      if (send({ type: 'submit_prompt', text: trimmed })) setText('');
    } else if (task.stepKind === 'drawing') {
      if (strokes.length === 0) return;
      if (send({ type: 'submit_drawing', strokes })) {
        setStrokes([]);
        setActiveStroke(null);
      }
    } else {
      const trimmed = text.trim();
      if (!trimmed) return;
      if (send({ type: 'submit_guess', text: trimmed })) setText('');
    }
  };

  const handleQuickSketch = () => {
    if (!isDrawingMode) return;
    const preset = QUICK_SKETCH_PRESETS[0]!;
    setStrokes(preset.map((s) => ({ ...s, points: s.points.map((p) => ({ ...p })) })));
    setActiveStroke(null);
  };

  const voteCounts: Record<string, number> = {};
  for (const owner of Object.values(v.votes)) {
    voteCounts[owner] = (voteCounts[owner] ?? 0) + 1;
  }

  let statusText = 'Gartic Phone';
  if (v.phase === 'playing' && task) {
    if (task.submitted) {
      statusText = `Submitted (${v.submittedPlayers.length}/${v.players.length}) — waiting for others`;
    } else if (task.stepKind === 'prompt') {
      statusText = `Step 1/${v.totalRounds}: Write a funny prompt`;
    } else if (task.stepKind === 'drawing') {
      statusText = `Step ${v.round + 1}/${v.totalRounds}: Draw this prompt`;
    } else {
      statusText = `Step ${v.round + 1}/${v.totalRounds}: Caption this drawing`;
    }
  } else if (v.phase === 'showcase') {
    statusText = `Showcase · Album ${activeChainIdx + 1}/${v.players.length} (${playerLabel(lobby, showcaseOwner)})`;
  } else if (v.phase === 'finished') {
    statusText = 'Album Showcase Complete!';
  }

  const promptBannerText =
    isPlaying && task.stepKind === 'drawing'
      ? task.previousEntry?.text ?? ''
      : v.phase !== 'playing' && activeEntry
        ? `${
            activeEntry.kind === 'prompt'
              ? 'Original Prompt'
              : activeEntry.kind === 'drawing'
                ? 'Drawing'
                : 'Caption'
          } by ${playerLabel(lobby, activeEntry.authorId)}`
        : '';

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
      {/* Status strip */}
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
        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{statusText}</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.2rem' }}>
          {v.players.map((p) => {
            const doneStep = v.phase === 'playing' ? v.submittedPlayers.includes(p) : v.votes[p] !== undefined;
            const label = playerLabel(lobby, p);
            const voteNum = voteCounts[p] ?? 0;
            return (
              <span
                key={p}
                className="badge"
                style={{
                  fontSize: '11px',
                  borderColor: doneStep ? 'var(--accent-primary)' : undefined,
                  color: doneStep ? 'var(--accent-primary)' : undefined,
                }}
              >
                {label}
                {p === userId ? ' (You)' : ''}
                {v.phase === 'playing'
                  ? doneStep
                    ? ' (Done)'
                    : ' …'
                  : voteNum > 0
                    ? ` +${voteNum}v`
                    : ''}
              </span>
            );
          })}
        </div>
      </div>

      {/* Prompt / frame header banner */}
      {promptBannerText && (
        <div
          className="card"
          style={{
            padding: '0.3rem 0.55rem',
            flexShrink: 0,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.4rem',
            fontSize: 'var(--text-xs)',
          }}
        >
          <span style={{ fontWeight: 600, color: 'var(--accent-secondary, #38bdf8)' }}>
            {isPlaying && task?.stepKind === 'drawing' ? `Draw: "${promptBannerText}"` : promptBannerText}
          </span>
          {v.phase !== 'playing' && activeChain && (
            <span style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
              Frame {activeEntryIdx + 1}/{activeChain.entries.length}
            </span>
          )}
        </div>
      )}

      {/* Main SVG stage */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 84 }}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          role="img"
          aria-label="Gartic Phone Canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishActiveStroke}
          onPointerCancel={finishActiveStroke}
          style={{
            touchAction: isDrawingMode ? 'none' : 'auto',
            cursor: isDrawingMode ? 'crosshair' : 'default',
            userSelect: 'none',
          }}
        >
          <rect
            x="0"
            y="0"
            width={SVG_W}
            height={SVG_H}
            rx="10"
            fill="#0f172a"
            stroke="#334155"
            strokeWidth="2"
          />

          {isPlaying && task?.stepKind === 'prompt' && (
            <g>
              <rect x="20" y="22" width="280" height="136" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
              <text x="160" y="54" textAnchor="middle" fill="#38bdf8" fontSize="13" fontWeight="700">
                SECRET PROMPT
              </text>
              {wrapTextLines(text.trim() || 'Type a funny scene below or tap Suggestion…', 34, 3).map((line, i) => (
                <text
                  key={i}
                  x="160"
                  y={84 + i * 20}
                  textAnchor="middle"
                  fill={text.trim() ? '#f8fafc' : '#94a3b8'}
                  fontSize="12"
                  fontWeight={text.trim() ? '600' : '400'}
                >
                  {line}
                </text>
              ))}
            </g>
          )}

          {isPlaying && task?.stepKind === 'drawing' && (
            <g>
              {strokes.length === 0 && !activeStroke && (
                <text x="160" y="94" textAnchor="middle" fill="#64748b" fontSize="12">
                  Draw here or tap Quick Sketch
                </text>
              )}
              {renderStrokes(strokes)}
              {activeStroke && renderStrokes([activeStroke])}
            </g>
          )}

          {isPlaying && task?.stepKind === 'guess' && (
            <g>
              {task.previousEntry?.strokes && task.previousEntry.strokes.length > 0 ? (
                renderStrokes(task.previousEntry.strokes)
              ) : (
                <text x="160" y="94" textAnchor="middle" fill="#94a3b8" fontSize="12">
                  (Blank canvas)
                </text>
              )}
            </g>
          )}

          {v.phase !== 'playing' && activeEntry && (
            activeEntry.kind === 'drawing' ? (
              <g>{renderStrokes(activeEntry.strokes ?? [])}</g>
            ) : (
              <g>
                <rect x="20" y="22" width="280" height="136" rx="8" fill="#1e293b" stroke="#6366f1" strokeWidth="1.5" />
                <text x="160" y="52" textAnchor="middle" fill="#a5b4fc" fontSize="12" fontWeight="700">
                  {activeEntry.kind === 'prompt' ? 'ORIGINAL PROMPT' : 'CAPTION GUESS'}
                </text>
                {wrapTextLines(activeEntry.text ?? '', 34, 4).map((line, i) => (
                  <text key={i} x="160" y={80 + i * 19} textAnchor="middle" fill="#f8fafc" fontSize="12" fontWeight="600">
                    {line}
                  </text>
                ))}
              </g>
            )
          )}
        </svg>
      </div>

      {/* Scrollable controls */}
      <div
        style={{
          maxHeight: '46%',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.3rem',
          flexShrink: 0,
        }}
      >
        {isPlaying && task && (task.stepKind === 'prompt' || task.stepKind === 'guess') && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
            <input
              type="text"
              data-testid="gartic-input"
              maxLength={140}
              disabled={task.submitted || !canAct || movePending}
              value={text}
              onChange={(e) => {
                const target = e.currentTarget as unknown as { value?: string };
                setText(target.value ?? '');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder={
                task.stepKind === 'prompt'
                  ? 'Write a funny prompt…'
                  : 'What does this drawing show?'
              }
              style={{ flex: '1 1 150px', minWidth: 0 }}
            />
            {task.stepKind === 'prompt' && v.myStarterSuggestion && (
              <button
                type="button"
                className="btn-compact"
                data-action="use-suggestion"
                disabled={task.submitted || !canAct || movePending}
                onClick={() => setText(v.myStarterSuggestion ?? '')}
              >
                Suggestion
              </button>
            )}
            <button
              type="button"
              data-action="submit"
              className="btn-primary btn-compact"
              disabled={task.submitted || !canAct || movePending || text.trim().length === 0}
              onClick={handleSubmit}
            >
              {task.submitted ? 'Submitted' : 'Submit'}
            </button>
          </div>
        )}

        {isPlaying && task && task.stepKind === 'drawing' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.28rem', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '0.2rem', alignItems: 'center' }}>
              {BRUSH_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  disabled={!isDrawingMode}
                  onClick={() => setBrushColor(c)}
                  style={{
                    width: '22px',
                    height: '22px',
                    minWidth: '22px',
                    minHeight: '22px',
                    padding: 0,
                    borderRadius: '999px',
                    background: c,
                    border: brushColor === c ? '2px solid #38bdf8' : '1px solid #475569',
                  }}
                />
              ))}
            </div>
            <button
              type="button"
              className="btn-compact"
              disabled={!isDrawingMode || strokes.length === 0}
              onClick={() => setStrokes((prev) => prev.slice(0, -1))}
            >
              Undo
            </button>
            <button
              type="button"
              className="btn-compact"
              disabled={!isDrawingMode || strokes.length === 0}
              onClick={() => {
                setStrokes([]);
                setActiveStroke(null);
              }}
            >
              Clear
            </button>
            <button
              type="button"
              data-action="quick-sketch"
              className="btn-compact"
              disabled={!isDrawingMode}
              onClick={handleQuickSketch}
            >
              Quick Sketch
            </button>
            <button
              type="button"
              data-action="submit"
              className="btn-primary btn-compact"
              disabled={task.submitted || !canAct || movePending || strokes.length === 0}
              onClick={handleSubmit}
            >
              {task.submitted ? 'Submitted' : 'Submit'}
            </button>
          </div>
        )}

        {v.phase === 'showcase' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center', justifyContent: 'space-between' }}>
            <button
              type="button"
              data-action="vote-favorite"
              className="btn-teal btn-compact"
              disabled={!canAct || movePending || v.myVote !== null}
              onClick={() => send({ type: 'vote_favorite', chainOwner: showcaseOwner })}
            >
              {v.myVote === showcaseOwner
                ? 'Voted Fav'
                : v.myVote !== null
                  ? 'Voted'
                  : `Vote Favorite (${playerLabel(lobby, showcaseOwner)})`}
            </button>
            <button
              type="button"
              data-action="next-showcase"
              className="btn-primary btn-compact"
              disabled={!canAct || movePending}
              onClick={() => send({ type: 'next_showcase' })}
            >
              {isLastShowcaseFrame ? 'Finish Showcase' : 'Next'}
            </button>
          </div>
        )}

        {v.phase === 'finished' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', alignItems: 'center' }}>
            {v.players.map((owner, idx) => (
              <button
                key={owner}
                type="button"
                className={inspectChainIdx === idx ? 'btn-primary btn-compact' : 'btn-compact'}
                onClick={() => {
                  setInspectChainIdx(idx);
                  setInspectEntryIdx(0);
                }}
              >
                {playerLabel(lobby, owner)}
                {(voteCounts[owner] ?? 0) > 0 ? ` (${voteCounts[owner]}v)` : ''}
              </button>
            ))}
            {activeChain && activeChain.entries.length > 1 && (
              <button
                type="button"
                className="btn-compact"
                onClick={() =>
                  setInspectEntryIdx((prev) => (prev + 1) % activeChain.entries.length)
                }
              >
                Next Frame ({activeEntryIdx + 1}/{activeChain.entries.length})
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
