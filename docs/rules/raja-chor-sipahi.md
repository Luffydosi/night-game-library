# Raja, Chor, Sipahi

- **Slug:** `raja-chor-sipahi`
- **Engine:** `secret`
- **Players:** 3–5 (native role sets)
- **Section:** 7, 14

## Role Sets & Point Values
- **3 players:** `Raja` (1000), `Sipahi` (500), `Chor` (0). All other players' chits remain hidden while the **Sipahi** guesses who holds the **Chor** chit.
- **4 players:** `Raja` (1000), `Mantri` (800), `Sipahi` (500), `Chor` (0). **Raja** and **Mantri** reveal themselves; **Mantri** picks who is the **Chor** from the remaining two players.
- **5 players:** `Raja` (1000), `Mantri` (800), `Rani` (500), `Sipahi` (500), `Chor` (0). **Raja** and **Mantri** reveal themselves; **Mantri** picks who is the **Chor** from the remaining three players.

## Round Flow
1. Server shuffles and deals secret role chits to all players (`view()` exposes only each player's own chit, plus public `Raja` & `Mantri` announcements in 4–5 player mode).
2. In `hunt` phase, the **Guesser** (`Mantri` in 4–5p, `Sipahi` in 3p) selects the suspect believed to be the **Chor**.
3. On reveal (`reveal` phase), all chits flip open:
   - **Correct guess:** Everyone keeps their role points; the **Chor** scores `0`.
   - **Wrong guess:** The **Guesser** forfeits their role points (`800` or `500`) to the **Chor** and scores `0` for the round; everyone else keeps their role points.
4. Play 6 rounds (configurable via `targetRounds`). Highest cumulative points wins.
