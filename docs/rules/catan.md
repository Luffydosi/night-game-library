# Catan — Official Rules & Variants

- **Players:** 2–5 online (3–4 players standard 19-hex island; 2 players via *Catan for Two* rules; 5 players via *Catan 5–6 Player Extension*).
- **Goal:** First player to reach **10 Victory Points (VP)** on their own turn wins immediately.

## Components & Board
- **Resources (5):** Brick (Hills), Lumber (Forest), Wool (Pasture), Grain (Fields), Ore (Mountains).
- **Standard Board (2–4 Players):**
  - 19 terrain hexes: 4 Forest, 4 Pasture, 4 Fields, 3 Hills, 3 Mountains, 1 Desert (starts with the Robber).
  - 18 number tokens (`2×1, 3×2, 4×2, 5×2, 6×2, 8×2, 9×2, 10×2, 11×2, 12×1`); `6` and `8` are never placed adjacent when avoidable.
  - 9 Harbors along the coast: 4 generic `3:1` and 5 specific `2:1` (one for each resource).
  - Bank supply: 19 of each resource; 25 Development Cards (14 Knight, 5 Victory Point, 2 Road Building, 2 Year of Plenty, 2 Monopoly).
- **5-Player Extension Board:**
  - 30 terrain hexes (6 Forest, 6 Pasture, 6 Fields, 5 Hills, 5 Mountains, 2 Desert) in a 3–4–5–6–5–4–3 layout.
  - 28 number tokens (`2×2, 3×3, 4×3, 5×3, 6×3, 8×3, 9×3, 10×3, 11×3, 12×2`).
  - 11 Harbors along the coast: 5 generic `3:1` and 6 specific `2:1` (1 Brick, 1 Lumber, 1 Grain, 1 Ore, 2 Wool).
  - Bank supply: 24 of each resource; 34 Development Cards (20 Knight, 5 Victory Point, 3 Road Building, 3 Year of Plenty, 3 Monopoly).
- **Per-Player Pieces:** 15 Roads, 5 Settlements, 4 Cities.

## Setup (Snake Draft)
1. Players take turns in snake order (`P1 → … → Pn → Pn → … → P1`) placing **1 Settlement + 1 adjacent Road** per step (2 Settlements and 2 Roads each).
2. **Distance Rule:** Every Settlement must be placed on an unoccupied intersection whose adjacent intersections are all unoccupied.
3. **Starting Resources:** Immediately upon placing your **2nd** Settlement, collect 1 resource card from the bank for each adjacent resource-producing hex.
4. **2-Player Neutral Settlements (*Catan for Two*):** After human setup completes, 2 neutral Settlements (with 1 adjacent Road each) are placed on legal remaining intersections to contest board space, and each player begins with **5 Trade Tokens**.

## Turn Sequence
1. **Roll Phase:**
   - Optionally play 1 Development Card before rolling.
   - Roll `2d6` (in **2-player *Catan for Two***, the active player rolls **twice** per turn, re-rolling if the second roll equals the first, and resolves each roll in order).
   - **Production (roll ≠ 7):** Every hex matching the roll (unless blocked by the Robber) yields 1 resource per adjacent Settlement and 2 per adjacent City. If the bank lacks enough of a resource to pay all eligible players, nobody receives that resource (unless only one player is owed it, who takes whatever remains).
   - **Rolled 7 (Robber):**
     - Any player with **more than 7** resource cards discards `floor(hand / 2)` cards back to the bank.
     - Active player moves the Robber to a different hex and steals 1 random resource card from any opponent with a Settlement or City on that hex (if any have cards).
2. **Main Phase (Trade & Build):**
   - **Building Costs:**
     - **Road:** 1 Brick + 1 Lumber (must connect to your road/settlement/city without passing through an opponent's building).
     - **Settlement:** 1 Brick + 1 Lumber + 1 Wool + 1 Grain (must connect to your road and obey the Distance Rule; in 2-player mode, building adjacent to coast or desert grants +2 Trade Tokens).
     - **City (upgrade Settlement):** 2 Grain + 3 Ore.
     - **Development Card:** 1 Wool + 1 Grain + 1 Ore (cannot be played on the same turn bought, except Victory Point cards count toward winning immediately).
   - **Development Cards (max 1 non-VP card played per turn):**
     - **Knight:** Move the Robber and steal 1 random card; counts toward Largest Army.
     - **Road Building:** Place up to 2 Roads for free.
     - **Year of Plenty:** Take any 2 resource cards from the bank.
     - **Monopoly:** Name 1 resource; every other player gives you all cards of that resource in their hand.
     - **Victory Point:** Worth `+1 VP`; kept hidden from opponents until a player wins.
   - **Maritime & Harbor Trade:** Trade `4:1` with the bank anytime, `3:1` if you occupy a `3:1` harbor, or `2:1` of a resource if you occupy its matching `2:1` harbor.
   - **Domestic Trade:** Active player may propose a resource swap with other players; any matching player may accept or decline.
   - **2-Player Trade Tokens:** Spend **1 Token** to send the Robber back to a Desert hex, or spend **2 Tokens** to swap any 1 resource `1:1` with the bank.
3. **Special Building Phase (5-Player Extension only):**
   - After the active player ends their Main Phase, the other 4 players take turns in clockwise order.
   - Each player may **Build** (Road, Settlement, City) or **Buy a Development Card** using resources already in hand (no trading or playing Dev Cards), or pass.
   - Victory is only claimed on a player's own turn (if a player reaches 10+ VP during SBP, they win as soon as their next turn begins).

## Scoring & Special Bonuses
- **Settlement:** 1 VP each
- **City:** 2 VP each
- **Victory Point Card:** 1 VP each (hidden until win)
- **Longest Road (`+2 VP`):** First player with a continuous road of length **≥ 5** (not passing through an opponent's building). Stolen only by strictly exceeding the holder's length; if broken by an opponent's Settlement, re-evaluated among all players with ≥ 5 (ties stay with previous holder if tied, otherwise unclaimed).
- **Largest Army (`+2 VP`):** First player with **≥ 3** played Knights; stolen only by strictly exceeding the holder's count.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
