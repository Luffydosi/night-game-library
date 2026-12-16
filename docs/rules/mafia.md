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
