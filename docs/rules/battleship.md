# Battleship

- **Players:** 2
- **Board:** Each player has a hidden 10×10 grid with 5 ships (lengths 5, 4, 3, 3, 2) placed horizontally or vertically without overlap.
- **Turn:** Fire at one `(row, col)` coordinate on the opponent's grid. Server reveals hit or miss (and sunk status).
- **Hidden Info:** Opponent ship positions are never sent to the client.
- **Win:** First player to sink all 17 opponent ship cells wins.
