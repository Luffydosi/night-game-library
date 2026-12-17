import React, { useState } from 'react';
import type { GameViewProps } from '../views';
import { ScorePodium, formatOutcomeWithNames, playerLabel } from '../shared/ScorePodium';
import {
  KEYPAD_SYMBOL_NAMES,
  SIMON_COLORS,
  type ButtonColor,
  type KtaneManualSection,
  type KtaneModuleView,
  type KtaneMove,
  type KtaneViewData,
  type SimonColor,
  type StripColor,
  type WireColor,
} from './rules';

const WIRE_HEX: Record<WireColor, { fill: string; ink: string; label: string }> = {
  red: { fill: '#dc2626', ink: '#ffffff', label: 'Red' },
  blue: { fill: '#2563eb', ink: '#ffffff', label: 'Blue' },
  yellow: { fill: '#eab308', ink: '#111827', label: 'Yellow' },
  black: { fill: '#18181b', ink: '#f4f4f5', label: 'Black' },
  white: { fill: '#f8fafc', ink: '#0f172a', label: 'White' },
};

const BUTTON_HEX: Record<ButtonColor, { bg: string; border: string; ink: string }> = {
  blue: { bg: '#1d4ed8', border: '#93c5fd', ink: '#ffffff' },
  white: { bg: '#f8fafc', border: '#94a3b8', ink: '#0f172a' },
  yellow: { bg: '#facc15', border: '#fef08a', ink: '#111827' },
  red: { bg: '#dc2626', border: '#fca5a5', ink: '#ffffff' },
};

const STRIP_HEX: Record<StripColor, { bg: string; ink: string; label: string }> = {
  blue: { bg: '#2563eb', ink: '#ffffff', label: 'BLUE' },
  yellow: { bg: '#facc15', ink: '#111827', label: 'YELLOW' },
  white: { bg: '#f8fafc', ink: '#0f172a', label: 'WHITE' },
  red: { bg: '#dc2626', ink: '#ffffff', label: 'RED' },
};

const SIMON_HEX: Record<SimonColor, { bg: string; border: string; ink: string; label: string }> = {
  red: { bg: '#dc2626', border: '#fca5a5', ink: '#ffffff', label: 'Red' },
  blue: { bg: '#2563eb', border: '#93c5fd', ink: '#ffffff', label: 'Blue' },
  green: { bg: '#16a34a', border: '#86efac', ink: '#ffffff', label: 'Green' },
  yellow: { bg: '#eab308', border: '#fef08a', ink: '#111827', label: 'Yellow' },
};

const ORDINALS = ['1st', '2nd', '3rd', '4th'] as const;

function readInputValue(e: { currentTarget: unknown }): string {
  return ((e.currentTarget as { value?: string } | null)?.value ?? '').trim();
}

function ModuleHeader({
  title,
  solved,
  subtitle,
}: {
  title: string;
  solved: boolean;
  subtitle?: string;
}): React.ReactElement {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.4rem',
        borderBottom: '1px solid var(--border-subtle)',
        paddingBottom: '0.35rem',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <span style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--text-primary)' }}>
          {title}
        </span>
        {subtitle && (
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{subtitle}</span>
        )}
      </div>
      <span className={solved ? 'badge badge-ok' : 'badge badge-warn'}>
        <span
          aria-hidden="true"
          style={{
            width: 8,
            height: 8,
            borderRadius: '999px',
            background: solved ? '#2ecc71' : '#f39c12',
            display: 'inline-block',
          }}
        />
        {solved ? 'Disarmed' : 'Armed'}
      </span>
    </div>
  );
}

