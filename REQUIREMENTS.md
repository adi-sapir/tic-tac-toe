# Requirements

## Server (`server.js`)

- Use Express to serve static files from a `public/` directory.
- Integrate Socket.io for real-time communication.
- When a client connects, log `Player connected: <socketId>`.
- When a client disconnects, log `Player disconnected: <socketId>`.
- Listen on the `PORT` environment variable, falling back to port `3000`.
- On `'find-game'` event, call `addToQueue(socket, io)`.
- On `'make-move'` event:
  - Reject if `index` is not an integer.
  - Look up the socket's room from `socketRoom`.
  - Look up the game from `activeGames`.
  - Verify it is the sender's turn before calling `makeMove`.
  - If the move is valid, emit `'move-made'` to the room with `{ index, symbol, board }`.
  - If the game is over, emit `'game-over'` to the room with `{ winner, winLine, isDraw, board }`, then delete the room from `activeGames` and both players from `socketRoom`.
- On `'disconnect'`, call `handleDisconnect(socket, io)`.

## HTML (`public/index.html`)

- Title: `Tic Tac Toe`.
- A `Find Game` button.
- A status area with default text `Click Find Game to start`.
- A 3×3 board of clickable `<button class="cell">` elements, each with a `data-index` attribute (0–8).
- A `Play Again` button, hidden by default.
- Load `/socket.io/socket.io.js`, `style.css`, and `client.js`.

## Styles (`public/style.css`)

- Dark background, content centered vertically and horizontally.
- 3×3 CSS grid board with responsive cell size using `min(100px, calc((100vw - 48px) / 3))` so the board scales on small screens.
- Visible borders between cells.
- Hover effect on empty (non-disabled) cells.
- X marks styled in blue (`#4f9eff`), O marks in red (`#e94560`).
- `Find Game` button prominent and styled.
- Symbol placement uses a spring `pop` animation (cubic-bezier) with opacity fade-in.
- Winning cells highlighted with a pulsing green glow animation.
- Status text color reflects the active player: blue for X's turn, red for O's turn.
- Status text pulses when it is the local player's turn.
- Status text turns green on a win.
- `Find Game` button shows a CSS spinner (animated `::after` border) when disabled.
- Title and status font sizes use `clamp()`/`min()` to scale on mobile.
- Clean, modern overall feel.

## Client (`public/client.js`)

- Connect to the server with `io()`.
- On `Find Game` click: disable the button, change its label to `Searching...` (spinner shown via CSS), emit `'find-game'`, update status.
- On `'waiting'` event: update status to `Waiting for another player...`.
- On `'game-start'` event (`{ symbol, roomId }`):
  - Store the player's symbol, room ID, and set `gameActive = true`.
  - Determine if it is this player's turn (X goes first).
  - Reset and enable the board for the active player only.
  - Call `updateTurnStatus('X')` to set colored/pulsing status.
- On cell click: emit `'make-move'` with the cell index only if it is the player's turn and the cell is empty.
- On `'move-made'` event (`{ index, symbol }`):
  - Place the symbol on the board and disable that cell.
  - Determine the next active symbol and call `updateTurnStatus(nextSymbol)`.
  - Enable board only if `gameActive` and it is the player's turn.
- On `'game-over'` event (`{ winner, winLine, isDraw }`):
  - Set `gameActive = false`.
  - Show `You win!` (green), `You lose.`, or `It's a draw!`.
  - Highlight the winning cells using `winLine` indices sent from the server.
  - Show the `Play Again` button and restore `Find Game` button state.
- On `'opponent-left'` event: set `gameActive = false`, show `Opponent disconnected.`, show `Play Again`.
- On `Play Again` click: reset all state, reset board UI, emit `'find-game'`.
- `updateTurnStatus(activeSymbol)` sets status text and `data-type` attribute to drive CSS color and pulse animation.
- `setSearching(bool)` toggles `disabled` and button label together.

## Game Logic (`game.js`)

- Export a `TicTacToeGame` class.
- Initialize the board as an array of 9 `null` values.
- Track whose turn it is — X always goes first.
- Implement `makeMove(cellIndex)`:
  - Reject moves if the game is already over (win or draw).
  - Reject moves where `cellIndex` is outside `0–8`.
  - Reject moves on an already-occupied cell.
  - Place the current player's symbol on a valid move.
  - Check for a win across all 8 lines (3 rows, 3 columns, 2 diagonals).
  - Check for a draw when the board is full and there is no winner.
  - Set a `gameOver` flag on win or draw to block further moves.
  - Return `{ valid, symbol, winner, winLine, isDraw, board }`.
- Implement `getState()` — returns `{ board, turn }`.

## Matchmaking (`matchmaking.js`)

- Import `TicTacToeGame` from `./game`.
- Maintain a waiting queue (array of sockets).
- Export `addToQueue(socket, io)`:
  - Reject if the socket is already in the queue or in an active game.
  - If the queue is empty, add the socket and emit `'waiting'` to it.
  - If an opponent is waiting, pair them:
    - Dequeue the waiting socket.
    - Generate a unique room ID.
    - Create a new `TicTacToeGame` instance.
    - Assign X and O randomly between the two players.
    - Have both sockets join the room.
    - Store the game in `activeGames` and each socket in `socketRoom`.
    - Emit `'game-start'` to both players with `{ symbol, roomId }`.
- Export `removeFromQueue(socket)` — removes a socket from the waiting queue.
- Track active games in a `Map`: `roomId → { game, players }`.
- Track socket-to-room membership in a `Map`: `socketId → roomId`.
- Export `handleDisconnect(socket, io)`:
  - If the socket is in the waiting queue, remove it.
  - If the socket is in an active game, emit `'opponent-left'` to the other player, clean up `activeGames`, and delete both players' entries from `socketRoom`.
