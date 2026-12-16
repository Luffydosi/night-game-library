# ★ Alibi

## Setup
- Supported players: 2–5 native players.
- Each round selects a storyteller and draws a scenario topic with six candidate absurd/suspicious details (`ALIBI_SCENARIOS`), designating one secret target detail (`secretIndex`) shown only to the storyteller (`packages/games/src/alibi/rules.ts`).
- Phases progress through `telling` -> `voting` -> `confirm` -> `reveal` -> `finished`.

## Turn Structure
1. **Telling:** Only the storyteller sees the true secret detail and tells a spoken/chat alibi attempting to weave it in naturally, then taps `finish_story`.
2. **Voting:** Suspects / listeners each call `{ type: 'guess_detail', choiceIndex }` (0–5) without seeing one another's votes until all have voted.
3. **Confirm:** The storyteller confirms honestly whether they worked the detail in (`{ type: 'confirm_said', saidIt: boolean }`). Other players may cast `{ type: 'overrule', acceptTellerSaid: boolean }` if needed.
4. **Reveal / Next:** Scores update and any seated player triggers `{ type: 'next_round' }` until all rounds complete.

## Legal & Illegal Moves
- Moving outside the active phase, submitting multiple votes in one round, guessing out-of-range indices (`< 0` or `>= 6`), or the storyteller voting in `voting` are rejected.
- `overrule` applies only during dispute/confirm resolution.

## Scoring
- Players who spot the storyteller's secret detail score points; if the storyteller successfully slips the detail past listeners (confirmed honestly), the storyteller earns bluff points (`buildScoreResult(players, scores)`).

## End Condition
- Ends after `totalRounds` completes (`done = true`, `phase = 'finished'`).

## Tie-Breakers
- Tied top scores share 1st place Night Points (`buildScoreResult`).

## Player Counts & Adaptation
- 2–5 native; turns rotate storyteller evenly across seated players.

## Disconnects, Timeouts & Edge Cases
- `onTimeout` auto-advances stalled phases (`finish_story` in `telling`, deterministic vote fallback in `voting`, confirm completion) so disconnected players cannot stall a round.
- Reconnecting restores exact `secretIndex` only for the storyteller (`getPlayerView` masks `secretIndex` from all other clients) within the 2-minute room grace hold. `match_abort` ends cleanly if abandoned.
