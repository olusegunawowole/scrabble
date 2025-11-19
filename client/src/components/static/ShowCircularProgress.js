import CircularProgress from "@mui/material/CircularProgress";
import { Stack } from "@mui/material";

function ShowCircularProgress({ height, style }) {
  return (
    <Stack
      sx={{
        justifyContent: "center",
        alignItems: "center",
        height: height,
      }}
    >
      <CircularProgress style={{ width: "20px", height: "20px", ...style}} />
    </Stack>
  );
}

export default ShowCircularProgress;
