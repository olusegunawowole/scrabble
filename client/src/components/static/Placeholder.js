import { Stack } from "@mui/material";

function Placeholder({ children, style }) {
  return (
    <Stack minHeight={"600px"}>
      <div
        style={{
          marginTop: "auto",
          marginBottom: "auto",
          height: "50%",
          width: "100%",
          color: "#676a69ff",
          fontSize: "1.5em",
          textAlign: "center",
          ...style
        }}
      >
        {children}
      </div>
    </Stack>
  );
}

export default Placeholder;
