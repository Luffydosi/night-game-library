# Name Place Animal Thing — Official Rules

## Overview
- **Players:** 2–5 players.
- **Rounds:** Minimum 3 rounds (`max(3, players.length)` rounds total).
- **Objective:** Fill in a valid **Name**, **Place**, **Animal**, and **Thing** starting with the round's drawn letter and outscore the table across all rounds.

## Letter Pool
Each round draws a distinct, previously unused letter from the 22-letter pool:
`A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, R, S, T, U, V, W`.

## Round Flow
1. **Answering Phase (`answering`):**
   - A target letter is drawn and announced to all players.
   - Each player privately enters four answers: **Name**, **Place**, **Animal**, and **Thing**.
   - Submissions remain secret while other players are still answering; players can only see who has locked in their submission.
   - Once all players submit (or the round timer expires via `onTimeout`, auto-filling missing submissions with blank entries), the round transitions to **Reveal**.
2. **Validation & Scoring (`reveal`):**
   - Each entry is trimmed (`trim()`). An entry is **valid** if it is non-empty and its first character matches the round's target letter (case-insensitive).
   - **Unique valid answer** (no other player gave the same normalized answer in that category): **+10 points**.
   - **Shared duplicate valid answer** (two or more players gave the same normalized answer in that category): **+5 points** each.
   - **Blank or wrong starting letter:** **0 points**.
3. **Advancing (`next_round`):**
   - After inspecting the reveal table, any player (or `onTimeout`) advances to the next round with a fresh unused letter.
   - After the final round's reveal, advancing finishes the match and declares the highest-scoring player(s) as winner(s).

## Setup
- Supports 2–5 players on the authoritative `word` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/name-place-animal-thing/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
