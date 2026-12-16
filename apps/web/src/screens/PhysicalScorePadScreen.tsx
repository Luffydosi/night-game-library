import { useEffect, useState } from 'react';
import type { RoomClientState } from '../net/roomClient';
import { PlayerBadge } from '../components/PlayerBadge';

export interface PhysicalScorePadScreenProps {
  readonly room: RoomClientState;
  readonly onUpdatePhysicalScore: (payload: {
    active?: boolean;
    deltas?: Readonly<Record<string, number>>;
    houseRules?: string;
    reset?: boolean;
  }) => void;
  readonly onBack: () => void;
}

export function PhysicalScorePadScreen({
  room,
  onUpdatePhysicalScore,
  onBack,
}: PhysicalScorePadScreenProps) {
  const physical = room.lobby?.physicalMode;
  const players = room.lobby?.players ?? [];
  const [rulesDraft, setRulesDraft] = useState(physical?.houseRules ?? '');
  const [timerSec, setTimerSec] = useState(60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (typeof physical?.houseRules === 'string') {
      setRulesDraft(physical.houseRules);
    }
  }, [physical?.houseRules]);

  useEffect(() => {
    if (!running || timerSec <= 0) return;
    const id = window.setInterval(() => {
      setTimerSec((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, timerSec]);

  return (
    <div className="app-scroll-main">
      <div
        style={{
          width: '100%',
          maxWidth: '880px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-3)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button type="button" onClick={onBack}>
              ← Lobby
            </button>
            <h1 style={{ margin: 0, fontSize: 'var(--text-xl)' }}>
              Same Room, Physical — Score Pad
            </h1>
          </div>

          <button
            type="button"
            className="btn-danger"
            disabled={!room.canAct}
            onClick={() => onUpdatePhysicalScore({ reset: true, active: true })}
          >
            Reset Scores
          </button>
        </div>

        <section className="card">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
            }}
          >
            <div>
              <strong>Shared Table Timer: {timerSec}s</strong>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                Great for physical Uno, Catan, Antakshari, or Dumb Charades!
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-primary btn-compact"
                onClick={() => setRunning((r) => !r)}
              >
                {running ? 'Pause' : 'Start Timer'}
              </button>
              <button
                type="button"
                className="btn-compact"
                onClick={() => {
                  setRunning(false);
                  setTimerSec(60);
                }}
              >
                60s
              </button>
              <button
                type="button"
                className="btn-compact"
                onClick={() => {
                  setRunning(false);
                  setTimerSec(30);
                }}
              >
                30s
              </button>
            </div>
          </div>
        </section>

        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          <strong style={{ fontSize: 'var(--text-base)' }}>
            Live Synced Scoreboard
          </strong>
          {players.map((p, idx) => {
            const score = physical?.scores[p.userId] ?? 0;
            return (
              <div
                key={p.userId}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  padding: '0.5rem 0.65rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                }}
              >
                <PlayerBadge
                  displayName={p.displayName}
                  avatar={p.avatar}
                  fallbackIndex={idx}
                  score={score}
                />
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  <button
                    type="button"
                    className="btn-compact"
                    disabled={!room.canAct}
                    onClick={() =>
                      onUpdatePhysicalScore({
                        active: true,
                        deltas: { [p.userId]: -1 },
                      })
                    }
                  >
                    −1
                  </button>
                  <button
                    type="button"
                    className="btn-primary btn-compact"
                    disabled={!room.canAct}
                    onClick={() =>
                      onUpdatePhysicalScore({
                        active: true,
                        deltas: { [p.userId]: 1 },
                      })
                    }
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    className="btn-teal btn-compact"
                    disabled={!room.canAct}
                    onClick={() =>
                      onUpdatePhysicalScore({
                        active: true,
                        deltas: { [p.userId]: 5 },
                      })
                    }
                  >
                    +5
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <label className="field">
            <span className="field-label">Written House Rules (synced to everyone)</span>
            <textarea
              className="textarea"
              value={rulesDraft}
              onChange={(e) => setRulesDraft(e.target.value)}
              placeholder="Write agreed house rules so there are zero disputes mid-game..."
            />
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn-primary"
              disabled={!room.canAct}
              onClick={() =>
                onUpdatePhysicalScore({
                  active: true,
                  houseRules: rulesDraft,
                })
              }
            >
              Save House Rules to Room
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
