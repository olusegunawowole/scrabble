import { useContext, useState } from "react";
import "./style.css";
import { Stack } from "@mui/material";
import { useNavigate } from "react-router-dom";
import Container from "../static/Container";
import CustomInput from "../static/CustomInput";
import GameContext from "../../contexts/GameContext";
import PageContext from "../../contexts/PageContext";
const validator = require("validator");
const { isEmpty } = require("../../assets/helper/utils");
const api = require("../../assets/FetchServices");

function Login() {
  const gameContext = useContext(GameContext);
  const pageContext = useContext(PageContext);
  const navigate = useNavigate();
  const [inputs, setInputs] = useState({
    email: "",
    password: "",
  });
  const [disable, setDisable] = useState(false);

  const [errors, setErrors] = useState({});

  const handleSubmit = async (e) => {
    try {
      e.preventDefault();

      const valid = validate();
      if (!valid) {
        return;
      }
      setDisable(true);
      const res = await api.authentication.login(inputs);
      if (res.user.isActivated) {
        gameContext.setUser(res.user);
        gameContext.userRef.current = res.user;
        navigate("/main", { replace: true });
         gameContext.setData({ ...gameContext.data });
      } else {
        await api.authentication.logout();
        setErrors({
          email: " ",
          password: "",
          message: "Incomplete registration. Please verify your account.",
        });
        setDisable(false);
      }
    } catch (error) {
      if (error.response && error.response.data.error) {
        setErrors({
          email: " ",
          password: " ",
          message: error.response.data.error,
        });
      } else {
        setErrors({
          email: " ",
          password: " ",
          message:
            "We're unable to process your request. Please try again later.",
        });
      }
      console.log("Login operation failed to due an error", error);
      setDisable(false);
    }
  };

  const validate = () => {
    let valid = true;
    const results = {};
    if (isEmpty(inputs.email)) {
      valid = false;
      results.email = "Please, enter an email";
    } else if (!validator.isEmail(inputs.email)) {
      valid = false;
      results.email = "Invalid email. Please, enter a valid email";
    }

    if (isEmpty(inputs.password)) {
      valid = false;
      results.password = "Please enter password";
    }
    setErrors(results);
    return valid;
  };

  const handleChange = (event) => {
    const name = event.target.name;
    const value = event.target.value;
    setInputs((values) => ({ ...values, [name]: value }));
  };

  return (
    <Container style={{ width: 400 }}>
      <header>
        <h1>Word Titans</h1>
      </header>
      <Stack sx={{ alignItems: "center", color: " #344054" }}>
        <h2>Login</h2>
        {errors.message && <div className="error-alert">{errors.message}</div>}
      </Stack>
      <form onSubmit={handleSubmit}>
        <Stack spacing={1}>
          <CustomInput
            label={"Email"}
            name={"email"}
            value={inputs.email}
            handleChange={handleChange}
            error={errors["email"]}
          />

          <CustomInput
            type={"password"}
            label={"Password"}
            name={"password"}
            value={inputs.password}
            handleChange={handleChange}
            error={errors["password"]}
          />
        </Stack>

        <Stack style={{ alignItems: "center", marginTop: "15px" }}>
          <button type="submit" className="button-submit" disabled={disable}>
            Login
          </button>
        </Stack>
        <Stack
          direction={"row"}
          sx={{
            justifyContent: "space-between",
            marginTop: "10px",
          }}
        >
          <button
            type="button"
            className="button-link"
            onClick={() => pageContext.navigateTo("forgotPassword")}
          >
            Forgot Password
          </button>
          <button
            type="button"
            className="button-link"
            onClick={() => pageContext.navigateTo("signup")}
          >
            Create Account
          </button>
        </Stack>
      </form>
    </Container>
  );
}

export default Login;
