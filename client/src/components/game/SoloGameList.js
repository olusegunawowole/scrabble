import { useMemo, useState, useContext } from "react";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableRow from "@mui/material/TableRow";
import TableHead from "@mui/material/TableHead";
import { Stack, Dialog, Box } from "@mui/material";
import Paper from "@mui/material/Paper";
import Card from "../static/Card";
import Pagination from "@mui/material/Pagination";
import PaginationItem from "@mui/material/PaginationItem";
import GameContext from "../../contexts/GameContext";
import CustomButton from "./CustomButton";
import ShowCircularProgress from "../static/ShowCircularProgress";

const ongoingGame = (game, add) => {
  if (!game || game.status === "Completed" || game.status === "Locked") {
    return 0;
  }
  return add ? 1 : 0;
};

function StatisticsTable(props) {
  const { data, open, handleClose } = props;
  return (
    <Dialog onClose={handleClose} open={open}>
      <Stack
        sx={{
          padding: "5px",
          alignItems: "center",
          border: "1px solid #EBEBEB",
          borderRadius: "4px",
        }}
        spacing={"15px"}
      >
        <Box sx={{ fontSize: "1.1em", fontFamily: "Arial" }}>
          Solo Game Statistics
        </Box>
        <TableContainer component={Paper}>
          <Table sx={{ minWidth: 500 }} size="small" aria-label="a stats table">
            <TableHead>
              <TableRow>
                <TableCell>Level</TableCell>
                <TableCell align="right">P</TableCell>
                <TableCell align="right">W</TableCell>
                <TableCell align="right">D</TableCell>
                <TableCell align="right">L</TableCell>
                <TableCell align="right">HS</TableCell>
                <TableCell align="right">BM</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.map((row) => (
                <TableRow
                  key={row.level}
                  sx={{ "&:last-child td, &:last-child th": { border: 0 } }}
                >
                  <TableCell component="th" scope="row">
                    {`Level ${row.level}`}
                  </TableCell>
                  <TableCell align="right">{row.played}</TableCell>
                  <TableCell align="right">
                    {row.wins + ongoingGame(row, row.score > row.botScore)}
                  </TableCell>
                  <TableCell align="right">
                    {row.draws + ongoingGame(row, row.score === row.botScore)}
                  </TableCell>
                  <TableCell align="right">
                    {row.losses + ongoingGame(row, row.score < row.botScore)}
                  </TableCell>
                  <TableCell align="right">{row.highestScore}</TableCell>
                  <TableCell align="right">
                    {row.bestScoringWord
                      ? `${row.bestScoringWord}(${row.bestPoint})`
                      : `-`}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <Stack sx={{fontSize: "0.9em"}}>HS - High Score | BM - Best Move</Stack>
        <CustomButton onClick={handleClose}>Close</CustomButton>
      </Stack>
    </Dialog>
  );
}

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

export default function SoloGameList({ selectGame }) {
  const gameContext = useContext(GameContext);
  const games = gameContext.data.state.soloGames;
  const rowsPerPage = 5;
  const [page, setPage] = useState(1);
  const [selectedIndex, setSelectedIndex] = useState(
    gameContext.data.state.selectedSoloIndex
  );
  const [open, setOpen] = useState(false);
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
    [page, games]
  );

  if (games.length === 0) {
    return <ShowCircularProgress height={"60vh"} />;
  }

  return (
    <Stack spacing={1}>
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
                        item.botPhoto &&
                        "data:image/png;base64," + item.botPhoto
                      }
                      title={item.botName}
                      message={item.message}
                      active={true}
                      status={item.status}
                      note={`Level ${item.level}`}
                      unread={item.currentTurn}
                      selected={
                        (page - 1) * rowsPerPage + index === selectedIndex
                      }
                      disabled={item.status === "Locked"}
                      onClick={() => {
                        if (item.status === "Locked") {
                          return;
                        }
                        setSelectedIndex((page - 1) * rowsPerPage + index);
                        selectGame({
                          index: (page - 1) * rowsPerPage + index,
                          solo: true,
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
        <CustomButton onClick={() => setOpen(true)}>Statistics</CustomButton>
        <StatisticsTable
          open={open}
          data={games}
          handleClose={() => setOpen(false)}
        />
      </Stack>
    </Stack>
  );
}
