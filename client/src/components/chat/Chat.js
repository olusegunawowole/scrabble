import { styled, Button, Stack } from "@mui/material";
import { useContext, useState, useRef, useEffect } from "react";
import io from "socket.io-client";
import ChatList from "./ChatList";
import GameContext from "../../contexts/GameContext";
import ChatHeader from "./ChatHeader";
import ScrollableFeed from "react-scrollable-feed";
import bg from "../../assets/images/bg.png";
import Placeholder from "../static/Placeholder";
import ShowCircularProgress from "../static/ShowCircularProgress";
const moment = require("moment");
const baseUrl = require("../../assets/FetchServices/config.json").baseUrl2;
const socket = io.connect(baseUrl);
const api = require("../../assets/FetchServices");

moment.updateLocale("en", {
  calendar: {
    lastDay: "[Yesterday]", // Formats for yesterday
    sameDay: "[Today]", // Formats for today
    nextDay: "[Tomorrow]", // Formats for tomorrow
    lastWeek: "dddd", // Formats for last week
    nextWeek: "dddd", // Formats for next week
    sameElse: "LL", // Formats for dates outside these ranges
  },
});

const SendButton = styled(Button)(() => ({
  backgroundColor: " #FFFFFF",
  color: " #000000",
  border: "1px solid #D0D5DD",
  width: "125px",
  textTransform: "none",
  fontStyle: "normal",
  fontWeight: "inherit",
  maxHeight: "40px",
  "&:hover": {
    backgroundColor: "#F5F5F5",
    border: "1px solid #D0D5DD",
  },
  "&:active": {
    opacity: "0.5",
  },
}));

const style = (isUser) => {
  if (isUser) {
    return {
      display: "flex",
      justifyContent: "flex-end",
      paddingRight: "15px",
    };
  } else {
    return {
      display: "flex",
      justifyContent: "flex-start",
      paddingLeft: "15px",
    };
  }
};

