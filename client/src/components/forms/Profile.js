import { useEffect, useState, useContext, createRef } from "react";
import CustomInput from "../static/CustomInput";
import { Avatar, Stack } from "@mui/material";
import CustomSelect from "../static/CustomSelect";
import "./style.css";
import GameContext from "../../contexts/GameContext";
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

export default function Profile() {
  const gameContext = useContext(GameContext);
  const fileInputRef = createRef();
  const [inputs, setInputs] = useState({
    id: -1,
    firstName: "",
    lastName: "",
    email: "",
    userName: "",
    country: "",
    stateProvince: "",
    photo: null,
  });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const user = gameContext.user;
    if (user) {
      setInputs({
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        userName: user.userName,
        email: user.email,
        country: user.country,
        stateProvince: user.stateProvince,
        photo: user.photo,
      });
    }
    console.log(user);
  }, []);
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

    if (!isEmpty(inputs.userName)) {
      if (
        inputs.userName.toUpperCase() !==
        gameContext.user.userName.toUpperCase()
      ) {
        const res = await api.player.usernameExists(inputs.userName);
        if (res && res.exists) {
          valid = false;
          results.userName = "Username already exists";
        }
      }
    } else {
      valid = false;
      results.userName = "Username cannot be empty";
    }

    if (isEmpty(inputs.country)) {
      valid = false;
      results.country = "Please select country";
    }
    console.log(isEmpty(inputs.stateProvince), "state", inputs.stateProvince);
    if (isEmpty(inputs.stateProvince)) {
      valid = false;
      results.stateProvince = "Please select province/state";
    }
    results.valid = valid;
    setErrors(results);
    return results;
  };

  // Handle file change event
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setInputs({ ...inputs, photo: e.target.result });
      };
      reader.readAsDataURL(file);
    }
  };

  // Trigger file input
  const handleClick = (e) => {
    e.preventDefault();
    fileInputRef.current.click();
  };

  const handlePhotoRemoval = () => {
    setInputs({ ...inputs, photo: null });
  };

  const handleChange = (event) => {
    const name = event.target.name;
    const value = event.target.value;
    if (name === "country") {
      inputs.stateProvince = "";
    }
    setInputs((values) => ({ ...values, [name]: value }));
  };
  const handleSubmit = async (e) => {
    try {
      e.preventDefault();
      const testResults = await validateForm();
      if (!testResults.valid) {
        return;
      }
      if (inputs.photo === gameContext.user.photo) {
        delete inputs.photo;
      } else if (inputs.photo) {
        inputs.photo = inputs.photo.substring(inputs.photo.indexOf(",") + 1);
      }
      const user = await api.player.update(inputs);
      setSubmitted(true);
      setInterval(() => {
        setSubmitted(false);
      }, 5000);
      setInputs({ ...user });
      gameContext.data.state.currentPage = "profile";
      gameContext.setUser(user);
    } catch (error) {
      if (error.response && error.response.data) {
        setErrors({ message: error.response.data.error });
      }
      console.log("Unable to update profile due to an error", error);
    }
  };
  const previewSrc = (data) => {
    if (!data) return;
    if (data.startsWith("data:image/")) return data;
    return `data:image/png;base64,${atob(data)}`;
  };

  const disableButton = () => {
    if (submitted) return submitted;
    if (gameContext.user) {
      const keys = Object.keys(inputs);
      for (const key of keys) {
        if (gameContext.user[key] !== inputs[key]) {
          return false;
        }
      }
    }
    return true;
  };

  return (
    <Stack sx={{ height: "600px", padding: "5px" }}>
      <Stack
        spacing={1.5}
        sx={{
          alignItems: "center",
          color: " #344054",
          border: "0px solid red",
        }}
      >
        <Avatar
          sx={{ height: 100, width: 100 }}
          alt={`${inputs.firstName} ${inputs.lastName}`}
          src={previewSrc(inputs.photo)}
        />
        <Stack direction={"row"} spacing={1}>
          {!inputs.photo ? (
            <button type="button" className="button-link" onClick={handleClick}>
              Add Photo
            </button>
          ) : (
            <>
              <button
                type="button"
                className="button-link"
                onClick={handlePhotoRemoval}
              >
                Remove Photo
              </button>
              <div>|</div>
              <button
                type="button"
                className="button-link"
                onClick={handleClick}
              >
                Change Photo
              </button>
            </>
          )}
          <input
            type="file"
            ref={fileInputRef}
            accept=".svg, .png, .jpg, .jpeg, .gif"
            onChange={handleFileChange}
            hidden
          />
        </Stack>
        {errors.message && <div className="error-alert">{errors.message}</div>}
        {submitted ? (
          <div className="error-alert" style={{ color: "black" }}>
            Profile successfully udpated
          </div>
        ) : (
          <div>&nbsp;</div>
        )}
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
            restricted={true}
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
          <button
            type="submit"
            className="button-submit"
            disabled={disableButton()}
          >
            Update Profile
          </button>
        </Stack>
      </form>
    </Stack>
  );
}
