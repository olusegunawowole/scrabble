import { Stack } from "@mui/material";
const grid = require("../../assets/gridData.json");

const style = ({ selected, grayed, hide, tileSize }) => {
  const size = tileSize ? tileSize : 45;
  if (hide) {
    return {
      backgroundColor: "#FFFFFF",
      color: "#FFFFFF",
      cursor: "default",
      width: `${size}px`,
      height: `${size}px`,
    };
  }
  const data = {
    fontSize: "20px",
    fontWeight: "bold",
    fontFamily: "Arial",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: grayed ? "rgba(50, 50, 50, 0.2)" : " #B06044",
    color: grayed ? "rgba(50, 50, 50, 0.4)" : "rgba(50, 50, 50, 1.0)",
    cursor: "default",
  };
  if (selected) {
    data.width = `${size - 4}px`;
    data.height = `${size - 4}px`;
    data.border = "2px solid #00FFFF";
  } else {
    data.width = `${size}px`;
    data.height = `${size}px`;
  }
  return data;
};

function Tile({
  letter,
  grayed,
  showValue,
  selected,
  handleClick,
  hide,
  index,
  tileSize,
}) {
  return (
    <Stack
      disabled={true}
      direction={"row"}
      sx={style({ selected, grayed, hide, tileSize })}
      onClick={() => {
        if (handleClick) {
          handleClick(index);
        }
      }}
    >
      {letter !== "*" && letter}
      {showValue && letter !== "*" && (
        <span style={{ fontSize: "10px", paddingTop: "10px" }}>
          {grid.tiles[letter]}
        </span>
      )}
    </Stack>
  );
}

export default Tile;
