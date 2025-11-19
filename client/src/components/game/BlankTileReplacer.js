import { useContext } from "react";
import GameContext from "../../contexts/GameContext";
import { Box, Stack, Dialog } from "@mui/material";
import Tile from "./Tile";

const size = 45;

function DisplayTile({ letter, handleClick }) {
  return (
    <Box
      sx={{
        border: "2px solid #EBEBEB",
        width: `${size}px`,
        height: `${size}px`,
        cursor: letter && "pointer",
      }}
      onClick={() => {
        if (handleClick) {
          handleClick(letter);
        }
      }}
    >
      {letter && <Tile letter={letter} />}
    </Box>
  );
}

function InsertRow({ data, rowId, handleClick }) {
  return (
    <Stack direction={"row"} spacing={"10px"} key={rowId}>
      {data.map((item, index) => {
        return (
          <DisplayTile letter={item} key={index} handleClick={handleClick} />
        );
      })}
    </Stack>
  );
}

function BlankTileReplacer({ open }) {
  const gameContext = useContext(GameContext);
  const data = [];
  let rowId = -1;
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  const handleClose = () => {
    //Modal dialog closed without selecting a letter
    //Reset selections
    gameContext.data.rack.selectedIndex = -1;
    gameContext.data.board.deselect();
    gameContext.data.popup.replace = false;
    gameContext.setData({...gameContext.data})
      gameContext.func.draw();
   
  };

  const handleClick = (letter) => {
    let result = null;
    const pos = gameContext.data.board.selectedPos;
    console.log(pos);
    result = gameContext.data.board.setLetter({
      ...pos,
      letter,
      blank: true,
    });
    gameContext.data.rack.tiles[gameContext.data.rack.selectedIndex] = null;
    gameContext.data.rack.selectedIndex = -1;
    gameContext.data.board.deselect();
    gameContext.data.popup.replace = false;

    gameContext.update(result);
      gameContext.func.draw();
  };

  return (
    <Dialog onClose={handleClose} open={open}>
      <Stack
        sx={{
          padding: "5px",
          fontSize: "20px",
          fontFamily: "Arial",
          alignItems: "center",
          border: "1px solid #EBEBEB",
          borderRadius: "4px",
          width: "350px",
          height: "320px",
        }}
        spacing={"10px"}
      >
        <Box>Choose a letter for the Blank Tile</Box>
        <Stack spacing={"10px"}>
          {letters.split("").map((item, index) => {
            data.push(item);
            if ((index + 1) % 6 === 0 || index + 1 === letters.length) {
              const d = [...data];
              data.length = 0;
              rowId++;
              return InsertRow({ data: d, rowId, handleClick });
            }
          })}
        </Stack>
      </Stack>
    </Dialog>
  );
}

export default BlankTileReplacer;
