import Board from "./Board";
const grid = require("../assets/gridData.json");

export default class Solver {
  direction; // ACROSS or DOWN
  constructor(dictionary, board, rack) {
    this.dictionary = dictionary;
    this.board = board.copy();
    this.rack = [];
    this.words = [];
    this.legalMoves = [];
    this.letterArray = [];
    this.legalMovePositions = [];
    for (let letter of rack) {
      if (letter) {
        this.rack.push(letter);
      }
    }
    this.checkResults = {};
    this.bestMove = null;
    this.bestPoints = 0;
  }

  contains(posArray, pos) {
    for (const p of posArray) {
      if (p.row === pos.row && p.col === pos.col) {
        return true;
      }
    }
    return false;
  }

  getKey({ row, col }) {
    return "" + row + col;
  }

  indexOfBlank() {
    for (let index = 0; index < this.rack.length; index++) {
      if (this.rack[index] === "*") {
        return index;
      }
    }
    return -1;
  }

  removeLetter(ch) {
    const index = this.rack.indexOf(ch);
    if (index > -1) {
      this.rack.splice(index, 1);
    }
  }

  before(row, col) {
    if (this.direction === "ACROSS") {
      return { row, col: col - 1 };
    }
    return { row: row - 1, col };
  }

  after(row, col) {
    if (this.direction === "ACROSS") {
      return { row, col: col + 1 };
    }
    return { row: row + 1, col };
  }

  beforeCross(row, col) {
    if (this.direction === "ACROSS") {
      return { row: row - 1, col };
    }
    return { row, col: col - 1 };
  }
  afterCross(row, col) {
    if (this.dictionary === "ACROSS") {
      return { row: row + 1, col };
    }
    return { row, col: col + 1 };
  }
  getAnchors() {
    const pos = this.board.getAllPositions();
    const anchors = [];
    for (let p of pos) {
      const row = p.row;
      const col = p.col;
      const empty = this.board.isEmpty(row, col);

      const neighborFilled =
        this.board.isFilled(this.before(row, col)) ||
        this.board.isFilled(this.after(row, col)) ||
        this.board.isFilled(this.beforeCross(row, col)) ||
        this.board.isFilled(this.afterCross(row, col));
      if (empty && neighborFilled) {
        anchors.push(p);
      }
    }
    return anchors;
  }

  crossCheck() {
    this.checkResults = {};
    const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

    for (let pos of this.board.getAllPositions()) {
      if (this.board.isFilled(pos)) {
        continue;
      }
      let legalLetters = [];
      const letterBefore = [];
      const letterAfter = [];
      let scanPosition = { row: pos.row, col: pos.col };

      while (
        this.board.isFilled(
          this.beforeCross(scanPosition.row, scanPosition.col)
        )
      ) {
        scanPosition = this.beforeCross(scanPosition.row, scanPosition.col);
        const cell = this.board.getCell(scanPosition.row, scanPosition.col);
        letterBefore.unshift(cell.letter);
      }
      scanPosition = { row: pos.row, col: pos.col };

      while (
        this.board.isFilled(this.afterCross(scanPosition.row, scanPosition.col))
      ) {
        scanPosition = this.afterCross(scanPosition.row, scanPosition.col);
        const cell = this.board.getCell(scanPosition.row, scanPosition.col);
        letterAfter.push(cell.letter);
      }

      if (letterBefore.length === 0 && letterAfter.length === 0) {
        legalLetters = [...LETTERS];
      } else {
        for (const char of LETTERS) {
          const word = [...letterBefore, char, ...letterAfter];
          if (this.dictionary.isWord(word.join(""))) {
            legalLetters.push(char);
          }
        }
      }
      this.checkResults[this.getKey(pos)] = legalLetters;
    }
  }

  isValidPlacement(pos, ch) {
    const key = this.getKey(pos);
    if (!this.checkResults[key]) {
      return false;
    }
    return this.checkResults[key].includes(ch);
  }

