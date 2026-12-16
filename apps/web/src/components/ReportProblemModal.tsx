import { useState } from 'react';
import { SERVER_PROTOCOL_VERSION } from '@ngl/engines';
import { submitProblemReport } from '../net/api';
import type { RoomLogEntry } from '../net/roomClient';

export interface ReportProblemModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly game: string;
  readonly matchId: string | null;
  readonly seq: number;
  readonly recentLog: readonly RoomLogEntry[];
}

export function ReportProblemModal({
  open,
  onClose,
  game,
  matchId,
  seq,
  recentLog,
}: ReportProblemModalProps) {
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = note.trim();
    if (!trimmed) {
      setErrorMsg('Please describe what went wrong before sending.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    setResultMsg(null);
    try {
      const res = await submitProblemReport({
        game,
        matchId,
        note: trimmed,
        viewport: {
          width: typeof window !== 'undefined' ? window.innerWidth : 0,
          height: typeof window !== 'undefined' ? window.innerHeight : 0,
        },
        clientVersion: SERVER_PROTOCOL_VERSION,
        extraLog: {
          seq,
          device:
            typeof navigator !== 'undefined'
              ? {
                  platform: navigator.platform || navigator.userAgent.slice(0, 64),
                  touch: navigator.maxTouchPoints > 0,
                }
              : null,
          recentLog: recentLog.slice(-40),
        },
      });
      setResultMsg(`Saved report (${res.id}). Thank you!`);
      setNote('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Report a problem"
    >
      <div className="modal-panel">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <h2 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
            Report a problem
          </h2>
          <button
            type="button"
            className="btn-ghost"
            onClick={onClose}
            aria-label="Close report modal"
          >
            ✕
          </button>
        </div>

        <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
          Saves the match log, move sequence, and viewport metadata so bugs can be fixed cleanly.
        </p>

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
        >
          <label className="field">
            <span className="field-label">What happened?</span>
            <textarea
              className="textarea"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Board clipped in landscape or card button stayed disabled after turn"
              maxLength={1000}
            />
          </label>

          {errorMsg && <div className="banner banner-danger">{errorMsg}</div>}
          {resultMsg && <div className="banner badge-ok">{resultMsg}</div>}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" onClick={onClose}>
              Close
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Match Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
