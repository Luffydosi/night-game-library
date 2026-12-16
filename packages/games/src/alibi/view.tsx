import React from 'react';
import type { GameViewProps } from '../viewTypes';
import { ActionButton, PromptStage } from '../shared/PromptStage';
import { playerLabel, ScorePodium } from '../shared/ScorePodium';
import type { AlibiMove, AlibiViewState } from './rules';

export function AlibiView({
  userId,
  view,
  canAct,
  movePending,
  lobby,
  onSendMove,
}: GameViewProps): React.ReactElement {
  const v = view as AlibiViewState;
  const isTeller = v.tellerId === userId;
  const isPlayer = v.players.includes(userId);
  const tellerName = playerLabel(lobby, v.tellerId);
  const listeners = v.players.filter((p) => p !== v.tellerId);

  const badges: Record<string, string> = {};
  for (const p of v.players) {
    if (p === v.tellerId) {
      badges[p] = 'Teller';
    } else if (v.phase === 'voting') {
      badges[p] = v.guessedPlayers.includes(p) ? 'Locked' : '...';
    } else if ((v.phase === 'reveal' || v.done) && v.roundDeltas) {
      const delta = v.roundDeltas[p] ?? 0;
      if (delta > 0) badges[p] = `+${delta}`;
    }
  }
  if ((v.phase === 'reveal' || v.done) && v.roundDeltas && (v.roundDeltas[v.tellerId] ?? 0) > 0) {
    badges[v.tellerId] = `Teller +${v.roundDeltas[v.tellerId]}`;
  }

  let subText = '';
  if (v.phase === 'telling') {
    subText = `20s to think, then ${v.storySeconds}s to tell your alibi. Slip the secret detail in naturally!`;
  } else if (v.phase === 'voting') {
    subText = isTeller
      ? `Listeners are hunting your planted detail (${v.guessedPlayers.length}/${listeners.length} locked).`
      : 'Pick the strange detail the Teller slipped into their story.';
  } else if (v.phase === 'confirm') {
    subText = isTeller
      ? 'Confirm honestly: did you actually say the secret detail out loud?'
      : `Waiting for ${tellerName} to confirm if they said the secret detail…`;
  } else {
    subText = v.effectiveSaidIt
      ? 'Alibi confirmed: the secret detail WAS spoken!'
      : 'No points awarded — the secret detail was never said.';
  }

  const rejectCount = v.overruleVotes
    ? listeners.filter((p) => v.overruleVotes![p] === false).length
    : 0;
  const majorityNeeded = Math.floor(listeners.length / 2) + 1;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.55rem',
        overflowY: 'auto',
        overflowX: 'hidden',
        padding: '0.15rem',
      }}
    >
      <div style={{ flexShrink: 0 }}>
        <ScorePodium
          players={v.players}
          scores={v.scores}
          lobby={lobby}
          activePlayerId={v.done ? null : v.tellerId}
          highlightMap={badges}
          winnerId={v.winnerIds?.[0] ?? null}
        />
      </div>

      <PromptStage
        title="Alibi"
        badge={`Teller: ${tellerName}`}
        level={v.level}
        roundText={`Alibi ${v.round}/${v.totalRounds}`}
        promptText={v.topic ?? ''}
        subText={subText}
        hiddenSecret={v.phase === 'telling' && !isTeller}
        hiddenLabel={`${tellerName} is crafting an alibi… Listen closely and ask one question!`}
        accentColor="#f59e0b"
      >
        {v.secretDetail && (isTeller || v.phase !== 'voting') && (
          <div
            data-testid="alibi-secret-banner"
            style={{
              padding: '0.6rem 0.85rem',
              borderRadius: '12px',
              background: 'rgba(245, 158, 11, 0.14)',
              border: '1.5px solid rgba(251, 191, 36, 0.65)',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontSize: '0.7rem',
                fontWeight: 800,
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                color: '#fbbf24',
                marginBottom: '0.2rem',
              }}
            >
              Secret Detail
            </div>
            <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#fef3c7', wordBreak: 'break-word' }}>
              “{v.secretDetail}”
            </div>
          </div>
        )}

        {v.phase === 'telling' && !v.done && (
          isTeller ? (
            <ActionButton
              testId="alibi-story-told"
              label="Story Told — Start Voting"
              variant="primary"
              disabled={!canAct || movePending}
              onClick={() => onSendMove({ type: 'finish_story' } satisfies AlibiMove)}
            />
          ) : (
            <div
              style={{
                textAlign: 'center',
                fontSize: '0.84rem',
                color: '#cbd5e1',
                padding: '0.35rem 0.5rem',
              }}
            >
              Topic &amp; choices stay hidden until {tellerName} finishes their story.
            </div>
          )
        )}

        {v.phase === 'voting' && v.choices && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {v.choices.map((choice, idx) => {
              const isSelected = v.ownGuess === idx;
              const isSecret = isTeller && v.secretDetailIndex === idx;
              const disabled = isTeller || !isPlayer || !canAct || movePending || v.ownGuess !== null;
              return (
                <button
                  key={idx}
                  type="button"
                  data-choice={idx}
                  data-testid={`alibi-choice-${idx}`}
                  disabled={disabled}
                  onClick={() => onSendMove({ type: 'guess_detail', choiceIndex: idx } satisfies AlibiMove)}
                  style={{
                    minHeight: '44px',
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    borderRadius: '12px',
                    border: isSelected
                      ? '2px solid #38bdf8'
                      : isSecret
                        ? '1.5px solid #fbbf24'
                        : '1px solid rgba(148, 163, 184, 0.35)',
                    background: isSelected
                      ? 'rgba(14, 165, 233, 0.22)'
                      : isSecret
                        ? 'rgba(245, 158, 11, 0.14)'
                        : 'rgba(15, 23, 42, 0.78)',
                    color: '#f8fafc',
                    fontWeight: 600,
                    fontSize: '0.88rem',
                    textAlign: 'left',
                    justifyContent: 'flex-start',
                    cursor: disabled ? 'not-allowed' : 'pointer',
                    opacity: disabled && !isSelected && !isSecret ? 0.72 : 1,
                    wordBreak: 'break-word',
                  }}
                >
                  <span style={{ color: '#94a3b8', fontWeight: 800, marginRight: '0.35rem' }}>
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  <span>{choice}</span>
                </button>
              );
            })}
          </div>
        )}

        {v.phase === 'confirm' && !v.done && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {v.guesses && v.choices && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                {listeners.map((p) => {
                  const g = v.guesses![p];
                  const hit = g === v.secretDetailIndex;
                  return (
                    <div
                      key={p}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        padding: '0.4rem 0.65rem',
                        borderRadius: '10px',
                        background: 'rgba(15, 23, 42, 0.7)',
                        border: hit ? '1px solid #34d399' : '1px solid rgba(148, 163, 184, 0.25)',
                        fontSize: '0.82rem',
                      }}
                    >
                      <span style={{ fontWeight: 700 }}>{playerLabel(lobby, p)}</span>
                      <span style={{ color: hit ? '#6ee7b7' : '#cbd5e1', textAlign: 'right' }}>
                        {g !== undefined && v.choices![g] ? `Picked ${String.fromCharCode(65 + g)}` : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {isTeller && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                <button
                  type="button"
                  data-confirm="yes"
                  data-testid="alibi-confirm-yes"
                  disabled={!canAct || movePending}
                  onClick={() => onSendMove({ type: 'confirm_said', saidIt: true } satisfies AlibiMove)}
                  style={{
                    minHeight: '44px',
                    flex: '1 1 130px',
                    borderRadius: '12px',
                    border: '1.5px solid #34d399',
                    background: '#10b981',
                    color: '#062e24',
                    fontWeight: 800,
                    cursor: !canAct || movePending ? 'not-allowed' : 'pointer',
                  }}
                >
                  Yes, I Said It
                </button>
                <button
                  type="button"
                  data-confirm="no"
                  data-testid="alibi-confirm-no"
                  disabled={!canAct || movePending}
                  onClick={() => onSendMove({ type: 'confirm_said', saidIt: false } satisfies AlibiMove)}
                  style={{
                    minHeight: '44px',
                    flex: '1 1 130px',
                    borderRadius: '12px',
                    border: '1.5px solid #fb7185',
                    background: 'rgba(225, 29, 72, 0.9)',
                    color: '#ffffff',
                    fontWeight: 800,
                    cursor: !canAct || movePending ? 'not-allowed' : 'pointer',
                  }}
                >
                  No, I Missed It
                </button>
              </div>
            )}
          </div>
        )}

        {(v.phase === 'reveal' || v.done) && v.choices && v.guesses && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {listeners.map((p) => {
              const g = v.guesses![p];
              const hit = g === v.secretDetailIndex;
              const delta = v.roundDeltas?.[p] ?? 0;
              return (
                <div
                  key={p}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    padding: '0.45rem 0.65rem',
                    borderRadius: '10px',
                    background: 'rgba(15, 23, 42, 0.78)',
                    border:
                      v.effectiveSaidIt && hit
                        ? '1.5px solid #34d399'
                        : '1px solid rgba(148, 163, 184, 0.25)',
                    fontSize: '0.82rem',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 700 }}>{playerLabel(lobby, p)}</div>
                    <div style={{ color: '#cbd5e1', fontSize: '0.78rem', wordBreak: 'break-word' }}>
                      {g !== undefined && v.choices![g] ? v.choices![g] : 'No guess'}
                    </div>
                  </div>
                  <span
                    style={{
                      fontWeight: 800,
                      color: delta > 0 ? '#6ee7b7' : hit ? '#fbbf24' : '#94a3b8',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {delta > 0 ? `+${delta} pts` : hit ? 'Caught (0)' : 'Missed'}
                  </span>
                </div>
              );
            })}

            {v.phase === 'reveal' && !v.done && (
              <>
                {!isTeller && isPlayer && v.ownOverruleVote === null && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <button
                      type="button"
                      data-overrule="reject"
                      data-testid="alibi-overrule-reject"
                      disabled={!canAct || movePending}
                      onClick={() =>
                        onSendMove({ type: 'overrule', acceptTellerSaid: false } satisfies AlibiMove)
                      }
                      style={{
                        minHeight: '44px',
                        flex: '1 1 140px',
                        borderRadius: '12px',
                        border: '1.5px solid #fb7185',
                        background: 'rgba(225, 29, 72, 0.2)',
                        color: '#fecdd3',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: !canAct || movePending ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {v.tellerSaidIt ? 'Overrule: Never Said It' : 'Overrule: They Said It'}
                    </button>
                    <button
                      type="button"
                      data-overrule="accept"
                      data-testid="alibi-overrule-accept"
                      disabled={!canAct || movePending}
                      onClick={() =>
                        onSendMove({ type: 'overrule', acceptTellerSaid: true } satisfies AlibiMove)
                      }
                      style={{
                        minHeight: '44px',
                        flex: '1 1 120px',
                        borderRadius: '12px',
                        border: '1px solid rgba(148, 163, 184, 0.4)',
                        background: 'rgba(51, 65, 85, 0.85)',
                        color: '#f8fafc',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: !canAct || movePending ? 'not-allowed' : 'pointer',
                      }}
                    >
                      Accept Claim
                    </button>
                  </div>
                )}

                {v.overruleVotes && Object.keys(v.overruleVotes).length > 0 && (
                  <div style={{ textAlign: 'center', fontSize: '0.78rem', color: '#cbd5e1' }}>
                    Overrule votes: {rejectCount}/{majorityNeeded} needed to flip Teller’s claim
                    {v.effectiveSaidIt !== v.tellerSaidIt ? ' (Overruled!)' : ''}
                  </div>
                )}

                <ActionButton
                  testId="alibi-next"
                  label={v.round >= v.totalRounds ? 'Finish Match' : 'Next Alibi'}
                  variant="primary"
                  disabled={!canAct || movePending}
                  onClick={() => onSendMove({ type: 'next_round' } satisfies AlibiMove)}
                />
              </>
            )}
          </div>
        )}
      </PromptStage>
    </div>
  );
}
