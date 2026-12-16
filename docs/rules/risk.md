# Risk

- **Players:** 2–5
- **Engine:** `turn`
- **Objective:** Be the first commander to conquer and control all **42 territories** on the world map.

## Map: 6 Continents & 42 Territories

| Continent | Bonus | Territories (count) |
| --- | --- | --- |
| **North America** | +5 | Alaska, Northwest Territory, Greenland, Alberta, Ontario, Quebec, Western United States, Eastern United States, Central America (9) |
| **South America** | +2 | Venezuela, Peru, Brazil, Argentina (4) |
| **Europe** | +5 | Iceland, Great Britain, Scandinavia, Northern Europe, Western Europe, Southern Europe, Ukraine (7) |
| **Africa** | +3 | North Africa, Egypt, East Africa, Congo, South Africa, Madagascar (6) |
| **Asia** | +7 | Ural, Siberia, Yakutsk, Kamchatka, Irkutsk, Mongolia, Japan, Afghanistan, China, Middle East, India, Siam (12) |
| **Australia** | +2 | Indonesia, New Guinea, Western Australia, Eastern Australia (4) |

### Canonical Adjacency
Every border (land or sea bridge) is bidirectional:

- **North America:**
  - **Alaska:** Northwest Territory, Alberta, **Kamchatka** (wrap-around sea route)
  - **Northwest Territory:** Alaska, Alberta, Ontario, Greenland
  - **Greenland:** Northwest Territory, Ontario, Quebec, **Iceland**
  - **Alberta:** Alaska, Northwest Territory, Ontario, Western United States
  - **Ontario:** Northwest Territory, Greenland, Alberta, Quebec, Western United States, Eastern United States
  - **Quebec:** Greenland, Ontario, Eastern United States
  - **Western United States:** Alberta, Ontario, Eastern United States, Central America
  - **Eastern United States:** Ontario, Quebec, Western United States, Central America
  - **Central America:** Western United States, Eastern United States, **Venezuela**
- **South America:**
  - **Venezuela:** Central America, Peru, Brazil
  - **Peru:** Venezuela, Brazil, Argentina
  - **Brazil:** Venezuela, Peru, Argentina, **North Africa**
  - **Argentina:** Peru, Brazil
- **Europe:**
  - **Iceland:** Greenland, Great Britain, Scandinavia
  - **Great Britain:** Iceland, Scandinavia, Northern Europe, Western Europe
  - **Scandinavia:** Iceland, Great Britain, Northern Europe, Ukraine
  - **Northern Europe:** Great Britain, Scandinavia, Ukraine, Southern Europe, Western Europe
  - **Western Europe:** Great Britain, Northern Europe, Southern Europe, **North Africa**
  - **Southern Europe:** Western Europe, Northern Europe, Ukraine, **North Africa**, **Egypt**, **Middle East**
  - **Ukraine:** Scandinavia, Northern Europe, Southern Europe, **Ural**, **Afghanistan**, **Middle East**
- **Africa:**
  - **North Africa:** Brazil, Western Europe, Southern Europe, Egypt, East Africa, Congo
  - **Egypt:** Southern Europe, North Africa, East Africa, **Middle East**
  - **East Africa:** Egypt, North Africa, Congo, South Africa, Madagascar, **Middle East**
  - **Congo:** North Africa, East Africa, South Africa
  - **South Africa:** Congo, East Africa, Madagascar
  - **Madagascar:** East Africa, South Africa
- **Asia:**
  - **Ural:** Ukraine, Siberia, China, Afghanistan
  - **Siberia:** Ural, Yakutsk, Irkutsk, Mongolia, China
  - **Yakutsk:** Siberia, Kamchatka, Irkutsk
  - **Kamchatka:** Alaska, Yakutsk, Irkutsk, Mongolia, Japan
  - **Irkutsk:** Siberia, Yakutsk, Kamchatka, Mongolia
  - **Mongolia:** Siberia, Irkutsk, Kamchatka, Japan, China
  - **Japan:** Kamchatka, Mongolia
  - **Afghanistan:** Ukraine, Ural, China, India, Middle East
  - **China:** Afghanistan, Ural, Siberia, Mongolia, Siam, India
  - **Middle East:** Ukraine, Southern Europe, Egypt, East Africa, Afghanistan, India
  - **India:** Middle East, Afghanistan, China, Siam
  - **Siam:** India, China, **Indonesia**
