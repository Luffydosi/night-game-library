# ★ Time Capsule

## Setup
- Social future-letter & prediction game for 2–5 players (`packages/games/src/time-capsule/rules.ts` + persistent D1 capsules in `/api/capsules`).
- Match starts in `phase = 'seal'` with `CAPSULE_PROMPTS`, `maxRounds` (default 2, up to 4).

## Turn Structure
1. **Seal (`phase = 'seal'`):** Every player seals one private note or prediction via `{ type: 'seal_message', message, unlockLabel? }`.
2. **Reveal (`phase = 'reveal'`):** Once all players seal, entries reveal (or lock inside persistent D1 `/api/capsules` until server timestamp `>= unlockAt`); `{ type: 'next_capsule' }` advances rounds.

## Legal & Illegal Moves
- Empty messages or multiple submissions from the same player in one sealing round are rejected.
- Persistent D1 capsules keep `content_json` server-redacted (even in exports!) until `now >= unlock_at`; pre-unlock deletion requires unanimous votes from all seated group members.

## Scoring
- Non-competitive in live mini-rounds (`nonCompetitive: true` in `buildScoreResult`). Unlocked D1 predictions judged true by the group award +2 points (`routes/capsules.ts`).

## End Condition
- Mini-round ends after `maxRounds` complete (`phase = 'finished'`, `done = true`).

## Tie-Breakers
- Non-competitive shared bonding activity (`nonCompetitive: true`).

## Player Counts & Adaptation
- 2–5 native; group predictions accept up to 5 player entries per capsule.

## Disconnects, Timeouts & Edge Cases
- `onTimeout` auto-seals pending empty entries cleanly so the round never deadlocks if someone disconnects mid-round.
- Reconnecting restores exact seal/reveal state within the 2-minute hold.
