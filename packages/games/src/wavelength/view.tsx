import React, { useEffect, useRef, useState } from 'react';
import type { GameViewProps } from '../views';
import { formatOutcomeWithNames, playerLabel } from '../shared/ScorePodium';
import type { WavelengthMove, WavelengthViewState } from './rules';

const SVG_W = 320;
const SVG_H = 175;
const DIAL_CX = 160;
const DIAL_CY = 134;
const DIAL_R = 110;
const HUB_R = 14;

function clampDial(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function dialPoint(pos: number, radius: number): { x: number; y: number } {
  const angle = Math.PI * (1 - pos / 100);
  return {
    x: DIAL_CX + radius * Math.cos(angle),
    y: DIAL_CY - radius * Math.sin(angle),
  };
}

function wedgePath(startPos: number, endPos: number, radius: number): string {
  const s = Math.max(0, Math.min(100, startPos));
  const e = Math.max(0, Math.min(100, endPos));
  if (e <= s) return '';
  const p1 = dialPoint(s, radius);
  const p2 = dialPoint(e, radius);
  return `M ${DIAL_CX} ${DIAL_CY} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${radius} ${radius} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} Z`;
}

type RectLike = { left: number; top: number; width: number; height: number };
type SvgLike = {
  getBoundingClientRect?: () => RectLike;
  setPointerCapture?: (pointerId: number) => void;
};

function pointerEventToDial(target: unknown, clientX: number, clientY: number): number | null {
  const el = target as SvgLike | null;
  const rect = el?.getBoundingClientRect?.();
  if (!rect || rect.width <= 0 || rect.height <= 0) return null;

  const scale = Math.min(rect.width / SVG_W, rect.height / SVG_H);
  const offsetX = (rect.width - SVG_W * scale) / 2;
  const offsetY = (rect.height - SVG_H * scale) / 2;
  const svgX = (clientX - rect.left - offsetX) / scale;
  const svgY = (clientY - rect.top - offsetY) / scale;

  if (svgY > DIAL_CY + 10) return null;
  const dx = svgX - DIAL_CX;
  const dy = Math.max(0, DIAL_CY - svgY);
  const angle = Math.atan2(dy, dx);
  return clampDial((1 - angle / Math.PI) * 100);
}

export function WavelengthView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as WavelengthViewState;
  const [clueText, setClueText] = useState('');
  const [draftDial, setDraftDial] = useState<number>(v.dialPosition);
  const activePointerRef = useRef<number | null>(null);

  useEffect(() => {
    setDraftDial(v.dialPosition);
  }, [v.round, v.phase, v.dialPosition]);

  useEffect(() => {
    if (v.phase === 'clue') {
      setClueText('');
    }
  }, [v.round, v.phase]);

  const isPsychic = v.psychicId === userId || v.isPsychic;
  const psychicName = playerLabel(lobby, v.psychicId);
  const displayDial = v.phase === 'guess' && v.canAdjustDial ? draftDial : v.dialPosition;
  const needleTip = dialPoint(displayDial, DIAL_R - 4);
  const canDragDial = v.phase === 'guess' && !v.done && v.canAdjustDial && canAct && !movePending;
  const screenOpen = v.target !== null;

  const handleClueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = clueText.trim();
    if (!cleaned || !v.canGiveClue || !canAct || movePending) return;
    if (onSendMove({ type: 'give_clue', clue: cleaned } satisfies WavelengthMove)) {
      setClueText('');
    }
  };

  const commitDialPreview = (pos: number) => {
    if (!canDragDial || pos === v.dialPosition) return;
    onSendMove({ type: 'set_dial', position: pos } satisfies WavelengthMove);
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!canDragDial) return;
    const pos = pointerEventToDial(e.currentTarget, e.clientX, e.clientY);
    if (pos === null) return;
    activePointerRef.current = e.pointerId;
    (e.currentTarget as unknown as SvgLike).setPointerCapture?.(e.pointerId);
    setDraftDial(pos);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activePointerRef.current !== e.pointerId || !canDragDial) return;
    const pos = pointerEventToDial(e.currentTarget, e.clientX, e.clientY);
    if (pos !== null) setDraftDial(pos);
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    activePointerRef.current = null;
    const pos = pointerEventToDial(e.currentTarget, e.clientX, e.clientY) ?? draftDial;
    setDraftDial(pos);
    commitDialPreview(pos);
  };

  const scoreSummary =
    v.mode === 'teams' && v.teamScores
      ? `Left ${v.teamScores.left} – ${v.teamScores.right} Right (to ${v.targetTeamScore})`
      : `Co-op: ${v.coopScore}/${v.coopTargetScore} pts`;

  let statusHeadline = '';
  if (v.done || v.phase === 'finished') {
    if (v.mode === 'teams' && v.teamScores) {
      statusHeadline =
        v.teamScores.left > v.teamScores.right
          ? 'Left Team Wins!'
          : v.teamScores.right > v.teamScores.left
            ? 'Right Team Wins!'
            : 'Tied Match!';
    } else {
      statusHeadline = v.coopWin ? 'Co-op Victory!' : 'Co-op Target Missed';
    }
  } else if (v.phase === 'clue') {
    statusHeadline = isPsychic
      ? `Your Turn (Psychic): Give a clue for target ${v.target}`
      : `${psychicName} is writing a clue...`;
  } else if (v.phase === 'guess') {
    statusHeadline = `Clue: "${v.clue ?? ''}"`;
  } else if (v.phase === 'side_bet') {
    const oppLabel = v.activeTeam === 'left' ? 'Right Team' : 'Left Team';
    statusHeadline = `Clue: "${v.clue ?? ''}" · ${oppLabel} bets Left or Right of ${displayDial}`;
  } else if (v.phase === 'reveal') {
    const bonusText =
      v.mode === 'teams' && v.roundSideBetPoints
        ? ` · Opposing +${v.roundSideBetPoints}`
        : '';
    statusHeadline = `Target ${v.target ?? '?'} · Dial ${v.dialPosition} (+${v.roundDialPoints ?? 0} pts${bonusText})`;
  }

  const ticks = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  const leftFontSize = v.card.left.length > 15 ? 8.5 : 10;
  const rightFontSize = v.card.right.length > 15 ? 8.5 : 10;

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
            Round {v.round}/{v.maxRounds}
            {v.mode === 'teams' && v.activeTeam
              ? ` · ${v.activeTeam === 'left' ? 'Left Team' : 'Right Team'}`
              : ' · Co-op'}
            {` · Psychic: ${psychicName}`}
          </span>
          <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{scoreSummary}</span>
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
            color:
              v.phase === 'reveal' || v.phase === 'finished' || isPsychic
                ? 'var(--accent-primary)'
                : 'var(--text-primary)',
          }}
        >
          <span data-testid="wl-status-banner">{statusHeadline}</span>
          <span
            style={{
              fontSize: 'var(--text-xs)',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              textTransform: 'uppercase',
            }}
          >
            {v.phase.replace('_', ' ')}
          </span>
        </div>
      </div>

      {/* Semicircle Wavelength Dial SVG */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 90 }}>
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          role="img"
          aria-label="Wavelength Spectrum Dial"
          onPointerDown={handleSvgPointerDown}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onPointerCancel={handleSvgPointerUp}
          style={{
            background: '#0f172a',
            borderRadius: '10px',
            border: '2px solid var(--border-strong)',
            touchAction: canDragDial ? 'none' : 'auto',
            cursor: canDragDial ? 'pointer' : 'default',
            userSelect: 'none',
          }}
        >
          {/* Outer housing */}
          <rect x="0" y="0" width={SVG_W} height={SVG_H} rx="8" fill="#0f172a" />

          {/* Dial Face (open if Psychic or Revealed, covered by teal screen otherwise) */}
          {screenOpen && v.target !== null ? (
            <g data-testid="wl-target-wedges">
              {/* Cream wheel background */}
              <path d={wedgePath(0, 100, DIAL_R)} fill="#f5f0e1" stroke="#cbd5e1" strokeWidth="1.5" />
              {/* 2-pt outer wedge */}
              <path d={wedgePath(v.target - 15, v.target + 15, DIAL_R)} fill="#f59e0b" />
              {/* 3-pt middle wedge */}
              <path d={wedgePath(v.target - 9, v.target + 9, DIAL_R)} fill="#f97316" />
              {/* 4-pt bullseye wedge */}
              <path d={wedgePath(v.target - 3, v.target + 3, DIAL_R)} fill="#0ea5e9" />

              {/* Score labels inside wedges */}
              {v.target - 12 >= 2 && (
                <text
                  x={dialPoint(v.target - 12, DIAL_R * 0.72).x}
                  y={dialPoint(v.target - 12, DIAL_R * 0.72).y + 3}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="800"
                  fill="#1e293b"
                >
                  2
                </text>
              )}
              <text
                x={dialPoint(v.target - 6, DIAL_R * 0.72).x}
                y={dialPoint(v.target - 6, DIAL_R * 0.72).y + 3}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="800"
                fill="#ffffff"
              >
                3
              </text>
              <text
                x={dialPoint(v.target, DIAL_R * 0.72).x}
                y={dialPoint(v.target, DIAL_R * 0.72).y + 3.5}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="900"
                fill="#ffffff"
              >
                4
              </text>
              <text
                x={dialPoint(v.target + 6, DIAL_R * 0.72).x}
                y={dialPoint(v.target + 6, DIAL_R * 0.72).y + 3}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="800"
                fill="#ffffff"
              >
                3
              </text>
              {v.target + 12 <= 98 && (
                <text
                  x={dialPoint(v.target + 12, DIAL_R * 0.72).x}
                  y={dialPoint(v.target + 12, DIAL_R * 0.72).y + 3}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="800"
                  fill="#1e293b"
                >
                  2
                </text>
              )}

              {!v.done && v.phase !== 'reveal' && (
                <text
                  x={10}
                  y={14}
                  textAnchor="start"
                  fontSize="8.5"
                  fontWeight="700"
                  fill="#38bdf8"
                >
                  TARGET: {v.target}
                </text>
              )}
            </g>
          ) : (
            <g data-testid="wl-closed-screen">
              <path
                d={wedgePath(0, 100, DIAL_R)}
                fill="#0f766e"
                stroke="#2dd4bf"
                strokeWidth="1.5"
              />
              <path
                d={wedgePath(0, 100, DIAL_R * 0.72)}
                fill="none"
                stroke="rgba(204,251,241,0.22)"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <text
                x={DIAL_CX}
                y={DIAL_CY - DIAL_R * 0.44}
                textAnchor="middle"
                fontSize="10"
                fontWeight="800"
                fill="#ccfbf1"
                letterSpacing="1"
              >
                TARGET HIDDEN
              </text>
            </g>
          )}

          {/* Outer scale ticks */}
          {ticks.map((t) => {
            const pOuter = dialPoint(t, DIAL_R + 1);
            const pInner = dialPoint(t, DIAL_R - 6);
            const pLabel = dialPoint(t, DIAL_R + 9);
            return (
              <g key={t}>
                <line
                  x1={pInner.x}
                  y1={pInner.y}
                  x2={pOuter.x}
                  y2={pOuter.y}
                  stroke={screenOpen ? '#334155' : '#99f6e4'}
                  strokeWidth={t % 50 === 0 ? '1.8' : '1'}
                />
                {t % 25 === 0 || t === 50 ? (
                  <text
                    x={pLabel.x}
                    y={pLabel.y + 3}
                    textAnchor="middle"
                    fontSize="7.5"
                    fontWeight="700"
                    fill="#94a3b8"
                  >
                    {t}
                  </text>
                ) : null}
              </g>
            );
          })}

          {/* Baseline rim */}
          <line
            x1={DIAL_CX - DIAL_R - 4}
            y1={DIAL_CY}
            x2={DIAL_CX + DIAL_R + 4}
            y2={DIAL_CY}
            stroke="#475569"
            strokeWidth="2"
          />

          {/* Movable Red Needle */}
          <g data-testid="wl-needle">
            <line
              x1={DIAL_CX}
              y1={DIAL_CY}
              x2={needleTip.x}
              y2={needleTip.y}
              stroke="#dc2626"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle cx={needleTip.x} cy={needleTip.y} r="3.5" fill="#ef4444" stroke="#ffffff" strokeWidth="1" />
            <circle cx={DIAL_CX} cy={DIAL_CY} r={HUB_R} fill="#1e293b" stroke="#dc2626" strokeWidth="2.5" />
            <text
              x={DIAL_CX}
              y={DIAL_CY + 3.5}
              textAnchor="middle"
              fontSize="9"
              fontWeight="800"
              fill="#f8fafc"
            >
              {displayDial}
            </text>
          </g>

          {/* Left & Right Concept Cards */}
          <g>
            <rect
              x="6"
              y="143"
              width="142"
              height="27"
              rx="6"
              fill="#1e293b"
              stroke="#38bdf8"
              strokeWidth="1.2"
            />
            <text
              x="77"
              y="160"
              textAnchor="middle"
              fontSize={leftFontSize}
              fontWeight="700"
              fill="#e0f2fe"
            >
              ◀ {v.card.left}
            </text>

            <rect
              x="172"
              y="143"
              width="142"
              height="27"
              rx="6"
              fill="#1e293b"
              stroke="#fb7185"
              strokeWidth="1.2"
            />
            <text
              x="243"
              y="160"
              textAnchor="middle"
              fontSize={rightFontSize}
              fontWeight="700"
              fill="#ffe4e6"
            >
              {v.card.right} ▶
            </text>
          </g>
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
          padding: '0.4rem 0.45rem',
          borderRadius: '8px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {/* Phase: clue */}
        {v.phase === 'clue' && !v.done && (
          <>
            {isPsychic ? (
              <form
                onSubmit={handleClueSubmit}
                style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem' }}
              >
                <input
                  type="text"
                  className="input"
                  data-testid="wl-clue-input"
                  value={clueText}
                  disabled={!canAct || movePending}
                  placeholder={`Clue between ${v.card.left} and ${v.card.right}...`}
                  maxLength={80}
                  onChange={(e) => {
                    const tgt = e.target as unknown as { value?: string };
                    setClueText(tgt.value ?? '');
                  }}
                  style={{ flex: '1 1 160px', minWidth: 0 }}
                />
                <button
                  type="submit"
                  data-action="wl-give-clue"
                  className="btn-primary btn-compact"
                  disabled={!canAct || movePending || clueText.trim().length === 0}
                >
                  Send Clue
                </button>
              </form>
            ) : (
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                Waiting for {psychicName} (Psychic) to submit a clue for{' '}
                <strong>
                  {v.card.left} ↔ {v.card.right}
                </strong>
                .
              </div>
            )}
          </>
        )}

        {/* Phase: guess */}
        {v.phase === 'guess' && !v.done && (
          <>
            {v.canAdjustDial ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', minWidth: 44 }}>
                    Dial: <strong>{displayDial}</strong>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    data-testid="wl-dial-slider"
                    aria-label="Wavelength Dial Position"
                    value={displayDial}
                    disabled={!canAct || movePending}
                    onChange={(e) => {
                      const tgt = e.target as unknown as { value?: string };
                      setDraftDial(clampDial(Number(tgt.value ?? 50)));
                    }}
                    onPointerUp={() => commitDialPreview(draftDial)}
                    onKeyUp={() => commitDialPreview(draftDial)}
                    style={{ flex: '1 1 140px', minWidth: 0 }}
                  />
                  <button
                    type="button"
                    data-action="wl-lock-guess"
                    className="btn-primary btn-compact"
                    disabled={!canAct || movePending}
                    onClick={() =>
                      onSendMove({
                        type: 'lock_guess',
                        position: displayDial,
                      } satisfies WavelengthMove)
                    }
                  >
                    Lock Dial ({displayDial})
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                {isPsychic
                  ? `You gave "${v.clue ?? ''}". Watch your team dial it in (currently ${displayDial}).`
                  : `Active team is setting the dial for "${v.clue ?? ''}" (currently ${displayDial})...`}
              </div>
            )}
          </>
        )}

        {/* Phase: side_bet */}
        {v.phase === 'side_bet' && !v.done && (
          <>
            {v.canPredictSide ? (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.4rem',
                }}
              >
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                  Is the hidden target <strong>Left</strong> or <strong>Right</strong> of {displayDial}? (+1 bonus pt)
                </span>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button
                    type="button"
                    data-side="left"
                    className="btn-teal btn-compact"
                    disabled={!canAct || movePending}
                    onClick={() =>
                      onSendMove({ type: 'predict_side', side: 'left' } satisfies WavelengthMove)
                    }
                  >
                    ◀ Left
                  </button>
                  <button
                    type="button"
                    data-side="right"
                    className="btn-primary btn-compact"
                    disabled={!canAct || movePending}
                    onClick={() =>
                      onSendMove({ type: 'predict_side', side: 'right' } satisfies WavelengthMove)
                    }
                  >
                    Right ▶
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                Dial locked at {displayDial}. Waiting for opposing team to predict Left or Right...
              </div>
            )}
          </>
        )}

        {/* Phase: reveal */}
        {v.phase === 'reveal' && !v.done && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.4rem',
            }}
          >
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              {formatOutcomeWithNames(lobby, v.lastAction)}
            </span>
            <button
              type="button"
              data-action="wl-next-round"
              className="btn-primary btn-compact"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'next_round' } satisfies WavelengthMove)}
            >
              {v.round >= v.maxRounds ||
              (v.mode === 'teams' &&
                v.teamScores &&
                (v.teamScores.left >= v.targetTeamScore || v.teamScores.right >= v.targetTeamScore))
                ? 'Finish Match'
                : 'Next Round'}
            </button>
          </div>
        )}

        {/* Phase: finished */}
        {(v.done || v.phase === 'finished') && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.4rem',
              fontSize: 'var(--text-sm)',
              fontWeight: 700,
              color:
                v.mode === 'coop'
                  ? v.coopWin
                    ? '#4ade80'
                    : '#f87171'
                  : 'var(--accent-primary)',
            }}
          >
            <span>
              {statusHeadline} · {scoreSummary}
            </span>
          </div>
        )}

        {/* Team roster summary or recent round chips */}
        {v.mode === 'teams' && v.teams && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.35rem',
              fontSize: 'var(--text-xs)',
              color: 'var(--text-secondary)',
            }}
          >
            <span
              style={{
                padding: '0.15rem 0.4rem',
                borderRadius: '6px',
                background: 'var(--bg-elevated)',
                border:
                  v.activeTeam === 'left'
                    ? '1px solid #38bdf8'
                    : '1px solid var(--border-subtle)',
              }}
            >
              Left ({v.teamScores?.left ?? 0}): {v.teams.left.map((id) => playerLabel(lobby, id)).join(', ')}
            </span>
            <span
              style={{
                padding: '0.15rem 0.4rem',
                borderRadius: '6px',
                background: 'var(--bg-elevated)',
                border:
                  v.activeTeam === 'right'
                    ? '1px solid #fb7185'
                    : '1px solid var(--border-subtle)',
              }}
            >
              Right ({v.teamScores?.right ?? 0}): {v.teams.right.map((id) => playerLabel(lobby, id)).join(', ')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
