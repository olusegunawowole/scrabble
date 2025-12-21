import { Stack } from "@mui/material";
import { useContext, useEffect, useState } from "react";
import GameList from "./GameList";
import SoloGameList from "./SoloGameList";
import GameBoard from "./GameBoard";
import Rack from "./Rack";
import Thumbnail from "../static/Thumbnail";
import Info from "../static/Info";
import Controls from "./Controls";
import GameContext from "../../contexts/GameContext";
import AppTab from "../static/AppTabs";
import ShowCircularProgress from "../static/ShowCircularProgress";
import TileSwap from "./TileSwap";
import io from "socket.io-client";
import Alert from "../static/Alert";
import SoloGameControls from "./SoloGameControls";
import Statistics from "../static/Statistics";
const baseUrl = require("../../assets/FetchServices/config.json").baseUrl2;
const socket = io.connect(baseUrl);
const api = require("../../assets/FetchServices");

const moveDetails = {
  valid: false,
  message: null,
  testNo: -1,
  cells: [],
  word: null,
  points: 0,
  bingo: false,
  wordData: [],
  barWidth: 0,
  recalledCells: [],
};

const getOpponentRack = (game) => {
  if (!game) return "";

  let rack = null;
  if (game.type === "duo") {
    rack = game.player.gamePlayers.rack;
  } else {
    rack = game.rack;
  }
  if (rack) {
    return rack;
  }
  return "";
};

const getScore = (game, user = false) => {
  if (!game) return null;
  if (game.type === "duo") {
    return user
      ? game?.player?.gamePlayers?.score
      : game?.opponent?.gamePlayers?.score;
  } else {
    return user ? game?.score : game?.botScore;
  }
};

const getName = (game) => {
  if (!game) return null;
  if (game.type === "duo") {
    return game?.opponent?.userName;
  } else {
    return game?.botName;
  }
};