const Chat = () => {
  const gameContext = useContext(GameContext);
  const [newMessage, setNewMessage] = useState("");
  const [typing, setTyping] = useState(false);
  const data = gameContext.data.state.selectedChat;
  const inputRef = useRef(null);
  const [shouldFocus, setShouldFocus] = useState(false);
  const [loading, setLoading] = useState(true);

  const setIsTyping = (data) => {
    const chats = gameContext.data.state.chats;
    for (const chat of chats) {
      if (chat.id === data.chatId) {
        if (chat.players[0].id === data.recipientId) {
          chat.players[1].isTyping = data.isTyping;
        } else {
          chat.players[0].isTyping = data.isTyping;
        }
        break;
      }
    }
    gameContext.setData({ ...gameContext.data });
  };
  const handleChatSelection = (chat) => {
    setNewMessage(chat.draft || "");
    if (inputRef.current) {
      inputRef.current.focus();
    }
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
      recipientId: gameContext.user.id,
    };
    api.chat.markMessagesAsRead(payload);
  };

  useEffect(() => {
    if (shouldFocus && inputRef.current) {
      inputRef.current.focus();
      setShouldFocus(false); // Reset to prevent re-focusing on every re-render
    }
  }, [shouldFocus]);

  useEffect(() => {
    gameContext.socket.on("typing", (data) => setIsTyping(data));
    gameContext.socket.on("stop_typing", (data) => setIsTyping(data));
  }, [gameContext.socket]);

  useEffect(() => {
    async function fetch() {
      const chats = await api.chat.fetchPlayerChat({
        playerId: gameContext.user.id,
      });
      gameContext.data.state.chats = chats;
      setLoading(false);
    }
    fetch();
    console.log("hi");
  }, []);

  const sameDay = (index) => {
    if (index === 0) return false;
    const d1 = new Date(data.messages[index].sentAt); // current message date
    const d2 = new Date(data.messages[index - 1].sentAt); // previous message date
    return d1.toDateString() === d2.toDateString();
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    gameContext.data.state.selectedChat.draft = e.target.value;
    let recipientId = data.players[0]?.id;
    if (data.players[1]?.id !== gameContext.user.id) {
      recipientId = data.players[1].id;
    }
    let pressedOnce = false;
    const typingData = {
      chatId: data.id,
      recipientId,
      isTyping: false,
    };
    if (!typing) {
      setTyping(true);
      pressedOnce = true;
      typingData.isTyping = true;
      socket.emit("typing", typingData);
    }
    let lastTypingTime = new Date().getTime();
    var timerLength = 3000;
    setTimeout(() => {
      var timeNow = new Date().getTime();
      var timeDiff = timeNow - lastTypingTime;
      if (timeDiff >= timerLength && (typing || pressedOnce)) {
        typingData.isTyping = false;
        socket.emit("stop_typing", typingData);
        setTyping(false);
      }
    }, timerLength);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && newMessage.trim().length !== 0) {
      sendMessage();
    }
  };

  const sendMessage = async () => {
    if (!data) return;
    let recipientId = data.players[0]?.id;
    if (data.players[1]?.id !== gameContext.user.id) {
      recipientId = data.players[1].id;
    }
    const msg = {
      chatId: data.id,
      senderId: gameContext.user.id,
      recipientId,
      content: newMessage.trim(),
      sentAt: new Date(),
      read: false,
    };
    data.messages.push(msg);
    setNewMessage("");
    setShouldFocus(true);
    gameContext.data.state.selectedChat.draft = null;
    const chats = gameContext.data.state.chats;
    const updatedChats = [gameContext.data.state.selectedChat];
    for (const chat of chats) {
      if (chat.id !== gameContext.data.state.selectedChat.id) {
        updatedChats.push(chat);
      }
    }
    gameContext.data.state.chats = updatedChats;
    gameContext.data.state.selectedChatIndex = 0;
    const messageData = await api.chat.createMessage(msg);
    socket.emit("send_message", messageData);
  };

  if (loading) {
    return <ShowCircularProgress height={605} />;
  }
  if (gameContext.data.state.chats.length === 0) {
    return (
      <Placeholder>
        <div>No chat to display</div>
        <div>Start a chat from game menu</div>
      </Placeholder>
    );
  }

  return (
    <Stack direction={"row"} spacing={1} paddingTop={"5px"} minHeight={"600px"}>
      <ChatList onSelect={handleChatSelection} />
      {data ? (
        <Stack
          spacing={0.5}
          sx={{
            display: "flex",
            flexGrow: 1,
            maxHeight: "600px",
            minHeight: "600px",
          }}
        >
          <ChatHeader />

          <Stack
            sx={{
              display: "flex",
              flexDirection: "column",
              flexGrow: 1,
              overflowY: "scroll",
              scrollbarWidth: "none",
              backgroundImage: `url(${bg})`,
              border: "1px solid #EBEBEB",
              paddingBottom: "10px",
            }}
          >
            <ScrollableFeed>
              {data &&
                data.messages.map((msg, index) => {
                  return (
                    <div key={index}>
                      {!sameDay(index) && (
                        <div
                          key={`div_1_${index}`}
                          style={{
                            textAlign: "center",
                            borderRadius: "10px",
                            backgroundColor: "#f9bbbbff",
                            padding: "10px 15px",
                            width: "20%",
                            marginRight: "auto",
                            marginLeft: "auto",
                            marginTop: "10px",
                          }}
                        >
                          {moment(msg.sentAt).calendar()}
                        </div>
                      )}
                      <div
                        key={`div_2_${index}`}
                        style={style(gameContext.user.id === msg.senderId)}
                      >
                        <div
                          key={`div_3_${index}`}
                          style={{
                            backgroundColor: `${
                              msg.senderId === gameContext.user.id
                                ? "#B9F5D0"
                                : "#BEE3F8"
                            }`,
                            marginTop: 10,
                            borderRadius: "10px",
                            padding: "5px 15px",
                            maxWidth: "75%",
                          }}
                        >
                          <div key={`div_4_${index}`}> {msg.content}</div>
                          <div
                            key={`div_5_${index}`}
                            style={{
                              fontSize: ".70em",
                              paddingTop: "2px",
                              color: "#303030",
                              display: "flex",
                              justifyContent: "flex-end",
                            }}
                          >
                            {moment(msg.sentAt).format("LT")}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </ScrollableFeed>
          </Stack>
          <Stack direction={"row"} spacing={1} sx={{}}>
            <input
              className={`text-field`}
              type={"text"}
              value={newMessage}
              placeholder={data.isActive ? "Enter a message" : "You cannot send messages because no ongoing game exists between both of you"}
              onChange={handleTyping}
              onKeyDown={handleKeyDown}
              disabled={!data?.isActive}
              style={{ height: "35px" }}
              ref={inputRef}
            />
            <SendButton
              variant="outlined"
              disableRipple
              onClick={sendMessage}
              disabled={newMessage.trim().length === 0}
            >
              Send
            </SendButton>
          </Stack>
        </Stack>
      ) : (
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
          Selected chat displays here
        </div>
      )}
    </Stack>
  );
};

export default Chat;
