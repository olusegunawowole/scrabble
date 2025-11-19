//const authJwt = require("./config/authJwt");

const express = require("express");
const db = require("./models");
const cors = require("cors");
require("dotenv").config();
const bodyParser = require("body-parser");
const cookieParser = require("cookie-parser");
const routes = require("./src/routes/index");
const HTTP_PORT = process.env.HTTP_PORT || 5000;
const app = express();
const { Server } = require("socket.io");
const { createServer } = require("node:http");
const server = createServer(app);
const router = express.Router();

app.use(bodyParser.json({ limit: "50mb" }));
app.use(bodyParser.urlencoded({ limit: "50mb", extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: "*",
    credentials: true,
  })
);

// simple route
app.get("/", (req, res) => {
  res.json({ message: "Scrabble Game... " });
});

routes(router);
app.use("/api", router);

const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

io.on("connection", (socket) => {
  socket.on("login", async (userId) => {
    socket.join(userId);
    socket.broadcast.emit("connected", userId);
    console.log("User Connected:", userId);
  });

  socket.on("send_game", (data) => {
    socket.to(data.recipientId).emit("receive_game", data.gameId);
  });

  socket.on("send_message", (data) => {
    socket.to(data.recipientId).emit("receive_message", data);
  });

  socket.on("typing", (data) => {
    console.log(`User ${data.recipientId} is typing...`);
    socket.in(data.recipientId).emit("typing", data);
  });

  socket.on("stop_typing", (data) => {
    console.log(`User ${data.recipientId} stopped typing.`);
    socket.in(data.recipientId).emit("stop_typing", data);
  });

  socket.on("logout", async (userId) => {
    socket.broadcast.emit("disconnected", userId);
    console.log("User disconnected:", userId);
    socket.leave(userId);
    socket.disconnect();
  });

  socket.on("disconnecting", () => {
    for (const room of socket.rooms) {
      if (room !== socket.id) {
        socket.broadcast.emit("disconnected", room);
        socket.leave(room);
      }
    }
  });

  socket.on("disconnect", (reason) => {
    console.log(
      `User disconnected: ${
        socket.id
      } disconnected at ${new Date().toLocaleString()} due to ${reason}`
    );
  });
});

server.listen(HTTP_PORT, "0.0.0.0", () => {
  console.log(`Server ready at http://localhost:${HTTP_PORT}.`);
});

/**
 * This function prepopulates database table(s) with sample data.
 * @param {*} param0
 */
const populateDatabaseTables = async () => {
  let data = require("./constants/data"); // Get the sample data
  console.log("Sync operation in progress, please wait...");
  await db.sequelize.sync({ force: true }); // Perform sync operation
  await data.populateTables(db);
  console.log("Sync operation successful.");
};

//Uncoment the next line to prepoulate the database with sample data.
//populateDatabaseTables();
