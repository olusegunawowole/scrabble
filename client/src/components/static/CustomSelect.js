import { Stack} from "@mui/material";
import "../forms/style.css";

const rootStyle = {
  width: "100%",
  height: "100%",
};

const errorStyle = {
  fontSize: "10px",
  fontFamily: "Inter",
  color: "red",
  paddingLeft: "5px",
};
export default function CustomSelect({
  label,
  name,
  value,
  options,
  handleChange,
  error,
  restricted,
}) {
  return (
    <Stack sx={rootStyle} spacing={1}>
      <label>
        <div>
          <span className="form-label">{label}</span>
        </div>
        <div>
          <select
            className={error ? "select-element field-error" : "select-element"}
            name={name}
            value={value}
            onChange={handleChange}
            disabled={restricted}
          >
            {options &&
              options.map((option, index) => {
                return (
                  <option key={index} value={option}>
                    {option}
                  </option>
                );
              })}
          </select>
          {error && <div style={errorStyle}>{error} </div>}
        </div>
      </label>
    </Stack>
  );
}
