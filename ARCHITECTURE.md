# Architecture

## File Structure

```
tic-tac-toe/
├── server.js          — Express + Socket.io server, event routing
├── game.js            — TicTacToeGame class, all game logic
├── matchmaking.js     — player queue, room management, disconnect handling
├── game.test.js       — unit tests for TicTacToeGame (node:test)
└── public/            — static files served by Express
    ├── index.html     — game UI markup
    ├── style.css      — styles, animations, responsive layout
    └── client.js      — Socket.io client, UI state machine
```

## Block Diagram

```
┌──────────────────────────────────────────────────────────────────────┐
│                          Node.js Process                             │
│                                                                      │
│  ┌──────────┐    wraps    ┌────────────────────┐                     │
│  │  app     │────────────▶│  server            │                     │
│  │ (Express)│             │  (http.Server)     │                     │
│  │          │             │  PORT 3000         │                     │
│  │ Serves   │             └────────┬───────────┘                     │
│  │ public/  │                      │ attaches to                     │
│  └──────────┘             ┌────────▼───────────┐                     │
│                           │  io                │                     │
│                           │  (Socket.io Server)│                     │
│                           │  Manages WebSocket │                     │
│                           │  connections       │                     │
│                           └────────┬───────────┘                     │
│                                    │ one per client                  │
│                           ┌────────▼───────────┐                     │
│                           │  socket            │                     │
│                           │  Events:           │                     │
│                           │  · find-game       │                     │
│                           │  · make-move       │                     │
│                           │  · disconnect      │                     │
│                           └────────┬───────────┘                     │
│                                    │ delegates to                    │
│              ┌─────────────────────▼──────────────────────┐         │
│              │              matchmaking.js                 │         │
│              │                                             │         │
│              │  waitingQueue []      addToQueue()          │         │
│              │  activeGames Map      removeFromQueue()     │         │
│              │  socketRoom Map       handleDisconnect()    │         │
│              │                                             │         │
│              │  Guards: no duplicate queue entries,        │         │
│              │  cleans up both players on game end         │         │
│              │                           │                 │         │
│              │                    creates & owns           │         │
│              │              ┌────────────▼──────────┐      │         │
│              │              │       game.js          │      │         │
│              │              │   TicTacToeGame        │      │         │
│              │              │                        │      │         │
│              │              │   board[9]             │      │         │
│              │              │   currentTurn          │      │         │
│              │              │   gameOver             │      │         │
│              │              │   makeMove()           │      │         │
│              │              │   getState()           │      │         │
│              │              │   _checkWinner()       │      │         │
│              └──────────────└────────────────────────┘──────┘         │
└──────────────────────────────────────────────────────────────────────┘
           ▲                        ▲
  HTTP     │  GET /index.html       │  WebSocket (ws://)
           │  GET /style.css        │  find-game →
           │  GET /client.js        │  ← game-start
           │  GET /socket.io/...    │  make-move →
           │                        │  ← move-made
           │                        │  ← game-over
           │                        │  ← opponent-left
      ┌────┴────────────────────────┴────┐
      │            Browser               │
      │                                  │
      │  index.html  ──  style.css       │
      │       │                          │
      │  client.js  (UI state machine)   │
      │  · socket state (symbol, roomId) │
      │  · updateTurnStatus()            │
      │  · setSearching()                │
      │  · highlightWinningLine()        │
      └──────────────────────────────────┘
```

## Modules

### `server.js`

**`app`** — Express application, serves `public/` as static files.

**`server`** — raw Node.js `http.Server` wrapping `app`. The single TCP listener shared by Express and Socket.io.

**`io`** — Socket.io `Server`. Upgrades HTTP connections to WebSockets, manages all connected clients.

**`socket`** — one per connected client. Listens for three events:

| Event | Action |
|---|---|
| `find-game` | `addToQueue(socket, io)` |
| `make-move` | validate index type → verify turn → `game.makeMove()` → emit `move-made`; on game end emit `game-over` and clean up maps |
| `disconnect` | `handleDisconnect(socket, io)` |

### `matchmaking.js`

**`waitingQueue`** — array of sockets waiting for an opponent.

