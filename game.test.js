const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { TicTacToeGame } = require('./game');

describe('TicTacToeGame', () => {
  describe('initial state', () => {
    test('board has 9 null values', () => {
      const game = new TicTacToeGame();
      assert.deepEqual(game.getState().board, Array(9).fill(null));
    });

    test('X goes first', () => {
      const game = new TicTacToeGame();
      assert.equal(game.getState().turn, 'X');
    });
  });

  describe('makeMove', () => {
    test('valid move places the symbol and returns valid:true', () => {
      const game = new TicTacToeGame();
      const result = game.makeMove(0);
      assert.equal(result.valid, true);
      assert.equal(result.symbol, 'X');
      assert.equal(result.board[0], 'X');
    });

    test('turn alternates after a valid move', () => {
      const game = new TicTacToeGame();
      game.makeMove(0);
      assert.equal(game.getState().turn, 'O');
      game.makeMove(1);
      assert.equal(game.getState().turn, 'X');
    });

    test('rejects a move on an occupied cell', () => {
      const game = new TicTacToeGame();
      game.makeMove(0);
      const result = game.makeMove(0);
      assert.equal(result.valid, false);
    });

    test('rejects a move with index below 0', () => {
      const game = new TicTacToeGame();
      const result = game.makeMove(-1);
      assert.equal(result.valid, false);
    });

    test('rejects a move with index above 8', () => {
      const game = new TicTacToeGame();
      const result = game.makeMove(9);
      assert.equal(result.valid, false);
    });

    test('invalid move does not advance the turn', () => {
      const game = new TicTacToeGame();
      game.makeMove(0);
      game.makeMove(0); // invalid
      assert.equal(game.getState().turn, 'O');
    });
  });

  describe('win detection', () => {
    test('detects a row win', () => {
      const game = new TicTacToeGame();
      // X: 0,1,2  O: 3,4
      [0, 3, 1, 4, 2].forEach(i => game.makeMove(i));
      const result = game.makeMove(2); // already placed — use last X move
      // replay cleanly
      const g2 = new TicTacToeGame();
      g2.makeMove(0); g2.makeMove(3);
      g2.makeMove(1); g2.makeMove(4);
      const r = g2.makeMove(2);
      assert.equal(r.winner, 'X');
    });

    test('detects a column win', () => {
      const game = new TicTacToeGame();
      // X: 0,3,6  O: 1,2
      game.makeMove(0); game.makeMove(1);
      game.makeMove(3); game.makeMove(2);
      const result = game.makeMove(6);
      assert.equal(result.winner, 'X');
    });

    test('detects a diagonal win', () => {
      const game = new TicTacToeGame();
      // X: 0,4,8  O: 1,2
      game.makeMove(0); game.makeMove(1);
      game.makeMove(4); game.makeMove(2);
      const result = game.makeMove(8);
      assert.equal(result.winner, 'X');
    });

    test('detects an O win', () => {
      const game = new TicTacToeGame();
      // O wins bottom row: 6,7,8  X: 0,1,3,4
      game.makeMove(0); game.makeMove(6);
      game.makeMove(1); game.makeMove(7);
      game.makeMove(3); game.makeMove(8);
      const result = game.makeMove(4); // X move after O already won — O won on prev move
      // replay: O wins on move 6 (index 8)
      const g2 = new TicTacToeGame();
      g2.makeMove(0); g2.makeMove(6);
      g2.makeMove(1); g2.makeMove(7);
      g2.makeMove(3);
      const r = g2.makeMove(8);
      assert.equal(r.winner, 'O');
    });

    test('no winner returns null', () => {
      const game = new TicTacToeGame();
      const result = game.makeMove(0);
      assert.equal(result.winner, null);
    });
  });

  describe('game over', () => {
    test('no move allowed after a win', () => {
      const game = new TicTacToeGame();
      // X wins top row
      game.makeMove(0); game.makeMove(3);
      game.makeMove(1); game.makeMove(4);
      game.makeMove(2); // X wins
      const result = game.makeMove(5); // attempt move on empty cell
      assert.equal(result.valid, false);
    });

    test('no move allowed after a draw', () => {
      const game = new TicTacToeGame();
      [0, 1, 2, 3, 7, 4, 5, 8, 6].forEach(i => game.makeMove(i)); // draw
      const result = game.makeMove(0); // board is full, but guard is gameOver flag
      assert.equal(result.valid, false);
    });
  });

  describe('draw detection', () => {
    test('detects a draw when board is full with no winner', () => {
      const game = new TicTacToeGame();
      // X: 0,2,7,5,6   O: 1,3,4,8  — no winner
      [0, 1, 2, 3, 7, 4, 5, 8, 6].forEach(i => game.makeMove(i));
      const state = game.getState();
      assert.equal(state.board.every(c => c !== null), true);
      // last move result
      const g2 = new TicTacToeGame();
      let result;
      [0, 1, 2, 3, 7, 4, 5, 8, 6].forEach(i => { result = g2.makeMove(i); });
      assert.equal(result.isDraw, true);
      assert.equal(result.winner, null);
    });
  });
});
