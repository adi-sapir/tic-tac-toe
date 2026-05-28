const socket = io();

const findGameBtn  = document.getElementById('find-game-btn');
const playAgainBtn = document.getElementById('play-again-btn');
const statusEl     = document.getElementById('status');
const cells        = document.querySelectorAll('.cell');

let mySymbol   = null;
let roomId     = null;
let myTurn     = false;
let gameActive = false;

// ── UI helpers ────────────────────────────────────────────────

function setStatus(msg, type = '') {
  statusEl.textContent    = msg;
  statusEl.dataset.type   = type;
}

function setSearching(searching) {
  findGameBtn.disabled    = searching;
  findGameBtn.textContent = searching ? 'Searching...' : 'Find Game';
}

function enableBoard(enabled) {
  cells.forEach(cell => { cell.disabled = !enabled; });
}

function resetBoard() {
  cells.forEach(cell => {
    cell.textContent = '';
    cell.className   = 'cell';
    cell.disabled    = true;
  });
}

function placeSymbol(index, symbol) {
  const cell       = cells[index];
  cell.textContent = symbol;
  cell.classList.add(symbol.toLowerCase());
  cell.disabled    = true;
}

function highlightWinningLine(winLine) {
  winLine.forEach(i => cells[i].classList.add('winner'));
}

function showPlayAgain() {
  playAgainBtn.hidden = false;
  findGameBtn.hidden  = true;
  setSearching(false);
  enableBoard(false);
}

function updateTurnStatus(activeSymbol) {
  const isMyTurn = activeSymbol === mySymbol;
  const type     = activeSymbol === 'X'
    ? (isMyTurn ? 'x-pulse' : 'x')
    : (isMyTurn ? 'o-pulse' : 'o');

  if (isMyTurn) {
    setStatus(`Your turn (${mySymbol})`, type);
  } else {
    const opponentSymbol = mySymbol === 'X' ? 'O' : 'X';
    setStatus(`Opponent's turn (${opponentSymbol})`, type);
  }
}

// ── Socket events ─────────────────────────────────────────────

socket.on('waiting', () => {
  setStatus('Waiting for another player...');
});

socket.on('game-start', ({ symbol, roomId: id }) => {
  mySymbol   = symbol;
  roomId     = id;
  myTurn     = symbol === 'X';
  gameActive = true;

  resetBoard();
  playAgainBtn.hidden = true;
  findGameBtn.hidden  = true;
  enableBoard(myTurn);
  updateTurnStatus('X');
});

socket.on('move-made', ({ index, symbol }) => {
  placeSymbol(index, symbol);

  myTurn = symbol !== mySymbol;
  const nextSymbol = symbol === 'X' ? 'O' : 'X';
  updateTurnStatus(nextSymbol);

  if (gameActive) enableBoard(myTurn);
});

socket.on('game-over', ({ winner, winLine, isDraw }) => {
  gameActive = false;

  if (isDraw) {
    setStatus("It's a draw!");
  } else if (winner === mySymbol) {
    setStatus('You win!', 'win');
  } else {
    setStatus('You lose.');
  }

  if (winLine) highlightWinningLine(winLine);
  showPlayAgain();
});

socket.on('opponent-left', () => {
  gameActive = false;
  setStatus('Opponent disconnected.');
  showPlayAgain();
});

// ── User interactions ─────────────────────────────────────────

findGameBtn.addEventListener('click', () => {
  setSearching(true);
  setStatus('Searching for opponent...');
  socket.emit('find-game');
});

cells.forEach(cell => {
  cell.addEventListener('click', () => {
    if (!myTurn || cell.textContent !== '') return;
    socket.emit('make-move', parseInt(cell.dataset.index, 10));
  });
});

playAgainBtn.addEventListener('click', () => {
  mySymbol   = null;
  roomId     = null;
  myTurn     = false;
  gameActive = false;

  resetBoard();
  playAgainBtn.hidden = true;
  findGameBtn.hidden  = false;
  setSearching(true);
  setStatus('Searching for opponent...');
  socket.emit('find-game');
});