**`activeGames`** — `Map<roomId, { game, players: { X, O } }>`. All in-progress games.

**`socketRoom`** — `Map<socketId, roomId>`. Reverse-lookup for O(1) room resolution on any event.

**`addToQueue(socket, io)`** — ignores the call if the socket is already queued or in a game. Otherwise parks or pairs.

**`handleDisconnect(socket, io)`** — removes from queue or ends the active game, deleting entries for **both** players from `socketRoom`.

### `game.js`

**`TicTacToeGame`** — all game logic, no I/O.

| Member | Description |
|---|---|
| `board[9]` | `null \| 'X' \| 'O'` for each cell |
| `currentTurn` | `'X'` or `'O'`; X always goes first |
| `gameOver` | `true` after win or draw; blocks further moves |
| `makeMove(i)` | validates, places, checks win/draw; returns `{ valid, symbol, winner, winLine, isDraw, board }` |
| `getState()` | returns `{ board, turn }` |
| `_checkWinner()` | tests all 8 lines; returns `{ symbol, line }` or `null` |

### `public/client.js`

UI state machine driven entirely by Socket.io events. Key state:

| Variable | Purpose |
|---|---|
| `mySymbol` | `'X'` or `'O'` assigned at game start |
| `roomId` | current room, sent with every `make-move` |
| `myTurn` | gates cell clicks client-side (server re-validates) |
| `gameActive` | prevents board re-enable between `move-made` and `game-over` |

Key helpers:

**`updateTurnStatus(activeSymbol)`** — sets status text and `data-type` attribute; CSS uses `data-type` to apply colour and pulse animation.

**`setSearching(bool)`** — toggles button `disabled` + label (`Find Game` ↔ `Searching...`); CSS `::after` shows a spinner when disabled.

## Socket Event Reference

| Event | Direction | Payload | When |
|---|---|---|---|
| `find-game` | client → server | — | Player clicks Find Game / Play Again |
| `waiting` | server → client | — | No opponent available yet |
| `game-start` | server → client | `{ symbol, roomId }` | Match found |
| `make-move` | client → server | `index` (integer 0–8) | Player clicks a cell |
| `move-made` | server → room | `{ index, symbol, board }` | Valid move applied |
| `game-over` | server → room | `{ winner, winLine, isDraw, board }` | Win or draw detected |
| `opponent-left` | server → client | — | Other player disconnected |

## Data Flow: Finding a Game

```
Player A clicks Find Game
  └─▶ emit 'find-game'
        └─▶ addToQueue(A)  →  queue empty  →  push A, emit 'waiting' to A

Player B clicks Find Game
  └─▶ emit 'find-game'
        └─▶ addToQueue(B)  →  A is waiting
              ├─ generate roomId
              ├─ new TicTacToeGame()
              ├─ assign X/O randomly
              ├─ A.join(room), B.join(room)
              ├─ activeGames.set(roomId, { game, players })
              ├─ socketRoom.set(A.id, roomId)
              ├─ socketRoom.set(B.id, roomId)
              ├─ emit 'game-start' { symbol: 'X', roomId } to A
              └─ emit 'game-start' { symbol: 'O', roomId } to B
```

## Data Flow: Making a Move

```
Player (X) clicks cell 4
  └─▶ emit 'make-move', 4
        └─▶ server: Number.isInteger(4) ✓
              └─▶ socketRoom.get(socket.id) → roomId
                    └─▶ activeGames.get(roomId) → entry
                          └─▶ entry.players.X.id === socket.id, turn === 'X' ✓
                                └─▶ game.makeMove(4) → { valid: true, symbol: 'X', ... }
                                      ├─ emit 'move-made' { index:4, symbol:'X', board } to room
                                      └─ if winner/draw:
                                           ├─ emit 'game-over' { winner, winLine, isDraw, board }
                                           ├─ activeGames.delete(roomId)
                                           └─ socketRoom.delete(X.id), socketRoom.delete(O.id)
```

## Relationship Summary

`server` owns the port → `app` handles HTTP → `io` manages WebSocket connections → each `socket` is one player → `matchmaking` pairs players and owns game lifecycle → `TicTacToeGame` enforces rules → `client.js` reflects server state in the UI.
