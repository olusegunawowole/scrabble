import { Avatar, Box, Stack } from "@mui/material";

function Thumbnail({ name, score, src, showBorder, size, cursor }) {
  return (
    <Stack
      spacing={1.2}
      sx={{
        padding: "5px",
        fontSize: ".90em",
        fontFamily: "Arial",
        justifyContent: "space-between",
        alignItems: "center",
        border: showBorder ? "1px solid #EBEBEB" : "0px solid #EBEBEB",
        borderRadius: "4px",
      }}
    >
      <Avatar
        alt={name}
        src={src}
        sx={{
          width: size ? size : "120px",
          height: size ? size : "120px",
          cursor: cursor || "pointer",
        }}
      />
      <Stack
        alignItems="center"
        alignContent={"center"}
        justifyContent={"center"}
      >
        <Box>{name}</Box>
        <Box>{score}</Box>
      </Stack>
    </Stack>
  );
}

export default Thumbnail;
