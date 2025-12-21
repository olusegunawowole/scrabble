import { createContext, useState, useEffect, useContext, useRef } from "react";
import Board from "../models/Board";
import { shuffle } from "../assets/helper/utils";
import State from "../models/State";
import PageContext from "./PageContext.js";
const api = require("../assets/FetchServices");

const GameContext = createContext();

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

export const GameProvider = ({ children }) => {
  const pageContext = useContext(PageContext);
  const [data, setData] = useState({
    board: new Board(),
    rack: {
      tiles: [],
      selectedIndex: -1,
    },
    tileBag: "",
    move: { ...moveDetails },
    state: new State(),
    popup: {
      replace: false, // replace blank tiles
      showBag: false, // show tile bag
      swap: false, // swap tiles
    },
  });

  const [func, setFunc] = useState({
    draw: () => {}, //function to update board
    selectTab: () => {}, // function to change game list tab
    rematch: () => {},
    navigateTo: () => {},
  });

  const [user, setUser] = useState(null);
  const userRef = useRef(null);
  const [socket, setSocket] = useState(null);
  const [notification, setNotification] = useState({
    open: false,
    message: null,
  });

  const [enableHintPlay, setEnableHintPlay] = useState(false);

  useEffect(() => {
    async function fetch() {
      if (user) {
        const chats = await api.chat.fetchPlayerChat({
          playerId: user.id,
        });
        data.state.chats = chats;
        pageContext.navigateTo(data.state.currentPage);
      }
    }
    fetch();
  }, [user]);

  const setLetter = ({ row, col }) => {
    const pos = { row, col };
    let result = null;

    if (data.board.select(pos) < 1) {
      return; // selection failed
    }

    if (!data.board.getCell(pos).letter && data.rack.selectedIndex > -1) {
      // Empty location, place a tile

      if (data.rack.tiles[data.rack.selectedIndex] === "*") {
        data.popup.replace = true;
        setData({ ...data });
        return;
      }
      // Set letter
      const letter = data.rack.tiles[data.rack.selectedIndex];
      result = data.board.setLetter({ row, col, letter, blank: false });
      //Reset rack
      data.rack.tiles[data.rack.selectedIndex] = null;
      data.rack.selectedIndex = -1;
      data.board.deselect();
    } else if (
      data.board.prevSelectedPos &&
      data.board.isFilled(data.board.prevSelectedPos)
    ) {
      if (data.board.getCell(data.board.prevSelectedPos).blank) {
        data.board.recallLetter(data.board.prevSelectedPos); // recall the letter
        data.board.select({ row, col });
        // Return the letter to rack and select it
        for (let index = 0; index < data.rack.tiles.length; index++) {
          if (!data.rack.tiles[index]) {
            data.rack.tiles[index] = "*";
            data.rack.selectedIndex = index;
            break;
          }
        }
        data.popup.replace = true;
        setData({ ...data });
        return;
      } else {
        const loc = {
          fromRow: data.board.prevSelectedPos.row,
          fromCol: data.board.prevSelectedPos.col,
          toRow: row,
          toCol: col,
        };
        result = data.board.relocate(loc);
        data.board.deselect();
      }
    }
    if (result) {
      update(result);
    }
  };

  const update = (result) => {
    if (!result) {
      return;
    }
    if (result.testNo < 2) {
      result.message = getTileBagInfo();
    }

    let barWidth = 0;
    if (data.state?.selectedGame?.type === "solo") {
      if (data.state.selectedGame.highestLegalPoint > 0) {
        barWidth =
          (result.points / data.state.selectedGame.highestLegalPoint) * 100;
      }
    } else {
      barWidth =
        data.board.legalMoves.length > 0
          ? (result.points /
              data.board.legalMoves[data.board.legalMoves.length - 1].points) *
            100
          : 0;
    }
    data.move = { ...moveDetails, ...result, barWidth };
    setData({ ...data });
  };

  const getTileBagInfo = () => {
    const tileCount = data.tileBag.length;
    return tileCount > 1 ? tileCount + " tiles left" : tileCount + " tile left";
  };

  const recallTile = ({ row, col }) => {
    const cell = data.board.getCell({ row, col });
    if (
      !cell ||
      cell.locked ||
      data.board.isEmpty({ row: cell.row, col: cell.col })
    ) {
      return;
    }
    const letter = cell.blank ? "*" : cell.letter;
    for (let index = 0; index < data.rack.tiles.length; index++) {
      if (!data.rack.tiles[index]) {
        //empty space
        data.rack.tiles[index] = letter; //fill first empty space
        break;
      }
    }
    const result = data.board.recallLetter({ row, col });
    update(result);
  };

  const recallOrShuffleTiles = () => {
    const result = data.board.recallAll();
    if (!result) {
      shuffle(data.rack.tiles);
      data.rack.selectedIndex = -1;
      setData({ ...data });
      return;
    }

    for (let index = 0; index < data.rack.tiles.length; index++) {
      if (!data.rack.tiles[index]) {
        const cell = result.recalledCells.pop();
        if (!cell) {
          // All recalled cells have been processed
          break;
        }
        const letter = cell.blank ? "*" : cell.letter;
        data.rack.tiles[index] = letter; //fill first empty space
      }
    }
    data.rack.selectedIndex = -1;
    update(result);
    func.draw();
  };

  // key is the name of the object to be updated eg. user
  const updateState = (key, value) => {
    const newData = { ...data };
    newData[key] = value;
    setData(newData);
  };

  const isMyTurn = (currentTurn) => {
    return currentTurn === user.id;
  };

  const startChat = async () => {
    const opponentId = data.state.selectedGame?.opponent?.id;
    if (opponentId && data.state.selectedGame?.type === "duo") {
      let chatIndex = -1;
      for (let index = 0; index < data.state.chats.length; index++) {
        const chat = data.state.chats[index];
        for (const player of chat.players) {
          if (player.id === opponentId) {
            chatIndex = index;
            break;
          }
          if (chatIndex > -1) {
            break;
          }
        }
      }

      if (chatIndex > -1) {
        // Chat between players already exists - select it
        data.state.selectedChatIndex = chatIndex;
        data.state.selectedChat = data.state.chats[chatIndex];
      } else {
        // No existing chat - create a new chat
        const payload = {
          playerId1: user.id,
          playerId2: opponentId,
        };
        const chat = await api.chat.createChat(payload);
        data.state.selectedChatIndex = 0;
        data.state.selectedChat = chat;
        data.state.chats = [chat, ...data.state.chats];
      }
    } else {
      data.state.selectedChat = null;
      data.state.selectedChatIndex = -1;
    }
    pageContext.navigateTo("chat");
  };

  const clearAll = () => {
    data.state.clearAll();
    data.board.clearAll();
    data.rack.tiles.length = 0;
    data.rack.selectedIndex = -1;
    data.tileBag = "";
    data.move = { ...moveDetails };
    data.popup.replace = false;
    data.popup.showBag = false;
    data.popup.swap = false;
    setFunc({
      draw: () => {},
      selectTab: () => {},
      rematch: () => {},
    });
    setUser(null);
    userRef.current = null;
  };

  return (
    <GameContext.Provider
      value={{
        data,
        setData,
        func,
        setFunc,
        recallOrShuffleTiles,
        setLetter,
        recallTile,
        update,
        updateState,
        user,
        setUser,
        enableHintPlay,
        setEnableHintPlay,
        isMyTurn,
        notification,
        setNotification,
        startChat,
        clearAll,
        userRef,
        socket,
        setSocket,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export default GameContext;
