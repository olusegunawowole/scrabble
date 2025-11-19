import { useState, useEffect } from "react";
import { Box, Stack, Dialog, Divider } from "@mui/material";
import CustomButton from "./CustomButton";
import Thumbnail from "../static/Thumbnail";
import { fetchPlayerStats } from "../../assets/FetchServices/game";
import ShowCircularProgress from "../static/ShowCircularProgress";

const header = {
  gamesPlayed: "Games Played",
  wins: "Wins",
  totalScore: "Total Score",
  maxScore: "Highest Game Score",
  avgScore: "Avg. Game Score",
  avgMove: "Avg. Move Score",
  unique: "Unique Words Played",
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

function NewChallenge({
  open,
  data,
  onAccepted,
  onDeclined,
  onCanceled,
  onClose,
}) {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    if (!open) {
      return;
    }
    async function fetchData() {
      try {
        const res = await fetchPlayerStats({
          playerId: data.player.id,
          opponentId: data?.opponent?.id,
        });
        setStats(res);
      } catch (error) {
        console.log(error);
      }
    }
    fetchData();
  }, []);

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
        <Box
          sx={{
            fontSize: "25px",
            fontFamily: "Arial",
            fontWeight: "bold",
          }}
        >
          New Challenge!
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
            src={
              data?.player?.photo &&
              "data:image/png;base64," + atob(data?.player?.photo)
            }
          />
          <Stack
            sx={{
              margin: "auto",
              padding: "10px",
              backgroundColor: "#F7B53B",
              border: "#F7B53B",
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
            src={
              data?.opponent?.photo &&
              "data:image/png;base64," + atob(data?.opponent?.photo)
            }
          />
        </Stack>
        {data && stats ? (
          <Stack spacing={"10px"} width={"95%"}>
            {Object.keys(header).map((item) => {
              return InsertRow({
                homeStats: stats?.player[item] ? stats?.player[item] : 0,
                header: header[item],
                awayStats: stats?.opponent[item] ? stats?.opponent[item] : 0,
                key: item,
              });
            })}
          </Stack>
        ) : (
          <ShowCircularProgress />
        )}
        <Stack direction={"row"} spacing={"10px"}>
          {data && data.status === "pending" ? (
            <>
              <CustomButton onClick={onAccepted}>Accept</CustomButton>
              <CustomButton onClick={onDeclined}>Decline</CustomButton>
            </>
          ) : (
            <>
              <CustomButton onClick={onCanceled}>Cancel</CustomButton>
            </>
          )}
        </Stack>
      </Stack>
    </Dialog>
  );
}

export default NewChallenge;
