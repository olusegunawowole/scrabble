import { Box, Stack } from "@mui/material";
import Avatar from "@mui/material/Avatar";
import moment from "moment/moment";
import Badge from "@mui/material/Badge";

const customStyle = ({disabled, unread, selected}) => {
  if (disabled) {
    return {
      cursor: "default",
      opacity: 0.4,
    };
  }
  return {
    cursor: "pointer",
    backgroundColor: unread && "rgba(173, 216, 230, 0.4)",
    borderLeft: selected && "2px solid #B06044",
    color: unread && "#03AC13",
    "&:hover": {
      backgroundColor: "#F5F5F5",
    },
    "&:active": {
      opacity: "0.8",
    },
  };
};

export default function Card({
  avatar,
  title,
  message,
  note,
  status,
  time,
  active,
  id,
  unread,
  selected,
  disabled,
  onClick,
}) {
  return (
    <Stack
      disabled={true}
      spacing={0.2}
      sx={{
        minWidth: selected ? "198px" : "200px",
        padding: "5px",
        width: selected ? "198px" : "200px",
        fontSize: ".90em",
        fontFamily: "Arial",
        ...customStyle({selected, unread, disabled}),
      }}
      onClick={() => onClick(id)}
    >
      <Stack
        direction={"row"}
        sx={{
          fontSize: "0.7em",
          justifyContent: "space-between",
        }}
      >
        <Box>{note}</Box>
        <Box>{time ? moment(time).fromNow() : status}</Box>
      </Stack>
      <Stack spacing={1} direction={"row"}>
        {active ? (
          <Badge
            overlap="circular"
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            color="success"
            badgeContent=" "
            variant="dot"
          >
            <Avatar alt={title} src={avatar} />
          </Badge>
        ) : (
          <Avatar alt={title} src={avatar} />
        )}
        <Stack>
          <b>{title}</b>
          {message}
        </Stack>
      </Stack>
    </Stack>
  );
}
