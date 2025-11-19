import { useContext } from "react";
import GameContext from "../../contexts/GameContext";
import { Box, Stack, Dialog } from "@mui/material";
import CustomButton from "./CustomButton";

const formatMeaning = (meaning) => {
  meaning = meaning.split(" / ");
  let data = [];
  for (let index = 0; index < meaning.length; index++) {
    let sIndex = meaning[index].indexOf("["); //separator index
    const d = {};
    if (sIndex > -1) {
      d.speech = meaning[index].substring(
        sIndex + 1,
        meaning[index].length - 1
      );
      d.detail = `${index + 1}. ${meaning[index].substring(0, sIndex).trim()}`;
      data.push(d);
    } else {
      data.push({
        detail: `${index + 1}. ${meaning[index].trim()}`,
      });
    }
  }
  return data;
};

function Letter({ letter, key }) {
  return (
    <span
      key={key}
      style={{
        fontWeight: "bold",
        fontFamily: "Arial",
        textAlign: "center",
        width: "20px",
        height: "20px",
        backgroundColor: "#B06044",
        padding: "5px",
        border: "0px solid #EBEBEB",
        borderRadius: "6px",
      }}
    >
      {letter}
    </span>
  );
}

function DisplayWord({ word, meaning }) {
  if (!meaning) {
    return (
      <Stack
        spacing={2}
        sx={{
          border: "2px solid #EBEBEB",
          padding: "5px",
          borderRadius: "10px",
        }}
      >
        <span style={{ color: "red", fontWeight: "bold" }}>{word}</span> is not
        a valid word
      </Stack>
    );
  }

  const data = formatMeaning(meaning);
  return (
    <Stack
      spacing={2}
      sx={{ border: "2px solid #EBEBEB", padding: "5px", borderRadius: "10px" }}
    >
      <Stack direction={"row"}>
        {word.split("").map((letter, index) => {
          return Letter({ letter, key: index });
        })}
      </Stack>

      <Stack sx={{ fontSize: "15px" }}>
        {data.map((item, index) => {
          return (
            <Box key={index}>
              {item.speech}
              <br />
              {item.detail}
              {index < data.length - 1 && (
                <hr
                  style={{
                    backgroundColor: "red",
                    border: "1px solid #EBEBEB",
                  }}
                />
              )}
            </Box>
          );
        })}
      </Stack>
    </Stack>
  );
}

function Dictionary({ open, row, col, onClose }) {
  const gameContext = useContext(GameContext);
  const getData = () => {
    return gameContext.data.board.extractWords({ row, col });
  };
  const handleClose = () => {
    onClose({
      open: false,
      row: -1,
      col: -1,
    });
  };
  return (
    <Dialog onClose={handleClose} open={open} sx={{}}>
      <Stack
        sx={{
          padding: "5px",
          border: "1px solid #EBEBEB",
          borderRadius: "4px",
          minWidth: "400px",
        }}
        spacing={"15px"}
      >
        {getData().map((item, index) => {
          return (
            <DisplayWord word={item.word} meaning={item.meaning} key={index} />
          );
        })}
        <Stack
          sx={{
            alignItems: "center",
          }}
        >
          <CustomButton onClick={handleClose}>Close</CustomButton>
        </Stack>
      </Stack>
    </Dialog>
  );
}

export default Dictionary;
