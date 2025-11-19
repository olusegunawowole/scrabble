import { useContext, useState } from "react";
import "./style.css";
import { Stack } from "@mui/material";
import { useNavigate, useParams } from "react-router-dom";
import Container from "../static/Container";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CustomInput from "../static/CustomInput";
import PageContext from "../../contexts/PageContext";
const api = require("../../assets/FetchServices");

function NewPassword() {
  const { id } = useParams();
  const pageContext = useContext(PageContext);
  const navigate = useNavigate();
  const [inputs, setInputs] = useState({
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({});
  const handleSubmit = async (e) => {
    e.preventDefault();

    const valid = validate();
    if (!valid) {
      return;
    }
    try {
      await api.authentication.resetPassword(inputs, id);
      // If password reset is successful, redirect user to login page
      pageContext.navigateTo("login");
      navigate("/", { replace: true });
    } catch (error) {
      console.log(error.status);
      let message = "";
      if (error.status === 400 && error.response.data) {
        message = error.response.data.error;
      } else if (error.response && error.response.data) {
        message = error.message;
      } else {
        message =
          "We're unable to process your request. Please try again later.";
      }
      setErrors({
        password: " ",
        confirmPassword: " ",
        message,
      });
      console.log(error);
    }
  };

  const validate = () => {
    let valid = true;
    const results = {};
    if (!inputs.password || inputs.password.trim().length === 0) {
      valid = false;
      results.password = "Please enter password";
    } else if (inputs.password.length < 8) {
      valid = false;
      results.password = "Password must have at least 8 characters";
    } else if (inputs.password !== inputs.confirmPassword) {
      valid = false;
      results.confirmPassword = "Passwords do not match";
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
        <h2>Set New Password</h2>
        {errors.message && <div className="error-alert">{errors.message}</div>}
      </Stack>
      <form onSubmit={handleSubmit}>
        <Stack spacing={1}>
          <CustomInput
            type={"password"}
            label={"Password"}
            name={"password"}
            value={inputs.password}
            handleChange={handleChange}
            error={errors["password"]}
          />
          <CustomInput
            type={"password"}
            label={"Confirm Password"}
            name={"confirmPassword"}
            value={inputs.confirmPassword}
            handleChange={handleChange}
            error={errors["confirmPassword"]}
          />
        </Stack>

        <Stack style={{ alignItems: "center", marginTop: "15px" }}>
          <button type="submit" className="button-submit">
            Reset Password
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
          onClick={() => {
            navigate("/", { replace: true });
            pageContext.navigateTo("login");
          }}
        >
          <ArrowBackIcon style={{ fontSize: "13px" }} />
          Back to login
        </button>
      </Stack>
    </Container>
  );
}

export default NewPassword;
