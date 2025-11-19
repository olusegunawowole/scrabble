import { useState, useRef, useEffect } from "react";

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
const drawBoard = (ctx, cells) => {
  if (!cells || cells.length === 0) {
    return;
  }
  for (const cell of cells) {
    if (cell.letter) {
      const x = (grid.square + grid.spacing) * cell.col + 8.5;
      const y = (grid.square + grid.spacing) * cell.row + 8.5;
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
};

function GameBoard({ boardState }) {
  const canvasRef = useRef(null);
  const [dictionary, setDictionary] = useState({
    open: false,
    row: -1,
    col: -1,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    canvas.width = boardSize;
    canvas.height = boardSize;
    resizeCanvas(canvas);
    draw();
    canvas.addEventListener("dblclick", handleDblClick);
  }, [boardState]);

  const draw = () => {
    const ctx = canvasRef.current.getContext("2d");
    ctx.clearRect(0, 0, boardSize, boardSize);
    ctx.fillStyle = " #FFFFFF";
    ctx.fillRect(0, 0, boardSize, boardSize);
    drawGrid(ctx, 1, 1, boardSize);
    drawBoard(ctx, boardState.cells);
    drawPoint(
      ctx,
      boardState.cells[boardState.cells.length - 1],
      "red",
      boardState.point
    );
  };

  const handleDblClick = (event) => {
    const x = event.offsetX - 8.5;
    const y = event.offsetY - 8.5;
    const row = Math.floor(y / (grid.square + grid.spacing));
    const col = Math.floor(x / (grid.square + grid.spacing));
    for (const cell of boardState.cells) {
      if (cell.row === row && cell.col === col) {
        setDictionary({
          open: true,
          row,
          col,
        });
      }
    }
  };

  return (
    <>
      <Dictionary
        open={dictionary.open}
        row={dictionary.row}
        col={dictionary.col}
        onClose={setDictionary}
      />
      <canvas ref={canvasRef} />
    </>
  );
}

export default GameBoard;
