# Keep Talking and Nobody Explodes (`ktane`)

- **Slug**: `ktane`
- **Players**: 2–5 (`native`, cooperative)
- **Engine**: `secret`

## Overview & Roles

Keep Talking and Nobody Explodes is an asymmetric cooperative bomb-defusal game:

1. **The Defuser** (`players[0]`): Sees the live bomb casing, its edgework (serial number, battery count, lit indicators, parallel port), its current strikes (`0–3`), and **3 interactive modules**. The Defuser **cannot** see the Bomb Defusal Manual.
2. **The Experts** (`players[1..]`, 1–4 players): See the complete interactive **Bomb Defusal Manual**. Experts **cannot** see the live bomb, edgework, or modules, and cannot interact with the bomb directly. They communicate with the Defuser over voice call or text chat.
3. **Strict Information Asymmetry**: While the bomb is active (`!done`), the server never sends bomb edgework, module configurations, strip colors (until held), or module solutions to Experts or Spectators, and never sends the manual to the Defuser.
4. **Strikes & End Conditions**:
   - Wrong module actions add **+1 Strike** (and timer timeouts also add **+1 Strike**).
   - **3 Strikes** detonate the bomb: cooperative loss (`scores = 0`, `winnerIds = []`, `coopWin = false`).
   - Disarming all **3 modules** before 3 strikes defuses the bomb: cooperative win (`coopWin = true`, all players in `winnerIds`, score `100 - strikes * 20`, minimum `10`).

---

## Bomb Edgework

- **Serial Number**: 6 uppercase alphanumeric characters ending with a digit (`0–9`). Experts check:
  - Whether the **last digit** is **odd** (`1, 3, 5, 7, 9`).
  - Whether the serial number **contains a vowel** (`A, E, I, O, U`).
- **Batteries**: `0–3` batteries on the casing.
- **Lit Indicators**: Labelled indicator lights (`CAR`, `FRK`) that may be **LIT** or **OFF**.
- **Parallel Port**: Whether a parallel port is present on the casing.

---

## Modules

Each bomb contains **3 distinct modules** drawn from the 5 authentic modules below.

### 1. Wires

Contains **3 to 6** colored wires (`red`, `blue`, `yellow`, `black`, `white`). Cut **exactly 1** wire:

- **3 Wires**:
  1. If there are **no red** wires, cut the **2nd** wire.
  2. Otherwise, if the **last** wire is **white**, cut the **last** wire.
  3. Otherwise, if there is **more than 1 blue** wire, cut the **last blue** wire.
  4. Otherwise, cut the **last** wire.
- **4 Wires**:
  1. If there is **more than 1 red** wire **and** the **last digit of the serial number is odd**, cut the **last red** wire.
  2. Otherwise, if the **last** wire is **yellow** and there are **no red** wires, cut the **1st** wire.
  3. Otherwise, if there is **exactly 1 blue** wire, cut the **1st** wire.
  4. Otherwise, if there is **more than 1 yellow** wire, cut the **last** wire.
  5. Otherwise, cut the **2nd** wire.
- **5 Wires**:
  1. If the **last** wire is **black** **and** the **last digit of the serial number is odd**, cut the **4th** wire.
  2. Otherwise, if there is **exactly 1 red** wire and **more than 1 yellow** wire, cut the **1st** wire.
  3. Otherwise, if there are **no black** wires, cut the **2nd** wire.
  4. Otherwise, cut the **1st** wire.
- **6 Wires**:
  1. If there are **no yellow** wires **and** the **last digit of the serial number is odd**, cut the **3rd** wire.
  2. Otherwise, if there is **exactly 1 yellow** wire and **more than 1 white** wire, cut the **4th** wire.
  3. Otherwise, if there are **no red** wires, cut the **last** wire.
  4. Otherwise, cut the **4th** wire.

### 2. The Button

Displays a colored button (`blue`, `white`, `yellow`, `red`) with a label (`Abort`, `Detonate`, `Hold`, `Press`). Follow the first matching rule:

1. If the button is **blue** and says **"Abort"**, **hold** the button and refer to *Releasing a Held Button*.
2. If there is **more than 1 battery** on the bomb and the button says **"Detonate"**, **press and immediately release** the button.
3. If the button is **white** and there is a **lit `CAR`** indicator, **hold** the button and refer to *Releasing a Held Button*.
4. If there are **more than 2 batteries** on the bomb and there is a **lit `FRK`** indicator, **press and immediately release** the button.
5. If the button is **yellow**, **hold** the button and refer to *Releasing a Held Button*.
6. If the button is **red** and says **"Hold"**, **press and immediately release** the button.
7. Otherwise, **hold** the button and refer to *Releasing a Held Button*.

**Releasing a Held Button** (holding reveals a colored indicator strip):
- **Blue strip**: release on timer digit **4**.
- **White strip**: release on timer digit **1**.
- **Yellow strip**: release on timer digit **5**.
- **Any other color strip** (e.g. **Red**): release on timer digit **1**.

