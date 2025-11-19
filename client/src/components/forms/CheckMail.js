import { useState, useContext } from "react";
import "./style.css";
import { Stack } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Container from "../static/Container";
import GameContext from "../../contexts/GameContext";
import PageContext from "../../contexts/PageContext";
const api = require("../../assets/FetchServices");

function CheckMail() {
  const gameContext = useContext(GameContext);
  const pageContext = useContext(PageContext);
  const [message, setMessage] = useState(`We sent a password reset link to`);

  const handleResend = async () => {
    if (!gameContext.data.email) {
      return;
    }
    const fullURL = window.location.href;
    try {
      await api.authentication.forgotPassword({
        email: gameContext.data.email,
        frontendUrl: `${fullURL}resetpassword/`,
      });
      setMessage(`We resent a password reset link to`);
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <Container style={{ width: 400 }}>
      <header>
        <h1>Word Titans</h1>
      </header>
      <Stack sx={{ alignItems: "center", color: " #344054" }}>
        <h3>Check Your Email</h3>
        <p style={{ margin: 0 }}>
          {message} <b>{gameContext.data.email}</b>. If you don't see it, please
          check your spam or junk folder.
        </p>
      </Stack>
      <Stack style={{ alignItems: "center", marginTop: "15px" }}>
        <button type="submit" className="button-submit" onClick={handleResend}>
          Click to resend
        </button>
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

export default CheckMail;
