import { useEffect, useState, useContext } from "react";
import GameContext from "../../contexts/GameContext";
import { Stack } from "@mui/material";
import Tile from "./Tile";

const width = 283.5; //40.5 * 7;
const height = 47;

function swapPosition(arr, fromIndex, toIndex) {
  if (
    !arr ||
    fromIndex < 0 ||
    fromIndex > arr.length - 1 ||
    toIndex < 0 ||
    toIndex > arr.length - 1
  ) {
    return;
  }
  if (!arr[toIndex]) {
    arr[toIndex] = arr[fromIndex];
    arr[fromIndex] = null;
    return;
  }
  if (fromIndex > toIndex) {
    const temp = arr[fromIndex];
    while (fromIndex > toIndex) {
      arr[fromIndex] = arr[fromIndex - 1];
      fromIndex--;
    }
    arr[toIndex] = temp;
  } else {
    const temp = arr[fromIndex];
    while (fromIndex < toIndex) {
      arr[fromIndex] = arr[fromIndex + 1];
      fromIndex++;
    }
    arr[toIndex] = temp;
  }
}

function Rack() {
  const gameContext = useContext(GameContext);
  let nullIndex = -1; // position of the selected null in the tile array
  const [selectedIndex, setSelectedIndex] = useState(-1);

    const handleClick = (index) => {
    const rack = gameContext.data.rack;
    if (rack.selectedIndex === index) {
      // same index selected
      // rack.selectedIndex = -1;
      //setSelectedIndex(-1);
    } else if (rack.selectedIndex < 0) {
      if (rack.tiles[index]) {
        rack.selectedIndex = index;
        setSelectedIndex(index);
      } else {
        nullIndex = index;
      }
    } else {
      let fromIndex = rack.selectedIndex > -1 ? rack.selectedIndex : nullIndex;
      swapPosition(rack.tiles, fromIndex, index);
      rack.selectedIndex = -1;
      setSelectedIndex(-1);
      nullIndex = -1;
    }
  };

  return (
    <Stack
      padding={"2px"}
      direction={"row"}
      spacing={"1px"}
      width={width - 11}
      height={height - 8}
      sx={{
        backgroundColor: " #FFFFFF",
        border: "1px ridge #A9A9A9", //darkgray
      }}
    >
      {gameContext.data.rack.tiles.map((tile, index) => {
        return (
          <Tile
            key={index}
            letter={tile}
            index={index}
            hide={tile === null}
            handleClick={handleClick}
            selected={index === gameContext.data.rack.selectedIndex}
            showValue={true}
            tileSize={38}
          />
        );
      })}
    </Stack>
  );
}

export default Rack;