### 3. Keypads

Displays **4 symbol keys** from the 6 official-style 7-symbol columns below. Find the **single column** that contains **all 4 symbols** on the module, then press those 4 keys in **top-to-bottom order** as they appear in that column:

| Col 1 | Col 2 | Col 3 | Col 4 | Col 5 | Col 6 |
| --- | --- | --- | --- | --- | --- |
| `Φ` (Phi) | `Э` (Rev E) | `©` (Copyright) | `б` (Flat 6) | `Ψ` (Trident) | `б` (Flat 6) |
| `Δ` (Delta) | `Φ` (Phi) | `Θ` (Theta) | `¶` (Paragraph) | `☺` (Smiley) | `Э` (Rev E) |
| `λ` (Lambda) | `¢` (Curved C) | `§` (Swirl) | `µ` (Mu) | `µ` (Mu) | `≠` (Tracks) |
| `Σ` (Sigma) | `§` (Swirl) | `Җ` (Double K) | `Ж` (Squid) | `¤` (Sun) | `æ` (AE) |
| `Ж` (Squid) | `☆` (Hollow Star) | `‡` (Double Cross) | `Җ` (Double K) | `¶` (Paragraph) | `Ψ` (Trident) |
| `β` (Beta) | `β` (Beta) | `λ` (Lambda) | `¿` (Question) | `π` (Pi) | `И` (Rev N) |
| `¢` (Curved C) | `¿` (Question) | `☆` (Hollow Star) | `☺` (Smiley) | `★` (Filled Star) | `Ω` (Omega) |

### 4. Simon Says

Flashes a sequence of **3 colors** (`red`, `blue`, `green`, `yellow`). Translate each flash using the table matching whether the **serial number contains a vowel (`A, E, I, O, U`)** and the current **strike count (`0`, `1`, `2`)**, then press the translated sequence of 3 colors. A wrong press adds 1 strike and resets input progress to the first flash.

**If Serial Contains a Vowel:**

| Strikes | Red Flash | Blue Flash | Green Flash | Yellow Flash |
| --- | --- | --- | --- | --- |
| **0** | Blue | Red | Yellow | Green |
| **1** | Yellow | Green | Blue | Red |
| **2** | Green | Red | Yellow | Blue |

**If Serial Does NOT Contain a Vowel:**

| Strikes | Red Flash | Blue Flash | Green Flash | Yellow Flash |
| --- | --- | --- | --- | --- |
| **0** | Blue | Yellow | Green | Red |
| **1** | Red | Blue | Yellow | Green |
| **2** | Yellow | Green | Blue | Red |

### 5. Memory

Consists of **5 stages**. Each stage shows a large **Display (`1–4`)** and **4 buttons** in positions **1st, 2nd, 3rd, 4th** labeled `1–4` in shuffled order. A wrong press adds 1 strike and resets the module to **Stage 1**.

- **Stage 1**:
  - Display `1`: press button in **2nd position**.
  - Display `2`: press button in **2nd position**.
  - Display `3`: press button in **3rd position**.
  - Display `4`: press button in **4th position**.
- **Stage 2**:
  - Display `1`: press button labeled **"4"**.
  - Display `2`: press button in **same position** as Stage 1.
  - Display `3`: press button in **1st position**.
  - Display `4`: press button in **same position** as Stage 1.
- **Stage 3**:
  - Display `1`: press button with **same label** as Stage 2.
  - Display `2`: press button with **same label** as Stage 1.
  - Display `3`: press button in **3rd position**.
  - Display `4`: press button labeled **"4"**.
- **Stage 4**:
  - Display `1`: press button in **same position** as Stage 1.
  - Display `2`: press button in **1st position**.
  - Display `3`: press button in **same position** as Stage 2.
  - Display `4`: press button in **same position** as Stage 2.
- **Stage 5**:
  - Display `1`: press button with **same label** as Stage 1.
  - Display `2`: press button with **same label** as Stage 2.
  - Display `3`: press button with **same label** as Stage 4.
  - Display `4`: press button with **same label** as Stage 3.

## Setup
- Supports 2–5 players on the authoritative `secret` engine (native mode). Initial deck/board/arena state is generated server-side via `setup()` with deterministic seeded RNG.

## Turn Structure
- Players act in server-enforced turn or simultaneous-phase order governed cleanly by `validate()` and `apply()`.

## Legal & Illegal Moves
- Every move or input frame passes strict server validation in `packages/games/src/ktane/rules.ts`: out-of-turn actions, finished-match actions, spectator moves, out-of-bounds indices, and illegal targets return explicit error strings via `move_rejected`.

## Disconnects, Timeouts & Edge Cases
- **Disconnects:** Players hold their seat for 2 minutes on temporary disconnect/screen lock and resync exact view state automatically on reconnect.
- **Timeouts & Quits:** `onTimeout()` resolves stalled turns automatically without blocking the table. `match_abort` lets seated players leave/end cleanly.
