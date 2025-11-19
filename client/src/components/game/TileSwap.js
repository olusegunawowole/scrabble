import { Box, Stack, Dialog } from "@mui/material";
import GameContext from "../../contexts/GameContext";
import { useState, useEffect, useContext } from "react";
import Tile from "./Tile";
import CustomButton from "./CustomButton";

const size = 45;

function DisplayTile({ letter, handleClick, index }) {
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
          handleClick(index);
        }
      }}
    >
      {letter && <Tile letter={letter} />}
    </Box>
  );
}

function TileSwap({ open, handleSwap }) {
  const gameContext = useContext(GameContext);
  const [data, setData] = useState({
    selectedTiles: [null, null, null, null, null, null, null],
    rack: [],
  });

  useEffect(() => {
    let tiles = "";
    if (gameContext.data.state?.selectedGame?.type === "solo") {
      tiles = gameContext.data.state.selectedGame.rack;
    } else if(gameContext.data.state.selectedGame?.player?.gamePlayers?.rack){
      tiles = gameContext.data.state.selectedGame?.player?.gamePlayers?.rack;
    }
    setData({
      selectedTiles: [null, null, null, null, null, null, null],
      rack: [...tiles],
    });
  }, [gameContext]);

  const handleClose = () => {
    gameContext.data.popup.swap = false;
    gameContext.setData({ ...gameContext.data });
  };

  const disableSWapButton = () => {
    for (let item of data.selectedTiles) {
      if (item) {
        return false;
      }
    }
    return true;
  };

  const handleSelect = (index) => {
    if (!data.rack[index]) {
      // empty location selected
      return;
    }
    const letter = data.rack[index];

    for (let i = 0; i < data.selectedTiles.length; i++) {
      if (!data.selectedTiles[i]) {
        //Insert selected letter in the first empty space
        data.selectedTiles[i] = letter;
        data.rack[index] = null;
        setData({
          selectedTiles: [...data.selectedTiles],
          rack: [...data.rack],
        });
        break;
      }
    }
  };

  const handleDeselect = (index) => {
    if (!data.selectedTiles[index]) {
      // empty location selected
      return;
    }
    const letter = data.selectedTiles[index];

    for (let i = 0; i < data.rack.length; i++) {
      if (!data.rack[i]) {
        //Insert deselected letter in the first empty space
        data.rack[i] = letter;
        data.selectedTiles[index] = null;
        setData({
          selectedTiles: [...data.selectedTiles],
          rack: [...data.rack],
        });
        break;
      }
    }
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
          width: "400px",
          height: "220px",
        }}
        spacing={"20px"}
      >
        <Box> Swap tiles to swap out</Box>
        <Stack direction={"row"} spacing={"10px"}>
          {data.selectedTiles.map(function (item, index) {
            return (
              <DisplayTile
                letter={item}
                key={index}
                index={index}
                handleClick={handleDeselect}
              />
            );
          })}
        </Stack>
        <Stack direction={"row"} spacing={"10px"}>
          {data.rack.map((item, index) => {
            return (
              <DisplayTile
                letter={item}
                key={index}
                index={index}
                handleClick={handleSelect}
              />
            );
          })}
        </Stack>
        <Stack direction={"row"} spacing={"30px"}>
          <CustomButton
            disabled={disableSWapButton()}
            onClick={() => {
              handleSwap(data.selectedTiles.join(""));
              handleClose();
            }}
          >
            Swap
          </CustomButton>
          <CustomButton onClick={handleClose}>Close</CustomButton>
        </Stack>
      </Stack>
    </Dialog>
  );
}

export default TileSwap;
