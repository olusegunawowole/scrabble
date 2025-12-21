import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { IdleTimerProvider } from "react-idle-timer";
import io from "socket.io-client";
import Game from "../components/game/Game";
import Header from "../components/static/Header";
import GameContext from "../contexts/GameContext";
import PageContext from "../contexts/PageContext.js";
import CompletedGame from "../components/game/CompletedGame";
import Chat from "../components/chat/Chat.js";
import Profile from "../components/forms/Profile.js";
const baseUrl = require("../assets/FetchServices/config.json").baseUrl2;
const socket = io.connect(baseUrl);
const api = require("../assets/FetchServices");

function Main() {
  const gameContext = React.useContext(GameContext);
  const navigate = useNavigate();
  const pageContext = React.useContext(PageContext);
  const idleTimerRef = React.useRef(null);

  React.useEffect(() => {
    async function fetch() {
      try {
        if (!gameContext.user) {
          const res = await api.authentication.refresh();
          if (res) {
            gameContext.setUser(res.user);
            gameContext.userRef.current = res.user;
            return;
          }
          navigate("/", { replace: true });
        }
      } catch (error) {
        console.log(error);
        navigate("/", { replace: true });
      }
    }
    fetch();
  }, []);

  React.useEffect(() => {
    socket.on("disconnect", (reason) => {
      console.log(
        `disconnected from server at ${new Date().toLocaleString()} due to ${reason}`
      );
      if (gameContext.user) {
        gameContext.data.state.updateOnlineStatus(gameContext.user.id, false);
        gameContext.setData({ ...gameContext.data });
        console.log("Disconnected:", gameContext.user.id);
      }
    });

    socket.on("connected", async (playerId) => {
      if (
        !gameContext.userRef.current ||
        gameContext.userRef.current.id === playerId
      ) {
        return;
      }
      gameContext.data.state.updateOnlineStatus(playerId, true);
      gameContext.setData({ ...gameContext.data });
      console.log("Connected:", playerId);
    });

    socket.on("disconnected", (playerId) => {
      gameContext.data.state.updateOnlineStatus(playerId, false);
      gameContext.setData({ ...gameContext.data });
      console.log("Disconnected:", playerId);
    });
  }, [socket]);

  useEffect(() => {
    if (!gameContext.socket) {
      return;
    }
    gameContext.socket.on("receive_message", async (messageData) => {
      const chats = gameContext.data.state.chats;
      // chat with new message goes to the first position
      const chat = await api.chat.fetchOne({ chatId: messageData.chatId });
      const updatedChats = [chat];
      for (const c of chats) {
        if (c.id !== chat.id) {
          updatedChats.push(c);
        }
      }
      gameContext.data.state.chats = updatedChats;
      if (chat.id === gameContext.data.state.selectedChat?.id) {
        //Mark messages as read
        for (let index = chat.messages.length - 1; index > 0; index--) {
          const message = chat.messages[index];
          if (message.read) {
            //Reached last read message
            break;
          }
          message.read = true;
        }
        // update on the backend
        const payload = {
          chatId: chat.id,
          recipientId: chat.messages[chat.messages.length - 1].recipientId,
        };
        api.chat.markMessagesAsRead(payload);
      }
      //update chat selected index
      for (let index = 0; index < updatedChats.length; index++) {
        if (
          gameContext.data.state.selectedChat?.id === updatedChats[index].id
        ) {
          gameContext.data.state.selectedChatIndex = index;
          gameContext.data.state.selectedChat = updatedChats[index];
          break;
        }
      }
      gameContext.setData({ ...gameContext.data });
    });
    //}
  }, [gameContext.socket]);

  const logout = async () => {
    try {
      await api.authentication.logout();
      socket.emit("logout", gameContext?.user?.id);
    } catch (error) {
      console.log(error);
    } finally {
      pageContext.navigateTo("login");
      navigate("/", { replace: true });
      gameContext.clearAll();
    }
  };

  if (!gameContext.user) {
    return <div></div>;
  }

  return (
    <IdleTimerProvider
      ref={idleTimerRef}
      timeout={1000 * 60 * 15} // 15 minutes idle time
      onIdle={logout}
      // onActive={null}
      debounce={500} // Debounce for 0.5 seconds
    >
      <div className="main-container">
        <Header logout={logout} />
        {pageContext.page.game && <Game />}
        {pageContext.page.completedGame && <CompletedGame />}
        {pageContext.page.chat && <Chat />}
        {pageContext.page.profile && <Profile />}
      </div>
    </IdleTimerProvider>
  );
}

export default Main;
