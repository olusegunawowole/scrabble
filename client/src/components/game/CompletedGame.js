import { useContext, useEffect, useState } from "react";
import GameContext from "../../contexts/GameContext";
import PageContext from "../../contexts/PageContext";
import {
  Divider,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
} from "@mui/material";
import Card from "../static/Card";
import CompletedGameBoard from "./CompletedGameBoard";
import CustomButton from "./CustomButton";
import ShowCircularProgress from "../static/ShowCircularProgress";
import Statistics from "../static/Statistics";
import Alert from "../static/Alert";
const _ = require("lodash");
const api = require("../../assets/FetchServices");

function Btn({ value, selected, handleClick }) {
  return (
    <Stack
      direction={"row"}
      sx={{
        fontSize: "20px",
        fontFamily: "Arial",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: selected ? "#B06044" : " #FFFFFF",
        color: selected ? "#FFFFFF" : "rgba(50, 50, 50, 1.0)",
        cursor: "pointer",
        borderRadius: "50%",
        border: "1px solid #D0D5DD",
        width: "35px",
        height: "35px",

        "&:active": {
          opacity: "0.5",
        },
      }}
      onClick={handleClick}
    >
      {value}
    </Stack>
  );
}

const getUserIndex = (game, userId) => {
  for (let index = 0; index < game.players.length; index++)
    if (game.players[index].id === userId) {
      return index;
    }
  return 0;
};

const getOpponentIndex = (game, userId) => {
  for (let index = 0; index < game.players.length; index++)
    if (game.players[index].id !== userId) {
      return index;
    }
  return 0;
};

const showScore = (game, userId) => {
  const index = getUserIndex(game, userId);
  const index2 = getOpponentIndex(game, userId);
  return `${game.players[index].gamePlayers.score} vs ${game.players[index2].gamePlayers.score}`;
};

const display = (game, userId) => {
  const index = getUserIndex(game, userId);
  const resultIndicator = game.players[index].gamePlayers.result;
  if (resultIndicator === 1) return "YOU WON!";
  if (resultIndicator === -1) return "YOU LOST";
  return "YOU TIED";
};

const toProperCase = (str) => {
  if (str) {
    return str[0].toUpperCase() + str.substring(1);
  }
};

const isOnline = (game, userId) => {
  const opponentIndex = getOpponentIndex(game, userId);
  return game.players[opponentIndex].status === "online";
};

