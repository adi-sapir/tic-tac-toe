const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { addToQueue, handleDisconnect, activeGames, socketRoom } = require('./matchmaking');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}`);

  socket.on('find-game', () => addToQueue(socket, io));

  socket.on('make-move', (index) => {
    if (!Number.isInteger(index)) return;

    const roomId = socketRoom.get(socket.id);
    if (!roomId) return;

    const entry = activeGames.get(roomId);
    if (!entry) return;

    const symbol = Object.keys(entry.players).find(sym => entry.players[sym].id === socket.id);
    if (symbol !== entry.game.getState().turn) return;

    const result = entry.game.makeMove(index);
    if (!result.valid) return;

    io.to(roomId).emit('move-made', {
      index,
      symbol: result.symbol,
      board: result.board,
    });

    if (result.winner || result.isDraw) {
      io.to(roomId).emit('game-over', {
        winner: result.winner,
        winLine: result.winLine,
        isDraw: result.isDraw,
        board: result.board,
      });
      activeGames.delete(roomId);
      socketRoom.delete(entry.players.X.id);
      socketRoom.delete(entry.players.O.id);
    }
  });

  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);
    handleDisconnect(socket, io);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