  setCellPosition(cells, pos) {
    const data = [];
    let index = cells.length - 1;
    let tempPos = { row: pos.row, col: pos.col };
    while (index >= 0) {
      const d = { ...cells[index], row: tempPos.row, col: tempPos.col };
      data.unshift(d);
      cells[index].row = tempPos.row;
      cells[index].col = tempPos.col;
      index--;
      tempPos = this.before(tempPos.row, tempPos.col);
    }
    return data;
  }

  setRack(rack) {
    this.rack.length = 0;
    for (let letter of rack) {
      if (letter) {
        this.rack.push(letter);
      }
    }
  }

  findFirstMoves(rack) {
    const sb = [];
    for (let letter of rack) {
      if (letter) {
        sb.push(letter);
      }
    }

    this.words.length = 0;
    this.legalMoves.length = 0;

    this.letterArray.length = 0;
    const letters = sb.join("").toUpperCase();
    this.letterArray = [...letters];
    this.findA(this.dictionary.root, [], 0);

    let counter = 0;
    while (counter < 2) {
      let center = Math.floor(Board.size / 2); // Center position.
      for (const str of this.words) {
        let selectedMove = null;
        let points = 0;
        let cPos = { row: center, col: center };
        for (let index = 0; index < str.length; index++) {
          const tiles = this.createFirstMoveLetterPositions(str, counter === 0);
          if (tiles.length > 0) {
            const move = this.createLegalMove(tiles);
            if (move.points > points) {
              selectedMove = move;
            }
          }
          if (counter === 0) {
            cPos = this.scanLeft(cPos);
          } else {
            cPos = this.scanUp(cPos);
          }
        }

        if (selectedMove) {
          this.legalMoves.push(selectedMove);
        }
      }
      counter++;
    }
  }

  findMoves(rack) {
    this.setRack(rack);
    if (this.board.isBoardEmpty()) {
      this.findFirstMoves(this.rack);
    } else {
      this.find();
    }
    this.bestPoints = 0;
    for (const move of this.legalMoves) {
      if (move.points > this.bestPoints) {
        this.bestPoints = move.points;
        this.bestMove = move;
      }
    }
    this.legalMovePositions = this.getLegalMovePositions();
  }

  find() {
    this.legalMoves.length = 0;
    const directions = ["ACROSS", "DOWN"];
    for (const direction of directions) {
      this.direction = direction;
      const pos = this.getAnchors();
      const word = [];
      this.crossCheck();
      for (const p of pos) {
        if (this.board.isFilled(this.before(p.row, p.col))) {
          let scanPos = this.before(p.row, p.col);
          let copy = this.board.getCell(scanPos.row, scanPos.col).copy();
          let cell = {
            letter: copy.letter,
            row: scanPos.row,
            col: scanPos.col,
            blank: copy.blank,
          };
          const cells = [];
          cells.unshift(cell);
          word.unshift(cell.letter);
          while (this.board.isFilled(this.before(scanPos.row, scanPos.col))) {
            scanPos = this.before(scanPos.row, scanPos.col);
            copy = this.board.getCell(scanPos.row, scanPos.col).copy();
            cell = {
              letter: copy.letter,
              row: scanPos.row,
              col: scanPos.col,
              blank: copy.blank,
            };
            cells.unshift(cell);
            word.unshift(cell.letter);
          }
          const currentNode = this.dictionary.find(word.join(""));
          if (currentNode) {
            this.extendAfter(currentNode, cells, p, cells.length, false);
          }
        } else {
          let distance = 0;
          let tempPosition = p;
          while (
            this.board.isEmpty(
              this.before(tempPosition.row, tempPosition.col)
            ) &&
            !this.contains(pos, this.before(tempPosition.row, tempPosition.col))
          ) {
            distance++;
            tempPosition = this.before(tempPosition.row, tempPosition.col);
          }
          const cells = [];
          this.beforePart(this.dictionary.root, cells, p, 0, distance);
        }
      }
    }
  }

