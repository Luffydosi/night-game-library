# Antakshari — Official Rules

## Overview
- **Players:** 2–5 players.
- **Format:** Turn-based musical chain played alongside your voice or video call. Each player gets **2 turns** (`totalTurns = players.length * 2`).
- **Objective:** Sing a valid song starting with the current active letter and earn the most points across all turns.

## Setup
- Every player starts at `0` points.
- The starting letter is chosen at random from common playable Antakshari letters:
  `M, S, A, K, P, T, D, H, R, B, L, J, N, C`.

## Turn Flow
Each turn has two phases:

1. **Singing Phase (`singing`)**
   - The active player sings a song (Hindi, English, or any shared language) starting with the **Current Letter** on their call.
   - The app never displays full song lyrics; players may optionally click **Song Idea** for a classic song title suggestion matching the current letter.
   - When finished singing, the active player submits the song title (`submit_song`, minimum 2 characters) with an optional closing letter (`nextLetter`). If no `nextLetter` is specified, the server derives the next letter from the last alphabetic character of the submitted title, mapped to a playable Antakshari letter.
   - Alternatively, the active player may forfeit their turn (`skip_turn`), earning `0` points and keeping the current letter unchanged.
   - If the turn timer expires (`onTimeout`), the singing turn is skipped automatically.

2. **Judging Phase (`judging`)**
   - Other players in the room judge whether the song matched the starting letter and was genuinely sung (`vote_valid`).
   - **Accepted:** On the first acceptance vote (or if the judging timer expires via `onTimeout`), the active player earns **+2 points**, the **Current Letter** updates to the song's closing letter, and play advances to the next player.
   - **Challenged / Rejected:** If all non-active players vote to reject, the active player earns **0 points**, the fallback **Current Letter** is preserved, and play advances to the next player.

## End of Match & Scoring
- After `players.length * 2` turns are completed, the match transitions to `finished`.
- The player(s) with the highest total score win.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/antakshari/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Tie-Breakers
- Equal final scores or simultaneous finishes share tie placement and Night Points cleanly via `buildScoreResult`, unless official game tie-breakers (e.g. komi, net worth, countback) apply in `rules.ts`.
