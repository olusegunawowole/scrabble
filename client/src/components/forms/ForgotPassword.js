import { useState, useContext } from "react";
import "./style.css";
import { Stack } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Container from "../static/Container";
import CustomInput from "../static/CustomInput";
import GameContext from "../../contexts/GameContext";
import PageContext from "../../contexts/PageContext";
const validator = require("validator");
const { isEmpty } = require("../../assets/helper/utils");
const api = require("../../assets/FetchServices")

function ForgotPassword() {
  const gameContext = useContext(GameContext);
  const pageContext = useContext(PageContext);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState(null);
    const [error, setError] = useState(null);
  

 const handleSubmit = async (e) => {
    e.preventDefault();
    
    const valid = validate();
    if (!valid) {
      return;
    }
    setMessage(null);
     const fullURL = window.location.href;
    
    try {
     const res = await api.authentication.forgotPassword({
        email: email,
        frontendUrl: `${fullURL}reset-password/`,
      });
      if(res.status === "failed"){
        setMessage(res.error);
        return;
      }
      gameContext.data.email = email;    
     pageContext.navigateTo("checkMail");
    } catch (error) {
      if (error.response && error.response.data) {
        setMessage(error.response.data.error);
      }
      else{
        setError("We're unable to process your request. Please try again later.")
      }
      console.log(error);
    }
  };

  const validate = () => {
    let valid = true;
    if (isEmpty(email)) {
      valid = false;
      setMessage("Please, enter an email");
    } else if (!validator.isEmail(email)) {
      valid = false;
      setMessage("Invalid email. Please enter a valid email");
    }
    return valid;
  };

  const handleChange = (event) => {
    const value = event.target.value;
    setEmail(value);
  };

  return (
    <Container style={{ width: 400 }}>
      <header>
        <h1>Word Titans</h1>
      </header>
      <Stack sx={{ alignItems: "center", color: " #344054" }}>
        <h2>Forgot password?</h2>
                {error && <div className="error-alert">{error}</div>}

        <h4 style={{ margin: 0 }}>
          Provide the email address associated with your account to reset your
          password.
        </h4>
      </Stack>
      <form onSubmit={handleSubmit}>
        <Stack>
          <CustomInput
            label={"Email"}
            name={"email"}
            value={email}
            handleChange={handleChange}
            error={message}
          />
        </Stack>

        <Stack style={{ alignItems: "center", marginTop: "15px" }}>
          <button type="submit" className="button-submit">
            Send
          </button>
        </Stack>
      </form>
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

export default ForgotPassword;
