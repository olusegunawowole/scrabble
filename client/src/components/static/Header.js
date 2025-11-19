import { useContext, useState } from "react";
import { Divider, Stack } from "@mui/material";
import Avatar from "@mui/material/Avatar";
import Popover from "@mui/material/Popover";
import GameContext from "../../contexts/GameContext";
import "../../style.css";
import NavBar from "./NavBar";

function UserDropdown(props) {
  const { user, logout } = props;
  return (
    <Stack
      spacing={1.5}
      sx={{
        paddingTop: "5px",
        width: "250px",
        height: "250px",
        borderRadius: "4px",
        border: "1px solid #EBEBEB",
        fontSize: ".90em",
        fontFamily: "Arial",
      }}
    >
      <Stack sx={{ alignItems: "center" }}>
        <Avatar
          sx={{ width: "150px", height: "150px" }}
          alt={`${user.firstName} ${user.lastName}`}
          src={user.photo && "data:image/png;base64," + atob(user.photo)}
        />
      </Stack>
      <Stack
        spacing={1}
        sx={{
          textAlign: "center",
        }}
      >
        <b>
          {user.firstName} {user.lastName}
        </b>
        {user.email}
        <Divider />

        <button
          style={{
            border: "0px solid red",
            width: "60px",
            backgroundColor: "transparent",
            fontFamily: "Arial",
            fontSize: "1em",
            cursor: "pointer",
            alignSelf: "center",
            marginTop: "10px",
          }}
          onClick={logout}
        >
          Logout
        </button>
      </Stack>
    </Stack>
  );
}

function Header({ logout }) {
  const gameContext = useContext(GameContext);
  const user = gameContext.user;
  const [anchorEl, setAnchorEl] = useState(null);

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const open = Boolean(anchorEl);
  const id = open ? "popover" : undefined;

  return (
    <Stack spacing={"5px"}>
      <header>
        <h1>Word Titans</h1>
      </header>
      <Stack
        direction={"row"}
        sx={{
          backgroundColor: "#333333",
          justifyContent: "space-between",
          display: "flex",
        }}
      >
        {<NavBar />}

        <Avatar
          onClick={handleClick}
          alt={`${user.firstName} ${user.lastName}`}
          src={user.photo && "data:image/png;base64," + atob(user.photo)}
          sx={{ marginTop: "5px", marginRight: "5px" }}
        />
        <Popover
          id={id}
          open={open}
          anchorEl={anchorEl}
          onClose={handleClose}
          anchorOrigin={{
            vertical: "bottom",
            horizontal: "left",
          }}
          sx={{ mt: 0.2, ml: "-200px" }}
        >
          {UserDropdown({ user, logout })}
        </Popover>
      </Stack>
    </Stack>
  );
}

export default Header;