const CompletedGame = () => {
  const gameContext = useContext(GameContext);
  const pageContext = useContext(PageContext);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedMoveIndex, setSelectedMoveIndex] = useState(-1);
  const [stats, setStats] = useState({
    gameId: -1,
    userId: -1,
    opponentId: -1,
    type: null,
    open: false,
    actions: [],
  });
  const [alert, setAlert] = useState({
    message: null,
    open: false,
  });

  const [boardState, setBoardState] = useState({
    cells: [],
    point: null,
  });

  const handleGameStats = () => {
    const game = gameContext.data.state.completedGames[selectedIndex];
    if (!game) {
      return;
    }
    const userId = gameContext.user.id;
    const opponentId =
      game.players[0].id === userId ? game.players[1].id : game.players[0].id;
    const data = {
      gameId: game.id,
      type: "finished-game",
      open: true,
      userId,
      opponentId,
      actions: [
        {
          name: "Close",
          func: () => {
            setStats({ open: false });
          },
        },
      ],
    };
    gameContext.setData({ ...gameContext.data });
    setStats(data);
  };

  const handleRematch = async () => {
    const game = gameContext.data.state.completedGames[selectedIndex];
    if (!game) {
      return;
    }
    const userId = gameContext.user.id;
    const opponentId =
      game.players[0].id === userId ? game.players[1].id : game.players[0].id;

    const result = await api.game.checkPlayerGameStatus({
      playerId: userId,
      opponentId,
    });
    if (!result) {
      setAlert({
        message:
          "Sorry, we cannot process your request at the moment. Try try again later.",
        open: true,
      });
      return;
    } else if (result.player.metadata.maxed) {
      setAlert({
        message: "You've maxed out the number of concurrent game you can play.",
        open: true,
      });
      return;
    } else if (result.opponent.metadata.maxed) {
      setAlert({
        message: "They cannot accept new challenge.",
        open: true,
      });
      return;
    }
    gameContext.data.state.opponentId = opponentId;
    pageContext.navigateTo("game");
    gameContext.func.navigateTo(0);
    gameContext.data.state.selectedTabIndex = 1;
    gameContext.data.state.selectedGame = null;
    await gameContext.func.rematch();
    gameContext.setData({ ...gameContext.data });
    gameContext.data.state.opponentId = null;
  };

  useEffect(() => {
    setLoading(true);
    api.game
      .fetchCompletedGames({
        playerId: gameContext.user.id,
      })
      .then((data) => {
        gameContext.data.state.completedGames = data;
        if (data.length > 0) {
          handleGameSelection(0);
        }
        gameContext.setData({ ...gameContext.data });
        setLoading(false);
      })
      .catch((err) => {
        console.log(err);
      });
  }, []);

  const handleMoveSelection = (index) => {
    if (selectedMoveIndex === index) return;
    if (gameContext.data.state.completedGames.length === 0) return;
    const moves = gameContext.data.state.completedGames[selectedIndex].moves;
    const newBoardState = [];
    for (let i = 0; i <= index; i++) {
      const cells = moves[i].cells;
      for (const cell of cells) {
        const newCell = { ...cell };
        if (i < index) {
          newCell.highlighted = false;
        }
        newBoardState.push(newCell);
      }
    }
    gameContext.data.board.fill(newBoardState);
    setBoardState({
      cells: newBoardState,
      point: moves[index].point,
    });
    setSelectedMoveIndex(index);
  };

  const handleGameSelection = (index) => {
    if (index < 0 || index > gameContext.data.state.completedGames.length - 1)
      return;
    const game = gameContext.data.state.completedGames[index];

    const cells = [...game.boardState];
    gameContext.data.board.fill(cells);
    const point = game.lastPoints;
    setBoardState({
      cells,
      point,
    });
    setSelectedMoveIndex(-1);
    setSelectedIndex(index);
  };

  function GameList({ data, userId }) {
    return (
      <TableContainer
        component={Paper}
        sx={{
          maxWidth: 210,
        }}
      >
        <Table aria-label="app table">
          <TableBody>
            {data.map((item, index) => {
              return (
                <TableRow
                  tabIndex={-1}
                  key={index}
                  sx={{ "&:last-child td": { border: 0 } }}
                >
                  <TableCell key={0} sx={{ padding: 0 }}>
                    <Card
                      avatar={
                        item.players[getOpponentIndex(item, userId)].photo &&
                        "data:image/png;base64," +
                          atob(
                            item.players[getOpponentIndex(item, userId)].photo
                          )
                      }
                      active={isOnline(item, userId)}
                      title={
                        item?.players[getOpponentIndex(item, userId)].userName
                      }
                      message={showScore(item, userId)}
                      time={item.dateModified}
                      note={toProperCase(item?.status)}
                      unread={item.showTo === userId || item.showTo === 0}
                      selected={index === selectedIndex}
                      onClick={() => {
                        handleGameSelection(index);
                      }}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    );
  }

  function Moves({ moves }) {
    const size = 6;
    return (
      <Stack spacing={1}>
        {_.chunk(moves, size).map((row, rowId) => {
          return (
            <Stack direction={"row"} key={rowId} spacing={1}>
              {row.map((col, index) => {
                return (
                  <Btn
                    key={rowId * size + index}
                    value={rowId * size + index + 1}
                    selected={rowId * size + index <= selectedMoveIndex}
                    handleClick={() =>
                      handleMoveSelection(rowId * size + index)
                    }
                  />
                );
              })}
            </Stack>
          );
        })}
      </Stack>
    );
  }

  if (loading) {
    return <ShowCircularProgress height={"600px"} />;
  }
  if (gameContext.data.state.completedGames.length === 0) {
    return (
      <Stack minHeight={"600px"}>
        <div
          style={{
            marginTop: "auto",
            marginBottom: "auto",
            height: "50%",
            width: "100%",
            color: "#676a69ff",
            fontSize: "1.5em",
            textAlign: "center",
          }}
        >
          No completed games
        </div>
      </Stack>
    );
  }
  return (
    <Stack
      direction={"row"}
      spacing={1}
      paddingTop={"5px"}
      sx={{ display: "flex" }}
    >
      <GameList
        data={gameContext.data.state.completedGames}
        userId={gameContext.user.id}
      />
      <CompletedGameBoard boardState={boardState} />
      <Stack pl={1.5} spacing={2} sx={{ flexGrow: 1 }}>
        <div style={{ fontSize: "1.2em", textAlign: "center" }}>
          <b>
            {display(
              gameContext.data.state.completedGames[selectedIndex],
              gameContext.user.id
            )}
            <br />
          </b>
          Final Score:{" "}
          {showScore(
            gameContext.data.state.completedGames[selectedIndex],
            gameContext.user.id
          )}
        </div>

        <Divider />

        {gameContext.data.state.completedGames[selectedIndex]?.moves?.length >
          0 && (
          <>
            <div style={{ fontSize: "1.2em", textAlign: "center" }}>Moves</div>
            <Moves
              moves={
                gameContext.data.state.completedGames[selectedIndex]?.moves
                  ? gameContext.data.state.completedGames[selectedIndex].moves
                  : []
              }
            />
            <Divider />
          </>
        )}
        <Stack spacing={1} direction={"row"} justifyContent="center">
          {gameContext.data.state.games.length < 10 && (
            <CustomButton onClick={handleRematch}>Rematch</CustomButton>
          )}
          <CustomButton onClick={handleGameStats}>Statistics</CustomButton>
        </Stack>
      </Stack>
      <Statistics
        gameId={stats.gameId}
        userId={stats.userId}
        opponentId={stats.opponentId}
        type={stats.type}
        open={stats.open}
        onClose={() => {
          setStats({ open: false });
        }}
        actions={stats.actions}
      />
      <Alert
        message={alert.message}
        open={alert.open}
        onCancel={() => setAlert({ open: false })}
        onClose={() => setAlert({ open: false })}
      />
    </Stack>
  );
};

export default CompletedGame;