  beforePart(currentNode, prefix, position, depth, limit) {
    this.extendAfter(currentNode, prefix, position, depth, false);
    if (limit > 0) {
      const keys = Object.keys(currentNode.children);
      for (const ch of keys) {
        const blankIndex = this.indexOfBlank();
        if (this.rack.includes(ch) || blankIndex != -1) {
          let blankUsed = false;
          if (!this.rack.includes(ch)) {
            this.rack[blankIndex] = ch;
            blankUsed = true;
          }
          const tile = {
            letter: ch,
            row: position.row,
            col: position.col,
            blank: false,
          };
          this.removeLetter(ch);
          if (blankUsed) {
            tile.blank = true;
          }
          prefix.push(tile);
          this.beforePart(
            currentNode.children[ch],
            prefix,
            position,
            depth + 1,
            limit - 1
          );
          prefix.splice(depth, 1);
          this.rack.push(ch);
          if (blankUsed) {
            this.rack[this.rack.length - 1] = "*";
          }
        }
      }
    }
  }

  extendAfter(currentNode, prefix, nextPosition, depth, filled) {
    const sb = [];
    for (const cell of prefix) {
      if (cell.letter) {
        sb.push(cell.letter);
      }
    }
    const checkedCells = this.doubleCheck(
      prefix,
      this.before(nextPosition.row, nextPosition.col)
    );
    const valid =
      !this.board.isFilled(nextPosition) &&
      currentNode.isEndOfWord &&
      filled &&
      this.dictionary.isWord(sb.join("")) &&
      checkedCells;

    if (valid) {
      this.legalMoves.push(this.createLegalMove([...checkedCells]));
    }
    if (this.board.inbounds(nextPosition.row, nextPosition.col)) {
      if (this.board.isEmpty(nextPosition.row, nextPosition.col)) {
        const keys = Object.keys(currentNode.children);
        for (const ch of keys) {
          const blankIndex = this.indexOfBlank();
          if (
            (this.rack.includes(ch) || blankIndex != -1) &&
            this.isValidPlacement(nextPosition, ch)
          ) {
            let blankUsed = false;
            if (!this.rack.includes(ch)) {
              this.rack[blankIndex] = ch;
              blankUsed = true;
            }
            const tile = {
              letter: ch,
              row: nextPosition.row,
              col: nextPosition.col,
              blank: false,
            };
            this.removeLetter(ch);
            if (blankUsed) {
              tile.blank = true;
            }
            prefix.push(tile);
            this.extendAfter(
              currentNode.children[ch],
              prefix,
              this.after(nextPosition.row, nextPosition.col),
              depth + 0,
              true
            );
            prefix.splice(depth, 1);
            this.rack.push(ch);
            if (blankUsed) {
              this.rack[this.rack.length - 1] = "*";
            }
          }
        }
      } else {
        const copy = this.board.getCell(nextPosition.row, nextPosition.col);
        const ch = copy.letter;
        const tile = {
          letter: ch,
          row: nextPosition.row,
          col: nextPosition.col,
          blank: copy.blank,
        };

        if (currentNode.children[ch]) {
          prefix.push(tile);
          this.extendAfter(
            currentNode.children[ch],
            prefix,
            this.after(nextPosition.row, nextPosition.col),
            depth + 1,
            true
          );
          prefix.splice(depth, 1);
        }
      }
    }
  }

