# Ludo (`ludo`)

- **Players:** 2–4 (`native`, `winner-stays` for 5)
- **Engine:** `turn`
- **Board:** Classic 52-square outer track + 4 color home columns (5 squares each + center home finish = 6 steps).

## Setup
- Each player has 4 tokens starting in their Yard (`pos = -1`).
- Starting track indices (0–51): P0=0, P1=13, P2=26, P3=39.
- Safe squares on the outer track (no captures): `[0, 8, 13, 21, 26, 34, 39, 47]`.

## Turn & Moves
1. Active player rolls a 6-sided die (`{ type: 'roll' }`).
2. If no token has a legal move, turn passes (unless rolled 6 with no legal moves, still passes).
3. If legal moves exist, player chooses `{ type: 'move', tokenIndex: 0..3 }`:
   - A token in the Yard (`-1`) can only enter onto the player's start square on a roll of `6`.
   - A token on the outer track advances `roll` steps. After completing 50 steps from its start square, it enters its private 5-square home column (`51..55`) and finishes at `56` (Home) with an exact roll.
   - **Capture:** Landing on an opponent's single token on a non-safe outer track square sends that opponent token back to its Yard (`-1`) and grants a bonus roll.
   - **Rolling a 6** or **reaching Home (`56`)** grants a bonus roll (3 consecutive 6s forfeits the 3rd move and passes turn).

## End Condition & Scoring
- First player to get all 4 tokens to Home (`56`) wins.
- Tie-break / ranking: tokens in Home, then total progress.
