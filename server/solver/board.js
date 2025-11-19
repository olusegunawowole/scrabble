const grid = require("./gridData.json");

class Cell {
  constructor(value, row, col) {
    this.value = value;
    this.row = row;
    this.col = col;
    this.locked = false;
    this.blank = false;
    this.highlighted = false;
    this.letter = null;
  }

  isEmpty() {
    return this.letter === null;
  }

  copy() {
    const cell = new Cell(this.value, this.row, this.col);
    cell.locked = this.locked;
    cell.blank = this.blank;
    cell.letter = this.letter;
    return cell;
  }
}

class Board {
  static size = 15;
  constructor() {
    this.data = new Array(Board.size);
    for (let index = 0; index < Board.size; index++) {
      this.data[index] = new Array(Board.size);
    }
    for (let cellData of grid.cells) {
      const value = cellData.value;
      const row = cellData.row;
      const col = cellData.col;
      const cell = new Cell(value, row, col);
      this.data[row][col] = cell;
    }
  }
  inbounds({ row, col }) {
    return row >= 0 && row < Board.size && col >= 0 && col < Board.size;
  }

  isEmpty({ row, col }) {
    return this.inbounds({ row, col }) && this.data[row][col].letter === null;
  }

  isFilled({ row, col }) {
    const inbounds = this.inbounds({ row, col });
    const filled = inbounds && this.data[row][col].letter ? true : false;
    return inbounds && filled;
  }

  isBoardEmpty() {
    const pos = this.getAllPositions();
    for (const p of pos) {
      if (!this.isEmpty(p)) {
        return false;
      }
    }
    return true;
  }

  getCell({ row, col }) {
    if (this.inbounds({ row, col })) {
      return this.data[row][col];
    }
    return null;
  }

  setCell({ row, col, letter, blank }) {
    if (this.inbounds({ row, col })) {
      this.data[row][col].letter = letter;
      this.data[row][col].blank = blank;
    }
  }

  copy() {
    const board = new Board();
    for (let row = 0; row < Board.size; row++) {
      for (let col = 0; col < Board.size; col++) {
        board.data[row][col] = this.data[row][col].copy();
      }
    }
    return board;
  }

  getAllPositions() {
    const pos = [];
    for (let row = 0; row < Board.size; row++) {
      for (let col = 0; col < Board.size; col++) {
        pos.push({ row, col });
      }
    }
    return pos;
  }

  toString() {
    let text = "";
    for (let row = 0; row < Board.size; row++) {
      for (let col = 0; col < Board.size; col++) {
        if (this.getCell({ row, col }).letter) {
          text = text.concat(this.getCell({ row, col }).letter, " ");
        } else {
          text = text.concat("* ");
        }
      }
      text = text.concat("\n");
    }
    return text.toUpperCase();
  }
  // Paramenter is an array of cells
  fill(cells) {
    for (const cell of cells) {
      this.getCell({ row: cell.row, col: cell.col }).letter = cell.letter;
      this.getCell({ row: cell.row, col: cell.col }).locked = cell.locked;
      this.getCell({ row: cell.row, col: cell.col }).blank = cell.blank;
      this.getCell({ row: cell.row, col: cell.col }).highlighted =
        cell.highlighted;
    }
  }

  createLetterBag() {
    const data = grid.letters;
    const letterBag = [];
    while (data.length > 0) {
      const index = Math.floor(Math.random() * data.length);
      const item = data[index];
      letterBag.push(item.letter);
      item.count--;
      if (item.count === 0) {
        data.splice(index, 1);
      }
    }
    return letterBag.join("");
  }
}

module.exports = Board;