  // // obtains word the tile is found in.
  // // Across means tiles are played on the same row.
  getWord(cell, across) {
    if (!cell || !this.board.inbounds(cell.row, cell.col)) {
      return null;
    }
    const pos = { row: cell.row, col: cell.col };
    if (!across) {
      const word = [];
      let scanPosition = pos;
      while (this.board.isFilled(this.scanLeft(scanPosition))) {
        scanPosition = this.scanLeft(scanPosition);
        const scanTile = this.board
          .getCell(scanPosition.row, scanPosition.col)
          .copy();
        word.unshift(scanTile.letter);
      }

      word.push(cell.letter);
      scanPosition = pos;
      while (this.board.isFilled(this.scanRight(scanPosition))) {
        scanPosition = this.scanRight(scanPosition);
        const scanTile = this.board
          .getCell(scanPosition.row, scanPosition.col)
          .copy();
        word.push(scanTile.letter);
      }
      if (word.length === 1) {
        return word[0];
      } else if (this.dictionary.isWord(word.join(""))) {
        return word.join("");
      }
    } else {
      const word = [];
      let scanPosition = pos;
      while (this.board.isFilled(this.scanUp(scanPosition))) {
        scanPosition = this.scanUp(scanPosition);
        const scanTile = this.board
          .getCell(scanPosition.row, scanPosition.col)
          .copy();
        word.unshift(scanTile.letter);
      }
      word.push(cell.letter);
      scanPosition = pos;
      while (this.board.isFilled(this.scanDown(scanPosition))) {
        scanPosition = this.scanDown(scanPosition);
        const scanTile = this.board
          .getCell(scanPosition.row, scanPosition.col)
          .copy();
        word.push(scanTile.letter);
      }
      if (word.length === 1) {
        return word[0];
      } else if (this.dictionary.isWord(word.join(""))) {
        return word.join("");
      }
    }
    return null;
  }

  // // This method is the same as getWord method but it
  // // returns list of cells instead of strings
  getWordPositions(cell, across) {
    if (!cell || !this.board.inbounds(cell.row, cell.col)) {
      return null;
    }
    const pos = { row: cell.row, col: cell.col };
    if (!across) {
      const list = [];
      let scanPosition = pos;
      while (this.board.isFilled(this.scanLeft(scanPosition))) {
        scanPosition = this.scanLeft(scanPosition);
        const scanTile = this.board
          .getCell(scanPosition.row, scanPosition.col)
          .copy();
        list.unshift(scanTile);
      }
      list.push(cell);
      scanPosition = pos;
      while (this.board.isFilled(this.scanRight(scanPosition))) {
        scanPosition = this.scanRight(scanPosition);
        const scanTile = this.board
          .getCell(scanPosition.row, scanPosition.col)
          .copy();
        list.push(scanTile);
      }
      if (list.length > 1) {
        return list;
      }
    } else {
      const list = [];
      let scanPosition = pos;
      while (this.board.isFilled(this.scanUp(scanPosition))) {
        scanPosition = this.scanUp(scanPosition);
        const scanTile = this.board
          .getCell(scanPosition.row, scanPosition.col)
          .copy();
        list.unshift(scanTile);
      }
      list.push(cell);
      scanPosition = pos;
      while (this.board.isFilled(this.scanDown(scanPosition))) {
        scanPosition = this.scanDown(scanPosition);
        const scanTile = this.board
          .getCell(scanPosition.row, scanPosition.col)
          .copy();
        list.push(scanTile);
      }
      if (list.length > 1) return list;
    }
    return null;
  }

  // // To double check that the word played or generated is a valid word
  checkWord(cells, across) {
    if (across) {
      const word = [];
      let scanPosition = { row: cells[0].row, col: cells[0].col };
      while (this.board.isFilled(this.scanLeft(scanPosition))) {
        scanPosition = this.scanLeft(scanPosition);
        const letter = this.board.getCell(
          scanPosition.row,
          scanPosition.col
        ).letter;
        word.unshift(letter);
      }
      scanPosition = {
        row: cells[cells.length - 1].row,
        col: cells[cells.length - 1].col,
      };
      const length = word.length;
      while (this.board.isFilled(this.scanRight(scanPosition))) {
        scanPosition = this.scanRight(scanPosition);
        const letter = this.board.getCell(
          scanPosition.row,
          scanPosition.col
        ).letter;
        word.push(letter);
      }
      word.splice(length, 0, ...this.getText(cells)); // letters from the given cells in the middle
      return this.dictionary.isWord(word.join(""));
    } else {
      const word = [];
      let scanPosition = { row: cells[0].row, col: cells[0].col };
      while (this.board.isFilled(this.scanUp(scanPosition))) {
        scanPosition = this.scanUp(scanPosition);
        const letter = this.board.getCell(
          scanPosition.row,
          scanPosition.col
        ).letter;
        word.unshift(letter);
      }
      scanPosition = {
        row: cells[cells.length - 1].row,
        col: cells[cells.length - 1].col,
      };
      const length = word.length;
      while (this.board.isFilled(this.scanDown(scanPosition))) {
        scanPosition = this.scanDown(scanPosition);
        const letter = this.board.getCell(
          scanPosition.row,
          scanPosition.col
        ).letter;
        word.push(letter);
      }
      word.splice(length, 0, ...this.getText(cells)); // letters from the given cells in the middle
      return this.dictionary.isWord(word.join(""));
    }
  }

