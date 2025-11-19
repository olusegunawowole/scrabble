import { Stack, Box } from "@mui/material";
import { useState, useEffect, useRef, useContext } from "react";
import GameContext from "../../contexts/GameContext";

function Display({ word, valid, points, message }) {
  if (word && valid) {
    return (
      <Box>
        Play <b>{word}</b> for {points} points
      </Box>
    );
  }
  if (word && !valid) {
    return (
      <Box>
        <span style={{ color: " #E57E43" }}>
          <b>{word}</b>
        </span>{" "}
        is not a valid word
      </Box>
    );
  }
  return <Box> {message}</Box>;
}

function Info() {
  const gameContext = useContext(GameContext);
  const [data, setData] = useState({
    word: null,
    valid: false,
    points: 0,
    message: null,
    barWidth: 0,
  });
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  useEffect(() => {
    setData(gameContext.data.move);
    const adjustedValue = Math.floor(data.barWidth);
    const timerID = setInterval(() => {
      if (adjustedValue < widthRef.current) {
        widthRef.current = widthRef.current - 1;
        setWidth(widthRef.current);
      } else if (adjustedValue > widthRef.current) {
        widthRef.current = widthRef.current + 1;
        setWidth(widthRef.current);
      } else {
        setWidth(widthRef.current);
        clearInterval(timerID);
      }
    }, 0);
    return () => {
      clearInterval(timerID);
    };
  }, [data.barWidth, gameContext.data]);
  return (
    <Stack
      spacing={0}
      sx={{
        width: "100%",
        padding: "0.0px",
        fontSize: ".90em",
        fontFamily: "Arial",
        alignItems: "end",
        border: "2px solid #EBEBEB",
        borderRadius: "15px",
        height: "25px",
        background:
          "linear-gradient(to left, #de005e 0%, #FFFF00 45%, #90EE90 100%)",
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          marginBottom: "-25px",
          textAlign: "center",
          data,
        }}
      >
        <div style={{ paddingTop: "4px" }}>{Display(data)}</div>
      </div>
      <div
        style={{
          width: `${100 - width}%`,
          height: "100%",
          borderBottomRightRadius: "15px",
          borderTopRightRadius: "15px",
          backgroundColor: "#FFFFFF",
        }}
      ></div>
    </Stack>
  );
}

export default Info;
