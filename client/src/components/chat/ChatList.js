import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
} from "@mui/material";
import { useContext } from "react";
import Card from "../static/Card";
import GameContext from "../../contexts/GameContext";

const ChatList = ({ onSelect }) => {
  const gameContext = useContext(GameContext);
  const chats = gameContext.data.state.chats;

  const getOpponentIndex = (chat) => {
    if (chat.players[0]?.id !== gameContext.user.id) {
      return 0;
    }
    return 1;
  };

  const isOnline = (chat) => {
    const opponentIndex = getOpponentIndex(chat);
    return chat.players[opponentIndex].status === "online";
  };

  const lastMessageContent = (chat) => {
    const isTyping = chat.players[getOpponentIndex(chat)].isTyping;
    if (isTyping && gameContext.data.state.selectedChat?.id !== chat.id) {
      return `typing...`;
    }
    const msg = getLastMessage(chat);
    if (msg?.content?.length > 20) {
      return msg?.content?.substring(0, 20) + "...";
    }
    return msg?.content;
  };

  const getLastMessage = (chat) => {
    return chat.messages[chat.messages.length - 1];
  };
  const isUnreadMessage = (chat) => {
    let msg = getLastMessage(chat);
    if (!msg) return false;
    return !msg.read && msg.senderId !== gameContext.user.id;
  };

  const unreadMessageCount = (chat) => {
    if (!chat) {
      return;
    }
    let count = 0;
    for (const msg of chat.messages) {
      if (!msg.read && msg.recipientId === gameContext.user.id) {
        count++;
      }
    }
    if (count > 0) {
      return `Unread: ${count}`;
    }
  };

  const handleSelection = (index) => {
    gameContext.data.state.selectedChatIndex = index;
    gameContext.data.state.selectedChat = gameContext.data.state.chats[index];
    if (onSelect) {
      onSelect(gameContext.data.state.selectedChat);
    }
    gameContext.setData({ ...gameContext.data });
  };

  return (
    <TableContainer
      component={Paper}
      sx={{
        maxWidth: 210,
      }}
    >
      <Table aria-label="app table">
        <TableBody>
          {chats.map((item, index) => {
            return (
              <TableRow tabIndex={-1} key={index}>
                <TableCell key={0} sx={{ padding: 0 }}>
                  <Card
                    avatar={
                      item.players[getOpponentIndex(item)].photo &&
                      "data:image/png;base64," +
                        atob(item.players[getOpponentIndex(item)].photo)
                    }
                    active={isOnline(item)}
                    title={item?.players[getOpponentIndex(item)].userName}
                    message={lastMessageContent(item)}
                    time={getLastMessage(item)?.sentAt}
                    note={unreadMessageCount(item)}
                    unread={isUnreadMessage(item)}
                    selected={
                      index === gameContext.data.state.selectedChatIndex
                    }
                    onClick={() => {
                      handleSelection(index);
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
};

export default ChatList;
