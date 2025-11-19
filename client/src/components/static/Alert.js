import { Box, Stack, Dialog } from "@mui/material";
import CustomButton from "../game/CustomButton";

const style = (alertType) => {
  if (alertType?.toUpperCase() === "WARNING") {
    return {
      padding: "5px",
      backgroundColor: "#f44336",
      color: "#ffffff",
      width: "490px",
      borderTopLeftRadius: "4px",
      borderTopRightRadius: "4px",
    };
  }
  return {
    padding: "5px",
    backgroundColor: "#2196F3",
    color: "#FFFFFF",
    width: "490px",
    borderTopLeftRadius: "4px",
    borderTopRightRadius: "4px",
  };
};

function Alert({
  type = "info",
  open,
  message,
  onAccept,
  onReject,
  onCancel,
  onClose,
  acceptButtonName,
  rejectButtonName,
}) {
  return (
    <Dialog onClose={onClose} open={open}>
      <Stack
        sx={{
          paddingBottom: "10px",
          fontSize: "15px",
          fontFamily: "Arial",
          alignItems: "center",
          justifyContent: "space-between",
          border: "1px solid #EBEBEB",
          borderRadius: "4px",
          width: "500px",
          height: "250px",
        }}
        spacing={"15px"}
      >
        <Box
          sx={{
            fontSize: "18px",
            fontFamily: "Arial",
          }}
        >
          <div style={style(type)}>
            {type?.toUpperCase() === "WARNING" ? "Warning" : "Information"}
          </div>
          <div style={{ padding: "5px" }}>{message}</div>
        </Box>
        <Stack direction={"row"} spacing={"10px"}>
          {type?.toUpperCase() === "WARNING" ? (
            <>
              <CustomButton onClick={onAccept}>
                {acceptButtonName || "Yes"}
              </CustomButton>
              <CustomButton onClick={onReject}>
                {rejectButtonName || "No"}
              </CustomButton>
            </>
          ) : (
            <CustomButton onClick={onCancel}>Cancel</CustomButton>
          )}
        </Stack>
      </Stack>
    </Dialog>
  );
}
export default Alert;
