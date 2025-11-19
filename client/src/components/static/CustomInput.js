import { Stack } from "@mui/material";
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

export default function CustomInput({
  type,
  label,
  name,
  value,
  handleChange,
  placeholder,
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
          <input
            className={error ? `text-field field-error` : `text-field`}
            type={type ? type : "text"}
            name={name}
            value={value}
            placeholder={placeholder}
            onChange={handleChange}
            disabled={restricted}
          />
          {error && <div style={errorStyle}>{error} </div>}
        </div>
      </label>
    </Stack>
  );
}
