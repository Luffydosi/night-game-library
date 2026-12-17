import React, { useEffect, useRef, useState } from 'react';
import type { StrokePoint } from '@ngl/engines';
import type { GameViewProps } from '../views';
import { formatOutcomeWithNames, playerLabel } from '../shared/ScorePodium';
import { FAKE_ARTIST_PROMPTS, type FakeArtistMove, type FakeArtistViewData } from './rules';

const SVG_W = 320;
const SVG_H = 180;

function toSvgPointsAttr(points: readonly StrokePoint[]): string {
  return points
    .map((pt) => `${(pt.x * SVG_W).toFixed(1)},${(pt.y * SVG_H).toFixed(1)}`)
    .join(' ');
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

interface SvgLikeElement {
  getScreenCTM?: () => { inverse: () => unknown } | null;
  createSVGPoint?: () => {
    x: number;
    y: number;
    matrixTransform: (m: unknown) => { x: number; y: number };
  };
  getBoundingClientRect?: () => { left: number; top: number; width: number; height: number };
  setPointerCapture?: (pointerId: number) => void;
}

function clientToNormalizedPoint(
  svg: SvgLikeElement,
  clientX: number,
  clientY: number
): StrokePoint {
  const ctm = typeof svg.getScreenCTM === 'function' ? svg.getScreenCTM() : null;
  if (ctm && typeof svg.createSVGPoint === 'function') {
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const local = pt.matrixTransform(ctm.inverse());
    return {
      x: Number(clamp01(local.x / SVG_W).toFixed(4)),
      y: Number(clamp01(local.y / SVG_H).toFixed(4)),
    };
  }
  const rect = typeof svg.getBoundingClientRect === 'function'
    ? svg.getBoundingClientRect()
    : { left: 0, top: 0, width: 0, height: 0 };
  const x = rect.width > 0 ? (clientX - rect.left) / rect.width : 0.5;
  const y = rect.height > 0 ? (clientY - rect.top) / rect.height : 0.5;
  return {
    x: Number(clamp01(x).toFixed(4)),
    y: Number(clamp01(y).toFixed(4)),
  };
}

export function FakeArtistView({
  view,
  userId,
  canAct = true,
  movePending = false,
  lobby = null,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as FakeArtistViewData;

  const svgRef = useRef<SvgLikeElement | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [draftPoints, setDraftPoints] = useState<StrokePoint[]>([]);
  const [qmCategory, setQmCategory] = useState('');
  const [qmWord, setQmWord] = useState('');
  const [guessWord, setGuessWord] = useState('');

  useEffect(() => {
    setDrawing(false);
    setDraftPoints([]);
  }, [v.round, v.drawTurnIndex, v.phase]);

  useEffect(() => {
    setGuessWord('');
    if (v.phase === 'qm_pick') {
      setQmCategory('');
      setQmWord('');
    }
  }, [v.round, v.phase]);

  const isMyDrawTurn = v.phase === 'draw' && v.currentArtist === userId && !v.done;
  const canDrawOnCanvas = isMyDrawTurn && canAct && !movePending;
  const myStrokeColor = v.myColor ?? '#2563eb';
  const isReveal = v.phase === 'reveal' || v.done;

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!canDrawOnCanvas || !svgRef.current) return;
    e.preventDefault();
    try {
      (e.currentTarget as unknown as SvgLikeElement).setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported in test environments.
    }
    const pt = clientToNormalizedPoint(svgRef.current, e.clientX, e.clientY);
    setDrawing(true);
    setDraftPoints([pt]);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawing || !canDrawOnCanvas || !svgRef.current) return;
    const pt = clientToNormalizedPoint(svgRef.current, e.clientX, e.clientY);
    setDraftPoints((prev) => {
      const last = prev[prev.length - 1];
      if (last) {
        const dx = pt.x - last.x;
        const dy = pt.y - last.y;
        if (dx * dx + dy * dy < 0.00004) return prev;
      }
      if (prev.length >= 450) return prev;
      return [...prev, pt];
    });
  };

  const handlePointerUp = () => {
    if (drawing) setDrawing(false);
  };

  const submitStroke = (points: StrokePoint[]) => {
    if (!canDrawOnCanvas || points.length === 0) return;
    onSendMove({
      type: 'draw_stroke',
      color: myStrokeColor,
      points,
    } satisfies FakeArtistMove);
    setDraftPoints([]);
    setDrawing(false);
  };

  const submitQuickStroke = () => {
    if (!canDrawOnCanvas) return;
    const idx = v.drawTurnIndex;
    const yBase = 0.25 + ((idx % 4) * 0.16);
    const xStart = 0.18 + ((idx % 3) * 0.1);
    submitStroke([
      { x: Number(xStart.toFixed(3)), y: Number(yBase.toFixed(3)) },
      { x: Number((xStart + 0.22).toFixed(3)), y: Number((yBase + 0.1).toFixed(3)) },
      { x: Number((xStart + 0.42).toFixed(3)), y: Number(Math.max(0.15, yBase - 0.06).toFixed(3)) },
    ]);
  };

  const submitQmPrompt = (cat: string, word: string) => {
    if (!canAct || movePending || v.phase !== 'qm_pick' || !v.isQm) return;
    const c = cat.trim();
    const w = word.trim();
    if (!c || !w) return;
    onSendMove({
      type: 'qm_set_prompt',
      category: c,
      word: w,
    } satisfies FakeArtistMove);
  };

  const pickRandomQmPrompt = () => {
    const pick = FAKE_ARTIST_PROMPTS[Math.floor(Math.random() * FAKE_ARTIST_PROMPTS.length)]!;
    submitQmPrompt(pick.category, pick.word);
  };

  const submitGuess = () => {
    if (!canAct || movePending || v.phase !== 'fake_guess' || !v.isFake) return;
    const w = guessWord.trim();
    if (!w) return;
    onSendMove({ type: 'guess_word', word: w } satisfies FakeArtistMove);
  };

  const cardPromptText =
    v.phase === 'qm_pick'
      ? v.isQm
        ? 'Pick Category & Secret Word'
        : 'QM is choosing a word...'
      : v.isFake && !isReveal
        ? 'YOU ARE THE FAKE ARTIST (X)'
        : v.secretWord
          ? v.secretWord
          : 'Observer';

  const statusText =
    v.done
      ? 'Match Complete!'
      : v.phase === 'qm_pick'
        ? v.isQm
          ? 'Your turn: set Category & Word'
          : `Waiting for QM (${playerLabel(lobby, v.qmId)})`
        : v.phase === 'draw'
          ? isMyDrawTurn
            ? `Your turn — Draw 1 stroke (${v.drawRound}/2)`
            : `Draw ${v.drawRound}/2 · ${playerLabel(lobby, v.currentArtist)}'s turn`
          : v.phase === 'vote'
            ? v.isQm
              ? `Voting (${v.votedPlayers.length}/${v.artists.length})`
              : v.ownVote
                ? `Vote locked (${v.votedPlayers.length}/${v.artists.length})`
                : 'Vote for the Fake Artist!'
            : v.phase === 'fake_guess'
              ? v.isFake
                ? 'Caught! Guess the secret word'
                : `${playerLabel(lobby, v.accusedId)} caught — Fake Artist guessing...`
              : `Round ${v.round} Reveal`;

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
      {/* Top Status & Secret Card Banner */}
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
            Round {v.round}/{v.maxRounds} (First to {v.targetScore}) · {statusText}
          </span>
          <span style={{ color: 'var(--accent-primary)' }}>
            {formatOutcomeWithNames(lobby, v.lastOutcome)}
          </span>
        </div>

        {/* Category + Secret Word / Fake Artist Role Banner */}
        <div
          className="card"
          style={{
            padding: '0.3rem 0.5rem',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.4rem',
            borderColor: v.isFake && !isReveal ? '#ef4444' : 'var(--border-subtle)',
          }}
        >
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
            Category:{' '}
            <strong style={{ color: 'var(--text-primary)' }}>
              {v.category ?? '—'}
            </strong>
          </span>
          <span
            data-testid="fa-role-card"
            style={{
              fontSize: 'var(--text-sm)',
              fontWeight: 700,
              color: v.isFake && !isReveal ? '#f87171' : '#38bdf8',
            }}
          >
            {cardPromptText}
          </span>
        </div>

        {/* Player Scores & Marker Colors */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
          {v.players.map((p) => {
            const color = v.artistColors[p];
            const isActive = v.currentArtist === p && v.phase === 'draw';
            const isQmPlayer = v.qmId === p;
            const voted = v.phase === 'vote' && v.votedPlayers.includes(p);
            const revealedFake = isReveal && v.fakeId === p;
            return (
              <span
                key={p}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  padding: '0.15rem 0.4rem',
                  borderRadius: '999px',
                  fontSize: '11px',
                  background: isActive ? 'rgba(56, 189, 248, 0.2)' : 'rgba(15, 23, 42, 0.65)',
                  border: revealedFake
                    ? '1px solid #ef4444'
                    : isActive
                      ? '1px solid #38bdf8'
                      : '1px solid rgba(148, 163, 184, 0.25)',
                  color: 'var(--text-primary)',
                }}
              >
                {color ? (
                  <span
                    aria-hidden="true"
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '999px',
                      background: color,
                      display: 'inline-block',
                    }}
                  />
                ) : null}
                <span>{playerLabel(lobby, p)}</span>
                {isQmPlayer ? <span style={{ color: '#fbbf24' }}>QM</span> : null}
                {revealedFake ? <span style={{ color: '#f87171' }}>FAKE</span> : null}
                {voted ? <span style={{ color: '#4ade80' }}> [Voted]</span> : null}
                <strong style={{ color: 'var(--accent-primary)' }}>{v.scores[p] ?? 0}</strong>
              </span>
            );
          })}
        </div>
      </div>

      {/* Shared Drawing Canvas */}
      <div className="svg-board-wrap" style={{ flex: '1 1 0%', minHeight: 96 }}>
        <svg
          ref={(el) => {
            svgRef.current = el as unknown as SvgLikeElement | null;
          }}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          role="img"
          aria-label="Fake Artist Shared Canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            touchAction: 'none',
            cursor: canDrawOnCanvas ? 'crosshair' : 'default',
            userSelect: 'none',
          }}
        >
          <rect
            x="0"
            y="0"
            width={SVG_W}
            height={SVG_H}
            rx="10"
            fill="#fffdf7"
            stroke={canDrawOnCanvas ? myStrokeColor : '#334155'}
            strokeWidth={canDrawOnCanvas ? 3 : 2}
          />

          {/* Subtle paper guide lines */}
          <line x1="0" y1={SVG_H / 2} x2={SVG_W} y2={SVG_H / 2} stroke="#e2e8f0" strokeWidth="0.6" strokeDasharray="4 4" />
          <line x1={SVG_W / 2} y1="0" x2={SVG_W / 2} y2={SVG_H} stroke="#e2e8f0" strokeWidth="0.6" strokeDasharray="4 4" />

          {v.strokes.map((s) =>
            s.points.length === 1 ? (
              <circle
                key={s.id}
                cx={s.points[0]!.x * SVG_W}
                cy={s.points[0]!.y * SVG_H}
                r={Math.max(2, s.width / 2)}
                fill={s.color}
              />
            ) : (
              <polyline
                key={s.id}
                points={toSvgPointsAttr(s.points)}
                fill="none"
                stroke={s.color}
                strokeWidth={s.width}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )
          )}

          {draftPoints.length === 1 && (
            <circle
              cx={draftPoints[0]!.x * SVG_W}
              cy={draftPoints[0]!.y * SVG_H}
              r={3}
              fill={myStrokeColor}
              opacity={0.85}
            />
          )}
          {draftPoints.length > 1 && (
            <polyline
              points={toSvgPointsAttr(draftPoints)}
              fill="none"
              stroke={myStrokeColor}
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="6 3"
              opacity={0.9}
            />
          )}
        </svg>
      </div>

      {/* Bottom Interactive Controls */}
      <div
        style={{
          maxHeight: '46%',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.35rem',
          flexShrink: 0,
        }}
      >
        {v.phase === 'qm_pick' && !v.done && (
          v.isQm ? (
            <div className="card" style={{ padding: '0.45rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                <input
                  type="text"
                  className="input"
                  data-testid="fa-qm-category"
                  placeholder="Category (e.g. Animals)"
                  value={qmCategory}
                  maxLength={40}
                  onChange={(e) => {
                    const tgt = e.target as unknown as { value?: string };
                    setQmCategory(tgt.value ?? '');
                  }}
                  style={{ flex: '1 1 120px', minWidth: 0 }}
                />
                <input
                  type="text"
                  className="input"
                  data-testid="fa-qm-word"
                  placeholder="Secret Word (e.g. Penguin)"
                  value={qmWord}
                  maxLength={40}
                  onChange={(e) => {
                    const tgt = e.target as unknown as { value?: string };
                    setQmWord(tgt.value ?? '');
                  }}
                  style={{ flex: '1 1 120px', minWidth: 0 }}
                />
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                <button
                  type="button"
                  className="btn-primary btn-compact"
                  data-testid="fa-qm-submit"
                  disabled={!canAct || movePending || !qmCategory.trim() || !qmWord.trim()}
                  onClick={() => submitQmPrompt(qmCategory, qmWord)}
                >
                  Start Drawing
                </button>
                <button
                  type="button"
                  className="btn-teal btn-compact"
                  data-testid="fa-qm-random"
                  disabled={!canAct || movePending}
                  onClick={pickRandomQmPrompt}
                >
                  Random Preset
                </button>
              </div>
            </div>
          ) : (
            <div className="card" style={{ padding: '0.45rem', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              Waiting for Question Master ({playerLabel(lobby, v.qmId)}) to pick the Category and Secret Word...
            </div>
          )
        )}

        {v.phase === 'draw' && !v.done && (
          <div className="card" style={{ padding: '0.4rem 0.5rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.35rem' }}>
            {isMyDrawTurn ? (
              <>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                  Draw 1 continuous stroke on the canvas ({v.drawTurnIndex + 1}/{v.totalDrawTurns}).
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                  <button
                    type="button"
                    className="btn-primary btn-compact"
                    data-testid="fa-submit-stroke"
                    disabled={!canDrawOnCanvas || draftPoints.length === 0}
                    onClick={() => submitStroke(draftPoints)}
                  >
                    Submit Stroke
                  </button>
                  <button
                    type="button"
                    className="btn-ghost btn-compact"
                    data-testid="fa-clear-stroke"
                    disabled={!canDrawOnCanvas || draftPoints.length === 0}
                    onClick={() => setDraftPoints([])}
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    className="btn-teal btn-compact"
                    data-testid="fa-quick-stroke"
                    disabled={!canDrawOnCanvas}
                    onClick={submitQuickStroke}
                  >
                    Quick Stroke
                  </button>
                </div>
              </>
            ) : (
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                Waiting for {playerLabel(lobby, v.currentArtist)} to draw stroke {v.drawTurnIndex + 1}/{v.totalDrawTurns}...
              </span>
            )}
          </div>
        )}

        {v.phase === 'vote' && !v.done && (
          <div className="card" style={{ padding: '0.45rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              {v.isQm
                ? `Question Master observes the vote (${v.votedPlayers.length}/${v.artists.length} voted).`
                : v.ownVote
                  ? `You voted for ${playerLabel(lobby, v.ownVote)}. Waiting for others (${v.votedPlayers.length}/${v.artists.length}).`
                  : 'Who is the Fake Artist? Cast your vote:'}
            </span>
            {!v.isQm && v.artists.includes(userId) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                {v.artists
                  .filter((a) => a !== userId)
                  .map((suspect) => (
                    <button
                      key={suspect}
                      type="button"
                      data-vote={suspect}
                      className={v.ownVote === suspect ? 'btn-danger btn-compact' : 'btn-primary btn-compact'}
                      disabled={!canAct || movePending || v.ownVote !== null}
                      onClick={() =>
                        onSendMove({ type: 'vote_suspect', suspectId: suspect } satisfies FakeArtistMove)
                      }
                    >
                      {playerLabel(lobby, suspect)}
                    </button>
                  ))}
              </div>
            )}
          </div>
        )}

        {v.phase === 'fake_guess' && !v.done && (
          <div className="card" style={{ padding: '0.45rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            {v.isFake ? (
              <>
                <span style={{ fontSize: 'var(--text-xs)', color: '#f87171', fontWeight: 600 }}>
                  You were caught! Name the secret word in Category "{v.category}" to steal the win (+2):
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  <input
                    type="text"
                    className="input"
                    data-testid="fa-guess-input"
                    placeholder="Type your guess..."
                    value={guessWord}
                    maxLength={60}
                    onChange={(e) => {
                      const tgt = e.target as unknown as { value?: string };
                      setGuessWord(tgt.value ?? '');
                    }}
                    style={{ flex: '1 1 140px', minWidth: 0 }}
                  />
                  <button
                    type="button"
                    className="btn-primary btn-compact"
                    data-testid="fa-submit-guess"
                    disabled={!canAct || movePending || !guessWord.trim()}
                    onClick={submitGuess}
                  >
                    Submit Guess
                  </button>
                </div>
              </>
            ) : (
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                {playerLabel(lobby, v.accusedId)} was caught! Waiting for the Fake Artist to guess the secret word...
              </span>
            )}
          </div>
        )}

        {v.phase === 'reveal' && (
          <div className="card" style={{ padding: '0.45rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-primary)' }}>
                Fake Artist: <strong style={{ color: '#f87171' }}>{playerLabel(lobby, v.fakeId)}</strong> ·
                Word: <strong style={{ color: '#38bdf8' }}>{v.secretWord}</strong>
                {v.fakeGuess ? ` · Guess: "${v.fakeGuess}" (${v.fakeGuessedRight ? 'Hit!' : 'Miss'})` : ''}
              </span>
              {!v.done && (
                <button
                  type="button"
                  className="btn-primary btn-compact"
                  data-testid="fa-next-round"
                  disabled={!canAct || movePending}
                  onClick={() => onSendMove({ type: 'next_round' } satisfies FakeArtistMove)}
                >
                  Next Round
                </button>
              )}
            </div>
            {v.votes && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', fontSize: '11px', color: 'var(--text-muted)' }}>
                {Object.entries(v.votes).map(([voter, suspect]) => (
                  <span key={voter}>
                    {playerLabel(lobby, voter)} → {playerLabel(lobby, suspect)}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
