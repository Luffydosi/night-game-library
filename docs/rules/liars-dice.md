# Liar's Dice (`liars-dice`)

- **Players:** 2–5 (`native`)
- **Engine:** `turn` (with hidden dice per player)

## Setup
- Each player starts with 5 six-sided dice (`diceCount = 5`).
- At the start of each round, all active players' dice are rolled secretly on the server.
- **Hidden info:** Each player's `view` shows only their own dice; other players' dice are hidden (`null` / count only) until a challenge (`liar`) reveals all dice.

## Turn & Moves
- **Bid (`{ type: 'bid', quantity: number, face: 1..6 }`):**
  - Must be strictly higher than the current bid: either `quantity > current.quantity`, or `quantity === current.quantity && face > current.face`.
  - `1`s (aces) are wild unless `current.face === 1` (or standard wild-ones rule: `1`s count as any face).
- **Challenge (`{ type: 'liar' }`):**
  - Only legal when there is an active bid.
  - All dice are revealed. Count all dice matching `current.face` (plus `1`s if `current.face !== 1`).
  - If `actualCount >= current.quantity`, the challenger loses 1 die; otherwise the bidder loses 1 die.
  - A player with 0 dice is eliminated.
  - If >1 players remain, a new round begins with fresh secret rolls, starting with the loser of the challenge (or next active player if eliminated).

## End Condition & Scoring
- Last player with >=1 die remaining wins.
- Elimination order determines final rankings.
