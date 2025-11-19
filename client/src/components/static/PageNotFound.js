import Container from "../static/Container";
import { Stack } from "@mui/material";
import { useNavigate } from "react-router-dom";

export default function PageNotFound() {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate("/main", { replace: true });
  };

  return (
    <Container style={{ paddingTop: "0px" }}>
      <Stack sx={{ alignItems: "center", color: " #344054" }}>
       <h3>⚠️ 404 – Page Not Found</h3>
        <p style={{ margin: 0 }}>
      We're sorry, but the page you're looking for doesn't exist. It might have been moved, deleted, or the URL may be incorrect.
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
