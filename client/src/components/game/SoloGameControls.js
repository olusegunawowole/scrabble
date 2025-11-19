import { Stack } from "@mui/material";
import { useState, useContext } from "react";
import CustomButton from "./CustomButton";
import GameContext from "../../contexts/GameContext";
import ShowCircularProgress from "../static/ShowCircularProgress";
import Alert from "../static/Alert";
import Statistics from "../static/Statistics";

function SoloGameControls({ play, passTurn, restart, showSoloHint }) {
  const gameContext = useContext(GameContext);

  const [loading, setLoading] = useState(false); // for play button
  const [prompt, setPrompt] = useState(false);
  const [stats, setStats] = useState(false);
  const [hint, setHint] = useState({
    openAlert: false,
    message: `No legal move`,
    disableButton: false,
    loading: false,
  });

  const statsActions = [
    {
      name: "Close",
      func: () => {
        setStats(false);
      },
    },
  ];
  if (gameContext?.data?.state?.selectedGame?.status === "Completed") {
    statsActions.unshift({
      name: "Rematch",
      func: () => {
        restart();
        setStats(false);
      },
    });
  }

  const handleSwap = () => {
    gameContext.data.popup.swap = true;
    gameContext.setData({ ...gameContext.data });
  };

  const ShowPlayButtonName = () => {
    if (gameContext.data.state?.selectedGame?.status === "Completed") {
      return <span>Rematch</span>;
    } else if (gameContext.enableHintPlay) {
      return <span>Play Hint</span>;
    } else {
      return <span>Play</span>;
    }
  };

  const handleShowHint = async () => {
    setHint({ ...hint, loading: true, disableButton: true });
    const status = await showSoloHint();
    if (status === -1) {
      hint.message = `Encountered error when tried to retrieve game info.`;
      hint.openAlert = true;
    } else if (status === 0) {
      hint.message = `No legal move.`;
      hint.openAlert = true;
    }
    setHint({ ...hint, loading: false, disableButton: false });
  };

  const showHintButtonName = () => {
    if (hint.disableButton) {
      return <ShowCircularProgress style={{ color: "#D0D5DD" }} />;
    }
    if (gameContext.data.state?.selectedGame) {
      return (
        <span>{`Hints(${gameContext.data.state.selectedGame.hintCount})`}</span>
      );
    }
    return <span>{`Hints(0)`}</span>;
  };

  const disableHintButton = () => {
    if (
      !gameContext.data.state.selectedGame ||
      gameContext.data.state.selectedGame.status === "Completed" ||
      gameContext.data.state.selectedGame.hintCount === 0 ||
      gameContext.data.state.selectedGame.currentTurn === false
    ) {
      return true;
    }
    return false;
  };

  const disabled = () => {
    if (
      !gameContext.data.board.currentTurn ||
      gameContext.data.state.selectedGame.status === "Completed"
    ) {
      return true; // disable button if it not the turn of the player
    }
    return false;
  };

  const disablePlayButton = () => {
    if (
      gameContext.enableHintPlay ||
      gameContext.data.state?.selectedGame?.status === "Completed"
    ) {
      return false;
    }
    if (
      !gameContext.data.board.currentTurn ||
      !gameContext.data.move.valid ||
      loading
    ) {
      return true;
    }
    return false;
  };

  const handlePlayButtonClick = async () => {
    setLoading(true);
    if (gameContext.data.state?.selectedGame?.status === "Completed") {
      if (restart) {
        await restart();
      }
    } else {
      if (play) {
        await play();
      }
    }
    setLoading(false);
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
          disabled={disablePlayButton()}
          onClick={handlePlayButtonClick}
        >
          {loading ? (
            <ShowCircularProgress style={{ color: "#D0D5DD" }} />
          ) : (
            <ShowPlayButtonName />
          )}
        </CustomButton>
        <CustomButton onClick={() => setPrompt(true)} disabled={disabled()}>
          Pass
        </CustomButton>
      </Stack>
      <Stack spacing={"5px"} direction={"row"}>
        <CustomButton disabled={disabled()} onClick={handleSwap}>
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
        <CustomButton disabled={disableHintButton()} onClick={handleShowHint}>
          {showHintButtonName()}
        </CustomButton>
        <CustomButton onClick={() => setStats(true)}>Statistics</CustomButton>
      </Stack>
      <Alert
        open={hint.openAlert}
        message={hint.message}
        onCancel={() => setHint({ ...hint, openAlert: false })}
      />
      <Alert
        open={prompt}
        message={"Are you sure you want to pass your turn?"}
        type={"warning"}
        onAccept={() => {
          passTurn();
          setPrompt(false);
        }}
        onReject={() => setPrompt(false)}
      />
      <Statistics
        type="solo"
        open={stats}
        reload={stats}
        actions={statsActions}
        onClose={() => setStats(false)}
      />
    </Stack>
  );
}

export default SoloGameControls;
