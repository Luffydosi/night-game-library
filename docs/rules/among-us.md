# Among Us — Live Ship Deduction & Tasks Rules

## Players & Secret Roles
- **4–5 players** onboard **The Skeld** (6 connected ship bays: *Cafeteria*, *MedBay*, *Reactor*, *Electrical*, *Storage*, *Navigation*, on an `800 × 500` map with walls and corridors).
- Server secretly deals **1 Impostor** and **3–4 Crewmates** (`view()` **never leaks** who the Impostor is to Crewmates or spectators!).

## Live Mechanics (`20 Hz` Tick + Meetings)
- **Crewmates (`dx, dy`, pointer tap):** Navigate to your 3 assigned Task stations and press **Task / Use (`ability` / button)** to charge the shared Crew Task Bar (`100%`). If killed, Crewmates drop a body and continue as Ghosts (can finish tasks, cannot vote).
- **Impostor (`fire` / `Kill` button):** Eliminates an adjacent living Crewmate (12s cooldown) and can trigger Sabotage/Vents.
- **Report Body / Emergency Meeting:** Pressing **Report / Meeting (`fire` for Crewmates or Emergency Button in Cafeteria)** pauses live ship movement into a quick **Vote Phase** where alive players pick a suspect (or `Skip`); plurality ejects that player and reveals role if eject ends the game.

## Win Conditions
- **Crewmates win** if all tasks reach `100%` OR the Impostor is ejected!
- **Impostor wins** if living Crewmates drop to `<= living Impostors` (`1v1`).
