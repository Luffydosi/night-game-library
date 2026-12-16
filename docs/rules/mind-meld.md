# Mind Meld

- **Slug**: `mind-meld`
- **Players**: 2–5 (`native`)
- **Engine**: `word`

## Official Rules
1. A match consists of **3 rounds**. Each round begins with a seed pair of words: **Prompt A** and **Prompt B**.
2. **Simultaneous Bridge (`submitting`)**: Every player secretly submits **1 word** meant to bridge **Prompt A** and **Prompt B**. Other players' words stay hidden until everyone submits (or the attempt timer expires).
3. **Convergence Check (Fuzzy Match)**:
   - Once all players have submitted, the server reveals all words and compares pairs using `isFuzzyGuessMatch`.
   - **MIND MELD!** If **any two (or more) players** converge on the same word, the round immediately enters **Reveal**: matching players earn **+3 points** each and the group earns **+1 group point** (awarded to every player).
   - **No Match:** Two of the revealed words become the new **Prompt A** and **Prompt B** for the next attempt (Attempts `2`–`4`).
4. **Attempt Limit**: Each round allows up to **4 attempts**. If no pair of players converges by Attempt 4, the round ends in **Reveal** with no meld points awarded.
5. **Next Round & Win Condition**: Advancing from **Reveal** (`next_round` or timeout) starts the next round until all **3 rounds** finish. Highest total score wins.
