const { TicTacToeGame } = require('./game');

const waitingQueue = [];
const activeGames = new Map();  // roomId -> { game, players: { X: socket, O: socket } }
const socketRoom = new Map();   // socketId -> roomId

function addToQueue(socket, io) {
  if (waitingQueue.includes(socket) || socketRoom.has(socket.id)) return;

  if (waitingQueue.length > 0) {
    const opponent = waitingQueue.shift();

    const roomId = `room_${opponent.id}_${socket.id}`;
    const [symbolA, symbolB] = Math.random() < 0.5 ? ['X', 'O'] : ['O', 'X'];

    opponent.join(roomId);
    socket.join(roomId);

    const game = new TicTacToeGame();

    activeGames.set(roomId, {
      game,
      players: { [symbolA]: opponent, [symbolB]: socket },
    });
    socketRoom.set(opponent.id, roomId);
    socketRoom.set(socket.id, roomId);

    opponent.emit('game-start', { symbol: symbolA, roomId });
    socket.emit('game-start', { symbol: symbolB, roomId });
  } else {
    waitingQueue.push(socket);
    socket.emit('waiting');
  }
}

function removeFromQueue(socket) {
  const index = waitingQueue.indexOf(socket);
  if (index !== -1) {
    waitingQueue.splice(index, 1);
  }
}

function handleDisconnect(socket, io) {
  removeFromQueue(socket);

  const roomId = socketRoom.get(socket.id);
  if (!roomId) return;

  const game = activeGames.get(roomId);
  if (game) {
    const opponent = Object.values(game.players).find(p => p.id !== socket.id);
    if (opponent) {
      opponent.emit('opponent-left');
    }
    activeGames.delete(roomId);
    if (opponent) socketRoom.delete(opponent.id);
  }

  socketRoom.delete(socket.id);
}

module.exports = { addToQueue, removeFromQueue, handleDisconnect, activeGames, socketRoom };
