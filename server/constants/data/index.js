const fs = require("fs");

const createTimeStamp = (days, chatCount) => {
  const timestamps = [];
  const perDay = Math.ceil(chatCount / days);
  for (let day = 0; day < days; day++) {
    const now = Date.now();
    for (let time = 0; time < perDay; time++) {
      // start from now. Remove one day for each day and one minute for each chat
      const timestamp = now - 1000 * 60 * 60 * 24 * day - 1000 * 60 * 2 * time;
      timestamps.push(new Date(timestamp));
    }
  }
  if (chatCount < timestamps.length) {
    while (timestamps.length > chatCount) {
      timestamps.pop();
    }
  }
  return timestamps;
};

const createDates = () => {
  const dates = [];
  dates.push(new Date()); // now
  let date = new Date();
  date.setMinutes(date.getMinutes() - 1); // 1 min ago
  dates.push(date);

  date = new Date();
  date.setHours(date.getHours() - 1); // 1 hour ago
  dates.push(date);

  date = new Date();
  date.setHours(date.getHours() - 3); // 3 hours ago
  dates.push(date);

  date = new Date();
  date.setHours(date.getHours() - 6); // 6 hours ago
  dates.push(date);

  date = new Date();
  date.setHours(date.getHours() - 12); // 12 hours ago
  dates.push(date);

  date = new Date();
  date.setHours(date.getHours() - 18); // 18 hours ago
  dates.push(date);

  date = new Date();
  date.setDate(date.getDate() - 1); // 1 day ago
  dates.push(date);

  date = new Date();
  date.setHours(date.getHours() - 36); // 36 hours ago
  dates.push(date);

  date = new Date();
  date.setDate(date.getDate() - 2); // 2 days ago
  dates.push(date);

  return dates;
};

const displayInfo = (size, tableName) => {
  console.log(
    `Insert operation successful. ${size} ${
      size > 1 ? "records" : "record"
    } inserted into the ${tableName} table.`
  );
};

module.exports = {
  populateGameTable: async function (db) {
    const games = require("./games.json");
    const dates = createDates();
    let index = 0;
    for (const game of games) {
      game.dateModified = dates[index];
      index++;
      if (index === dates.length) {
        index = 0;
      }
    }

    const results = await db.game.bulkCreate(games, {
      validate: true,
    });

    for (const game of games) {
      for (const move of game.moves) {
        const savedMove = await db.move.create(move);
        for (const wd of move.wordData) {
          wd.moveId = savedMove.id;
          wd["point"] = wd.points;
          await db.word.create(wd);
        }
      }
      await db.gamePlayer.bulkCreate(game.gamePlayers, {
        validate: true,
      });
    }

    displayInfo(results.length, "Games");
  },

  populatePlayerTable: async function (db) {
    const data = require("./players.json");
    const path = "./constants/data/images/";
    const avatars = require("./image-avatar/avatar.json");
    const dates = createDates();

    for (let index = 0; index < data.length; index++) {
      let img = null;
      if (fs.existsSync(path)) {
        img = fs.readFileSync(`${path}${index + 1}.png`, {
          encoding: "base64",
        });
      } else {
        img = fs.readFileSync(avatars.url[index], {
          encoding: "base64",
        });
      }
      data[index].photo = img;
      data[index].dateCreated = new Date("2025-01-01");
      data[index].lastSeen =
        data[index].status === "online"
          ? new Date()
          : dates[index % dates.length];
    }

    const results = await db.player.bulkCreate(data, {
      validate: true,
    });
    displayInfo(results.length, "player");
  },
  populateSoloGameTable: async function (db) {
    const data = require("./solo.json");
    const results = await db.solo.bulkCreate(data, {
      validate: true,
    });
    displayInfo(results.length, "solo");
  },
  populateRequestTable: async function (db) {
    const data = require("./request.json");
    const results = await db.request.bulkCreate(data, {
      validate: true,
    });
    displayInfo(results.length, "request");
  },
  populateChatTable: async function (db) {
    const data = require("./chats.json");
    const results = await db.chat.bulkCreate(data, {
      validate: true,
    });
    const playerChat = require("./playerChat.json");
    await db.playerChat.bulkCreate(playerChat, {
      validate: true,
    });

    displayInfo(results.length, "chat");
  },
  populateMessageTable: async function (db) {
    const data = require("./messages.json");
    //Setting sentAt for the last 115 messages to current date
    const timestamps = createTimeStamp(10, 115);
    for (let index = data.length - 1; index > -1; index--) {
      const time = timestamps.shift();
      if (!time) break;
      data[index].sentAt = time;
    }
    const results = await db.message.bulkCreate(data, {
      validate: true,
    });
    displayInfo(results.length, "message");
  },

  populateTables: async function (db) {
    console.log("Populating tables...");
    // await this.populateSoloGameTable(db);
    await this.populatePlayerTable(db);
    await this.populateGameTable(db);
    await this.populateRequestTable(db);
    await this.populateChatTable(db);
    await this.populateMessageTable(db);
    console.log("Operation successful, tables Populated.");
  },
};
