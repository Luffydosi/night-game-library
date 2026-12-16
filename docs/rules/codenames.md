# Codenames — Official Rules

## Overview
- **Players:** 2–5 players.
  - **4–5 Players (`classic` — Team Mode):** Official two-team competitive Codenames (**Red** vs **Blue**).
  - **2–3 Players (`duet` — *Codenames: Duet* Co-op):** Official cooperative adaptation using a double-sided key card and **9 Timer tokens**.
- **Board:** A **5×5 grid** of **25 single-word codename cards** drawn from a 300+ word dictionary.

---

## Classic Mode (4–5 Players)

### Teams & Roles
- Players split into **Red** and **Blue** teams (`2v2` at 4 players; `3v2` at 5 players, with the starting team receiving the extra player).
- The first player on each team is that team's **Spymaster** (`redSpymaster`, `blueSpymaster`).
- All remaining players on each team are **Field Operatives**.

### Setup & Secret Key
- One team is chosen at random (`red` or `blue`) as the **starting team**.
- The server generates a secret 5×5 key card (`generateCodenamesKey`):
  - **9 agents** belonging to the starting team
  - **8 agents** belonging to the second team
  - **7 innocent bystanders** (`neutral`)
  - **1 Assassin** (`assassin`)
- **Hidden Information:** Only the two Spymasters can view the secret key card until the match finishes. Operatives and spectators see only the words and cards that have already been revealed.

### Turn Structure
1. **Spymaster Clue (`clue` phase):**
   - The active team's Spymaster submits a **one-word clue** (`word`) and a **number** (`count`: `0..9`, or `-1` for **Unlimited**).
   - **Clue Rules:**
     - Must be a single word with **no spaces**.
     - Cannot match, contain, or be contained within any **unrevealed** word currently on the 5×5 board (case-insensitive).
2. **Operative Guessing (`guess` phase):**
   - The active team's Operatives tap unrevealed cards (`guess_word`) or stop guessing (`end_guessing`).
   - **Guess Limit:**
     - For numeric clues `1..9`, Operatives may make up to **`count + 1`** guesses per turn (the `+1` bonus guess).
     - For `0` or `Unlimited` (`-1`), Operatives may make unlimited guesses on that turn.
     - Operatives must make **at least 1 guess** before choosing `end_guessing` (unless a turn timer expires).
   - **Card Outcomes:**
     - **Own Team's Agent:** Card is revealed for your team. If your team has revealed all of its agents, your team **wins immediately**! Otherwise, you may keep guessing up to your turn limit.
     - **Rival Team's Agent:** Card is revealed for the opponent (helping them!). If that was their last agent, the **rival team wins immediately**; otherwise your turn ends immediately.
     - **Innocent Bystander (`neutral`):** Card is revealed as neutral and your turn ends immediately.
     - **Assassin (`assassin`):** Card is revealed and the guessing team **loses immediately** — the rival team wins!

---

## Codenames: Duet Co-op Mode (2–3 Players)

### Side Assignment & Secret Keys
- **2 Players:** Player 0 holds **Side A**; Player 1 holds **Side B**.
- **3 Players:** Player 0 holds **Side A**; Players 1 and 2 share **Side B**.
- The server generates a secret double-sided 5×5 key card (`generateCodenamesDuetKey`):
  - **Side A** has **9 Green Agents**, **3 Assassins**, and **13 Bystanders**.
  - **Side B** has **9 Green Agents**, **3 Assassins**, and **13 Bystanders**.
  - Across both sides combined, there are **15 unique Green Agents** (3 shared, 6 A-only, 6 B-only) and **1 shared Assassin** (plus 2 side-specific Assassins per side).
- **Hidden Information:** Side A players see **only Side A's key** (`myKey = sideA`, `otherKey = null`). Side B players see **only Side B's key** (`myKey = sideB`, `otherKey = null`). Spectators see neither key until the match ends.

### Turn Structure & Timer Tokens
- Cooperative play uses **9 Timer tokens** (9 total turns).
- Teams alternate giving clues and guessing:
  - When **Side A** gives a clue (`give_clue`), **Side B** guesses (`guess_word` / `end_guessing`) against **Side A's key**.
  - When **Side B** gives a clue (alternating between Side B players in 3p), **Side A** guesses against **Side B's key**.
  - If one side already has all 9 of its own Green Agents revealed, the other side continues giving clues for its remaining Green Agents.
- **Guessing Rules:**
  - Operatives must make **at least 1 guess** before ending their guessing turn (`end_guessing`), and may keep guessing as long as they uncover Green Agents.
  - **Card Outcomes (evaluated against the clue-giver's key):**
    - **Green Agent (`green`):** Covered as a found Green Agent (`foundGreen + 1`). If all **15 Green Agents** are revealed, the team achieves a **Cooperative Victory**!
    - **Innocent Bystander (`neutral`):** A bystander marker tagged with the clue-giver's side (`A` or `B`) is placed on that card (it may still be Green on the other side's key!). The turn ends and **1 Timer token** is spent.
    - **Assassin (`assassin`):** Immediate **Cooperative Loss**!
- **Timer Limit:** Ending a turn (`end_guessing` or hitting a Bystander) spends **1 Timer token**. If all **9 Timer tokens** are spent before all 15 Green Agents are revealed, the match ends in a **Cooperative Loss**.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/codenames/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