function BombModuleCard({
  mod,
  modIndex,
  locked,
  onSendMove,
}: {
  mod: KtaneModuleView;
  modIndex: number;
  locked: boolean;
  onSendMove: (move: KtaneMove) => void;
}): React.ReactElement {
  const disabled = locked || mod.solved;

  if (mod.kind === 'wires') {
    return (
      <section
        className="card"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.45rem',
          background: 'var(--bg-elevated)',
          borderColor: mod.solved ? 'rgba(46, 204, 113, 0.5)' : 'var(--border-strong)',
        }}
      >
        <ModuleHeader
          title={`Module ${modIndex + 1}: Wires`}
          subtitle={`${mod.wires.length} wires · Cut 1`}
          solved={mod.solved}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.32rem' }}>
          {mod.wires.map((color, idx) => {
            const isCut = mod.cutWires[idx] ?? false;
            const tone = WIRE_HEX[color];
            return (
              <button
                key={idx}
                type="button"
                data-ktane-wire={idx}
                disabled={disabled || isCut}
                onClick={() => onSendMove({ type: 'cut_wire', moduleIndex: modIndex, wireIndex: idx })}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  minHeight: '44px',
                  padding: '0.25rem 0.5rem',
                  borderRadius: 'var(--radius-sm)',
                  background: isCut ? 'rgba(15, 23, 42, 0.4)' : 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  opacity: isCut ? 0.55 : 1,
                }}
              >
                <span
                  style={{
                    fontSize: 'var(--text-xs)',
                    fontWeight: 700,
                    minWidth: '1.4rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  #{idx + 1}
                </span>
                <span
                  aria-hidden="true"
                  style={{
                    flex: '1 1 auto',
                    height: '10px',
                    borderRadius: '999px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    background: isCut
                      ? `linear-gradient(90deg, ${tone.fill} 0%, ${tone.fill} 42%, transparent 42%, transparent 58%, ${tone.fill} 58%, ${tone.fill} 100%)`
                      : tone.fill,
                    border: color === 'black' || color === 'white' ? '1px solid rgba(148,163,184,0.6)' : 'none',
                  }}
                />
                <span
                  style={{
                    fontSize: 'var(--text-xs)',
                    fontWeight: 600,
                    minWidth: '3.2rem',
                    textAlign: 'right',
                    color: 'var(--text-primary)',
                  }}
                >
                  {isCut ? `${tone.label} (Cut)` : tone.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  if (mod.kind === 'button') {
    const tone = BUTTON_HEX[mod.color];
    const stripTone = mod.stripColor ? STRIP_HEX[mod.stripColor] : null;
    return (
      <section
        className="card"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
          background: 'var(--bg-elevated)',
          borderColor: mod.solved ? 'rgba(46, 204, 113, 0.5)' : 'var(--border-strong)',
        }}
      >
        <ModuleHeader
          title={`Module ${modIndex + 1}: The Button`}
          subtitle={`${mod.color.toUpperCase()} "${mod.label}"`}
          solved={mod.solved}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', justifyContent: 'center' }}>
          <div
            style={{
              width: '92px',
              height: '92px',
              borderRadius: '999px',
              background: tone.bg,
              border: `4px solid ${tone.border}`,
              color: tone.ink,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: 'var(--text-sm)',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              boxShadow: mod.holding ? `0 0 16px ${tone.border}` : 'inset 0 -4px 8px rgba(0,0,0,0.35)',
              flexShrink: 0,
            }}
          >
            {mod.label}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', flex: '1 1 auto', minWidth: 0 }}>
            {!mod.holding ? (
              <>
                <button
                  type="button"
                  data-ktane-btn-press=""
                  disabled={disabled}
                  className="btn-primary btn-compact"
                  onClick={() => onSendMove({ type: 'button_press', moduleIndex: modIndex })}
                >
                  Tap & Release
                </button>
                <button
                  type="button"
                  data-ktane-btn-hold=""
                  disabled={disabled}
                  className="btn-compact"
                  onClick={() => onSendMove({ type: 'button_hold', moduleIndex: modIndex })}
                >
                  Hold Button
                </button>
              </>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.3rem',
                }}
              >
                <div
                  style={{
                    padding: '0.3rem 0.5rem',
                    borderRadius: 'var(--radius-sm)',
                    background: stripTone?.bg ?? '#64748b',
                    color: stripTone?.ink ?? '#ffffff',
                    fontSize: 'var(--text-xs)',
                    fontWeight: 800,
                    textAlign: 'center',
                    letterSpacing: '0.05em',
                  }}
                >
                  STRIP: {stripTone?.label ?? 'UNKNOWN'}
                </div>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                  Release when timer digit shows:
                </span>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.25rem',
                  }}
                >
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      data-ktane-release={digit}
                      disabled={disabled}
                      onClick={() =>
                        onSendMove({ type: 'button_release', moduleIndex: modIndex, digit })
                      }
                      style={{
                        minHeight: '44px',
                        minWidth: '44px',
                        flex: '1 1 44px',
                        padding: '0.2rem',
                        fontWeight: 700,
                        fontSize: 'var(--text-xs)',
                      }}
                    >
                      {digit}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  if (mod.kind === 'keypads') {
    return (
      <section
        className="card"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.45rem',
          background: 'var(--bg-elevated)',
          borderColor: mod.solved ? 'rgba(46, 204, 113, 0.5)' : 'var(--border-strong)',
        }}
      >
        <ModuleHeader
          title={`Module ${modIndex + 1}: Keypads`}
          subtitle={`Pressed ${mod.nextOrderIndex}/4`}
          solved={mod.solved}
        />
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '0.4rem',
          }}
        >
          {mod.symbols.map((sym, idx) => {
            const isPressed = mod.pressed[idx] ?? false;
            const symName = KEYPAD_SYMBOL_NAMES[sym] ?? sym;
            return (
              <button
                key={idx}
                type="button"
                data-ktane-keypad={idx}
                disabled={disabled || isPressed}
                onClick={() =>
                  onSendMove({ type: 'keypad_press', moduleIndex: modIndex, buttonIndex: idx })
                }
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.15rem',
                  minHeight: '62px',
                  padding: '0.35rem',
                  background: isPressed ? 'rgba(46, 204, 113, 0.16)' : 'var(--bg-surface)',
                  borderColor: isPressed ? '#2ecc71' : 'var(--border-strong)',
                }}
              >
                <span style={{ fontSize: '1.5rem', lineHeight: 1.1 }}>{sym}</span>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>{symName}</span>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  if (mod.kind === 'simon') {
    return (
      <section
        className="card"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.45rem',
          background: 'var(--bg-elevated)',
          borderColor: mod.solved ? 'rgba(46, 204, 113, 0.5)' : 'var(--border-strong)',
        }}
      >
        <ModuleHeader
          title={`Module ${modIndex + 1}: Simon Says`}
          subtitle={`Input ${mod.inputProgress}/${mod.sequence.length}`}
          solved={mod.solved}
        />

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '0.3rem',
            padding: '0.35rem 0.45rem',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', fontWeight: 600 }}>
            Flashes:
          </span>
          {mod.sequence.map((flashColor, idx) => {
            const tone = SIMON_HEX[flashColor];
            const doneStep = idx < mod.inputProgress;
            const currentStep = idx === mod.inputProgress && !mod.solved;
            return (
              <span
                key={idx}
                className="badge"
                style={{
                  background: tone.bg,
                  color: tone.ink,
                  borderColor: currentStep ? '#ffffff' : 'transparent',
                  opacity: doneStep ? 0.55 : 1,
                }}
              >
                {idx + 1}. {tone.label}
                {doneStep ? ' [Done]' : ''}
              </span>
            );
          })}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '0.38rem',
          }}
        >
          {SIMON_COLORS.map((color) => {
            const tone = SIMON_HEX[color];
            return (
              <button
                key={color}
                type="button"
                data-ktane-simon={color}
                disabled={disabled}
                onClick={() => onSendMove({ type: 'simon_press', moduleIndex: modIndex, color })}
                style={{
                  minHeight: '46px',
                  background: tone.bg,
                  borderColor: tone.border,
                  color: tone.ink,
                  fontWeight: 700,
                }}
              >
                {tone.label}
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  // Memory
  const cur = mod.currentStage;
  return (
    <section
      className="card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.45rem',
        background: 'var(--bg-elevated)',
        borderColor: mod.solved ? 'rgba(46, 204, 113, 0.5)' : 'var(--border-strong)',
      }}
    >
      <ModuleHeader
        title={`Module ${modIndex + 1}: Memory`}
        subtitle={mod.solved ? '5/5 Stages' : `Stage ${mod.stage + 1}/${mod.totalStages}`}
        solved={mod.solved}
      />

      {cur ? (
        <>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.4rem 0.65rem',
              borderRadius: 'var(--radius-sm)',
              background: '#090d16',
              border: '1px solid var(--border-strong)',
            }}
          >
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', fontWeight: 600 }}>
              DISPLAY
            </span>
            <span
              data-testid="ktane-memory-display"
              style={{
                fontSize: 'var(--text-xl)',
                fontWeight: 800,
                color: '#4ade80',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {cur.display}
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(52px, 1fr))',
              gap: '0.35rem',
            }}
          >
            {cur.labels.map((label, idx) => (
              <button
                key={idx}
                type="button"
                data-ktane-mem={idx}
                disabled={disabled}
                onClick={() =>
                  onSendMove({ type: 'memory_press', moduleIndex: modIndex, buttonIndex: idx })
                }
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: '54px',
                  minWidth: 0,
                  padding: '0.25rem',
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                <span style={{ fontSize: 'var(--text-lg)', fontWeight: 800 }}>{label}</span>
                <span style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>
                  {ORDINALS[idx]}
                </span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <div style={{ fontSize: 'var(--text-xs)', color: '#a9f5c8', fontWeight: 600 }}>
          All 5 stages cleared!
        </div>
      )}

      {mod.history.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
          {mod.history.map((h, i) => (
            <span key={i} className="badge" style={{ fontSize: '0.68rem' }}>
              S{i + 1}: {ORDINALS[h.position]} (#{h.label})
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

function ManualView({ sections }: { sections: readonly KtaneManualSection[] }): React.ReactElement {
  const [activeTab, setActiveTab] = useState<'all' | KtaneManualSection['id']>('all');
  const [query, setQuery] = useState('');

  const normalizedQuery = query.toLowerCase();
  const visibleSections = sections.filter((sec) => {
    if (activeTab !== 'all' && sec.id !== activeTab) return false;
    if (!normalizedQuery) return true;
    const textMatch =
      sec.title.toLowerCase().includes(normalizedQuery) ||
      sec.subtitle.toLowerCase().includes(normalizedQuery) ||
      sec.summary.toLowerCase().includes(normalizedQuery) ||
      sec.blocks.some(
        (b) =>
          b.heading.toLowerCase().includes(normalizedQuery) ||
          b.items?.some((item) => item.toLowerCase().includes(normalizedQuery)) ||
          b.table?.rows.some((row) => row.some((cell) => cell.toLowerCase().includes(normalizedQuery)))
      );
    return textMatch;
  });

  return (
    <div
      data-testid="ktane-manual"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.45rem',
        width: '100%',
      }}
    >
      <div
        className="card"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.4rem',
          padding: '0.45rem 0.6rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.35rem',
          }}
        >
          <span style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--accent-primary)' }}>
            Bomb Defusal Manual
          </span>
          <input
            type="search"
            aria-label="Filter Bomb Defusal Manual"
            placeholder="Search rules or symbol..."
            value={query}
            onChange={(e) => setQuery(readInputValue(e))}
            className="input"
            style={{
              minHeight: '44px',
              padding: '0.25rem 0.55rem',
              fontSize: 'var(--text-xs)',
              maxWidth: '220px',
            }}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
          <button
            type="button"
            className={activeTab === 'all' ? 'btn-primary btn-compact' : 'btn-compact'}
            style={{ minHeight: '44px' }}
            onClick={() => setActiveTab('all')}
          >
            All
          </button>
          {sections.map((sec) => (
            <button
              key={sec.id}
              type="button"
              className={activeTab === sec.id ? 'btn-primary btn-compact' : 'btn-compact'}
              style={{ minHeight: '44px' }}
              onClick={() => setActiveTab(sec.id)}
            >
              {sec.title.replace('Bomb Edgework & Strikes', 'Edgework')}
            </button>
          ))}
        </div>
      </div>

      {visibleSections.length === 0 ? (
        <div className="card" style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
          No manual entries match "{query}".
        </div>
      ) : (
        visibleSections.map((sec) => (
          <article
            key={sec.id}
            className="card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.45rem',
              padding: '0.55rem 0.65rem',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.35rem' }}>
              <strong style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}>
                {sec.title}
              </strong>
              <span className="badge">{sec.subtitle}</span>
            </div>
            <p style={{ margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              {sec.summary}
            </p>

            {sec.blocks.map((block) => (
              <div
                key={block.heading}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.25rem',
                  padding: '0.4rem 0.5rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <span style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--accent-primary)' }}>
                  {block.heading}
                </span>
                {block.items && (
                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: '1.1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.18rem',
                      fontSize: 'var(--text-xs)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {block.items.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                )}
                {block.table && (
                  <div style={{ overflowX: 'auto', width: '100%' }}>
                    <table
                      style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        fontSize: 'var(--text-xs)',
                      }}
                    >
                      <thead>
                        <tr>
                          {block.table.headers.map((h) => (
                            <th
                              key={h}
                              style={{
                                textAlign: 'left',
                                padding: '0.25rem 0.35rem',
                                borderBottom: '1px solid var(--border-strong)',
                                color: 'var(--text-secondary)',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {block.table.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                style={{
                                  padding: '0.24rem 0.35rem',
                                  borderBottom: '1px solid var(--border-subtle)',
                                  color: 'var(--text-primary)',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </article>
        ))
      )}
    </div>
  );
}

export function KtaneView({
  view,
  userId,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as KtaneViewData | null;
  const [debriefTab, setDebriefTab] = useState<'bomb' | 'manual'>('bomb');

  if (!v) {
    return <div className="card">Loading bomb casing...</div>;
  }

  const isDefuser = userId === v.defuserId;
  const locked = !canAct || movePending || v.done || !isDefuser;
  const defuserName = playerLabel(lobby, v.defuserId);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.4rem',
        overflow: 'hidden',
      }}
    >
      {/* Top Status Strip */}
      <div
        className="card"
        style={{
          flexShrink: 0,
          padding: '0.4rem 0.6rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.25rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.35rem',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.3rem' }}>
            <span className={v.role === 'defuser' ? 'badge badge-warn' : 'badge badge-ok'}>
              {v.role === 'defuser'
                ? 'You are DEFUSER'
                : v.role === 'expert'
                  ? 'You are EXPERT'
                  : 'Spectator'}
            </span>
            <span className="badge">Defuser: {defuserName}</span>
            <span className="badge">
              Modules: {v.solvedModulesCount}/{v.totalModules}
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.3rem',
              fontSize: 'var(--text-xs)',
              fontWeight: 700,
            }}
          >
            <span style={{ color: v.strikes > 0 ? '#ffb8b0' : 'var(--text-secondary)' }}>
              Strikes: {v.strikes}/{v.maxStrikes}
            </span>
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                aria-hidden="true"
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '3px',
                  border: '1px solid var(--border-strong)',
                  background: i < v.strikes ? '#e74c3c' : 'rgba(255,255,255,0.08)',
                  display: 'inline-block',
                }}
              />
            ))}
          </div>
        </div>

        <div
          style={{
            fontSize: 'var(--text-xs)',
            color: v.exploded ? '#ffb8b0' : v.defused ? '#a9f5c8' : 'var(--text-secondary)',
            fontWeight: v.done ? 700 : 500,
          }}
        >
          {formatOutcomeWithNames(lobby, v.lastAction)}
        </div>
      </div>

      {/* Main Scrollable Area */}
      <div
        style={{
          flex: '1 1 0%',
          minHeight: 0,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.45rem',
          paddingRight: '0.1rem',
        }}
      >
        {v.done && (
          <div
            className="card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.45rem',
              borderColor: v.coopWin ? 'rgba(46, 204, 113, 0.55)' : 'rgba(231, 76, 60, 0.55)',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.35rem',
              }}
            >
              <strong
                style={{
                  fontSize: 'var(--text-base)',
                  color: v.coopWin ? '#4ade80' : '#f87171',
                }}
              >
                {v.coopWin ? 'Bomb Defused! Cooperative Victory' : 'Bomb Detonated! Cooperative Loss'}
              </strong>
              {v.bomb && v.manual && (
                <div style={{ display: 'flex', gap: '0.25rem' }}>
                  <button
                    type="button"
                    className={debriefTab === 'bomb' ? 'btn-primary btn-compact' : 'btn-compact'}
                    style={{ minHeight: '44px' }}
                    onClick={() => setDebriefTab('bomb')}
                  >
                    Bomb Review
                  </button>
                  <button
                    type="button"
                    className={debriefTab === 'manual' ? 'btn-primary btn-compact' : 'btn-compact'}
                    style={{ minHeight: '44px' }}
                    onClick={() => setDebriefTab('manual')}
                  >
                    Manual
                  </button>
                </div>
              )}
            </div>
            <ScorePodium players={v.players} scores={v.scores} lobby={lobby} />
          </div>
        )}

        {/* Active Defuser Bomb OR Post-game Bomb Review */}
        {v.bomb && (!v.done || debriefTab === 'bomb') && (
          <>
            <div
              className="card"
              style={{
                padding: '0.4rem 0.6rem',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '0.35rem',
                background: 'var(--bg-elevated)',
              }}
            >
              <span style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--accent-primary)' }}>
                EDGEWORK
              </span>
              <span className="badge">
                Serial: <strong data-testid="ktane-serial">{v.bomb.edgework.serial}</strong>
              </span>
              <span className="badge">Batteries: {v.bomb.edgework.batteries}</span>
              <span className={v.bomb.edgework.litCar ? 'badge badge-ok' : 'badge'}>
                CAR: {v.bomb.edgework.litCar ? 'LIT' : 'OFF'}
              </span>
              <span className={v.bomb.edgework.litFrk ? 'badge badge-ok' : 'badge'}>
                FRK: {v.bomb.edgework.litFrk ? 'LIT' : 'OFF'}
              </span>
              <span className="badge">
                Parallel: {v.bomb.edgework.parallelPort ? 'YES' : 'NO'}
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 235px), 1fr))',
                gap: '0.45rem',
                alignItems: 'start',
              }}
            >
              {v.bomb.modules.map((mod, idx) => (
                <BombModuleCard
                  key={`${mod.kind}-${idx}`}
                  mod={mod}
                  modIndex={idx}
                  locked={locked}
                  onSendMove={(move) => onSendMove(move)}
                />
              ))}
            </div>
          </>
        )}

        {/* Active Expert Manual OR Post-game Manual Review */}
        {v.manual && (!v.done || debriefTab === 'manual') && (
          <>
            {!v.done && (
              <div className="banner" style={{ fontSize: 'var(--text-xs)' }}>
                <span>
                  You are an <strong>Expert</strong>. You cannot see the bomb — guide{' '}
                  <strong>{defuserName}</strong> using voice call or chat!
                </span>
              </div>
            )}
            <ManualView sections={v.manual} />
          </>
        )}

        {/* Spectator during active bomb */}
        {!v.done && v.role === 'spectator' && (
          <div className="card" style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
            Bomb internals and the Bomb Defusal Manual are hidden from spectators while defusal is in progress.
          </div>
        )}
      </div>
    </div>
  );
}
