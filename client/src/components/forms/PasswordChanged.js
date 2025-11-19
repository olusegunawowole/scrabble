import { useContext } from "react";
import "./style.css";
import { Stack } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Container from "../static/Container";
import PageContext from "../../contexts/PageContext";

function PasswordChanged() {
  const pageContext = useContext(PageContext);

  return (
    <Container style={{ width: 400 }}>
      <header>
        <h1>Word Titans</h1>
      </header>
      <Stack sx={{ alignItems: "center", color: " #344054" }}>
        <h3>Password Changed</h3>
        <p style={{ margin: 0 }}>
          Your password has been successfully changed.
        </p>
      </Stack>
      <Stack
        direction={"row"}
        sx={{
          justifyContent: "center",
          alignItems: "center",
          marginTop: "15px",
        }}
      >
        <button
          className="button-link"
          onClick={() => pageContext.navigateTo("login")}
        >
          <ArrowBackIcon style={{ fontSize: "13px" }} />
          Back to login
        </button>
      </Stack>
    </Container>
  );
}

export default PasswordChanged;
