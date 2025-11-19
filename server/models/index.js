const Sequelize = require("sequelize");
require("dotenv").config();

const sequelize = new Sequelize(
  process.env.DB,
  process.env.USER,
  process.env.PASSWORD,
  {
    host: process.env.HOST,
    port: process.env.PORT,
    dialect: process.env.dialect,
    define: {
      //freezeTableName: true,
    },
  }
);

sequelize
  .authenticate()
  .then(() => {
    console.log("Connection successful");
  })
  .catch((err) => {
    console.log(err);
  });

const db = {};

db.Sequelize = Sequelize;
db.sequelize = sequelize;

// Require the models
db.solo = require("./solo")(sequelize, Sequelize);
db.move = require("./move")(sequelize, Sequelize);
db.player = require("./player")(sequelize, Sequelize);
db.word = require("./word")(sequelize, Sequelize);
db.request = require("./request")(sequelize, Sequelize);
db.game = require("./game")(sequelize, Sequelize);
db.chat = require("./chat/chat")(sequelize, Sequelize);
db.message = require("./chat/message")(sequelize, Sequelize);
db.userSession = require("./session/userSession")(sequelize, Sequelize);
db.userSessionLog = require("./session/userSessionLog")(sequelize, Sequelize);

//through table/model linking player to a game
db.gamePlayer = require("./gamePlayer")(sequelize, Sequelize);
db.playerChat = require("./chat/playerChat")(sequelize, Sequelize);

//Establishing the relationships
db.player.hasMany(db.move, {
  onDelete: "CASCADE",
  OnUpdate: "CASCADE",
  foreignKey: "playerId",
});

db.move.belongsTo(db.player, {
  onDelete: "CASCADE",
  OnUpdate: "CASCADE",
  foreignKey: "playerId",
});

db.game.hasMany(db.move, {
  onDelete: "CASCADE",
  OnUpdate: "CASCADE",
  foreignKey: "gameId",
});

db.move.belongsTo(db.game, {
  onDelete: "CASCADE",
  OnUpdate: "CASCADE",
  foreignKey: "gameId",
});

db.move.hasMany(db.word, {
  onDelete: "CASCADE",
  OnUpdate: "CASCADE",
  foreignKey: "moveId",
});

db.word.belongsTo(db.move, {
  onDelete: "CASCADE",
  OnUpdate: "CASCADE",
  foreignKey: "moveId",
});

db.chat.hasMany(db.message, {
  onDelete: "CASCADE",
  OnUpdate: "CASCADE",
  foreignKey: "chatId",
});

db.message.belongsTo(db.chat, {
  onDelete: "CASCADE",
  OnUpdate: "CASCADE",
  foreignKey: "chatId",
});

db.game.belongsToMany(db.player, {
  through: { model: db.gamePlayer, unique: false },
  constraints: false,
});

db.player.belongsToMany(db.game, {
  through: { model: db.gamePlayer, unique: false },
  constraints: false,
});

db.chat.belongsToMany(db.player, {
  through: { model: db.playerChat, unique: false },
  constraints: false,
});
db.player.belongsToMany(db.chat, {
  through: { model: db.playerChat, unique: false },
  constraints: false,
});

module.exports = db;