- **Australia:**
  - **Indonesia:** Siam, New Guinea, Western Australia
  - **New Guinea:** Indonesia, Western Australia, Eastern Australia
  - **Western Australia:** Indonesia, New Guinea, Eastern Australia
  - **Eastern Australia:** New Guinea, Western Australia

## Risk Territory Cards (44 Cards)
- **42 Territory Cards**, each depicting one territory and one unit symbol (**14 Infantry**, **14 Cavalry**, **14 Artillery**).
- **2 Wild Cards** (counting as any unit symbol).
- **Valid 3-Card Sets:**
  1. 3 cards of the same symbol (3 Infantry, 3 Cavalry, or 3 Artillery),
  2. 1 of each symbol (1 Infantry + 1 Cavalry + 1 Artillery), or
  3. Any 2 cards + 1 Wild (or 1 card + 2 Wilds).
- **Escalating Trade-In Armies:**
  - 1st set: **4** armies
  - 2nd set: **6** armies
  - 3rd set: **8** armies
  - 4th set: **10** armies
  - 5th set: **12** armies
  - 6th set: **15** armies
  - 7th+ set: **20, 25, 30, ...** (`15 + (setNumber - 6) * 5`)
- **Territory Match Bonus:** If at least one traded card depicts a territory currently controlled by the trading player, **+2 bonus armies** are placed immediately onto one such matching controlled territory.
- **Mandatory Trade-In:** A player holding **5 or more** Risk cards must trade in a valid set before placing armies or continuing attacks.

## Setup
- Initial army pools by player count:
  - **2 players:** 40 armies each, plus a **Neutral** 3rd force (14 territories, 40 armies). Neutral never takes turns, reinforces, attacks, fortifies, or draws cards, and defends with up to 2 dice.
  - **3 players:** 35 armies each (14 territories each).
  - **4 players:** 30 armies each (two players start with 11 territories, two with 10).
  - **5 players:** 25 armies each (two players start with 9 territories, three with 8).
- The 42 territories are shuffled and dealt evenly across the active forces; each territory receives 1 army first, and remaining initial armies are distributed across each force's territories.

## Turn Structure
Each turn proceeds through three phases:

1. **Reinforce**
   - Receive `max(3, floor(ownedTerritories / 3))` armies, plus the bonus for every continent completely controlled.
   - Trade in Risk card sets (mandatory if holding 5+ cards; optional at 3–4 cards).
   - Place all reinforcement armies onto owned territories. Once `reinforcementsLeft` reaches `0`, the turn advances to **Attack**.

2. **Attack**
   - Select any owned territory with at least **2 armies** and an adjacent enemy territory.
   - Choose **1, 2, or 3 attacker dice** (at most `armies - 1`). The defender rolls **min(2, defenderArmies)** dice.
   - Sort attacker dice descending and defender dice descending, then compare highest-to-highest (up to `min(attackerDice, defenderDice)` pairs). On each pair, if `attackerDie > defenderDie`, the defender loses 1 army; **defender wins ties**, so if `attackerDie <= defenderDie`, the attacker loses 1 army.
   - **Capture:** If the defending territory reaches 0 armies, the attacker captures it and transfers at least `min(diceRolled, attackerArmiesRemaining - 1)` and at most `attackerArmiesRemaining - 1` armies into it.
   - **Elimination:** If a rival player loses their last territory, they are eliminated and all of their Risk cards are transferred immediately to the conqueror. If the conqueror now holds 5+ cards, they must immediately trade sets down to 4 or fewer and place the resulting armies before continuing.
   - Players may make any number of attacks or advance to **Fortify**.

3. **Fortify & Card Draw**
   - Once per turn, a player may move **1 or more** armies (leaving at least 1 behind) from one owned territory to another owned territory connected by a path of exclusively owned territories, or skip fortification to end the turn.
   - **Card Draw:** If the player conquered at least 1 territory during this turn, they draw **1 Risk card** from the deck (reshuffling the discard pile if empty).

## Victory
- The game ends **immediately** when one player controls all **42 territories**. That player wins.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/risk/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Scoring
- Final match scores are computed by `result(state)` via `buildScoreResult` and translated into session Night Points (+2 for 1st, +1 for 2nd, shared on ties; non-competitive rounds grant participation points).

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
