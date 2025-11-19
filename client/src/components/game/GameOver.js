import { useState, useEffect } from "react";
import { Box, Stack, Dialog, Divider } from "@mui/material";
import CustomButton from "./CustomButton";
import Thumbnail from "../static/Thumbnail";
import ShowCircularProgress from "../static/ShowCircularProgress";
const api = require("../../assets/FetchServices");

const header = {
  score: "Score",
  topPoint: "Top Point",
  avgPoint: "Avg. Point",
  tilesPlayed: "Tiles Played",
  bonusTilesPlayed: "Bonus Tiles Used",
};

const color = (winnerId) => {
  if (winnerId === true) return "#016893";
  if (winnerId === false) return "#FF0000";
  return "#E57E43";
};
const display = (winnerId) => {
  if (winnerId === true) return "YOU WON!";
  if (winnerId === false) return "YOU LOST";
  return "YOU TIED";
};

function InsertRow({ homeStats, awayStats, header, key }) {
  return (
    <Box key={key}>
      <Stack
        direction={"row"}
        sx={{
          fontSize: "0.90em",
          fontFamily: "Arial",
          justifyContent: "space-between",
        }}
      >
        <Box>{homeStats}</Box>
        <Box>{header}</Box>
        <Box>{awayStats}</Box>
      </Stack>
      <Divider />
    </Box>
  );
}

function GameOver({
  open,
  game,
  resigned = false,
  onConfirmed,
  onClose,
}) {
  const [data, setData] = useState(null);
  useEffect(() => {
    async function fetchData() {
      if (!open) {
        return;
      }
      try {
        const res = await api.game.fetchStats({ gameId: game.id, playerId: game.player.id });
        setData(res);
      } catch (error) {
        console.log(error);
      }
    }
    fetchData();
  }, [game]);

  return (
    <Dialog onClose={onClose} open={open}>
      <Stack
        sx={{
          padding: "5px",
          fontSize: "15px",
          fontFamily: "Arial",
          alignItems: "center",
          border: "1px solid #EBEBEB",
          borderRadius: "4px",
          width: "450px",
        }}
        spacing={"15px"}
      >
        {!data ? (
          <ShowCircularProgress />
        ) : (
          <>
            <Box
              sx={{
                fontSize: "25px",
                fontFamily: "Arial",
                fontWeight: "bold",
                color: data.winnerId
                  ? color(data.winnerId === game.player.id)
                  : color(),
              }}
            >
              {data.winnerId ? display(data.winnerId === game.player.id) : display()}
              {resigned && (
                <div
                  style={{
                    fontSize: "15px",
                    color: "#FF0000",
                    textAlign: "center",
                  }}
                >
                  They resigned
                </div>
              )}
            </Box>
            <Stack
              direction={"row"}
              sx={{
                justifyContent: "space-between",
                width: "60%",
                display: "flex",
              }}
            >
              <Thumbnail
                size={"80px"}
                name={data?.player?.userName}
                score={data?.player?.score}
                src={
                  data?.player?.photo &&
                  "data:image/png;base64," + atob(data?.player?.photo)
                }
              />
              <Stack
                sx={{
                  margin: "auto",
                  padding: "10px",
                  backgroundColor: data.winnerId
                    ? color(data.winnerId === game.player.id)
                    : color(),
                  border: data.winnerId
                    ? color(data.winnerId === game.player.id)
                    : color(),
                  borderRadius: "50%",
                  color: "#FFFFFF",
                  fontWeight: "bold",
                }}
              >
                VS
              </Stack>
              <Thumbnail
                name={data?.opponent?.userName}
                size={"80px"}
                score={data?.opponent?.score}
                src={
                  data?.opponent?.photo &&
                  "data:image/png;base64," + atob(data?.opponent?.photo)
                }
              />
            </Stack>
            <Stack spacing={"10px"} width={"95%"} sx={{}}>
              {Object.keys(header).map((item) => {
                return InsertRow({
                  homeStats: data.player[item] ? data.player[item] : 0,
                  header: header[item],
                  awayStats: data.opponent[item] ? data.opponent[item] : 0,
                  key: item,
                });
              })}
            </Stack>
            <Stack direction={"row"} spacing={"10px"}>
              <CustomButton onClick={onConfirmed}>Close</CustomButton>
            </Stack>
          </>
        )}
      </Stack>
    </Dialog>
  );
}

export default GameOver;