export default function Game() {
  const gameContext = useContext(GameContext);

  const [refresh, setRefresh] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    gameId: -1,
    userId: -1,
    opponentId: -1,
    type: null,
    open: false,
    actions: [],
  });
  const onStatsClose = () => {
    setStats({ open: false });
  };

  const [alert, setAlert] = useState({
    message: null,
    open: false,
    game: null,
    onCancel: null,
    onClose: null,
  });

  const handleGameStats = (statsType) => {
    const game = gameContext.data.state.selectedGame;
    if (!game || game.type === "solo") {
      return;
    }
    const userId = gameContext.user.id;
    const opponentId =
      game.players[0].id === userId ? game.players[1].id : game.players[0].id;
    const data = {
      gameId: game.id,
      type: statsType ? statsType : "active-game",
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

  const handlePrompt = (game, selectedIndex) => {
    if (game.status === "declined") {
      // Opponent has declined challenge request
      const alertData = {
        message: "They declined new challenge.",
        open: true,
        type: "info",
        onCancel: () => discardDeclinedGame(game, selectedIndex),
        onClose: () => discardDeclinedGame(game, selectedIndex),
      };
      setAlert(alertData);
      return;
    }
    const userId = gameContext.user.id;
    const opponentId =
      game.players[0].id === userId ? game.players[1].id : game.players[0].id;

    const data = { gameId: game.id, open: true, userId, opponentId };

    if (game.status === "pending") {
      data.type = "new-game";
      data.actions = [
        {
          name: "Accept",
          func: () => {
            isNewGame(game.id)
              .then((res) => {
                if (res) {
                  acceptNewGame(game, selectedIndex);
                }
              })
              .catch((err) => {
                console.log(err);
              });
          },
        },
        {
          name: "Decline",
          func: () => {
            isNewGame(game.id)
              .then((res) => {
                if (res) {
                  declineNewGame(game, selectedIndex);
                }
              })
              .catch((err) => {
                console.log(err);
              });
          },
        },
      ];
    } else {
      data.type = "finished-game";
      const actions = [
        {
          name: "Close",
          func: () => {
            if (game.status === "finished") {
              handleGameOver(game, selectedIndex);
            } else {
              updateListAndSelect(selectedIndex);
              onStatsClose();
            }
          },
        },
      ];
      if (game.status === "finished") {
        actions.unshift({
          name: "Rematch",
          func: () => {
            handleGameOver(game, selectedIndex);
            gameContext.data.state.opponentId = opponentId;
            createNewGame();
          },
        });
      }

      data.actions = actions;
    }
    gameContext.setData({ ...gameContext.data });
    setStats(data);
  };

  const acceptNewGame = (game, selectedIndex) => {
    const payload = {
      id: game.id,
      notify: -1, // no need for notification again
      status: "active",
      dateModified: new Date(),
    };
    game.status = payload.status;
    gameContext.data.state.games[selectedIndex].status = "active";
    gameContext.data.state.games[selectedIndex].notify = -1;
    selectGame({ index: selectedIndex, solo: false });
    onStatsClose();
    api.game.updateGameStatus(payload);
  };

  const declineNewGame = (game, selectedIndex) => {
    const opponentId =
      game.players[0].id === gameContext.user.id
        ? game.players[1].id
        : game.players[0].id;
    const payload = {
      id: game.id,
      notify: opponentId,
      status: "declined",
      dateModified: new Date(),
    };
    onStatsClose();
    updateListAndSelect(selectedIndex);
    api.game
      .updateGameStatus(payload)
      .then((data) => {
        setTimeout(() => {
          socket.emit("send_game", {
            recipientId: opponentId,
            gameId: data.id,
          });
        }, 3000);
      })
      .catch((err) => {
        console.log(err);
      });
  };

  const discardDeclinedGame = (game, selectedIndex) => {
    const payload = {
      id: game.id,
      status: "delete",
    };
    updateListAndSelect(selectedIndex);
    setAlert({ open: false });
    api.game.updateGameStatus(payload);
  };

  const formatGame = (game) => {
    if (game.players[0].id === gameContext.user.id) {
      game.player = game.players[0];
      game.opponent = game.players[1];
    } else {
      game.player = game.players[1];
      game.opponent = game.players[0];
    }
    let message = "";
    if (game.passCount > 0) {
      message = `***TURN PASSED***`;
    } else if (game.status === "resigned") {
      message = `***RESIGNED***`;
    } else if (game.status === "declined") {
      message = `***DECLINED***`;
    } else if (gameContext.isMyTurn(game.currentTurn) && game.lastMove) {
      message = `${game.lastMove}(${game.lastPoints})`;
    } else {
      message = `${game.player.gamePlayers.score} vs ${game.opponent.gamePlayers.score}`;
    }
    game.message = message;
  };

  useEffect(() => {
    socket.on("receive_game", async (gameId) => {
      const game = await api.game.fetchOne({ gameId });

      formatGame(game);
      const gameList = [game];
      let selectedIndex = 0;
      for (
        let index = 0;
        index < gameContext.data.state.games.length;
        index++
      ) {
        const g = gameContext.data.state.games[index];
        if (g.id !== game.id) {
          gameList.push(g); // remove existing game to avoid duplicate
        }
        if (gameContext.data.state.selectedGame?.id === g.id) {
          selectedIndex = index;
        }
      }

      gameContext.data.state.games = gameList;
      if (gameContext.data.state.selectedGame?.id === game.id) {
        selectGame({ index: 0, solo: false });
      } else {
        gameContext.data.state.selectedDuoIndex = selectedIndex; // Adjust selectedDuoIndex
      }
       gameContext.setData({ ...gameContext.data });
      console.log("New update...");
    });
  }, [socket]);

  useEffect(() => {
    async function fetchData() {
      try {
        if (gameContext.data.state.selectedGame) {
          if (gameContext.data.state.selectedGame.type === "duo") {
            selectGame({
              index: gameContext.data.state.selectedDuoIndex,
              solo: false,
            });
          } else {
            selectGame({
              index: gameContext.data.state.selectedSoloIndex,
              solo: true,
            });
          }
          setRefresh(!refresh);
          setLoading(false);
          return;
        }
        let games = await api.game.fetchActiveGames({
          playerId: gameContext.user.id,
        });
        gameContext.data.state.games = games;
        for (const game of games) {
          formatGame(game);
        }
        //Make an async call
        api.game
          .fetchSoloGames({
            playerId: gameContext.user.id,
          })
          .then((data) => {
            let soloGames = data;
            gameContext.data.state.soloGames = soloGames;
            if (games.length === 0 && gameContext.func.selectTab) {
              gameContext.func.selectTab(null, 0); //display solo games if duo games are empty
            }

            if (!gameContext.data.state.selectedGame && soloGames.length > 0) {
              //duo is empty, select solo game
              selectGame({ index: 0, solo: true });
            }
            gameContext.setFunc({
              ...gameContext.func,
              rematch: createNewGame,
            });
            gameContext.setData({ ...gameContext.data });
            gameContext.func.draw();
          })
          .catch((err) => {
            console.log(err);
          });

        // Fetch completed games
        api.game
          .fetchCompletedGames({
            playerId: gameContext.user.id,
          })
          .then((data) => {
            gameContext.data.state.completedGames = data;
            gameContext.setData({ ...gameContext.data });
          })
          .catch((err) => {
            console.log(err);
          });

        if (!gameContext.data.state.selectedGame && games.length > 0) {
          selectGame({ index: 0, solo: false });
        }
        setRefresh(!refresh);
        setLoading(false);
        gameContext.func.draw();
        if (gameContext.user) { 
          socket.emit("login", gameContext.user.id);
        }
        gameContext.setSocket(socket);
      } catch (err) {
        console.log(err);
      }
    }
    fetchData();
  }, []);

  if (!gameContext.user) {
    return <div></div>;
  }

  const selectGame = ({ index, solo }) => {
    const data = gameContext.data;
    if (solo && (index < 0 || index > data.state.soloGames.length - 1)) {
      return;
    }
    if (!solo && (index < 0 || index > data.state.games.length - 1)) {
      return;
    }
    if (
      !solo &&
      (data.state.games[index].notify === 0 ||
        data.state.games[index].notify === gameContext?.user?.id)
    ) {
      handlePrompt(data.state.games[index], index);
      return;
    }
    if (solo) {
      data.state.selectedGame = data.state.soloGames[index];
      data.state.selectedSoloIndex = index;
    } else {
      data.state.selectedGame = data.state.games[index];
      data.state.selectedDuoIndex = index;
    }
    data.board.loadGame(data.state.selectedGame);
    if (data.state.selectedGame.type === "solo") {
      data.board.currentTurn = data.state.selectedGame.currentTurn;
    } else {
      data.board.currentTurn = gameContext.isMyTurn(
        data.state.selectedGame.currentTurn
      );
    }

    data.rack.tiles = getOpponentRack(data.state.selectedGame).split("");
    data.rack.selectedIndex = -1;
    data.tileBag = data.state.selectedGame.tileBag;
    data.board.tileBag = data.state.selectedGame.tileBag;
    data.move = { ...moveDetails };
    data.move.message = getTileBagInfo();
    gameContext.setData({ ...gameContext.data });
    gameContext.func.draw();
  };

  const updateListAndSelect = (index) => {
    gameContext.data.state.games.splice(index, 1);
    gameContext.data.state.games = [...gameContext.data.state.games];
    const size = gameContext.data.state.games.length;
    if (index < size - 1) {
      selectGame({ index: index, solo: false });
    } else if (index > 0 && size > 0) {
      selectGame({ index: index - 1, solo: false });
    } else {
      gameContext.data.state.selectedGame = null;

      gameContext.setData({ ...gameContext.data });
    }
  };

  const handleTabChange = (index) => {
    const data = gameContext.data;
    if (index === 1) {
      if (data.state.games.length === 0) {
        gameContext.data.state.selectedGame = null;
        gameContext.setData({ ...gameContext.data });
        return;
      }
      if (
        data.state.selectedDuoIndex < 0 ||
        data.state.selectedDuoIndex > data.state.games.length - 1
      ) {
        data.state.selectedDuoIndex = 0;
      }
      selectGame({ index: data.state.selectedDuoIndex, solo: false });
    } else {
      if (data.state.selectedSoloIndex < 0) {
        data.state.selectedSoloIndex = 0;
      }
      if (data.state.soloGames.length > 0) {
        selectGame({ index: data.state.selectedSoloIndex, solo: true });
      }
    }
  };

  //The aim of this function is to ensure game accepted on one device is not declined on another device if user logs
  // on multiple devices.
  const isNewGame = async (gameId) => {
    const result = await api.game.checkGameStatus({ gameId });
    if (result?.status === "pending") {
      return true;
    }
    //Find game with gameId and update it.
    const games = gameContext.data.state.games;
    for (let index = 0; index < games.length; index++) {
      const game = games[index];
      if (game.id === gameId) {
        game.currentTurn = result.currentTurn;
        game.notify = result.notify;
        game.status = result.status;
        selectGame({
          index,
          solo: false,
        });
        console.log(game);
        onStatsClose();
        return false;
      }
    }
    return false;
  };

  //To check if a game is still active.
  const isGameActive = async (gameId) => {
    const result = await api.game.checkGameStatus({ gameId });
    if (!result) {
      const alertData = {
        message:
          "The selected game has been removed because it was inactive for an extended time.",
        open: true,
        type: "info",
        onCancel: () => {
          setAlert({ open: false });
          updateListAndSelect(gameContext.data.state.selectedDuoIndex);
        },
        onClose: () => {
          setAlert({ open: false });
          updateListAndSelect(gameContext.data.state.selectedDuoIndex);
        },
      };
      setAlert(alertData);
      return false;
    }
    if (result.currentTurn !== gameContext.user.id) {
      const game = gameContext.data.state.selectedGame;
      game.currentTurn = result.currentTurn;
      selectGame({
        index: gameContext.data.state.selectedDuoIndex,
        solo: false,
      });
      return false;
    }

    if (result.status === "timed-out") {
      const game = gameContext.data.state.selectedGame;
      game.status = result.status;
      game.notify = gameContext.user.id;
      selectGame({
        index: gameContext.data.state.selectedDuoIndex,
        solo: false,
      });
      return false;
    }
    return true;
  };

  const restartSoloGame = async () => {
    const game = gameContext.data.state?.selectedGame;
    if (game?.type === "solo") {
      const result = await api.game.restartSoloGame({ gameId: game.id });
      updateSoloGames(result);
    }
  };

  //Utility function to remove letters from the rack when play hint suggestion
  const removeLetters = ({ rack = "", letters = "" }) => {
    const array = rack.toUpperCase().split("");
    for (const letter of letters) {
      const index = array.indexOf(letter.toUpperCase());
      if (index > -1) {
        array[index] = null;
      } else {
        const blankIndex = array.indexOf("*");
        if (blankIndex > -1) {
          array[blankIndex] = null;
        }
      }
    }
    return array.join("");
  };

  const playSolo = async () => {
    const data = gameContext.data;
    let rack = data.rack.tiles.join("");
    if (gameContext.enableHintPlay) {
      gameContext.setEnableHintPlay(false);
      data.move = { ...data.board.bestMove, valid: true };
      let usedLetters = "";
      gameContext.data.board.recallAll();
      for (const cell of data.move.cells) {
        if (data.board.isEmpty({ row: cell.row, col: cell.col })) {
          data.board.setCell({
            row: cell.row,
            col: cell.col,
            letter: cell.letter,
            blank: cell.blank,
            playedBy: gameContext.user.id,
          });
        }
        usedLetters = usedLetters + cell.letter;
      }
      rack = removeLetters({ rack, letters: usedLetters });
      data.board.bestMove = null;
    }

    if (!data.move.valid || !data.state.selectedGame) {
      return;
    }

    const move = {
      gameId: data.state.selectedGame.id,
      word: data.move.word,
      point: data.move.points,
      date: new Date(),
      rack,
      cells: data.move.cells,
      boardState: data.board.setLock(gameContext.user.id),
    };
    data.move = { ...moveDetails };
    const game = await api.game.submitSoloMove(move);
    updateSoloGames(game);
  };

  const play = async () => {
    const data = gameContext.data;
    if (
      !data.move.valid ||
      !data.state.selectedGame ||
      data.state.selectedGame.type === "solo"
    ) {
      return;
    }
    const gameId = data.state.selectedGame.id;
    const isActive = await isGameActive(gameId);
    if (!isActive) {
      return;
    }
    const playerId = gameContext.user.id;
    const opponentId = data.state.selectedGame.opponent.id;
    const legalMoves =
      data.state.selectedGame.player.gamePlayers.legalMoves.filter(
        (item) => item.points > data.move.points
      );
    const date = new Date();
    let tilesPlayed = 0;
    let bonusTilesUsed = 0;
    for (const cell of data.move.cells) {
      const c = data.board.getCell(cell);
      if (c.locked) {
        cell.highlighted = false;
      } else {
        cell.highlighted = true;
        cell.playedBy = playerId;
        tilesPlayed++;
        if (c.value > 1) {
          bonusTilesUsed++;
        }
      }
      cell.locked = c.locked;
    }

    const move = {
      gameId,
      playerId,
      opponentId,
      bingo: data.move.bingo,
      word: data.move.word,
      point: data.move.points,
      wordCount: data.move.wordData.length,
      date,
      wordData: data.move.wordData,
      rack: data.rack.tiles.join(""),
      tilesPlayed,
      bonusTilesUsed,
      cells: data.move.cells,
      boardState: data.board.setLock(playerId),
    };
    data.move = { ...moveDetails };

    const game = await api.game.submitMove(move);
    if (game.status === "finished") {
      handlePrompt(game, data.state.selectedDuoIndex);
    }
    if (game.players[0].id === gameContext?.user?.id) {
      game.players[0].gamePlayers.legalMoves = legalMoves;
      game.players[0].gamePlayers.legalPositions.length = 0;
    } else {
      game.players[1].gamePlayers.legalMoves = legalMoves;
      game.players[1].gamePlayers.legalPositions.length = 0;
    }
    formatGame(game);
    data.state.games[data.state.selectedDuoIndex] = game;
    data.state.games = [...data.state.games];
    selectGame({ index: data.state.selectedDuoIndex, solo: false });
    data.move.message = getTileBagInfo();
    gameContext.setData({ ...gameContext.data });
    gameContext.func.draw();
    setTimeout(() => {
      socket.emit("send_game", { recipientId: opponentId, gameId });
    }, 3000);
  };

  const resign = async () => {
    const gameId = gameContext.data.state.selectedGame.id;
    const isActive = await isGameActive(gameId);
    if (!isActive) {
      return;
    }
    const playerId = gameContext.user.id;
    const opponentId = gameContext.data.state.selectedGame.opponent.id;
    await api.game.resign({ gameId, playerId });
    updateListAndSelect(gameContext.data.state.selectedDuoIndex);
    gameContext.setData({ ...gameContext.data });
    setTimeout(() => {
      socket.emit("send_game", { recipientId: opponentId, gameId });
    }, 3000);
  };

  const passTurn = async () => {
    const gameId = gameContext.data.state.selectedGame.id;
    if (gameContext.data.state.selectedGame.type === "solo") {
      const game = await api.game.passSoloTurn({ gameId });
      updateSoloGames(game);
      gameContext.setEnableHintPlay(false);
      return;
    }
    const isActive = await isGameActive(gameId);
    if (!isActive) {
      return;
    }

    const game = await api.game.passTurn({ gameId });
    if (game.players[0].id === gameContext?.user?.id) {
      game.players[0].gamePlayers.legalMoves.length = [];
      game.players[0].gamePlayers.legalPositions.length = [];
    } else {
      game.players[1].gamePlayers.legalMoves.length = [];
      game.players[1].gamePlayers.legalPositions.length = [];
    }
    const index = gameContext.data.state.selectedDuoIndex;
    formatGame(game);
    gameContext.data.state.games[index] = game;
    gameContext.data.state.games = [...gameContext.data.state.games];
    selectGame({ index, solo: false });
    const opponentId = gameContext.data.state.selectedGame.opponent.id;
    setTimeout(() => {
      socket.emit("send_game", { recipientId: opponentId, gameId });
    }, 3000);
  };

  const swapTiles = (tiles) => {
    const game = gameContext.data.state.selectedGame;
    if (!game) {
      return;
    }
    const bag = game.tileBag;
    if (!bag || bag.length === 0) {
      // Bag is empty
      return;
    }

    if (bag.length < tiles.length) {
      //Fewer tiles left
      return;
    }

    if (game.type === "solo") {
      api.game
        .swapSoloTiles({
          gameId: game.id,
          selectedLetters: tiles,
        })
        .then((data) => {
          updateSoloGames(data);
          gameContext.setEnableHintPlay(false);
        })
        .catch((err) => {
          console.log(err);
        });
      return;
    }

    api.game
      .swapTiles({
        gameId: game.id,
        selectedLetters: tiles,
        playerId: gameContext.user.id,
      })
      .then((data) => {
        const index = gameContext.data.state.selectedDuoIndex;
        formatGame(data);
        gameContext.data.state.games[index] = data;
        gameContext.data.state.games = [...gameContext.data.state.games];
        gameContext.data.popup.swap = false; // close popup
        selectGame({ index, solo: false });
        const opponentId = gameContext.data.state.selectedGame.opponent.id;
        setTimeout(() => {
          socket.emit("send_game", {
            recipientId: opponentId,
            gameId: data.id,
          });
        }, 3000);
      })
      .catch((err) => {
        console.log(err);
      });
  };

  const showSoloHint = async () => {
    const gameId = gameContext.data.state.selectedGame.id;
    if (gameContext.data.state.selectedGame.hintCount > 0) {
      gameContext.data.state.selectedGame.hintCount--;
    }
    const result = await api.game.fetchSoloHint({ gameId });
    if (!result) {
      return -1;
    }
    if (!result.hint) {
      return 0;
    }
    gameContext.data.board.showSoloHint({
      hint: result.hint,
      func: gameContext.func.draw,
    });
    gameContext.setEnableHintPlay(true);
    return 1;
  };

  const handleGameOver = (game, selectedIndex, notify = -1) => {
    const payload = {
      id: game.id,
      notify,
      dateModified: new Date(),
    };
    if (!game.winnerId) {
      //delete if resigned without making a move
      payload.status = "delete";
    }
    updateListAndSelect(selectedIndex);
    api.game.updateGameStatus(payload);
    onStatsClose();
  };

  const createNewGame = async () => {
    const playerId = gameContext?.user.id;
    const opponentId = gameContext.data.state.opponentId;
    const result = await api.game.createNewGame({ playerId, opponentId });
    gameContext.data.state.opponentId = null;
    if (result.game) {
      formatGame(result.game);
      gameContext.data.state.games = [
        result.game,
        ...gameContext.data.state.games,
      ];
      selectGame({ index: 0, solo: false });
      setTimeout(() => {
        socket.emit("send_game", {
          recipientId: result.game.opponent.id,
          gameId: result.game.id,
        });
      }, 3000);
    } else {
      const alertData = {
        message: result.message,
        open: true,
        type: "info",
        onCancel: () => {
          setAlert({ open: false });
        },
        onClose: () => {
          setAlert({ open: false });
        },
      };
      setAlert(alertData);
    }
  };

  const updateSoloGames = (game) => {
    gameContext.data.state.soloGames[gameContext.data.state.selectedSoloIndex] =
      game;
    gameContext.data.state.soloGames = [...gameContext.data.state.soloGames];
    selectGame({ index: gameContext.data.state.selectedSoloIndex, solo: true });

    setTimeout(() => {
      //Refresh to receive auto move update
      api.game
        .fetchSoloGames({
          playerId: gameContext.user.id,
        })
        .then((data) => {
          let soloGames = data;
          gameContext.data.state.soloGames = soloGames;
          if (gameContext?.data?.state?.selectedGame?.type === "solo") {
            for (let index = 0; index < data.length; index++) {
              if (
                data[index].id === gameContext?.data?.state?.selectedGame?.id
              ) {
                selectGame({ index, solo: true });
                break;
              }
            }
          }
          gameContext.setData({ ...gameContext.data });
          gameContext.func.draw();
        })
        .catch((err) => {
          console.log(err);
        });
    }, 5000);
  };

  const displayWordPlayed = () => {
    const game = gameContext.data.state.selectedGame;
    if (!game || !game.message || game.message === "0 vs 0") {
      return " -";
    }
    if (game.message === "YOU SWAPPED TILES") {
      return (
        <span
          style={{
            fontSize: "1.2em",
          }}
        >
          {"You swapped tiles"}
        </span>
      );
    }
    let turn =
      game.type === "solo"
        ? game.currentTurn
        : game.currentTurn === gameContext.user.id;
    let opponentName =
      game.type === "solo" ? game.botName : game.opponent.userName;
    if (game.passCount > 0) {
      return (
        <span
          style={{
            fontSize: "1.2em",
          }}
        >
          {turn ? `${opponentName} passed turn` : "You passed turn"}
        </span>
      );
    }

    if (game.type === "solo") {
      return (
        <span>
          {game.currentTurn ? "They played " : "You played "}
          <span
            style={{
              color: "#E57E43",
              fontWeight: "bolder",
              fontSize: "1.2em",
            }}
          >
            {game.lastMove}
          </span>
        </span>
      );
    }

    if (game.currentTurn !== gameContext.user.id) {
      return (
        <span>
          You played{" "}
          <span
            style={{
              color: "#E57E43",
              fontWeight: "bolder",
              fontSize: "1.2em",
            }}
          >
            {game.lastMove}
          </span>
        </span>
      );
    } else {
      return (
        <span>
          {opponentName} played{" "}
          <span
            style={{
              color: "#E57E43",
              fontWeight: "bolder",
              fontSize: "1.2em",
            }}
          >
            {game.lastMove}
          </span>
        </span>
      );
    }
  };

  const getTileBagInfo = () => {
    const tileCount = gameContext.data.tileBag.length;
    return tileCount > 1 ? tileCount + " tiles left" : tileCount + " tile left";
  };

  const createSrc = () => {
    if (gameContext.data.state.selectedGame?.type === "solo") {
      return `data:image/png;base64,${gameContext.data.state.selectedGame.botPhoto}`;
    }
    if (gameContext.data.state.selectedGame?.opponent?.photo) {
      return (
        "data:image/png;base64," +
        atob(gameContext.data.state.selectedGame.opponent.photo)
      );
    }
  };

  const tabs = [
    {
      label: "Solo Game",
      child: <SoloGameList selectGame={selectGame} />,
    },
    {
      label: "Duo Game",
      child: <GameList selectGame={selectGame} createNewGame={createNewGame} />,
    },
  ];

  if (loading) {
    return <ShowCircularProgress height={605} />;
  }

  return (
    <Stack direction={"row"} spacing={1} paddingTop={"5px"}>
      <Stack>
        <AppTab items={tabs} handleTabChange={handleTabChange} />
      </Stack>
      {!gameContext.data.state.selectedGame ? (
        <Stack
          sx={{ height: "600px", width: "90%", border: "1px solid #EBEBEB" }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginTop: "auto",
              marginBottom: "auto",
              height: "50%",
              width: "100%",
              color: "#676a69ff",
              fontSize: "1.5em",
              textAlign: "center",
            }}
          >
            No game selected
          </div>
        </Stack>
      ) : (
        <Stack direction={"row"}>
          <GameBoard />
          <Stack
            sx={{
              border: "1px solid #EBEBEB",
              borderRadius: "4px",
              justifyContent: "space-between",
              padding: "5px",
            }}
          >
            <Stack onClick={() => handleGameStats("other")}>
              <Thumbnail
                name={getName(gameContext.data.state.selectedGame)}
                score={getScore(gameContext.data.state.selectedGame)}
                src={createSrc()}
              />
            </Stack>
            <Stack
              sx={{
                padding: "5px",
                fontSize: ".80em",
                fontFamily: "Arial",
                justifyContent: "space-between",
                alignItems: "center",
                border: "1px solid #EBEBEB",
                borderRadius: "4px",
              }}
            >
              {displayWordPlayed()}
            </Stack>
            <Stack spacing={1.5}>
              <Thumbnail
                name={gameContext.user.userName}
                score={getScore(gameContext.data.state.selectedGame, true)}
                src={
                  gameContext.user.photo &&
                  "data:image/png;base64," + atob(gameContext.user.photo)
                }
              />
              <Info />
              <Rack />
            </Stack>
            {gameContext?.data?.state?.selectedGame?.type === "solo" ? (
              <SoloGameControls
                play={playSolo}
                restart={restartSoloGame}
                passTurn={passTurn}
                showSoloHint={showSoloHint}
              />
            ) : (
              <Controls
                play={play}
                resign={resign}
                passTurn={passTurn}
                showStats={handleGameStats}
              />
            )}
          </Stack>
          <Statistics
            gameId={stats.gameId}
            userId={stats.userId}
            opponentId={stats.opponentId}
            type={stats.type}
            open={stats.open}
            onClose={onStatsClose}
            actions={stats.actions}
          />
          <Alert
            message={alert.message}
            open={alert.open}
            onCancel={alert.onCancel}
            onClose={alert.onClose}
          />
          <TileSwap open={gameContext.data.popup.swap} handleSwap={swapTiles} />
        </Stack>
      )}
    </Stack>
  );
}
