const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6],             // diagonals
];

class TicTacToeGame {
  constructor() {
    this.board = Array(9).fill(null);
    this.currentTurn = 'X';
    this.gameOver = false;
  }

  makeMove(cellIndex) {
    if (this.gameOver || cellIndex < 0 || cellIndex > 8 || this.board[cellIndex] !== null) {
      return { valid: false, symbol: null, winner: null, isDraw: false, board: this.board };
    }

    const symbol = this.currentTurn;
    this.board[cellIndex] = symbol;

    const winResult = this._checkWinner();
    const winner = winResult ? winResult.symbol : null;
    const winLine = winResult ? winResult.line : null;
    const isDraw = !winner && this.board.every(cell => cell !== null);

    if (winner || isDraw) {
      this.gameOver = true;
    } else {
      this.currentTurn = this.currentTurn === 'X' ? 'O' : 'X';
    }

    return { valid: true, symbol, winner, winLine, isDraw, board: this.board };
  }

  getState() {
    return { board: this.board, turn: this.currentTurn };
  }

  _checkWinner() {
    for (const [a, b, c] of WIN_LINES) {
      if (this.board[a] && this.board[a] === this.board[b] && this.board[a] === this.board[c]) {
        return { symbol: this.board[a], line: [a, b, c] };
      }
    }
    return null;
  }
}

module.exports = { TicTacToeGame };