  doubleCheck(cells, pos) {
    if (cells.length === 0) {
      return null;
    }

    cells = this.setCellPosition(cells, pos);
    let sameRow = true; // word played on same row but different columns
    const row = cells[0].row;
    for (const cell of cells) {
      if (cell.row !== row) {
        sameRow = false;
        break;
      }
    }
    if (!this.checkWord(cells, sameRow)) {
      return null;
    }
    for (const cell of cells) {
      if (this.board.getCell(cell.row, cell.col).locked) {
        continue;
      }
      if (!this.getWord(cell, sameRow)) {
        return null;
      }
    }
    return cells;
  }

  createLegalMove(cells) {
    let sameRow = true; // word played on same row but different columns
    const row = cells[0].row;
    for (const cell of cells) {
      if (cell.row !== row) {
        sameRow = false;
        break;
      }
    }
    let points = 0;
    const wordData = [];
    let wd = this.#createWordData(cells);
    points += wd.points;
    wordData.push(wd);
    for (const cell of cells) {
      if (this.board.getCell(cell.row, cell.col).locked) {
        continue;
      }
      const tempList = this.getWordPositions(cell, sameRow);
      if (tempList) {
        wd = this.#createWordData(tempList);
        points += wd.points;
        wordData.push(wd);
      }
    }
    return {
      cells,
      word: this.getText(cells),
      points,
      bingo: this.isBingo(cells),
      wordData,
    };
  }

