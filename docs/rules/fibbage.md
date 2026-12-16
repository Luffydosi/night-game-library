# Fibbage

- **Slug**: `fibbage`
- **Players**: 2–5 (`native`)
- **Engine**: `secret` + `questionBank`

## Official Rules
1. Matches span **3 escalating rounds**: Round 1 (**500 pts**), Round 2 (**1,000 pts**), and Final Fibbage Round 3 (**1,500 pts**).
2. Each round draws an unseen blank-fill weird-fact prompt from `fibbage` (group `card_seen`). The real answer stays strictly hidden on the server until reveal.
3. **Write a Lie**: Every player secretly submits a plausible bluff to fill the blank. The server rejects any submission that matches the true answer (`Too close to the truth!`). Lies stay hidden from other players.
4. **Fool & Find**: The server shuffles all submitted lies together with the real Truth (with attribution hidden). Each player secretly picks an option — **you cannot vote for your own lie**.
5. **Reveal & Score**: Guessing the real Truth awards round points (`500` / `1,000` / `1,500`). Fooling any opponent into picking your lie awards you that same round point value **per fooled opponent**.
6. Highest score after Round 3 wins.
