import { useEffect, useState } from 'react';
import { PLAYER_BADGE_PALETTE, type AuthUserDto } from '@ngl/engines';
import {
  ApiError,
  loginAccount,
  registerWithInvite,
  resetPassphrase,
  setupInitialAccount,
} from '../net/api';
import {
  computeLockoutRemainingMs,
  formatCountdownMmSs,
  generatePassphrase,
} from '../utils/passphrase';
import { ShapeIcon } from '../components/PlayerBadge';

export type AuthMode = 'login' | 'register' | 'setup' | 'reset';

export interface AuthScreenProps {
  readonly initialized: boolean;
  readonly onAuthenticated: (user: AuthUserDto) => void;
}

export function AuthScreen({ initialized, onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>(initialized ? 'login' : 'setup');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [recoveryCodeInput, setRecoveryCodeInput] = useState('');
  const [avatar, setAvatar] = useState<string>(PLAYER_BADGE_PALETTE[0]!.token);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lockedUntilMs, setLockedUntilMs] = useState<number | null>(null);
  const [lockRemainingMs, setLockRemainingMs] = useState(0);

  const [pendingUser, setPendingUser] = useState<AuthUserDto | null>(null);
  const [printedRecoveryCode, setPrintedRecoveryCode] = useState<string | null>(
    null
  );
  const [copiedRecovery, setCopiedRecovery] = useState(false);

  useEffect(() => {
    setMode(initialized ? 'login' : 'setup');
  }, [initialized]);

  useEffect(() => {
    if (!lockedUntilMs) {
      setLockRemainingMs(0);
      return;
    }
    const tick = () => {
      const rem = computeLockoutRemainingMs(lockedUntilMs);
      setLockRemainingMs(rem);
      if (rem <= 0) setLockedUntilMs(null);
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [lockedUntilMs]);

  const handleGeneratePassphrase = () => {
    setPassphrase(generatePassphrase(4));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      if (mode === 'setup') {
        const res = await setupInitialAccount({
          username: username.trim().toLowerCase(),
          displayName: (displayName.trim() || username.trim()),
          passphrase,
          avatar,
        });
        if (res.recoveryCode) {
          setPendingUser(res.user ?? null);
          setPrintedRecoveryCode(res.recoveryCode);
        } else if (res.user) {
          onAuthenticated(res.user);
        }
      } else if (mode === 'register') {
        const res = await registerWithInvite({
          username: username.trim().toLowerCase(),
          displayName: (displayName.trim() || username.trim()),
          passphrase,
          inviteCode: inviteCode.trim(),
          avatar,
        });
        if (res.recoveryCode) {
          setPendingUser(res.user ?? null);
          setPrintedRecoveryCode(res.recoveryCode);
        } else if (res.user) {
          onAuthenticated(res.user);
        }
      } else if (mode === 'login') {
        const res = await loginAccount({
          username: username.trim().toLowerCase(),
          passphrase,
        });
        if (res.user) {
          onAuthenticated(res.user);
        }
      } else {
        const res = await resetPassphrase({
          username: username.trim().toLowerCase(),
          recoveryCode: recoveryCodeInput.trim(),
          newPassphrase: passphrase,
        });
        if (res.recoveryCode) {
          setPendingUser(res.user ?? null);
          setPrintedRecoveryCode(res.recoveryCode);
        } else if (res.user) {
          onAuthenticated(res.user);
        } else {
          setMode('login');
        }
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 429 || err.code === 'ACCOUNT_LOCKED') {
          const retryMs = err.retryAfterMs ?? 15 * 60 * 1000;
          setLockedUntilMs(Date.now() + retryMs);
          setErrorMsg(
            'Account temporarily locked after 5 failed attempts. Wait for the countdown to clear.'
          );
        } else if (err.code === 'ALREADY_INITIALIZED') {
          setMode('login');
          setErrorMsg('Group already created — please log in or use an invite code.');
        } else {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Request failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (printedRecoveryCode) {
    return (
      <div
        className="app-scroll-main"
        style={{ alignItems: 'center', justifyContent: 'center' }}
      >
        <div
          className="card printable-recovery"
          style={{
            width: 'min(100%, 480px)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.9rem',
          }}
        >
          <h1 style={{ margin: 0, fontSize: 'var(--text-xl)' }}>
            Save Your Recovery Code
          </h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
            {pendingUser ? (
              <>
                Account <strong>@{pendingUser.username}</strong> is ready.{' '}
              </>
            ) : (
              <>Your passphrase has been reset. </>
            )}
            Print or save this one-time recovery code somewhere safe—it resets your
            passphrase if you ever forget it.
          </p>
          <div
            style={{
              padding: '0.85rem',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-input)',
              border: '2px dashed var(--accent-primary)',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: 'var(--text-lg)',
              textAlign: 'center',
              letterSpacing: '0.06em',
              wordBreak: 'break-all',
            }}
            data-testid="recovery-code-display"
          >
            {printedRecoveryCode}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(printedRecoveryCode).catch(() => {});
                setCopiedRecovery(true);
              }}
            >
              {copiedRecovery ? '✓ Copied' : 'Copy Code'}
            </button>
            <button type="button" onClick={() => window.print()}>
              Print Recovery Card
            </button>
            {pendingUser ? (
              <button
                type="button"
                className="btn-primary"
                style={{ flex: 1 }}
                onClick={() => onAuthenticated(pendingUser)}
              >
                I Saved It — Enter Lobby
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                style={{ flex: 1 }}
                onClick={() => {
                  setPrintedRecoveryCode(null);
                  setMode('login');
                }}
              >
                I Saved It — Log In
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const isLocked = lockRemainingMs > 0;

  return (
    <div
      className="app-scroll-main"
      style={{ alignItems: 'center', justifyContent: 'center' }}
    >
      <div
        className="card"
        style={{
          width: 'min(100%, 460px)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.9rem',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <h1 style={{ margin: 0, fontSize: 'var(--text-xl)' }}>
            Night Game Library
          </h1>
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
            Private group room · Up to 5 friends · Username + passphrase
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
          {!initialized && (
            <button
              type="button"
              className={mode === 'setup' ? 'btn-primary btn-compact' : 'btn-compact'}
              onClick={() => {
                setMode('setup');
                setErrorMsg(null);
              }}
            >
              Create Group (#1)
            </button>
          )}
          <button
            type="button"
            className={mode === 'login' ? 'btn-primary btn-compact' : 'btn-compact'}
            onClick={() => {
              setMode('login');
              setErrorMsg(null);
            }}
          >
            Log In
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'btn-primary btn-compact' : 'btn-compact'}
            onClick={() => {
              setMode('register');
              setErrorMsg(null);
            }}
          >
            Join with Invite
          </button>
          <button
            type="button"
            className={mode === 'reset' ? 'btn-primary btn-compact' : 'btn-compact'}
            onClick={() => {
              setMode('reset');
              setErrorMsg(null);
            }}
          >
            Reset Passphrase
          </button>
        </div>

        {isLocked && (
          <div className="banner banner-danger" role="alert">
            <span>Account locked due to too many failed attempts.</span>
            <strong style={{ fontVariantNumeric: 'tabular-nums' }}>
              Retry in {formatCountdownMmSs(lockRemainingMs)}
            </strong>
          </div>
        )}

        {errorMsg && !isLocked && (
          <div className="banner banner-danger" role="alert">
            <span>{errorMsg}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}
        >
          <label className="field">
            <span className="field-label">Username</span>
            <input
              className="input"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. alex"
              pattern="[a-zA-Z0-9_-]{2,24}"
            />
          </label>

          {(mode === 'setup' || mode === 'register') && (
            <>
              <label className="field">
                <span className="field-label">Display Name</span>
                <input
                  className="input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="How friends see you"
                  maxLength={28}
                />
              </label>

              <div className="field">
                <span className="field-label">Player Badge (Color + Shape)</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {PLAYER_BADGE_PALETTE.map((b) => (
                    <button
                      key={b.token}
                      type="button"
                      className={avatar === b.token ? 'btn-primary btn-compact' : 'btn-compact'}
                      onClick={() => setAvatar(b.token)}
                      aria-label={`Select ${b.token}`}
                    >
                      <ShapeIcon shape={b.shape} color={b.color} size={16} />
                      <span>{b.shape}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {mode === 'register' && (
            <label className="field">
              <span className="field-label">One-Time Invite Code</span>
              <input
                className="input"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="Paste invite code from a friend"
              />
            </label>
          )}

          {mode === 'reset' && (
            <label className="field">
              <span className="field-label">Printed Recovery Code</span>
              <input
                className="input"
                required
                value={recoveryCodeInput}
                onChange={(e) => setRecoveryCodeInput(e.target.value)}
                placeholder="Paste your saved recovery code"
              />
            </label>
          )}

          <div className="field">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.4rem',
              }}
            >
              <span className="field-label">
                {mode === 'reset' ? 'New Passphrase' : 'Passphrase'}
              </span>
              {mode !== 'login' && (
                <button
                  type="button"
                  className="btn-compact"
                  onClick={handleGeneratePassphrase}
                >
                  Generate 4-Word Passphrase
                </button>
              )}
            </div>
            <input
              className="input"
              required
              type={mode === 'login' ? 'password' : 'text'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="e.g. amber-falcon-river-oak"
              minLength={6}
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={submitting || isLocked}
          >
            {submitting
              ? 'Working...'
              : mode === 'setup'
                ? 'Create Group & Account #1'
                : mode === 'register'
                  ? 'Join Group'
                  : mode === 'reset'
                    ? 'Reset Passphrase'
                    : 'Log In'}
          </button>
        </form>
      </div>
    </div>
  );
}
