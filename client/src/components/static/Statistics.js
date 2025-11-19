import { useState, useEffect, useContext } from "react";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableRow from "@mui/material/TableRow";
import { Stack, Dialog, Box } from "@mui/material";
import Paper from "@mui/material/Paper";
import Thumbnail from "./Thumbnail";
import CustomButton from "../game/CustomButton";
import ShowCircularProgress from "./ShowCircularProgress";
import GameContext from "../../contexts/GameContext";

const api = require("../../assets/FetchServices");

const gameStatsHeader = {
  score: "Score",
  topPoint: "Top Point",
  avgPoint: "Avg. Point",
  tilesPlayed: "Tiles Played",
  bonusTilesPlayed: "Bonus Tiles Used",
};

const playerStatsHeader = {
  gamesPlayed: "Games Played",
  wins: "Wins",
  totalScore: "Total Score",
  maxScore: "Highest Game Score",
  avgScore: "Avg. Game Score",
  avgMove: "Avg. Move Score",
  uniqueWord: "Unique Words Played",
};

const getOpponentIndex = (userIndex) => {
  return (userIndex + 1) % 2;
};

const color = (resultIndicator) => {
  if (resultIndicator === 1) return "#016893";
  if (resultIndicator === -1) return "#FF0000";
  if (resultIndicator === 0) return "#E57E43";
  return "#000000";
};

const display = (resultIndicator) => {
  if (resultIndicator === 1) return "YOU WON!";
  if (resultIndicator === -1) return "YOU LOST";
  if (resultIndicator === 0) return "YOU TIED";
};

function Header({ title, subTitle, resultIndicator = 5 }) {
  return (
    <Box
      sx={{
        fontSize: "25px",
        fontFamily: "Arial",
        fontWeight: "bold",
        color: color(resultIndicator),
      }}
    >
      <div
        style={{
          textAlign: "center",
        }}
      >
        {title}
      </div>
      {subTitle && (
        <div
          style={{
            fontSize: "15px",
            color: "#FF0000",
            textAlign: "center",
          }}
        >
          {subTitle}
        </div>
      )}
    </Box>
  );
}

function Thumbnails({
  data,
  userIndex,
  resultIndicator = 5,
  headToHead = false,
}) {
  return (
    <Stack
      direction={"row"}
      sx={{
        justifyContent: "space-between",
        width: "350px",
        display: "flex",
      }}
    >
      <Thumbnail
        size={"80px"}
        name={data?.stats[userIndex]?.userName}
        score={data?.stats[userIndex]?.score}
        src={
          data?.stats[userIndex]?.photo &&
          "data:image/png;base64," + atob(data?.stats[userIndex]?.photo)
        }
      />
      {headToHead && (
        <Stack
          sx={{
            margin: "auto",
            padding: "10px",
            backgroundColor: color(resultIndicator),
            border: color(resultIndicator),
            borderRadius: "50%",
            color: "#FFFFFF",
            fontWeight: "bold",
          }}
        >
          VS
        </Stack>
      )}

      <Thumbnail
        size={"80px"}
        name={data?.stats[getOpponentIndex(userIndex)]?.userName}
        score={data?.stats[getOpponentIndex(userIndex)]?.score}
        src={
          data?.stats[getOpponentIndex(userIndex)]?.photo &&
          "data:image/png;base64," +
            atob(data?.stats[getOpponentIndex(userIndex)]?.photo)
        }
      />
    </Stack>
  );
}
function SoloThumbnails({ data, user, resultIndicator = 5 }) {
  return (
    <Stack
      direction={"row"}
      sx={{
        justifyContent: "space-between",
        width: "350px",
        display: "flex",
      }}
    >
      <Thumbnail
        size={"80px"}
        name={user?.userName}
        score={data.score}
        src={user?.photo && "data:image/png;base64," + atob(user?.photo)}
      />
      <Stack
        sx={{
          margin: "auto",
          padding: "10px",
          backgroundColor: color(resultIndicator),
          border: color(resultIndicator),
          borderRadius: "50%",
          color: "#FFFFFF",
          fontWeight: "bold",
        }}
      >
        VS
      </Stack>
      <Thumbnail
        size={"80px"}
        name={data?.botName}
        score={data?.botScore}
        src={data?.botPhoto && "data:image/png;base64," + data?.botPhoto}
      />
    </Stack>
  );
}

