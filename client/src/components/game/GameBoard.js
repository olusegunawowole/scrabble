import { useState, useRef, useEffect, useContext } from "react";
import GameContext from "../../contexts/GameContext";
import BlankTileReplacer from "./BlankTileReplacer";
import TileBag from "./TileBag";
import Dictionary from "./Dictionary";
const grid = require("../../assets/gridData.json");

const boardSize = 605;

//Reference: https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio
function resizeCanvas(canvas) {
  const width = canvas.width;
  const height = canvas.height;

  //Set display size (css pixels).
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  // Set actual size in memory (scaled to account for extra pixel density).
  const scale = window.devicePixelRatio;
  canvas.width = Math.floor(width * scale);
  canvas.height = Math.floor(height * scale);
  const ctx = canvas.getContext("2d");

  // Normalize coordinate system to use CSS pixels.
  ctx.scale(scale, scale);
}
const getX = (col) => {
  return (grid.square + grid.spacing) * col + 8.5;
};
const getY = (row) => {
  return (grid.square + grid.spacing) * row + 8.5;
};
const drawValidation = (ctx, startPos, isLegalMove) => {
  if (!startPos) {
    return;
  }
  const x = getX(startPos.col);
  const y = getY(startPos.row);

  ctx.save();
  ctx.translate(x, y);
  if (isLegalMove) {
    ctx.fillStyle = " #008000";
    ctx.beginPath();
    ctx.arc(3, 3, 10, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = " #FFFFFF";
    ctx.font = "bold 18px Arial";
    ctx.fillText("\u2713", -4.5, 8.5);
  } else {
    ctx.fillStyle = " #FF0000";
    ctx.beginPath();
    ctx.arc(3, 3, 10, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = " #FFFFFF";
    ctx.font = "bold 20px Arial";
    ctx.fillText("x", -2.5, 8.5);
  }
  ctx.restore();
};
const drawPoint = (ctx, endPos, bgColor, points) => {
  if (!endPos || !points) {
    return;
  }
  ctx.save();
  const x = getX(endPos.col);
  const y = getY(endPos.row);
  ctx.translate(x, y);
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  const tileSize = grid.square + 5;
  ctx.arc(tileSize - 10 + 10, tileSize - 10 + 10, 10, 0, 2 * Math.PI);
  ctx.fill();
  ctx.fillStyle = " #FFFFFF";
  ctx.font = "bold 9px Arial";
  if (points < 10) ctx.fillText(points, tileSize - 3, tileSize + 3);
  else if (points < 100) ctx.fillText(points, tileSize - 5.5, tileSize + 3);
  else ctx.fillText(points, tileSize - 7.5, tileSize + 2);
  ctx.restore();
};
const drawPoints = ({
  ctx,
  currentMoveEndPos,
  currentMovePoints,
  prevMoveEndPos,
  prevMovePoints,
}) => {
  if (!currentMoveEndPos && !prevMoveEndPos) {
    return;
  }
  if (!currentMoveEndPos && prevMoveEndPos) {
    drawPoint(ctx, prevMoveEndPos, "red", prevMovePoints);
  } else if (currentMoveEndPos && !prevMoveEndPos) {
    drawPoint(ctx, currentMoveEndPos, "blue", currentMovePoints);
  } else {
    if (
      currentMoveEndPos.row === prevMoveEndPos.row &&
      currentMoveEndPos.col === prevMoveEndPos.col
    ) {
      drawPoint(ctx, currentMoveEndPos, "blue", currentMovePoints);
    } else {
      drawPoint(ctx, currentMoveEndPos, "blue", currentMovePoints);
      drawPoint(ctx, prevMoveEndPos, "red", prevMovePoints);
    }
  }
};
const drawHindsights = ({ ctx, move, size }) => {
  if (!move || move.cells.length === 0) {
    return;
  }
  const x = 0;
  const y = 0;
  const cells = move.cells;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
  ctx.beginPath();
  ctx.rect(0, 0, size, size);
  ctx.fill();
  ctx.lineWidth = grid.lineWidth;
  ctx.strokeStyle = " #FFFFFF";

  for (const cell of cells) {
    drawTile({
      ctx,
      letter: cell.letter,
      x: getX(cell.col),
      y: getY(cell.row),
      highlight: cell.highlight,
      blank: cell.blank,
    });
  }
  drawPoint(ctx, move.cells[move.cells.length - 1], "blue", move.points);
  ctx.restore();
};
const drawRadar = (ctx, board, legalMovePositions) => {
  for (const pos of legalMovePositions) {
    const cell = board.getCell(pos);
    if (cell.locked || !cell.isEmpty()) {
      continue;
    }
    const x = (grid.square + grid.spacing) * pos.col + 8.5;
    const y = (grid.square + grid.spacing) * pos.row + 8.5;
    ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
    ctx.beginPath();
    ctx.roundRect(x + 5.5, y + 5, 28.5, 28.5, 8.5, 8.5);
    ctx.fill();
  }
};
const drawCell = (ctx, bgColor, text, x, y, w, h) => {
  ctx.save();
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(x + 8.5, y + 6.5, w, h, 8, 8);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 14px Arial";
  ctx.textAlign = "center";
  if (text != null && (text.trim() === "TL" || text.trim() === "DL")) {
    ctx.fillText(text, x + 23, y + w - 3.5);
  } else if (text !== null && text.trim() === "+") {
    ctx.font = "bold 24px Arial";
    ctx.fillText(text, x + 24.5, y + w - 0.5);
  } else {
    ctx.fillText(text, x + 23.5, y + w - 3.0);
  }
  ctx.restore();
};
const drawGrid = (ctx, x, y, size) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = grid.lineWidth;
  ctx.strokeStyle = "#FFFFFF";
  for (let index = 0; index < grid.cells.length; index++) {
    const row = grid.cells[index].row;
    const col = grid.cells[index].col;
    const value = grid.cells[index].value;
    const x1 = (grid.square + grid.spacing) * row + grid.margin;
    const y1 = (grid.square + grid.spacing) * col + grid.margin;
    switch (value) {
      case grid.tripleWord:
        drawCell(ctx, "coral", "TW", x1, y1, grid.square, grid.square);
        break;
      case grid.doubleWord:
        drawCell(ctx, "red", "DW", x1, y1, grid.square, grid.square);
        break;
      case grid.doubleLetter:
        drawCell(ctx, "blue", "DL", x1, y1, grid.square, grid.square);
        break;
      case grid.tripleLetter:
        drawCell(ctx, "lightgreen", "TL", x1, y1, grid.square, grid.square);
        break;
      default:
        drawCell(ctx, "#EDECE8", "", x1, y1, grid.square, grid.square);
        break;
    }
    if (index === 112) {
      drawCell(ctx, "#C168AA", "+", x1, y1, grid.square, grid.square);
    }
    ctx.save();
    ctx.strokeStyle = "#FFFFFF";
    ctx.shadowBlur = 2;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;
    ctx.shadowColor = "#D3D3D3";
    ctx.beginPath();
    ctx.roundRect(x1 + 7, y1 + 7, grid.square + 0.5, grid.square + 0.5, 8, 8);
    ctx.stroke();
    ctx.restore();
  }
  ctx.lineWidth = grid.lineWidth / 2;
  ctx.strokeStyle = "#FFFFFF";
  ctx.shadowBlur = 2;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;
  ctx.shadowColor = "#D3D3D3";
  ctx.beginPath();
  ctx.rect(0, 0, size - 5, size - 5);
  ctx.stroke();
  ctx.restore();
};
const drawTile = ({ ctx, letter, x, y, highlight, blank }) => {
  if (!letter) {
    return;
  }
  letter = letter.toUpperCase();
  ctx.fillStyle = " #B06044";
  ctx.fillRect(x, y, grid.square + 6, grid.square + 6);

  if (letter === "*") {
    return;
  }
  if (highlight) {
    ctx.fillStyle = "#FFFFFF";
  } else {
    ctx.fillStyle = " #000000";
  }

  let letterX = x;
  let letterY = y;
  let valueX = x;
  let valueY = y;

  if (letter === "I") {
    letterX = x + 17.5;
    letterY = y + 27.5;
    valueX = x + 26.0;
    valueY = y + 27.5;
  } else if (letter === "W") {
    letterX = x + 8.5;
    letterY = y + 27.5;
    valueX = x + 26.0;
    valueY = y + 27.5;
  } else if (letter === "M") {
    letterX = x + 10.5;
    letterY = y + 27.5;
    valueX = x + 28.0;
    valueY = y + 27.5;
  } else {
    letterX = x + 12.5;
    letterY = y + 27.5;
    valueX = x + 26;
    valueY = y + 27.5;
  }
  ctx.font = "bold 20px Arial";
  ctx.fillText(letter, letterX, letterY);
  if (!blank) {
    // played blank tile
    ctx.font = "bold 7px Arial";
    ctx.fillText(grid.tiles[letter], valueX, valueY);
  }
};
const drawBoard = (ctx, board) => {
  for (let row = 0; row < 15; row++) {
    for (let col = 0; col < 15; col++) {
      const cell = board[row][col];
      if (cell.letter) {
        const x = (grid.square + grid.spacing) * col + 8.5;
        const y = (grid.square + grid.spacing) * row + 8.5;
        drawTile({
          ctx,
          letter: cell.letter,
          x,
          y,
          highlight: cell.highlighted,
          blank: cell.blank,
        });
      }
    }
  }
};

function GameBoard(props) {
  const canvasRef = useRef(null);
  const gameContext = useContext(GameContext);
  const [dictionary, setDictionary] = useState({
    open: false,
    row: -1,
    col: -1,
  });

  const [state, setState] = useState({
    showRadar: true,
    move: null,
    showMoveValidality: true,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    canvas.width = boardSize;
    canvas.height = boardSize;
    resizeCanvas(canvas);
    draw();
    gameContext.func.draw = draw;
    canvas.addEventListener("click", handleClick);
    canvas.addEventListener("dblclick", handleDblClick);
  }, []);

  const draw = () => {
    const ctx = canvasRef?.current?.getContext("2d");
    if (!ctx) {
      return;
    }
    ctx.clearRect(0, 0, boardSize, boardSize);
    ctx.fillStyle = " #FFFFFF";
    ctx.fillRect(0, 0, boardSize, boardSize);
    drawGrid(ctx, 1, 1, boardSize);

    drawBoard(ctx, gameContext.data.board.data);
    if (gameContext.data.board.showLegalPositions && state.showRadar) {
      drawRadar(
        ctx,
        gameContext.data.board,
        gameContext.data.board.legalPositions
      );
    }
    const selectedRow = gameContext.data.board.selectedPos.row;
    const selectedCol = gameContext.data.board.selectedPos.col;
    if (selectedRow > -1 && selectedCol > -1) {
      ctx.strokeStyle = " #00FFFF"; //aqua
      ctx.lineWidth = 2;
      ctx.beginPath();
      const x = (grid.square + grid.spacing) * selectedCol + 8.5;
      const y = (grid.square + grid.spacing) * selectedRow + 8.5;
      ctx.rect(x, y, grid.square + 6, grid.square + 6);
      ctx.stroke();
    }
    if (state.showMoveValidality) {
      drawValidation(
        ctx,
        gameContext.data.board.moveStartPos,
        gameContext.data.board.legalMove
      );
    }
    drawPoints({
      ctx,
      currentMoveEndPos: gameContext.data.board.moveEndPos,
      currentMovePoints:
        gameContext.data.board.move && gameContext.data.board.move.points,
      prevMoveEndPos: gameContext.data.board.prevMoveEndPos,
      prevMovePoints: gameContext.data.board.prevMovePoints,
    });
    if (gameContext.data.board.hindsight) {
      drawHindsights({
        ctx,
        board: gameContext.data.board,
        move: gameContext.data.board.bestMove,
        size: boardSize,
      });
    }
  };

  const handleDblClick = (event) => {
    const x = event.offsetX - 8.5;
    const y = event.offsetY - 8.5;
    const row = Math.floor(y / (grid.square + grid.spacing));
    const col = Math.floor(x / (grid.square + grid.spacing));
    const cell = gameContext.data.board.getCell({ row, col });
    if (cell.locked) {
      setDictionary({
        open: true,
        row,
        col,
      });
    } else {
      gameContext.recallTile({ row, col });
      draw();
    }
  };

  const handleClick = (event) => {
    const x = event.offsetX - 8.5;
    const y = event.offsetY - 8.5;
    const row = Math.floor(y / (grid.square + grid.spacing));
    const col = Math.floor(x / (grid.square + grid.spacing));
    gameContext.setLetter({ row, col });
    gameContext.setEnableHintPlay(false);
    draw();
  };
  return (
    <>
      <BlankTileReplacer open={gameContext.data.popup.replace} />
      <TileBag open={gameContext.data.popup.showBag} />
      <Dictionary
        open={dictionary.open}
        row={dictionary.row}
        col={dictionary.col}
        onClose={setDictionary}
      />
      <canvas ref={canvasRef} {...props} />
    </>
  );
}

export default GameBoard;
