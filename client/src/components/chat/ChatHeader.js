import { Stack } from "@mui/material";
import { useContext } from "react";
import Thumbnail from "../static/Thumbnail";
import GameContext from "../../contexts/GameContext";

const ChatHeader = () => {
  const gameContext = useContext(GameContext);
  const data =
    gameContext.data.state.chats[gameContext.data.state.selectedChatIndex];
  const opponentIndex = data?.players[0]?.id !== gameContext.user.id ? 0 : 1;

  return (
    <Stack
      direction={"row"}
      sx={{
        display: "flex",
        border:"2px solid #EBEBEB",
      }}
      spacing={1}
    >
      <Thumbnail
        size={"75px"}
        src={
          data?.players[opponentIndex]?.photo &&
          "data:image/png;base64," + atob(data?.players[opponentIndex]?.photo)
        }
      />
      <div
        style={{
          marginTop: "auto",
          marginBottom: "auto",
          height: "50%",
        }}
      >
        <div
          style={{ fontSize: "25px", fontFamily: "Arial", fontWeight: "bold" }}
        >
          {data?.players[opponentIndex]?.userName}
        </div>
       {data?.players[opponentIndex].isTyping && <div style={{color: "green"}}>typing...</div>}
      </div>
    </Stack>
  );
};

export default ChatHeader;
