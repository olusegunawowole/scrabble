import {
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Stack,
} from "@mui/material";
import Badge from "@mui/material/Badge";
import { useState, useContext } from "react";
import GameContext from "../../contexts/GameContext";
import PageContext from "../../contexts/PageContext";

function CustomListItem({
  primary,
  handleListItemClick,
  selected,
  index,
  badgeContent,
}) {
  return (
    <ListItem
      key={index}
      sx={{
        padding: 0,
        width: "auto",
      }}
    >
      <ListItemButton
        disableRipple
        selected={selected}
        onClick={() => handleListItemClick(index)}
        sx={{
          margin: 0,
          height: "115%",
          "&:hover": {
            backgroundColor: "#564c4d",
          },
          "&:active": {
            opacity: "0.5",
          },
          "&.Mui-selected": {
            backgroundColor: "#111111",
          },
        }}
      >
        {index === 0 && (
          <Badge color="error" badgeContent={badgeContent} max={9}>
            <ListItemText
              style={{ paddingLeft: 5 }}
              primary={primary}
              disableTypography
            />
          </Badge>
        )}
        {index === 1 && (
          <ListItemText
            style={{ paddingLeft: 10 }}
            primary={primary}
            disableTypography
          />
        )}
        {index === 2 && (
          <Badge color="error" badgeContent={badgeContent} max={9}>
            <ListItemText
              style={{ paddingLeft: 5 }}
              primary={primary}
              disableTypography
            />
          </Badge>
        )}
        {index === 3 && (
          <ListItemText
            style={{ paddingLeft: 10 }}
            primary={primary}
            disableTypography
          />
        )}
      </ListItemButton>
    </ListItem>
  );
}

const pages = ["game", "completedGame", "chat", "profile"];

export default function NavBar() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const gameContext = useContext(GameContext);
  const pageContext = useContext(PageContext);

  const getGameBadgeCount = () => {
    let count = 0;
    for (const g of gameContext.data.state.games) {
      if (g.currentTurn === gameContext.user.id) {
        count++;
      }
    }
    return count;
  };

  const unreadMessage = () => {
    let count = 0;
    for (const chat of gameContext.data.state.chats) {
      if (!chat.messages || !chat.messages.length) continue;
      const lastMessage = chat.messages[chat.messages.length - 1];
      if (
        !lastMessage.read &&
        lastMessage.recipientId === gameContext.user.id
      ) {
        count++;
      }
    }
    return count;
  };

  const handleListItemClick = (index) => {
    if (index > -1 && index < pages.length) {
      pageContext.navigateTo(pages[index]);
    }
    gameContext.data.state.selectedChatIndex = -1;
    gameContext.data.state.selectedChat = null;
    setSelectedIndex(index);
  };
  gameContext.func.navigateTo = handleListItemClick;
  return (
    <Stack
      component="section"
      sx={{
        fontFamily: "Inter",
        fontSize: 13,
        color: "#FFFFFF",
      }}
    >
      <nav aria-label="navigation menu">
        <List
          style={{
            display: "flex",
            flexDirection: "row",
            padding: 0,
            margin: "0px",
            overflow: "hidden",
            height: "110%",
          }}
        >
          <CustomListItem
            index={0}
            primary="Game"
            handleListItemClick={handleListItemClick}
            selected={selectedIndex === 0}
            badgeContent={getGameBadgeCount()}
          />
          <CustomListItem
            index={1}
            primary="Completed Game"
            handleListItemClick={handleListItemClick}
            selected={selectedIndex === 1}
            badgeContent={8}
          />
          <CustomListItem
            index={2}
            primary="Chat"
            handleListItemClick={handleListItemClick}
            selected={selectedIndex === 2}
            badgeContent={unreadMessage()}
          />
          <CustomListItem
            index={3}
            primary="Profile"
            handleListItemClick={handleListItemClick}
            selected={selectedIndex === 3}
          />
        </List>
      </nav>
    </Stack>
  );
}
