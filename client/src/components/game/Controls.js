import { Stack } from "@mui/material";
import Popover from "@mui/material/Popover";
import { useState, useContext } from "react";
import CustomButton from "./CustomButton";
import GameContext from "../../contexts/GameContext";
import ShowCircularProgress from "../static/ShowCircularProgress";
import Alert from "../static/Alert";

function moreButton({
  startChat,
  handleResignPrompt,
  handleShowBag,
  handleShowStats,
  disabled,
  disableResignButton,
}) {
  return (
    <Stack
      spacing={0.5}
      sx={{
        padding: "5px",
        borderRadius: "4px",
        border: "1px solid #EBEBEB",
        fontSize: ".90em",
        fontFamily: "Arial",
      }}
    >
      <CustomButton onClick={startChat} disabled={disabled}>Chat</CustomButton>
      <CustomButton onClick={handleShowBag} disabled={disabled}>
        Tile Bag
      </CustomButton>
      <CustomButton onClick={handleShowStats} disabled={disabled}>Statistics</CustomButton>
      <CustomButton onClick={handleResignPrompt} disabled={disableResignButton}>
        Resign
      </CustomButton>
    </Stack>
  );
}

function Controls({ play, resign, passTurn, showStats, }) {
  const gameContext = useContext(GameContext);

  const [anchorEl, setAnchorEl] = useState(null);
  const [reload, setRelaod] = useState(false);
  const [loading, setLoading] = useState(false); // for play button

  const handleShowStats = ()=>{
    if(showStats){
      showStats();
    }
    handleClose();
  }

  const handleShowBag = () => {
    gameContext.data.popup.showBag = true;
    gameContext.setData({ ...gameContext.data });
    handleClose();
  };

  const handleSwap = () => {
    gameContext.data.popup.swap = true;
    gameContext.setData({ ...gameContext.data });
  };

  const handleHindsight = () => {
    gameContext.data.board.showHindsight(gameContext.func.draw);
    setRelaod(!reload);
  };

  const handleRadarDisplay = () => {
    gameContext.data.board.showLegalPositions =
      !gameContext.data.board.showLegalPositions;
    gameContext.func.draw();
    setRelaod(!reload);
  };

  const radarButtonName = () => {
    if (!gameContext.data.board.currentTurn) {
      return "Hindsight";
    }
    if (!gameContext.data.board.showLegalPositions) {
      return "Show Radar";
    }
    return "Hide Radar";
  };

  const disabled = () => {
    if (!gameContext.data.board.currentTurn) {
      return true; // disable button if it not the turn of the player
    }
    return false;
  };

  const disableResignButton = () => {
    if (
      !gameContext.data.board.currentTurn ||
      !gameContext.data.state.selectedGame
    ) {
      return true; // disable button if it not the turn of the player
    }
    return;
  };

  const disableRadarButton = () => {
    if (!gameContext.data.state.selectedGame) {
      return true;
    }
     if (gameContext.data.state.selectedGame.type === "solo") {
      return true;
    }
    if (
      !gameContext.data.board.currentTurn &&
      gameContext?.data?.state?.selectedGame?.player?.gamePlayers?.legalMoves
        .length === 0
    ) {
      return true;
    }
    return false;
  };

  const handlePlayButtonClick = async () => {
    setLoading(true);
    if (play) {
      await play();
    }
    setLoading(false);
  };

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const open = Boolean(anchorEl);
  const id = open ? "popover" : undefined;

  const [prompt, setPrompt] = useState({
    open: false,
    type: "pass", // resign
  });

  const handlePassPrompt = () => {
    handleClose();
    setPrompt({
      open: true,
      type: "pass",
      message: "Are you sure you want to pass your turn?",
    });
  };

  const handleResignPrompt = () => {
    handleClose();
    setPrompt({
      open: true,
      type: "resign",
      message: "Resign from the game? This action will count as a loss. Are you sure?",
    });
  };

  const handlePromptClose = () => {
    setPrompt({
      open: false,
      type: "pass",
      message: null,
    });
  };

  const handleConfirm = () => {
    if (prompt.type === "resign") {
      resign();
    } else {
      passTurn();
    }
    handlePromptClose();
  };

  return (
    <Stack
      spacing={"5px"}
      sx={{
        paddingTop: "5px",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <Stack spacing={"5px"} direction={"row"}>
        <CustomButton
          disabled={disabled() || !gameContext.data.move.valid || loading}
          onClick={handlePlayButtonClick}
        >
          {loading ? (
            <ShowCircularProgress style={{ color: "#D0D5DD" }} />
          ) : (
            "Play"
          )}
        </CustomButton>
        <CustomButton onClick={handlePassPrompt} disabled={disabled()}>
          Pass
        </CustomButton>
      </Stack>
      <Stack spacing={"5px"} direction={"row"}>
        <CustomButton disabled={disableResignButton()} onClick={handleSwap}>
          Swap
        </CustomButton>
        <CustomButton
          disabled={!gameContext.data.state.selectedGame}
          onClick={gameContext.recallOrShuffleTiles}
        >
          {gameContext.data.board.newTiles.length > 0 ? "Recall" : "Shuffle"}
        </CustomButton>
      </Stack>
      <Stack spacing={"5px"} direction={"row"}>
        <CustomButton
          disabled={disableRadarButton()} //!gameContext.data.state.selectedGame}
          onClick={() => {
            if (gameContext.data.board.currentTurn) {
              handleRadarDisplay();
            } else {
              handleHindsight();
            }
          }}
        >
          {radarButtonName()}
        </CustomButton>

        <Popover
          id={id}
          open={open}
          anchorEl={anchorEl}
          onClose={handleClose}
          anchorOrigin={{
            vertical: "buttom",
            horizontal: "left",
          }}
          sx={{ mt: "-130px" }}
        >
          {moreButton({
            startChat: gameContext.startChat,
            handleShowBag,
            handleResignPrompt,
            handleShowStats,
            disableResignButton: disableResignButton(),
            disabled: !gameContext.data.state.selectedGame,
          })}
        </Popover>
        <CustomButton onClick={handleClick}>
          {open ? "Less" : "More"}
        </CustomButton>
      </Stack>
      <Alert
        open={prompt.open}
        message={prompt.message}
        type={"warning"}
        onAccept={handleConfirm}
        onReject={handlePromptClose}
      />
    </Stack>
  );
}

export default Controls;
