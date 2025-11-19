import { styled, Button } from "@mui/material";

const FormattedButton = styled(Button)(() => ({
  backgroundColor: " #FFFFFF",
  color: " #000000",
  border: "1px solid #D0D5DD",
  borderRadius: "29px",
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

function CustomButton({ children, disabled, onClick }) {
  return (
    <FormattedButton variant="outlined" disableRipple disabled={disabled} onClick={onClick}>
      {children}
    </FormattedButton>
  );
}

export default CustomButton;
