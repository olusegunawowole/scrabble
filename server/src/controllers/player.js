const db = require("../../models");
require("dotenv").config();
const message = require("../../constants/messages.json");

exports.updateOnlineStatus = async (req, res) => {
  try {
    const playerId = req.body.playerId;
    const data = {
      playerId,
      status: "unknown",
      logoutAt: null,
    };
    const player = await db.player.findByPk(playerId);
    if (player) {
      player.status = "offline";
      player.lastSeen = new Date();
      data.status = "offline";
      await player.save();
    }
    const log = await db.userSessionLog.findOne({
      where: {
        userId: playerId,
        logoutAt: {
          [db.Sequelize.Op.ne]: null,
        },
      },
    });
    if (log) {
      log.logoutAt = new Date();
      data.logoutAt = new Date();
      await log.save();
    }
    await db.userSession.destroy({
      where: { userId: playerId },
    });
    res.status(201).json(data);
  } catch (err) {
    console.log(err);
    res.send({ message: message.failed });
  }
};

exports.updateRecord = async (req, res) => {
  const updatedData = req.body;
  try {
    console.log(updatedData);
    const data = await db.player.findByPk(updatedData.id);
    data.set(updatedData);
    await data.save();
    const user = await db.player.findByPk(updatedData.id, {
      attributes: [
        "id",
        "firstName",
        "lastName",
        "userName",
        "country",
        "stateProvince",
        "email",
        "isActivated",
        "photo",
      ],
    });
    user.photo = convertPhotoToBase64(user.photo);
    res.status(200).json(user);
  } catch (err) {
    console.log(err);
    res.status(400).json({ message: message.failed });
  }
};

exports.emailExists = async (req, res) => {
  if (!req.body.email) {
    return res.json({ exists: false });
  }

  const data = await db.player.findOne({
    where: { email: req.body.email.toLowerCase() },
  });
  if (data === null) {
    res.status(200).json({ exists: false });
  } else {
    res.status(200).json({ exists: true });
  }
};

exports.usernameExists = async (req, res) => {
  if (!req.body.userName) {
    return res.json({ exists: false });
  }
  const data = await db.player.findOne({
    where: {
      userName: db.sequelize.where(
        db.sequelize.fn("LOWER", db.sequelize.col("userName")),
        req.body.userName.toLowerCase()
      ),
    },
  });
  if (data === null) {
    res.status(200).json({ exists: false });
  } else {
    res.status(200).json({ exists: true });
  }
};

const convertPhotoToBase64 = (photo) => {
  if (photo) {
    return photo.toString("base64");
  }
};