  calculatePoints(tiles) {
    let points = 0;
    let tripleWord = 0;
    let doubleWord = 0;

    for (const t of tiles) {
      let letter = t.letter.toUpperCase();
      if (t.blank) {
        letter = "*";
      }
      const pos = { row: t.row, col: t.col };
      const val = this.board.getCell(pos.row, pos.col).value;
      const locked = this.board.getCell(pos.row, pos.col).locked;
      if (val == grid.tripleWord) {
        if (!locked) {
          tripleWord++;
        }
        points += grid.tiles[letter];
      } else if (val == grid.doubleWord) {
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
    if (this.isBingo(tiles)) {
      points = points + 35;
    }
    return points;
  }

  #createWordData(cells) {
    const word = this.getText(cells);
    const points = this.calculatePoints(cells);
    return { word, points };
  }
  getText(cells) {
    const word = [];
    for (const cell of cells) {
      word.push(cell.letter);
    }
    return word.join("");
  }

  copyBoardAndMakeMove(move, board) {
    const b = board.copy();
    for (const cell of move.cells) {
      b.getCell(cell.row, cell.col).letter = cell.letter;
      b.getCell(cell.row, cell.col).blank = cell.blank;
    }
    return b;
  }

  makeMove(move) {
    for (const cell of move.cells) {
      this.board.getCell(cell.row, cell.col).letter = cell.letter;
      this.board.getCell(cell.row, cell.col).blank = cell.blank;
    }
    this.board.lockAll();
  }

  showMoves() {
    for (const legalMove of this.legalMoves) {
      const board = this.copyBoardAndMakeMove(legalMove, this.board);
      console.log(board.toString());
      console.log(legalMove.word, legalMove.points, legalMove);
    }
  }

  isBingo(cells) {
    let count = 0;
    for (const cell of cells) {
      if (!this.board.getCell(cell.row, cell.col).locked) {
        count++;
      }
    }
    return count == 7;
  }

  scanLeft({ row, col }) {
    return { row, col: col - 1 };
  }

  scanRight({ row, col }) {
    return { row, col: col + 1 };
  }

  scanUp({ row, col }) {
    return { row: row - 1, col };
  }

  scanDown({ row, col }) {
    return { row: row + 1, col };
  }

  findA(currentNode, prefix, depth) {
    if (currentNode.isEndOfWord) {
      this.words.push(prefix.join(""));
    }
    const keys = Object.keys(currentNode.children);
    for (const ch of keys) {
      const blankIndex = this.letterArray.indexOf("*");
      if (this.letterArray.includes(ch) || blankIndex !== -1) {
        let t = ch;
        let blankUsed = false;
        if (!this.letterArray.includes(ch)) {
          this.letterArray[blankIndex] = ch;
          t = ch.toLowerCase();
          blankUsed = true;
        }
        const index = this.letterArray.indexOf(ch);
        if (index > -1) {
          this.letterArray.splice(index, 1);
        }

        prefix.push(t);
        this.findA(currentNode.children[ch], prefix, depth + 1);
        prefix.splice(depth, 1);
        this.letterArray.push(ch);
        if (blankUsed) this.letterArray[this.letterArray.length - 1] = "*";
      }
    }
  }

  // This method creates array of tiles and ensures that tiles created have
  // in bound position and at least one of the tiles is placed at the center
  // of the board.
  createFirstMoveLetterPositions(letters, sameRow) {
    const lowerCaseLetters = "abcdefghijklmnopqrstuvwxyz"; //blank letters are represented in lower case
    const center = Math.floor(Board.size / 2);
    let currPosition = { row: center, col: center };
    const tiles = [];
    for (const ch of letters) {
      const t = {
        letter: ch.toUpperCase(),
        ...currPosition,
        blank: lowerCaseLetters.indexOf(ch) > -1,
      };
      tiles.push(t);
      if (sameRow) {
        currPosition = this.scanRight(currPosition);
      } else {
        currPosition = this.scanDown(currPosition);
      }
    }

    return tiles;
  }

  getLegalMovePositions() {
    const legalPos = [];
    if (this.board.isBoardEmpty()) {
      let length = 0;

      for (const move of this.legalMoves) {
        // Get the longest word.
        if (move.word.length > length) {
          length = move.word.length;
        }
      }
      const center = Math.floor(Board.size / 2); // Center position.
      const directions = ["ACROSS", "DOWN"];

      let nextPosition, prevPosition;
      for (const dir of directions) {
        if (dir === "ACROSS") {
          prevPosition =
            length == 7
              ? { row: center, col: center + 1 }
              : { row: center, col: center };
          nextPosition =
            length == 7
              ? { row: center, col: center - 1 }
              : { row: center, col: center };
        } else {
          prevPosition =
            length == 7
              ? { row: center + 1, col: center }
              : { row: center, col: center };
          nextPosition =
            length == 7
              ? { row: center - 1, col: center }
              : { row: center, col: center };
        }
        for (let index = 0; index < length; index++) {
          if (!this.contains(legalPos, prevPosition)) {
            legalPos.push(prevPosition);
          }
          if (!this.contains(legalPos, nextPosition)) {
            legalPos.push(nextPosition);
          }
          if (dir === "ACROSS") {
            prevPosition = this.scanLeft(prevPosition);
            nextPosition = this.scanRight(nextPosition);
          } else {
            prevPosition = this.scanUp(prevPosition);
            nextPosition = this.scanDown(nextPosition);
          }
        }
      }
    } else {
      for (const move of this.legalMoves) {
        for (const cell of move.cells) {
          const pos = { row: cell.row, col: cell.col };
          if (!this.contains(legalPos, pos)) {
            legalPos.push(pos);
          }
        }
      }
    }
    return legalPos;
  }
}
