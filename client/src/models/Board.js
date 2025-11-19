const grid = require("../assets/gridData.json");
const Dictionary = require("./Dictionary");

class Cell {
  constructor(value, row, col) {
    this.value = value;
    this.row = row;
    this.col = col;
    this.locked = false;
    this.highlighted = false;
    this.blank = false;
    this.letter = null;
    this.playedBy = null; //Player id of the the played a tile into the cell. Needed for stats only
  }

  isEmpty() {
    return this.letter === null;
  }

  copy() {
    const cell = new Cell(this.value, this.row, this.col);
    cell.locked = this.locked;
    cell.blank = this.blank;
    cell.letter = this.letter;
    cell.highlighted = this.highlighted;
    cell.playedBy = this.playedBy;
    return cell;
  }
}
//export default class Board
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
    this.direction = null;
    this.newTiles = []; // contains letters and positions of an unconfirmed move
    const center = Math.floor(Board.size / 2);
    this.centerPos = { row: center, col: center };
    this.legalMove = false;
    this.selectedPos = { row: -1, col: -1 };
    this.prevSelectedPos = null;
    this.move = null;
    this.moveStartPos = null;
    this.moveEndPos = null;
    this.prevMoveEndPos = null;
    this.prevMovePoints = null;
    this.tileBag = "";
    this.dictionary = new Dictionary();
    // variables for controlling drawings
    this.showLegalPositions = false;
    this.hindsight = false;
    this.bestMove = null;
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

  //Obtain other word formed by placing a particular letter on the board.
  getOtherWordFormed(cell) {
    if (!cell) {
      return;
    }
    const pos = { row: cell.row, col: cell.col };
    if (!this.inbounds(pos) || this.getCell(pos).locked) {
      return;
    }
    let partialWord = "";
    const list = [];
    let scanPosition = pos;
    while (this.isFilled(this.beforeCross(scanPosition))) {
      scanPosition = this.beforeCross(scanPosition);
      const scanCell = this.getCell(scanPosition);
      list.unshift({
        row: scanCell.row,
        col: scanCell.col,
        letter: scanCell.letter,
      });
      partialWord = scanCell.letter + partialWord;
    }
    list.push({ row: cell.row, col: cell.col, letter: cell.letter });
    partialWord = partialWord + cell.letter;
    scanPosition = pos;
    while (this.isFilled(this.afterCross(scanPosition))) {
      scanPosition = this.afterCross(scanPosition);
      const scanCell = this.getCell(scanPosition);
      list.push({
        row: scanCell.row,
        col: scanCell.col,
        letter: scanCell.letter,
      });
      partialWord = partialWord + scanCell.letter;
    }
    if (list.length > 1) {
      const points = this.calculatePoints(list);
      return { word: partialWord.toUpperCase(), points };
    }
  }

  calculatePoints(cells) {
    let points = 0;
    let tripleWord = 0;
    let doubleWord = 0;

    for (const cell of cells) {
      const pos = { row: cell.row, col: cell.col };
      let letter = cell.letter.toUpperCase();
      const blank = cell.blank || this.getCell(pos).blank;
      if (blank) {
        letter = "*";
      }
      const val = this.getCell(pos).value;
      const locked = this.getCell(pos).locked;
      if (val === grid.tripleWord) {
        if (!locked) {
          tripleWord++;
        }
        points += grid.tiles[letter];
      } else if (val === grid.doubleWord) {
        if (!locked) {
          doubleWord++;
        }
        points += grid.tiles[letter];
      } else {
        if (locked) {
          points += grid.tiles[letter];
        } else {
          points += grid.tiles[letter] * val;
        }
      }
    }
    if (tripleWord > 0 || doubleWord > 0) {
      points = points * 3 * tripleWord + points * 2 * doubleWord;
    }
    if (this.isBingo(cells)) {
      points = points + 35;
    }
    return points;
  }

  isBingo(cells) {
    let count = 0;
    for (const cell of cells) {
      const pos = { row: cell.row, col: cell.col };
      if (!this.getCell(pos).locked) {
        count++;
      }
    }
    return count === 7;
  }

  clearAll() {
    for (let cellData of grid.cells) {
      const value = cellData.value;
      const row = cellData.row;
      const col = cellData.col;
      const cell = new Cell(value, row, col);
      this.data[row][col] = cell;
    }
    this.direction = null;
    this.newTiles.length = 0;
    this.legalMove = false;
    this.selectedPos = { row: -1, col: -1 };
    this.prevSelectedPos = null;
    this.move = null;
    this.moveStartPos = null;
    this.moveEndPos = null;
    this.prevMoveEndPos = null;
    this.prevMovePoints = null;
    this.showLegalPositions = false;
    this.hindsight = false;
    this.bestMove = null;
    this.legalPositions = [];
    this.legalMoves = [];
    this.currentTurn = false;
    this.tileBag = "";
  }

  // Parameter is an array of cells
  fill(cells) {
    this.clearAll();
    for (const cell of cells) {
      this.getCell({ row: cell.row, col: cell.col }).letter = cell.letter;
      this.getCell({ row: cell.row, col: cell.col }).locked = cell.locked;
      this.getCell({ row: cell.row, col: cell.col }).blank = cell.blank;
      this.getCell({ row: cell.row, col: cell.col }).playedBy = cell.playedBy;
      this.getCell({ row: cell.row, col: cell.col }).highlighted =
        cell.highlighted;
    }
  }

  loadGame(game) {
    if (!game) {
      return;
    }
    this.fill(game.boardState);
    this.prevMoveEndPos = { row: game.lastRow, col: game.lastCol };
    this.prevMovePoints = game.lastPoints;
    if (game.type === "duo") {
      this.legalMoves = game.player.gamePlayers.legalMoves;
      this.legalPositions = game.player.gamePlayers.legalPositions;
    } else if (game.type === "solo") {
      this.legalMoves = game.legalMoves;
      this.legalPositions = game.legalPositions;
    }
    this.tileBag = game.tileBag;
  }
  showHindsight(func) {
    const move = this.legalMoves.pop();
    if (!move || move.points <= this.prevMovePoints) {
      return;
    }
    this.hindsight = true;
    this.bestMove = move;
    if (func) {
      func();
    }
    this.hindsight = false;
  }

  showSoloHint({ hint, func }) {
    if (!hint) return;
    this.hindsight = true;
    this.bestMove = hint;
    if (func) {
      func();
    }
    this.hindsight = false;
  }

  // Method to lock filled cells. It highlights newly locked cells (cell never locked before)
  setLock(playerId) {
    const cells = [];
    const positions = this.getAllPositions();
    for (const pos of positions) {
      if (this.isEmpty(pos)) continue;
      const cell = this.getCell(pos);
      const locked = cell.locked;
      if (locked) {
        cell.highlighted = false;
      } else {
        cell.highlighted = true;
        cell.playedBy = playerId;
      }
      cell.locked = true;
      cells.push(cell);
    }
    return cells;
  }

  // Method to determine the sum of values of letters on a rack
  calculateRackValue(rack) {
    if (!rack || rack.length === 0) {
      return 0;
    }
    let sum = 0;
    for (const ch of rack) {
      sum += grid.tiles[ch];
    }
    return sum;
  }

  ////////// Codes for manual placing of tiles on the board ////////////////////

  /**
   *
   * @param {object} param0 {row, col}
   * @returns -1 if outbound, 0 if deselected or 1 if selected
   */
  select({ row, col }) {
    const pos = { row, col };
    if (!this.inbounds(pos)) {
      return -1;
    }
    if (this.getCell(pos).locked) {
      //Can't change tile of locked cell. Reset selectedPos
      this.deselect();
      return 0;
    }
    if (this.selectedPos.row === row && this.selectedPos.col === col) {
      //Same pos reselected, deselect
      this.deselect();
      return 0;
    }
    if (!this.getCell(pos).locked) {
      if (this.selectedPos.row > -1) this.prevSelectedPos = this.selectedPos;
      this.selectedPos = pos;
      return 1;
    }
    return -1;
  }

  deselect() {
    this.prevSelectedPos = null;
    this.selectedPos = { row: -1, col: -1 };
  }

  relocate({ fromRow, fromCol, toRow, toCol }) {
    const fromCell = this.getCell({ row: fromRow, col: fromCol });
    const toCell = this.getCell({ row: toRow, col: toCol });
    if (this.isFilled(toCell)) {
      return;
    }
    //swap contents
    toCell.letter = fromCell.letter;
    toCell.blank = fromCell.blank;
    //reset source cell
    fromCell.letter = null;
    fromCell.blank = false;
    for (const pos of this.newTiles) {
      if (pos.row === fromCell.row && pos.col === fromCell.col) {
        pos.row = toRow;
        pos.col = toCol;
        break;
      }
    }
    return this.validate();
  }

  recallAll() {
    if (this.newTiles.length === 0) {
      return;
    }
    const recalledCells = [];
    while (this.newTiles.length > 0) {
      const cell = this.newTiles.pop();
      this.getCell({ row: cell.row, col: cell.col }).letter = null;
      this.getCell({ row: cell.row, col: cell.col }).blank = false;
      recalledCells.push(cell);
    }
    this.deselect();
    return { ...this.validate(), recalledCells };
  }

  recallLetter({ row, col }) {
    if (this.inbounds({ row, col }) && !this.getCell({ row, col }).locked) {
      this.getCell({ row, col }).letter = null;
      this.getCell({ row, col }).blank = false;
      for (let index = 0; index < this.newTiles.length; index++) {
        if (
          this.newTiles[index].row === row &&
          this.newTiles[index].col === col
        ) {
          this.newTiles.splice(index, 1);
          break;
        }
      }
    }
    this.deselect();
    return this.validate();
  }

  // This method enables player to place a letter in a box is not locked
  setLetter({ row, col, letter, blank }) {
    const outbound = !this.inbounds({ row, col });
    const locked = !outbound && this.getCell({ row, col }).locked;
    const invalidLetter = !"ABCDEFGHIJKLMNOPQRSTUVWXYZ".includes(letter);

    if (outbound || locked || invalidLetter) {
      let errMsg = outbound
        ? "Invalid position"
        : locked
        ? "Position is not empty"
        : "Invalid letter";

      return {
        valid: false,
        message: errMsg + ". Letter not placed",
        testNo: 0,
        points: 0,
      };
    }

    this.data[row][col].letter = letter;
    if (blank) {
      this.data[row][col].blank = blank;
    }
    this.newTiles.push({ row, col, letter, blank });
    return this.validate();
  }

  validate() {
    this.legalMove = false;
    this.moveStartPos = null;
    this.moveEndPos = null;
    this.move = null;
    if (this.newTiles.length === 0) {
      // no new letter placed on the board
      return {
        valid: false,
        message: "no new letter placed on the board",
        testNo: 1,
        points: 0,
      };
    }
    if (this.isCenterEmpty()) {
      // a letter must be placed at the centre in the first move.
      return {
        valid: false,
        message: "Center tile cannot be empty",
        testNo: 2,
        points: 0,
      };
    }
    const letterCount = this.getCount();
    if (this.newTiles.length === 1 && letterCount === 1) {
      // Placed first letter of a move
      return {
        valid: false,
        message: "One letter word not allowed",
        testNo: 3,
        points: 0,
      };
    }

    if (this.newTiles.length < letterCount) {
      // Old letter(s) on board. Check if one of the letters is anchored
      let anchored = false;
      for (const pos of this.newTiles) {
        if (this.isAnchor({ row: pos.row, col: pos.col })) {
          anchored = true;
          break;
        }
      }
      if (!anchored) {
        //At least one of the new letters must must touch old tiles
        return {
          valid: false,
          message: "New tile must touch old tiles",
          testNo: 4,
          points: 0,
        };
      }
    }
    if (!this.inline()) {
      return {
        valid: false,
        message: "Tiles must be on a straight line",
        testNo: 5,
        points: 0,
      };
    }

    if (this.newTiles.length === 1) {
      const result = this.extract(this.newTiles[0]);
      if (result.valid) {
        this.legalMove = true;
        this.move = result;
        this.moveStartPos = {
          row: result.cells[0].row,
          col: result.cells[0].col,
        };
        this.moveEndPos = {
          row: result.cells[result.cells.length - 1].row,
          col: result.cells[result.cells.length - 1].col,
        };
      }
      return result;
    }

    // Check for gap between letters
    const continousCells = this.getContinous();
    if (!continousCells) {
      // Gap exists
      return {
        valid: false,
        message: "Spaces between tiles are not allowed",
        testNo: 6,
        points: 0,
      };
    }
    // If we get here, letter placement is valid
    //
    const move = this.createLegalMove(continousCells);
    if (move.valid) {
      this.legalMove = true;
      this.move = move;
    }
    if (continousCells.length > 0) {
      this.moveStartPos = {
        row: continousCells[0].row,
        col: continousCells[0].col,
      };
      this.moveEndPos = {
        row: continousCells[continousCells.length - 1].row,
        col: continousCells[continousCells.length - 1].col,
      };
    }
    return move;
  }

  getContinous() {
    let startRow = 14;
    let endRow = 0;
    let startCol = 14;
    let endCol = 0;
    for (const pos of this.newTiles) {
      if (pos.row < startRow) {
        startRow = pos.row;
      }
      if (pos.row > endRow) {
        endRow = pos.row;
      }
      if (pos.col < startCol) {
        startCol = pos.col;
      }
      if (pos.col > endCol) {
        endCol = pos.col;
      }
    }
    const cells = [];
    if (startRow === endRow) {
      // Tiles played across

      //Check if there is a letter before the startCol;
      while (this.isFilled({ row: startRow, col: startCol - 1 })) {
        startCol--;
      }
      //Check if there is a letter after the endCol;
      while (this.isFilled({ row: startRow, col: endCol + 1 })) {
        endCol++;
      }

      while (endCol >= startCol) {
        const pos = { row: startRow, col: startCol };
        if (this.isEmpty(pos)) {
          return;
        }
        cells.push(this.getCell(pos));
        startCol++;
      }
    } else {
      //Check if there is a letter before the startRow;
      while (this.isFilled({ row: startRow - 1, col: startCol })) {
        startRow--;
      }
      //Check if there is a letter after the endRow;
      while (this.isFilled({ row: endRow + 1, col: startCol })) {
        endRow++;
      }

      while (endRow >= startRow) {
        const pos = { row: startRow, col: startCol };
        if (this.isEmpty(pos)) {
          return;
        }
        cells.push(this.getCell(pos));
        startRow++;
      }
    }
    return cells;
  }

  // Extract words from an array of continous non-empty cells
  createLegalMove(cells) {
    const wordData = [];
    let word = "";
    let points = 0;
    for (const cell of cells) {
      word = word + cell.letter;
      const otherWord = this.getOtherWordFormed(cell);
      if (otherWord) {
        points += otherWord.points;
        wordData.push(otherWord);
      }
    }
    const point = this.calculatePoints(cells);
    points += point;
    wordData.push({ word: word.toUpperCase(), points: point });

    // Check if all words formed are valid
    const invalidWords = [];
    for (const wd of wordData) {
      if (!this.dictionary.isWord(wd.word)) {
        invalidWords.push(wd.word);
      }
    }
    if (invalidWords.length > 0) {
      return {
        valid: false,
        message: "Invalid move",
        testNo: 7,
        cells,
        word: invalidWords[0],
        points: 0,
        invalidWords,
      };
    }
    return {
      valid: true,
      message: "Valid move",
      testNo: 7,
      cells,
      word: word.toUpperCase(),
      points,
      bingo: this.isBingo(cells),
      wordData,
    };
  }

  // Extract words formed from a given cell
  extract(cell) {
    if (!cell || !this.inbounds({ row: cell.row, col: cell.col })) {
      return {
        valid: false,
        message: "In valid cell",
        testNo: 7,
        points: 0,
      };
    }
    let points = 0;
    const wordData = [];
    const invalidWords = [];
    let cells = null;
    let word = "";
    for (const direction of ["ACROSS", "DOWN"]) {
      this.direction = direction;
      let scanPos = { row: cell.row, col: cell.col };
      let list = [];
      let partialWord = "";
      while (this.isFilled(this.beforeCross(scanPos))) {
        scanPos = this.beforeCross(scanPos);
        const scanCell = this.getCell(scanPos);
        list.unshift({
          row: scanCell.row,
          col: scanCell.col,
          letter: scanCell.letter,
          blank: scanCell.blank,
        });
        partialWord = scanCell.letter + partialWord;
      }
      list.push({
        row: cell.row,
        col: cell.col,
        letter: cell.letter,
        blank: cell.blank ? cell.blank : false,
      });
      partialWord = partialWord + cell.letter;
      scanPos = { row: cell.row, col: cell.col };
      while (this.isFilled(this.afterCross(scanPos))) {
        scanPos = this.afterCross(scanPos);
        const scanCell = this.getCell(scanPos);
        list.push({
          row: scanCell.row,
          col: scanCell.col,
          letter: scanCell.letter,
          blank: scanCell.blank,
        });
        partialWord = partialWord + scanCell.letter;
      }
      if (list.length > 1) {
        word = partialWord.toUpperCase();
        const point = this.calculatePoints(list);
        if (!this.dictionary.isWord(word)) {
          invalidWords.push(word);
        }
        points += point;
        wordData.push({ word, points: point });
        cells = list;
      }
    }
    if (!cells) {
      //No a valid move found for the single letter, only letter on the board
      return {
        valid: false,
        message: "No word formed",
        testNo: 7,
        points: 0,
      };
    }
    const valid = invalidWords.length === 0;
    if (valid) {
      return {
        valid,
        message: "Valid move",
        testNo: 7,
        cells,
        word,
        points,
        bingo: false,
        wordData,
      };
    }
    return {
      valid,
      message: "Invalid move",
      testNo: 7,
      cells,
      word: invalidWords[0],
      points: 0,
      invalidWords,
    };
  }

  isLocked({ row, col }) {
    const cell = this.getCell({ row, col });
    if (cell) {
      return cell.locked;
    }
    return false;
  }

  isCenterEmpty() {
    return this.isEmpty(this.centerPos);
  }

  // This function checks to see if letters are placed on a straight line
  inline() {
    if (this.newTiles.length === 0) {
      this.direction = null;
      return false;
    }
    if (this.length === 1) {
      this.direction = null;
      return true;
    }
    let across = true; // true if letters placed on the same row
    let down = true; // true if letters place on the same col

    for (const pos of this.newTiles) {
      const firstRow = this.newTiles[0].row;
      const firstCol = this.newTiles[0].col;
      if (pos.row !== firstRow) {
        across = false;
      }
      if (pos.col !== firstCol) {
        down = false;
      }
    }
    if (across) {
      this.direction = "ACROSS";
      return true;
    }
    if (down) {
      this.direction = "DOWN";
      return true;
    }
    this.direction = null;
    return false;
  }

  // This function checks if location is an anchor, that's, it has at least one locked cell around it.
  isAnchor({ row, col }) {
    const left = this.isLocked({ row, col: col - 1 });
    const right = this.isLocked({ row, col: col + 1 });
    const top = this.isLocked({ row: row - 1, col });
    const bottom = this.isLocked({ row: row + 1, col });
    return left || right || top || bottom;
  }

  //Return number of tiles on the board
  getCount() {
    let count = 0;
    for (let row = 0; row < Board.size; row++) {
      for (let col = 0; col < Board.size; col++) {
        if (this.data[row][col].letter) {
          count++;
        }
      }
    }
    return count;
  }

  // Extract words formed from a given location
  extractWords({ row, col }) {
    if (!this.isFilled({ row, col })) {
      return [];
    }
    const result = [];
    let word = "";
    for (const direction of ["DOWN", "ACROSS"]) {
      this.direction = direction;
      let scanPos = { row, col };
      let partialWord = "";
      while (this.isFilled(this.beforeCross(scanPos))) {
        scanPos = this.beforeCross(scanPos);
        const scanCell = this.getCell(scanPos);
        partialWord = scanCell.letter + partialWord;
      }
      partialWord = partialWord + this.getCell({ row, col }).letter;
      scanPos = { row, col };
      while (this.isFilled(this.afterCross(scanPos))) {
        scanPos = this.afterCross(scanPos);
        const scanCell = this.getCell(scanPos);
        partialWord = partialWord + scanCell.letter;
      }
      word = partialWord.toUpperCase();

      if (word.trim().length > 1) {
        const meaning = this.dictionary.getMeaning(word);
        result.push({
          word,
          meaning,
        });
      }
    }
    return result;
  }
  before({ row, col }) {
    if (this.direction === "ACROSS") {
      return { row, col: col - 1 };
    }
    return { row: row - 1, col };
  }

  after({ row, col }) {
    if (this.direction === "ACROSS") {
      return { row, col: col + 1 };
    }
    return { row: row + 1, col };
  }

  beforeCross({ row, col }) {
    if (this.direction === "ACROSS") {
      return { row: row - 1, col };
    }
    return { row, col: col - 1 };
  }

  afterCross({ row, col }) {
    if (this.direction === "ACROSS") {
      return { row: row + 1, col };
    }
    return { row, col: col + 1 };
  }
}

module.exports = Board;
