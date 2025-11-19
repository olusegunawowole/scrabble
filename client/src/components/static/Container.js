import { Stack } from "@mui/material";
import styled from "@emotion/styled";

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 95vh;
`;

export default function Container({ style, children }) {
  return (
    <StyledContainer>
      <Stack
        spacing={1}
        sx={{
          margin: "auto",
          padding: "10px",
          border: "1px solid lightgray",
          borderRadius: "5px",
          ...style,
        }}
      >
        {children}
      </Stack>
    </StyledContainer>
  );
}
