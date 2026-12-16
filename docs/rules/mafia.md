# Mafia

- **Slug:** `mafia`
- **Engine:** `secret`
- **Players:** 5 (native)
- **Section:** 15

## Secret Roles (5 Players)
- **1 Mafia** (eliminates one Town member each Night)
- **1 Doctor** (protects one living player — including self — each Night)
- **1 Detective** (investigates one living player each Night; privately learns `Mafia` or `Innocent`)
- **2 Villagers** (deduce and vote during Day)

`view(state, player)` reveals ONLY `player`'s own secret role and, if `Detective`, their own private investigation dossier. Pending Night actions remain hidden from all other players. Eliminated players' roles are announced publicly on elimination.

## Night / Day Cycle
1. **Night Phase (`night`):** Living Mafia chooses a kill target, living Doctor chooses a save target, and living Detective chooses an investigation target simultaneously.
   - Detective privately receives `'mafia'` or `'innocent'` for their chosen target.
   - If `killTarget !== saveTarget`, `killTarget` is eliminated; otherwise the Doctor saves them and nobody dies.
2. **Day Vote (`day_vote`):** Living players discuss in chat or call, then vote to eliminate a suspect or choose `Skip`. Strict single plurality eliminates the highest-voted suspect (ties or `Skip` plurality eliminate nobody).
3. **Win Conditions (checked after Night resolution and Day elimination):**
   - **Town Wins** immediately when the Mafia is eliminated (`livingMafia === 0`).
   - **Mafia Wins** immediately when Mafia equals or outnumbers living Town (`livingMafia >= livingTown`).

## Setup
- Supports 5–5 players on the authoritative `secret` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/mafia/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
