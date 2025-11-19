import { useState } from "react";
import CustomInput from "../static/CustomInput";
import { Stack } from "@mui/material";
import CustomSelect from "../static/CustomSelect";
import Container from "../static/Container";
import "./style.css";
const validator = require("validator");
const countries = require("../../assets/countries+states.json");
const api = require("../../assets/FetchServices");
const { isEmpty } = require("../../assets/helper/utils");

const validateName = (fieldName, name) => {
  if (isEmpty(name)) {
    return { valid: false, message: `Please, enter ${fieldName}.` };
  }
  name = name.trim();
  const regex = /^[a-zA-Z\-\']+$/;
  if (!regex.test(name)) {
    return {
      valid: false,
      message: `Invalid character. Only alphabets, approstrophe and hyphen are allowed.`,
    };
  }
  let hyphenCount = 0;
  let approstropheCount = 0;
  for (let char of name) {
    if (char === "-") {
      hyphenCount++;
      if (hyphenCount > 1) {
        return {
          valid: false,
          message: "Multiple hypens are not allowed.",
        };
      }
    }
    if (char === "'") {
      approstropheCount++;
      if (approstropheCount > 1) {
        return {
          valid: false,
          message: "Multiple approstrophes are not allowed.",
        };
      }
    }
  }

  if (name.charAt(0) === "-" || name.charAt(name.length - 1) === "-") {
    return {
      valid: false,
      message: `${fieldName} cannot begin or end with -`,
    };
  }

  if (name.length === 1) {
    return {
      valid: false,
      message: `${fieldName} must contain more than one character.`,
    };
  }

  if (name.charCodeAt(0) < 65 || name.charCodeAt(0) > 90) {
    return {
      valid: false,
      message: `${fieldName} must begin with an uppercase.`,
    };
  }

  return {
    valid: true,
    message: "Valid input",
  };
};

function RowStack({ children }) {
  return (
    <Stack direction={"row"} spacing={3} paddingTop={1}>
      {children}
    </Stack>
  );
}

function Confirmation() {
  return (
    <Container style={{ paddingTop: "0px" }}>
      <Stack sx={{ alignItems: "center", color: " #344054" }}>
        <h3>Account Created</h3>
        <p style={{ margin: 0 }}>
          A confirmation link has been sent to your email. Please complete the
          verification within 24 hours to avoid account deletion.
        </p>
      </Stack>
    </Container>
  );
}

export default function Signup() {
  const [inputs, setInputs] = useState({
    firstName: "",
    lastName: "",
    email: "",
    userName: "",
    password: "",
    confirmPassword: "",
    country: "",
    stateProvince: "",
    frontendUrl: `${window.location.href}complete-signup/`,
  });
  const [errors, setErrors] = useState({});
  const [completed, setCompleted] = useState(false);

  const validateForm = async () => {
    const results = { valid: true };
    let check = validateName("First name", inputs.firstName);
    let valid = true;
    if (!check.valid) {
      valid = check.valid;
      results.firstName = check.message;
    }
    check = validateName("Last name", inputs.lastName);
    if (!check.valid) {
      valid = check.valid;
      results.lastName = check.message;
    }

    if (isEmpty(inputs.email)) {
      valid = false;
      results.email = "Please enter an email";
    } else if (!validator.isEmail(inputs.email)) {
      valid = false;
      results.email = "Invalid email. Please enter a valid email";
    } else {
      const res = await api.player.emailExists(inputs.email);

      if (res && res.exists) {
        valid = false;
        results.email = "Email already exists";
      }
    }
    if (isEmpty(inputs.password)) {
      valid = false;
      results.password = "Please enter password";
    } else if (inputs.password.length < 8) {
      valid = false;
      results.password = "Password must have at least 8 characters";
    } else if (inputs.password !== inputs.confirmPassword) {
      valid = false;
      results.confirmPassword = "Passwords do not match";
    }

    if (!isEmpty(inputs.userName)) {
      const res = await api.player.usernameExists(inputs.userName);
      if (res && res.exists) {
        valid = false;
        results.userName = "Username already exists";
      }
    }

    if (isEmpty(inputs.country)) {
      valid = false;
      results.country = "Please select country";
    }
    if (isEmpty(inputs.stateProvince)) {
      valid = false;
      results.stateProvince = "Please select province/state";
    }

    results.valid = valid;
    setErrors(results);
    return results;
  };

  const handleChange = (event) => {
    const name = event.target.name;
    const value = event.target.value;
    setInputs((values) => ({ ...values, [name]: value }));
  };
  const handleSubmit = async (e) => {
    try {
      e.preventDefault();

      const testResults = await validateForm();
      if (!testResults.valid) {
        return;
      }
      await api.authentication.signup(inputs);
      setCompleted(true);
    } catch (error) {
      if (error.response && error.response.data) {
        setErrors({ message: error.response.data.error });
      }
      console.log("Signup operation failed due to an error", error);
    }
  };
  if (completed) {
    return <Confirmation />;
  }

  return (
    <Container style={{ width: 600 }}>
      <header>
        <h1>Word Titans</h1>
      </header>
      <Stack sx={{ alignItems: "center", color: " #344054" }}>
        <h2>Create Account</h2>
        {errors.message && <div className="error-alert">{errors.message}</div>}
      </Stack>
      <form onSubmit={handleSubmit}>
        <RowStack>
          <CustomInput
            label={"First Name"}
            name={"firstName"}
            value={inputs.firstName}
            handleChange={handleChange}
            error={errors["firstName"]}
          />
          <CustomInput
            label={"Last Name"}
            name={"lastName"}
            value={inputs.lastName}
            handleChange={handleChange}
            error={errors["lastName"]}
          />
        </RowStack>
        <RowStack>
          <CustomInput
            label={"Email"}
            name={"email"}
            value={inputs.email}
            handleChange={handleChange}
            error={errors["email"]}
          />
          <CustomInput
            label={"Username"}
            name={"userName"}
            value={inputs.userName}
            handleChange={handleChange}
            error={errors["userName"]}
          />
        </RowStack>
        <RowStack>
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
        </RowStack>
        <RowStack>
          <CustomSelect
            label={"Country"}
            name={"country"}
            value={inputs.country}
            handleChange={handleChange}
            error={errors["country"]}
            options={["", ...Object.keys(countries)]}
          />
          <CustomSelect
            label={"Province/State"}
            name={"stateProvince"}
            value={inputs.stateProvince}
            error={errors["stateProvince"]}
            handleChange={handleChange}
            options={inputs.country ? ["", ...countries[inputs.country]] : []}
          />
        </RowStack>
        <Stack style={{ marginTop: "25px", alignItems: "center" }}>
          <button type="submit" className="button-submit">
            Create Account
          </button>
        </Stack>
      </form>
    </Container>
  );
}
