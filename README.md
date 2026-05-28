# Tic Tac Toe

A real-time two-player Tic Tac Toe game played in the browser over WebSockets.

## How to Play

1. Open the game and click **Find Game** — the server pairs you with the next available player.
2. You are randomly assigned **X** or **O**. X always goes first.
3. Take turns clicking a cell to place your symbol. The board only responds on your turn.
4. First to complete a row, column, or diagonal wins. If all 9 cells fill with no winner, it's a draw.
5. Click **Play Again** to search for a new opponent.

## Tech Stack

- **Node.js** — server runtime
- **Express** — serves the static client files
- **Socket.io** — real-time bidirectional communication over WebSockets
- **HTML / CSS / JavaScript** — vanilla frontend, no framework

## Run Locally

```bash
git clone <repo-url>
cd tic-tac-toe
npm install
node server.js
```

Open [http://localhost:3000](http://localhost:3000) in two browser tabs to play against yourself.

## How It Works

The server maintains all game state — the board, whose turn it is, and win detection. The browser never trusts itself; every move is sent to the server as a `make-move` event, validated (correct player, valid cell), and only applied if it passes. The result is broadcast to both players in the room via Socket.io.

Matchmaking uses a simple waiting queue: the first player to click Find Game waits; the second is paired with them, assigned symbols, and both receive a `game-start` event to begin the match.
