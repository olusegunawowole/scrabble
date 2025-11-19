import { useMemo, useState, useEffect, useContext } from "react";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableRow from "@mui/material/TableRow";
import { Stack } from "@mui/material";
import Paper from "@mui/material/Paper";
import Card from "../static/Card";
import Pagination from "@mui/material/Pagination";
import PaginationItem from "@mui/material/PaginationItem";
import GameContext from "../../contexts/GameContext";
import CustomButton from "./CustomButton";

function TablePagination(props) {
  const { count, rowsPerPage, handleChangePage } = props;

  return (
    <Stack
      sx={{
        border: "2px solid #EBEBEB",
        borderRadius: "4px",
        alignItems: "center",
      }}
    >
      <Pagination
        count={Math.ceil(count / rowsPerPage)}
        onChange={handleChangePage}
        renderItem={(item) => <PaginationItem disableRipple={true} {...item} />}
      />
    </Stack>
  );
}

export default function GameList({ selectGame, createNewGame }) {
  const gameContext = useContext(GameContext);
  const games = gameContext.data.state.games;
  const rowsPerPage = 5;
  const [page, setPage] = useState(1);
  const [selectedIndex, setSelectedIndex] = useState(
    gameContext.data.state.selectedDuoIndex
  );
  useEffect(() => {
    setSelectedIndex(gameContext.data.state.selectedDuoIndex);
  }, [gameContext.data.state.selectedDuoIndex]);
  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleDataChange = (startIndex, endIndex) => {
    return games.slice(startIndex, endIndex);
  };

  const visibleRows = useMemo(
    () =>
      handleDataChange(
        (page - 1) * rowsPerPage,
        (page - 1) * rowsPerPage + rowsPerPage
      ),
    [page, games, gameContext.data.state.selectedDuoIndex]
  );

  return (
    <Stack spacing={1} height={"100%"}>
      <TableContainer
        component={Paper}
        sx={{
          maxWidth: 220,
        }}
      >
        <Table aria-label="app table">
          <TableBody>
            {visibleRows.map((item, index) => {
              return (
                <TableRow
                  tabIndex={-1}
                  key={index}
                  sx={{ "&:last-child td": { border: 0 } }}
                >
                  <TableCell key={0} sx={{ padding: 0 }}>
                    <Card
                      avatar={
                        item.opponent.photo &&
                        "data:image/png;base64," + atob(item.opponent.photo)
                      }
                      title={item.opponent.userName}
                      message={item.message}
                      active={item.opponent.status === "online"}
                      time={item.dateModified}
                      note={
                        gameContext.isMyTurn(item.currentTurn)
                          ? "Your turn"
                          : "Their turn"
                      }
                      unread={gameContext.isMyTurn(item.currentTurn)}
                      selected={
                        (page - 1) * rowsPerPage + index === selectedIndex
                      }
                      onClick={() => {
                        setSelectedIndex((page - 1) * rowsPerPage + index);
                        selectGame({
                          index: (page - 1) * rowsPerPage + index,
                          solo: false,
                        });
                      }}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      {games.length > 5 && (
        <TablePagination
          count={games.length}
          rowsPerPage={rowsPerPage}
          handleChangePage={handleChangePage}
        />
      )}
      <Stack
        sx={{
          paddingTop: "5px",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        {games.length < 10 && (
          <CustomButton onClick={createNewGame}>New Game</CustomButton>
        )}
      </Stack>
    </Stack>
  );
}
