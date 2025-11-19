const grid = require("./gridData.json");

class Solver {
  constructor(dictionary, board, rack) {
    this.dictionary = dictionary;
    this.board = board;
    this.rack = rack;
    this.checkResults = {};
    this.direction = null;
    this.counts = 0;
    this.legalMoves = [];
    this.longestWordLength = 0;
    this.longestWord = null;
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

  crossCheck() {
    this.checkResults = {};
    const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

    for (let pos of this.board.getAllPositions()) {
      if (this.board.isFilled(pos)) {
        continue;
      }
      let legalLetters = new Array();
      let lettersBefore = "";
      let lettersAfter = "";
      let scanPosition = pos;
      while (this.board.isFilled(this.beforeCross(scanPosition))) {
        scanPosition = this.beforeCross(scanPosition);
        const cell = this.board.getCell(scanPosition);
        lettersBefore = cell.letter + lettersBefore;
      }
      scanPosition = pos;
      while (this.board.isFilled(this.afterCross(scanPosition))) {
        scanPosition = this.afterCross(scanPosition);
        const cell = this.board.getCell(scanPosition);
        lettersAfter = lettersAfter + cell.letter;
      }

      if (lettersBefore.length === 0 && lettersAfter.length === 0) {
        legalLetters = [...LETTERS];
      } else {
        for (const char of LETTERS) {
          const word = lettersBefore + char + lettersAfter;
          if (this.dictionary.isWord(word)) {
            legalLetters.push(char);
          }
        }
      }
      this.checkResults[this.getKey(pos)] = legalLetters;
    }
  }

  getAnchors() {
    const anchors = [];
    for (let pos of this.board.getAllPositions()) {
      const empty = this.board.isEmpty(pos);
      const neighborFilled =
        this.board.isFilled(this.before(pos)) ||
        this.board.isFilled(this.after(pos)) ||
        this.board.isFilled(this.beforeCross(pos)) ||
        this.board.isFilled(this.afterCross(pos));
      if (empty && neighborFilled) {
        anchors.push(pos);
      }
    }
    return anchors;
  }

  beforePart(currentNode, prefix, position, limit) {
    this.extendAfter(currentNode, prefix, position, false);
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
          this.removeLetter(ch);
          let nextChar = ch;
          if (blankUsed) {
            nextChar = ch.toLowerCase();
          }
          this.beforePart(
            currentNode.children[ch],
            prefix + nextChar,
            position,
            limit - 1
          );
          this.rack.push(ch);
          if (blankUsed) {
            this.rack[this.rack.length - 1] = "*";
          }
        }
      }
    }
  }

  extendAfter(currentNode, prefix, nextPosition, filled) {
    const valid =
      !this.board.isFilled(nextPosition) && currentNode.isEndOfWord && filled;
    if (valid) {
      this.createLegalMove(prefix, this.before(nextPosition));
    }

    if (this.board.inbounds(nextPosition)) {
      if (this.board.isEmpty(nextPosition)) {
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
            this.removeLetter(ch);
            let nextChar = ch;
            if (blankUsed) {
              nextChar = ch.toLowerCase();
            }
            this.extendAfter(
              currentNode.children[ch],
              prefix + nextChar,
              this.after(nextPosition),
              true
            );
            this.rack.push(ch);
            if (blankUsed) {
              this.rack[this.rack.length - 1] = "*";
            }
          }
        }
      } else {
        const ch = this.board.getCell(nextPosition).letter;
        if (currentNode.children[ch]) {
          this.extendAfter(
            currentNode.children[ch],
            prefix + ch,
            this.after(nextPosition),
            true
          );
        }
      }
    }
  }

  //Find first moves if the board is empty
  findWords(partialWord, currentNode) {
    if (currentNode.isEndOfWord) {
      this.createLegalMove(partialWord, { row: 7, col: 7 });
    }
    const keys = Object.keys(currentNode.children);
    for (const ch of keys) {
      const blankIndex = this.indexOfBlank();
      if (this.rack.includes(ch) || blankIndex !== -1) {
        let blankUsed = false;
        if (!this.rack.includes(ch)) {
          this.rack[blankIndex] = ch;
          blankUsed = true;
        }
        this.removeLetter(ch);
        let nextChar = ch;
        if (blankUsed) {
          nextChar = ch.toLowerCase();
        }
        this.findWords(partialWord + nextChar, currentNode.children[ch]);
        this.rack.push(ch);
        if (blankUsed) {
          this.rack[this.rack.length - 1] = "*";
        }
      }
    }
  }

  find() {
    const directions = ["ACROSS", "DOWN"];
    for (const direction of directions) {
      this.direction = direction;
      const anchors = this.getAnchors();
      if (anchors.length === 0) {
        // board is empty - no tile has been played before. Find the first set of moves
        this.findWords("", this.dictionary.root);
        continue;
      }
      this.crossCheck();
      for (const anchor of anchors) {
        if (this.board.isFilled(this.before(anchor))) {
          let scanPos = this.before(anchor);
          let prefix = this.board.getCell(scanPos).letter;
          while (this.board.isFilled(this.before(scanPos))) {
            scanPos = this.before(scanPos);
            prefix = this.board.getCell(scanPos).letter + prefix;
          }
          const currentNode = this.dictionary.find(prefix.toUpperCase());
          if (currentNode) {
            this.extendAfter(currentNode, prefix, anchor, false);
          }
        } else {
          let distance = 0;
          let scanPos = anchor;
          while (
            this.board.isEmpty(this.before(scanPos)) &&
            !this.contains(anchors, this.before(scanPos))
          ) {
            distance++;
            scanPos = this.before(scanPos);
          }
          this.beforePart(this.dictionary.root, "", anchor, distance);
        }
      }
    }
  }

  getKey({ row, col }) {
    return "" + row + col;
  }

  removeLetter(ch) {
    const index = this.rack.indexOf(ch);
    if (index > -1) {
      this.rack.splice(index, 1);
    }
  }

  indexOfBlank() {
    for (let index = 0; index < this.rack.length; index++) {
      if (this.rack[index] === "*") {
        return index;
      }
    }
    return -1;
  }

  isValidPlacement(pos, ch) {
    const key = this.getKey(pos);
    if (!this.checkResults[key]) {
      return false;
    }
    return this.checkResults[key].includes(ch);
  }

  createLegalMove(word, lastPos) {
    const cells = [];
    const wordData = [];
    let points = 0;
    const lowerCaseLetters = "abcdefghijklmnopqrstuvwxyz"; //blank letters are represented in lower case
    if (word.length > this.longestWordLength) {
      this.longestWordLength = word.length;
      this.longestWord = word.toUpperCase();
    }
    let pos = lastPos;
    let wordIndex = word.length - 1;
    while (wordIndex > -1) {
      const blank = lowerCaseLetters.includes(word[wordIndex]);
      const cell = {
        row: pos.row,
        col: pos.col,
        letter: word[wordIndex],
        blank,
      };
      cells.unshift(cell);
      const otherWord = this.getOtherWordFormed(cell);
      if (otherWord) {
        points += otherWord.points;
        wordData.push(otherWord);
        if (!this.dictionary.isWord(otherWord.word)) {
          return;
        }
      }
      wordIndex--;
      pos = this.before(pos);
    }
    const point = this.calculatePoints(cells);
    points += point;
    wordData.push({ word: word.toUpperCase(), points: point });
    const move = {
      cells,
      word: word.toUpperCase(),
      points,
      bingo: this.isBingo(cells),
      wordData,
    };
    this.legalMoves.push(move);
  }

  makeMove(move) {
    const str = `Found a word: ${move.word} (${move.points})`;
    console.log(str);
    for (const wd of move.wordData) {
      console.log(`${wd.word} (${wd.points})`);
    }
    const b = this.board.copy();
    for (const cell of move.cells) {
      b.setCell(cell);
    }
    return b;
  }

  showMoves() {
    for (const legalMove of this.legalMoves) {
      const board = this.makeMove(legalMove);
      console.log(board.toString());
    }
  }

  //Obtain other word formed by placing a particular letter on the board.
  getOtherWordFormed(cell) {
    if (!cell) {
      return;
    }
    const pos = { row: cell.row, col: cell.col };
    if (!this.board.inbounds(pos) || this.board.getCell(pos).locked) {
      return;
    }
    let partialWord = "";
    const list = [];
    let scanPosition = pos;
    while (this.board.isFilled(this.beforeCross(scanPosition))) {
      scanPosition = this.beforeCross(scanPosition);
      const scanCell = this.board.getCell(scanPosition);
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
    while (this.board.isFilled(this.afterCross(scanPosition))) {
      scanPosition = this.afterCross(scanPosition);
      const scanCell = this.board.getCell(scanPosition);
      list.push({
        row: scanCell.row,
        col: scanCell.col,
        letter: scanCell.letter,
      });
      partialWord = partialWord + scanCell.letter;
    }

    if (list.length > 1) {
      const points = this.calculatePoints(list);
      // console.log(partialWord, points, list);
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
      const blank = cell.blank || this.board.getCell(pos).blank;
      if (blank) {
        letter = "*";
      }
      const val = this.board.getCell(pos).value;
      const locked = this.board.getCell(pos).locked;
      if (val === grid.tripleWord) {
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
    if (this.isBingo(cells)) {
      points = points + 35;
    }
    return points;
  }

  isBingo(cells) {
    let count = 0;
    for (const cell of cells) {
      const pos = { row: cell.row, col: cell.col };
      if (!this.board.getCell(pos).locked) {
        count++;
      }
    }
    return count == 7;
  }

  contains(posArray, pos) {
    for (const p of posArray) {
      if (p.row === pos.row && p.col === pos.col) {
        return true;
      }
    }
    return false;
  }

  getLegalMovePositions() {
    const legalPos = [];
    if (this.board.isBoardEmpty()) {
      const directions = ["ACROSS", "DOWN"];
      for (const dir of directions) {
        this.direction = dir;
        let count = 0;
        this.direction = dir;
        const centerPos = { row: 7, col: 7 };
        let nextPos = centerPos; // Player places the first letter in the center of the board
        let prevPos = centerPos; // Player places the last letter in the centre of the board
        legalPos.push(centerPos);
        while (count < this.longestWordLength - 1) {
          nextPos = this.after(nextPos);
          legalPos.push(nextPos);
          prevPos = this.before(prevPos);
          legalPos.push(prevPos);
          count++;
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
    const board = this.board.copy();
    for (let x of legalPos) {
      const cell = board.getCell(x);
      if (!cell.locked) board.data[x.row][x.col].letter = "?";
    }
    //console.log(board.toString());
    return legalPos;
  }
}

module.exports = Solver;
