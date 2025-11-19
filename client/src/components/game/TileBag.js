import { useContext } from "react";
import GameContext from "../../contexts/GameContext";
import { Box, Stack, Dialog } from "@mui/material";
import Tile from "./Tile";
import CustomButton from "./CustomButton";

const size = 45;

function DisplayTile({ letter, count, grayed }) {
  return (
    <Stack direction={"row"} spacing={"10px"} sx={{ width: `${size * 1.8}px` }}>
      <Tile letter={letter} grayed={grayed} />
      <Stack
        sx={{
          fontSize: "15px",
          fontWeight: "bold",
          fontFamily: "Arial",
          justifyContent: "center",
          alignItems: "center",
          color: grayed ? "rgba(50, 50, 50, 0.4)" : "rgba(50, 50, 50, 1.0)",
        }}
      >
        {count ? count : 0}
      </Stack>
    </Stack>
  );
}

function InsertRow(data, rowId) {
  return (
    <Stack direction={"row"} spacing={"10px"} key={rowId}>
      {data.map((item, index) => {
        return (
          <DisplayTile
            letter={item.letter}
            count={item.count}
            grayed={item.count === 0}
            key={index}
          />
        );
      })}
    </Stack>
  );
}

//{a:2, b:2 ...}
function Bag({ letterObject }) {
  const keys = Object.keys(letterObject);
  const data = [];
  let rowId = -1;
  return (
    <Stack spacing={"25px"}>
      {keys.map((key, index) => {
        data.push({
          letter: key,
          count: letterObject[key],
          grayed: letterObject[key] === 0,
        });
        if ((index + 1) % 5 === 0 || index + 1 === keys.length) {
          const d = [...data];
          data.length = 0;
          rowId++;
          return InsertRow(d, rowId);
        }
      })}
    </Stack>
  );
}
const getEachLetterCount = (letters) => {
  const keys = "*ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const data = {};
  for (const key of keys) {
    data[key] = 0;
  }
  for (const letter of letters) {
    data[letter]++;
  }
  return data; //{a:3, b:2 ...}
};

function TileBag({ open }) {
  const gameContext = useContext(GameContext);
  const handleClose = () => {
    gameContext.data.popup.showBag = false;
    gameContext.setData({ ...gameContext.data });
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
          width: "500px",
          height: "500px",
        }}
        spacing={"15px"}
      >
        <Box>TileBag</Box>
        <Bag letterObject={getEachLetterCount(gameContext.data.tileBag)} />
        <CustomButton onClick={handleClose}>Close</CustomButton>
      </Stack>
    </Dialog>
  );
}

export default TileBag;