function SoloStatisticsTable({ data, user }) {
  let tilesPlayed = 0;
  let bonusTilesPlayed = 0;
  let tilesPlayed2 = 0;
  let bonusTilesPlayed2 = 0;
  for (const cell of data.boardState) {
    if (cell.playedBy === user.id) {
      tilesPlayed++;
      if (cell.value > 1) {
        bonusTilesPlayed++;
      }
    } else if (cell.playedBy === -1) {
      tilesPlayed2++;
      if (cell.value > 1) {
        bonusTilesPlayed2++;
      }
    }
  }

  return (
    <TableContainer component={Paper}>
      <Table sx={{ minWidth: 450 }} size="small" aria-label="a stats table">
        <TableBody>
          <TableRow sx={{ "&:last-child td, &:last-child th": { border: 0 } }}>
            <TableCell width={"20%"}>
              <Stack alignItems={"center"}>{data.score}</Stack>
            </TableCell>
            <TableCell align="center">{gameStatsHeader.score}</TableCell>
            <TableCell width={"20%"}>
              <Stack alignItems={"center"}>{data.botScore}</Stack>
            </TableCell>
          </TableRow>

          <TableRow sx={{ "&:last-child td, &:last-child th": { border: 0 } }}>
            <TableCell width={"20%"}>
              <Stack alignItems={"center"}>{data.currentBestPoint}</Stack>
            </TableCell>
            <TableCell align="center">{gameStatsHeader.topPoint}</TableCell>
            <TableCell width={"20%"}>
              <Stack alignItems={"center"}>{data.botCurrentBestPoint}</Stack>
            </TableCell>
          </TableRow>

          <TableRow sx={{ "&:last-child td, &:last-child th": { border: 0 } }}>
            <TableCell width={"20%"}>
              <Stack alignItems={"center"}>
                {data.moveCount > 0
                  ? Number(data.score / data.moveCount).toFixed(2)
                  : 0}
              </Stack>
            </TableCell>
            <TableCell align="center">{gameStatsHeader.avgPoint}</TableCell>
            <TableCell width={"20%"}>
              <Stack alignItems={"center"}>
                {data.botMoveCount > 0
                  ? Number(data.botScore / data.botMoveCount).toFixed(2)
                  : 0}
              </Stack>
            </TableCell>
          </TableRow>

          <TableRow sx={{ "&:last-child td, &:last-child th": { border: 0 } }}>
            <TableCell width={"20%"}>
              <Stack alignItems={"center"}>{tilesPlayed}</Stack>
            </TableCell>
            <TableCell align="center">{gameStatsHeader.tilesPlayed}</TableCell>
            <TableCell width={"20%"}>
              <Stack alignItems={"center"}>{tilesPlayed2}</Stack>
            </TableCell>
          </TableRow>

          <TableRow sx={{ "&:last-child td, &:last-child th": { border: 0 } }}>
            <TableCell width={"20%"}>
              <Stack alignItems={"center"}>{bonusTilesPlayed}</Stack>
            </TableCell>
            <TableCell align="center">
              {gameStatsHeader.bonusTilesPlayed}
            </TableCell>
            <TableCell width={"20%"}>
              <Stack alignItems={"center"}>{bonusTilesPlayed2}</Stack>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function SoloGameStats({ data, user, nextSoloGame }) {
  let title = "Game Stats";
  let resultIndicator = 5;
  if (data.status === "Completed" && data.score > data.botScore) {
    title = "YOU WON!";
    resultIndicator = 1;
  } else if (data.status === "Completed" && data.score < data.botScore) {
    title = "YOU LOST!";
    resultIndicator = -1;
  } else if (data.status === "Completed" && data.score === data.botScore) {
    title = "YOU TIED!";
    resultIndicator = 0;
  }

  if (
    data.status === "Completed" &&
    data.score > data.botScore &&
    data.wins === 1 &&
    data.level < 10 &&
    nextSoloGame?.status === "Unlocked"
  ) {
    var subTitle = `Level ${data.level + 1} unlocked`;
  }

  return (
    <Stack sx={{ alignItems: "center" }}>
      <Header
        title={title}
        subTitle={subTitle}
        resultIndicator={resultIndicator}
      />
      <SoloThumbnails
        data={data}
        user={user}
        resultIndicator={resultIndicator}
      />
      <SoloStatisticsTable data={data} user={user} />
    </Stack>
  );
}

function FinishedGameStats({ data, userIndex }) {
  const resultIndicator = data.stats[userIndex].result;
  const title = display(resultIndicator);
  let subTitle = null;
  if (data.status === "resigned" || data.status === "timed-out") {
    switch (resultIndicator) {
      case 1:
        subTitle = `They ${data.status}`;
        break;
      case -1:
        subTitle = `You ${data.status}`;
      default:
        break;
    }
  }
  return (
    <Stack sx={{ alignItems: "center" }}>
      <Header
        title={title}
        subTitle={subTitle}
        resultIndicator={resultIndicator}
      />
      <Thumbnails
        data={data}
        headToHead={true}
        resultIndicator={resultIndicator}
        userIndex={userIndex}
      />
      <StatisticsTable
        headers={gameStatsHeader}
        data={data}
        userIndex={userIndex}
      />
    </Stack>
  );
}
function ActiveGameStats({ data, userIndex }) {
  return (
    <Stack sx={{ alignItems: "center" }}>
      <Header title={"Game Stats"} resultIndicator={5} />
      <Thumbnails
        data={data}
        headToHead={true}
        resultIndicator={0}
        userIndex={userIndex}
      />
      <StatisticsTable
        headers={gameStatsHeader}
        data={data}
        userIndex={userIndex}
      />
    </Stack>
  );
}

function PlayerStats({ data, userIndex, title, headToHead = false }) {
  return (
    <Stack sx={{ alignItems: "center" }}>
      <Header title={title} resultIndicator={5} />
      <Thumbnails
        data={data}
        headToHead={headToHead}
        resultIndicator={0}
        userIndex={userIndex}
      />
      <StatisticsTable
        headers={playerStatsHeader}
        data={data}
        userIndex={userIndex}
      />
    </Stack>
  );
}

function StatisticsTable({ headers, data, userIndex }) {
  const getValue = (data, index, key) => {
    if (data?.stats[index] && data.stats[index][key]) {
      return data.stats[index][key];
    }
    return 0;
  };

  return (
    <TableContainer component={Paper}>
      <Table sx={{ minWidth: 450 }} size="small" aria-label="a stats table">
        <TableBody>
          {Object.keys(headers).map((key) => (
            <TableRow
              key={key}
              sx={{ "&:last-child td, &:last-child th": { border: 0 } }}
            >
              <TableCell width={"20%"}>
                <Stack alignItems={"center"}>
                  {getValue(data, userIndex, key)}
                </Stack>
              </TableCell>
              <TableCell align="center">{headers[key]}</TableCell>
              <TableCell width={"20%"}>
                <Stack alignItems={"center"}>
                  {getValue(data, getOpponentIndex(userIndex), key)}
                </Stack>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function DisplayStats({ type, data, userIndex, user, nextSoloGame }) {
  if (type?.toLowerCase() === "active-game") {
    return <ActiveGameStats data={data} userIndex={userIndex} />;
  } else if (type?.toLowerCase() === "finished-game") {
    return <FinishedGameStats data={data} userIndex={userIndex} />;
  } else if (type?.toLowerCase() === "new-game") {
    return (
      <PlayerStats
        data={data}
        userIndex={userIndex}
        headToHead={true}
        title={"New Challenge!"}
      />
    );
  } else if (type?.toLowerCase() === "solo") {
    return (
      <SoloGameStats data={data} user={user} nextSoloGame={nextSoloGame} />
    );
  } else {
    return (
      <PlayerStats data={data} userIndex={userIndex} title={"Player Stats"} />
    );
  }
}
// type = new-game, active-game, finished-game, solo, other
const Statistics = ({
  gameId,
  userId,
  opponentId,
  type = "active-game",
  open,
  onClose,
  reload, //
  actions = [], //array of object of type {name: buttonName, func: functionName}
}) => {
  const gameContext = useContext(GameContext);
  const user = gameContext.user;
  let nextSoloGame = null;
  const [data, setData] = useState(null);
  const [userIndex, setUserIndex] = useState(0);
  useEffect(() => { 
        async function fetchData() {
      try {
        if (!open) {
          return;
        }
        if (
          type?.toLowerCase() === "active-game" ||
          type?.toLowerCase() === "finished-game"
        ) {
          const res = await api.game.fetchStats({ gameId });
          if (res?.stats[1]?.id === userId) {
            setUserIndex(1);
          } else {
            setUserIndex(0);
          }
          setData(res);
        } else if (type?.toLowerCase() === "solo") {
          const game = gameContext.data.state.selectedGame;
          if (
            gameContext.data.state?.soloGames?.length <
            gameContext.data.state.selectedSoloIndex + 1
          ) {
            nextSoloGame =
              gameContext.data.state?.soloGames[
                gameContext.data.state.selectedSoloIndex + 1
              ];
          }
          setData(game);
        } else {
          const res = await api.game.fetchPlayerStats({
            playerId: userId,
            opponentId,
          });
          if (res?.stats[1]?.id === userId) {
            setUserIndex(1);
          } else {
            setUserIndex(0);
          }
          setData(res);
        }
      } catch (error) {
        console.log(error);
      }
    }
    fetchData();
  }, [gameContext, gameContext.data.state.soloGames, reload]);

  return (
    <Dialog onClose={onClose} open={open}>
      {!data ? (
        <Stack sx={{ width: "500px" }}>
          <ShowCircularProgress height={"200px"} />
        </Stack>
      ) : (
        <Stack
          sx={{
            padding: "5px",
            fontSize: "15px",
            fontFamily: "Arial",
            alignItems: "center",
            border: "1px solid #EBEBEB",
            borderRadius: "4px",
          }}
          spacing={"15px"}
        >
          <DisplayStats
            data={data}
            userIndex={userIndex}
            type={type}
            user={user}
            nextSoloGame={nextSoloGame}
          />
          <Stack direction={"row"} spacing={"10px"}>
            {actions.map((item, index) => {
              return (
                <CustomButton key={index} onClick={item.func}>
                  {item.name}
                </CustomButton>
              );
            })}
          </Stack>
        </Stack>
      )}
    </Dialog>
  );
};

export default Statistics;
