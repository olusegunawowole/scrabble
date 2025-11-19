const db = require("../../models");
require("dotenv").config();
const message = require("../../constants/messages.json");

const sortChats = (a, b) => {
  if (a.messages.length === 0 && b.messages.length === 0) {
    if (a.dateCreated > b.dateCreated) return -1;
    else if (a.dateCreated < b.dateCreated) return 1;
    else return 0;
  }
  if (a.messages.length === 0) {
    const b_msg = b.messages[b.messages.length - 1];
    if (a.dateCreated < b_msg.sentAt) return -1;
    else if (a.dateCreated > b_msg.sentAt) return 1;
    else return 0;
  }
  if (b.messages.length === 0) {
    const a_msg = a.messages[a.messages.length - 1];
    if (b.dateCreated < a_msg.sentAt) return -1;
    else if (b.dateCreated > a_msg.sentAt) return 1;
    else return 0;
  }
  const a_msg = a.messages[a.messages.length - 1];
  const b_msg = b.messages[b.messages.length - 1];
  if (a_msg.sentAt > b_msg.sentAt) return -1;
  else if (a_msg.sentAt < b_msg.sentAt) return 1;
  else return 0;
};

const queryObject = {
  attributes: { exclude: ["createdAt", "updatedAt"] },
  include: [
    {
      model: db.player,
      attributes: ["id", "userName", "photo", "status", "lastSeen"],
    },
    {
      model: db.message,
    },
  ],
};

exports.showAll = async (req, res) => {
  try {
    const data = await db.chat.findAll(queryObject);
    for (const chat of data) {
      photoToString(chat);
    }
    data.sort(sortChats);
    res.send(data);
  } catch (error) {
    res.send({ message: message.failed });
  }
};

exports.showOne = async (req, res) => {
  try {
    const { chatId } = req.body;
    const queryObject = {
      attributes: { exclude: ["createdAt", "updatedAt"] },
      include: [
        {
          model: db.player,
          attributes: ["id", "userName", "photo", "status", "lastSeen"],
        },
        {
          model: db.message,
          separate: true,
          order: [["id", "ASC"]],
        },
      ],
    };
    const chat = await db.chat.findByPk(chatId, queryObject);
    photoToString(chat);
    res.status(201).json(chat);
  } catch (err) {
    console.log(err);
    res.send({ message: message.failed });
  }
};

exports.showPlayerChats = async (req, res) => {
  try {
    const { playerId } = req.body;
    // Obtain chats in which playerId is involved
    const chats = await db.playerChat.findAll({
      attributes: ["chatId"],
      where: { playerId: playerId },
    });
    const chatIds = [];
    for (const chat of chats) {
      chatIds.push(chat.chatId);
    }
    const queryObject = {
      attributes: { exclude: ["createdAt", "updatedAt"] },
      where: { id: chatIds },
      include: [
        {
          model: db.player,
          attributes: ["id", "userName", "photo", "status", "lastSeen"],
        },
        {
          model: db.message,
          separate: true,
          order: [["id", "ASC"]],
        },
      ],
    };
    const data = await db.chat.findAll(queryObject);
    data.sort(sortChats);
    for (const chat of data) {
      photoToString(chat);
    }
    res.status(200).send(data);
  } catch (error) {
    console.log(error);
    res.send({ message: message.failed });
  }
};

exports.createRecord = async (req, res) => {
  try {
    const { playerId1, playerId2 } = req.body;
    const query = `SELECT "chatId" FROM "playerChat" 
  WHERE "playerId" = :playerId1 AND "chatId" IN (SELECT "chatId" FROM "playerChat" WHERE "playerId" = :playerId2)`;
    const [results, metadata] = await db.sequelize.query(query, {
      replacements: { playerId1: playerId1, playerId2: playerId2 },
    });
    let data = null;
    if (results.length > 0) {
      //chat exists for both players
      const chatId = results[0].chatId;
      data = await db.chat.findByPk(chatId, queryObject);
      photoToString(data);
      res.status(201).json(data);
    } else {
      const player = await db.player.findByPk(playerId1);
      if (!player) {
        throw `${playerId1} is not a valid player id`;
      }
      const player2 = await db.player.findByPk(playerId2);
      if (!player2) {
        throw `${playerId2} is not a valid player id`;
      }
      data = await db.chat.create();
      await data.addPlayer(player);
      await data.addPlayer(player2);
      await data.save();
      const newChat = await db.chat.findByPk(data.id, queryObject);
      photoToString(newChat);
      res.status(201).json(newChat);
    }
  } catch (err) {
    console.log(err);
    res.send({ message: message.failed });
  }
};

exports.updateRecord = async (req, res) => {
  const updatedData = req.body;
  try {
    const data = await db.chat.findByPk(updatedData.id);
    data.set(updatedData);
    await data.save();
    res.status(200).json(data);
  } catch (err) {
    console.log(err);
    res.status(400).json({ message: message.failed });
  }
};

exports.createMessageRecord = async (req, res) => {
  try {
    const data = await db.message.create(req.body);

    const chat = await db.chat.findByPk(data.chatId, queryObject);
    photoToString(chat);
    res.status(201).json({
      chatId: data.chatId,
      messageId: data.id,
      recipientId: data.recipientId,
    });
  } catch (err) {
    console.log(err);
    res.send({ message: message.failed });
  }
};

exports.updateMessageRecord = async (req, res) => {
  const updatedData = req.body;
  try {
    const data = await db.message.findByPk(updatedData.id);
    data.set(updatedData);
    await data.save();
    res.status(200).json(data);
  } catch (err) {
    console.log(err);
    res.status(400).json({ message: message.failed });
  }
};

exports.markMessagesAsRead = async (req, res) => {
  const { chatId, recipientId } = req.body;
  try {
    const [rowsAffected, updatedMessages] = await db.message.update(
      { read: true },
      {
        where: {
          read: false,
          chatId: chatId,
          recipientId: recipientId,
        },
        returning: true, // Optional: returns the updated records in PostgreSQL
      }
    );
    res.status(200).json({ rowsAffected, updatedMessages });
  } catch (err) {
    console.log(err);
    res.status(400).json({ message: message.failed });
  }
};

const photoToString = (chat) => {
  for (const player of chat.players) {
    if (player.photo) {
      player.dataValues.photo = player.photo.toString("base64");
    }
  }
};
