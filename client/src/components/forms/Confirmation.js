import { useContext, useEffect, useState } from "react";
import Container from "../static/Container";
import { Stack } from "@mui/material";
import { useNavigate, useParams } from "react-router-dom";
import GameContext from "../../contexts/GameContext";
const api = require("../../assets/FetchServices");

export default function Confirmation() {
  const { token } = useParams();
  const gameContext = useContext(GameContext);
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await api.authentication.confirmAccount(token);
        gameContext.setUser(res.user);
      } catch (err) {
        console.log(err);
        // The follow code was written to prevent displaying error page
        // during development as React useEffect reloads twice.
        api.authentication
          .refresh()
          .then((res) => {
            gameContext.setUser(res.user);
          })
          .catch((err2) => {
            console.log(err2);
            navigate("/page-not-found", { replace: true });
          });
      }
    }
    fetchData();
  }, []);

  const handleClick = (e) => {
    navigate("/main", { replace: true });
  };

  return (
    <Container style={{ paddingTop: "0px" }}>
      <Stack sx={{ alignItems: "center", color: " #344054" }}>
        <h3>Verification Completed</h3>
        <p style={{ margin: 0 }}>
          Your account has been successfully verified. Click 'Go to Games' to
          continue.
        </p>
        <Stack style={{ alignItems: "center", marginTop: "15px" }}>
          <button className="button-submit" onClick={handleClick}>
            Go to Games
          </button>
        </Stack>
      </Stack>
    </Container>
  );
}
