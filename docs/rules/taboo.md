# Taboo

- **Slug**: `taboo`
- **Players**: 3–5 (`native`)
- **Engine**: `word`

## Official Rules
1. **Modes**:
   - **4–5 Players (Team Mode)**: Players split into **Team A** and **Team B**, alternating turns. The active **Clue-Giver** gives clues to their teammates while the opposing team watches the card and controls the **Buzzer**.
   - **3 Players (Rotating Clue-Giver)**: Players rotate as **Clue-Giver** while the other two players race to guess.
2. **Hidden Information**:
   - During the **Cluing** phase, guessers cannot see the card's **Target Word** or its **5 Forbidden Words** (`currentCard: null`).
   - In 4–5p Team Mode, the Clue-Giver and opposing team monitors see the active card; remaining deck cards remain hidden.
3. **Turn Actions (`cluing`)**:
   - **Submit Written Clue (`submit_clue`)**: The Clue-Giver sends a written clue. The server checks `detectTabooViolation` against the target word and all 5 forbidden words (including plurals/embedded roots). Any violation automatically triggers a **-1 point Taboo Buzz** penalty and reveals the card.
   - **Voice Callout / Guess (`guess` / `voice_solved`)**: Eligible guessers submit typed guesses evaluated via `isFuzzyGuessMatch`, or the Clue-Giver taps **Guessed by [Player]** when a teammate calls it aloud on voice/video call. A correct guess awards **+1 point** to the guesser and **+1 point** to the Clue-Giver (and **+1 team point** in 4–5p Team Mode) and moves to **Reveal**.
   - **Buzzer (`buzz_taboo`)**: In 4–5p Team Mode, any opposing team monitor may buzz if the Clue-Giver utters a forbidden word on call, applying a **-1 point** penalty and moving to **Reveal**.
   - **Skip Card (`skip_card`)**: The Clue-Giver may skip the card for a **-1 point** penalty and advance to **Reveal**.
4. **Match Length & Winning**:
   - Matches run up to `players.length * 2` turns or until a team (4–5p) or player (3p) reaches **10 points**.
   - Highest score (or winning team in 4–5p) wins.
