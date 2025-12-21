require("dotenv").config();
const path = require("path");
const fs = require("fs");
const db = require("../../models");
const Solver = require("../../solver/solver");
const Board = require("../../solver/board");
const Dictionary = require("../../solver/Dictionary");
const { runAtSpecificTimeOfDay } = require("../helper/utils");
const grid = require("../../solver/gridData.json");
const bot = require("../../public/bot.json");
const message = require("../../constants/messages.json");

const filePath = path.join(__dirname, "../../public/images/bot/");

exports.showCompleted = async (req, res) => {
  try {
    const { playerId } = req.body;

    const results = await db.game.findAll({
      order: [["dateModified", "DESC"]],
      limit: 9,

      attributes: { exclude: ["createdAt", "updatedAt"] },
      where: {
        [db.Sequelize.Op.or]: [
          { startedBy: playerId },
          { acceptedBy: playerId },
        ],
        status: ["resigned", "finished", "terminated", "timed-out"],
      },
      include: [
        {
          model: db.player,
          attributes: ["id", "userName", "photo", "status", "lastSeen"],
        },
        {
          model: db.move,
        },
      ],
      order: [["dateModified", "DESC"]],
    });
    for (const result of results) {
      for (const player of result.players) {
        player.photo = convertPhotoToBase64(player.photo);
      }
    }
    res.status(200).send(results);
  } catch (error) {
    console.log(error);
    res.status(400).json({ message: message.failed });
  }
};

exports.showActive = async (req, res) => {
  const { playerId } = req.body;
  try {
    const results = await fetchGames({
      playerId,
      status: ["active", "pending"],
    });
    res.status(200).send(results);
  } catch (error) {
    console.log(error);
    res.status(400).json({ message: message.failed });
  }
};

exports.swapTiles = async (req, res) => {
  try {
    const { gameId, playerId, selectedLetters } = req.body;
    const regex = /^[a-zA-Z]+$/;

    if (!regex.test(selectedLetters)) {
      throw "SelectedLetters contain invalid character";
    }
    const game = await db.game.findByPk(gameId);
    if (!game) {
      throw "No result found for gameId: " + gameId;
    }
    const player = await db.gamePlayer.findOne({
      where: { gameId: game.id, playerId: playerId },
    });

    if (!player) {
      throw "No result found for playerId: " + playerId;
    }

    let rack = player.rack;
    let tileBag = game.tileBag + selectedLetters.toUpperCase(); // Return selected letters to tilebag
    rack = removeLetters({ rack, letters: selectedLetters }); // Remove selected letters from tilebag
    const bag = pickLetters({ tileBag, rack });

    //Update game information
    game.note = "***SWAPPED TILES***";
    game.tileBag = bag.tileBag;
    player.rack = bag.rack;
    game.currentTurn = player.opponentId;
    await game.save();
    await player.save();
    const data = await fetchOneGame(game.id);
    res.status(200).send(data);
  } catch (error) {
    console.log(error);
    res.status(400).json({ message: message.failed });
  }
};

exports.swapSoloTiles = async (req, res) => {
  try {
    const { gameId, selectedLetters } = req.body;
    const regex = /^[a-zA-Z]+$/;

    if (!regex.test(selectedLetters)) {
      throw "SelectedLetters contain invalid character";
    }
    const game = await db.solo.findByPk(gameId);
    if (!game) {
      throw "No result found for gameId: " + gameId;
    }

    let rack = game.rack;
    let tileBag = game.tileBag + selectedLetters.toUpperCase(); // Return selected letters to tilebag
    rack = removeLetters({ rack, letters: selectedLetters }); // Remove selected letters from tilebag
    const bag = pickLetters({ tileBag, rack });

    //Update game information
    game.tileBag = bag.tileBag;
    game.rack = bag.rack;
    game.currentTurn = false;
    await game.save();

    let newData = await db.solo.findByPk(game.id);
    newData = extractSoloGameData(newData);
    newData.message = "YOU SWAPPED TILES";
    res.status(200).json(newData);

    //make both auto move
    await makeBotMove(gameId);
  } catch (error) {
    console.log(error);
    res.status(400).json({ message: message.failed });
  }
};

exports.showSolo = async (req, res) => {
  try {
    const { playerId } = req.body;

    let results = await db.solo.findAll({
      where: { playerId: playerId },
      order: ["level"],
    });

    if (results.length === 0) {
      // Check if is a valid playerId
      const player = await db.player.findByPk(playerId);
      if (!player) {
        throw `No player is associated with playerId ${playerId}`;
      }
      // Create solo games for the player
      const games = createSoloGames(playerId);
      // Save new games
      await db.solo.bulkCreate(games, {
        validate: true,
      });
      // Fetch new Games
      results = await db.solo.findAll({
        where: { playerId: playerId },
        order: ["level"],
      });
    }

    const data = [];
    for (const result of results) {
      const game = extractSoloGameData(result);
      data.push(game);
    }

    res.status(200).send(data);
  } catch (error) {
    console.log(error);
    res.status(400).json({ message: message.failed, error });
  }
};

exports.showSoloHint = async (req, res) => {
  try {
    const { gameId } = req.body;
    const game = await db.solo.findByPk(gameId, {
      attributes: ["id", "boardState", "rack", "hintCount"],
    });

    if (!game) {
      throw "No solo game is associated with gameId: " + gameId;
    }
    const data = {
      hint: null,
      status: -1,
      message: null,
      hintsLeft: 0,
    };
    if (game.hintCount > 0) {
      const move = fetchLegalMoves({
        boardState: game.boardState,
        rack: game.rack,
      });
      if (move.legalMoves.length > 0) {
        const max = move.legalMoves.length;
        const min = Math.max(0, max - 10);
        const rand = Math.floor(Math.random() * (max - min) + min);
        data.hint = move.legalMoves[rand]; //select a random move among to
        data.status = 1;
        data.message = `Hint found`;
      } else {
        data.status = 0;
        data.message = "No valid move";
      }
      data.hintsLeft = game.hintCount - 1;
      game.hintCount = game.hintCount - 1;
      await game.save();
    } else {
      data.hintsLeft = game.hintCount;
      data.status = 0;
      data.message = `You've reached maximum hint suggestions allowed for this level.`;
    }
    return res.status(200).json(data);
  } catch (err) {
    console.log(err);
    res
      .status(400)
      .json({ hint: null, status: -1, message: message.failed, err });
  }
};

exports.showOne = async (req, res) => {
  try {
    const { gameId } = req.body;
    const game = await fetchOneGame(gameId);
    if (game) {
      return res.status(200).json(game);
    }
    throw "No game is associated with gameId: " + gameId;
  } catch (err) {
    console.log(err);
    res.status(400).json({ message: message.failed, err });
  }
};

exports.createGame = async (req, res) => {
  try {
    const { playerId, opponentId } = req.body;
    if (!playerId) {
      throw "PlayerId cannot be null";
    }
    //Check if playerId is valid
    const player = await db.player.findByPk(playerId);
    if (!player) {
      throw "Invalid playerId";
    }
    //Check if player can start a new game
    const playerMaxed = await maxed(playerId);
    if (playerMaxed) {
      return res.json({
        status: "failed",
        message: "You've maxed out the number of concurrent game you can play.",
        game: null,
      });
    }
    if (opponentId) {
      //Check if opponentId is valid
      const opponent = await db.player.findByPk(opponentId);
      if (!opponent) {
        throw "Invalid opponentId";
      }
      //Check if opponent can accept a new game
      const opponentMaxed = await maxed(opponentId);
      if (opponentMaxed) {
        return res.json({
          status: "failed",
          message: "They cannot accept new challenge.",
          game: null,
        });
      }
      const game = await createNewGame({
        playerId,
        opponentId,
        notify: opponentId,
      });
      await updateChatActiveStatus(playerId, opponentId); //update chat active status
      return res.status(201).json({ status: "pending", game });
    }

    const gameRequests = await db.request.findAll({
      where: {
        status: "pending",
        createdBy: { [db.Sequelize.Op.ne]: playerId },
      },
    });
    let gameRequest = null;
    for(let index = 0; index < gameRequests.length; index++){
      const activeGameFound = await activeGameExists(playerId, gameRequests[index].createdBy);
      if(!activeGameFound){
        gameRequest = gameRequests[index]
        break;
      }
    }
    if (gameRequest) {
      const game = await createNewGame({
        playerId,
        opponentId: gameRequest.createdBy,
        randomTurn: true,
        status: "active",
        notify: -1,
      });
      gameRequest.set({
        status: "accepted",
        acceptedBy: playerId,
      });
      await gameRequest.save();
      await updateChatActiveStatus(playerId, gameRequest.createdBy); //update chat active status
      return res.status(201).json({ status: "active", game });
    }
    // No match found. Save the new game request to db
    await db.request.create({
      createdBy: playerId,
    });

    res.status(201).json({
      status: "pending",
      message: "Game will start once a match is found.",
      game: null,
    });
  } catch (err) {
    console.log(err);
    res.send({ message: message.failed });
  }
};

exports.restartSoloGame = async (req, res) => {
  try {
    const { gameId } = req.body;
    if (!gameId) {
      throw "gameId cannot be null";
    }
    const game = await db.solo.findByPk(gameId);
    if (!game) {
      throw "Invalid gameId";
    }

    const letters = createLetterBag();
    const newGame = {
      status: "In progress",
      currentTurn: true,
      tileBag: letters.bag,
      rack: letters.rack1,
      score: 0,
      played: game.played + 1,
      highestLegalPoint: 0,
      passCount: 0,
      botRack: letters.rack2,
      botScore: 0,
      boardState: [],
      lastMove: null,
      lastPoints: 0,
      lastRow: -1,
      lastCol: -1,
      dateModified: new Date(),
      currentBestPoint: 0,
      botCurrentBestPoint: 0,
      moveCount: 0,
      botMoveCount: 0,
      hintCount: 5,
    };

    autoPlay(newGame);
    const move = fetchLegalMoves({
      rack: newGame.rack,
      boardState: newGame.boardState,
    });
    if (move.legalMoves.length > 0) {
      newGame.highestLegalPoint =
        move.legalMoves[move.legalMoves.length - 1].points;
    }
    await game.set(newGame);
    await game.save();
    res.status(201).json(extractSoloGameData(game));
  } catch (err) {
    console.log(err);
    res.send({ message: message.failed });
  }
};

exports.submitMove = async (req, res) => {
  try {
    const move = req.body;
    const game = await db.game.findByPk(move.gameId);

    const player = await db.gamePlayer.findOne({
      where: { gameId: game.id, playerId: move.playerId },
    });
    const opponent = await db.gamePlayer.findOne({
      where: { gameId: game.id, playerId: move.opponentId },
    });

    const letters = pickLetters({
      rack: move.rack,
      tileBag: game.tileBag,
    });

    player.playerId = move.playerId;
    player.opponentId = move.opponentId;
    player.score = player.score + move.point; // Update score
    player.rack = letters.rack;

    const lastPos = move.cells[move.cells.length - 1];
    const gameUpdate = {
      currentTurn: move.opponentId,
      lastMove: move.word,
      lastPoints: move.point,
      lastRow: lastPos.row,
      lastCol: lastPos.col,
      tileBag: letters.tileBag,
      boardState: move.boardState ? move.boardState : [],
      dateModified: new Date(),
      passCount: 0, // clear any previous pass count
    };
    if (letters.empty) {
      // game has ended
      game.note = null;
      game.status = "finished";
      game.notify = move.opponentId;
      const rackValue = calculateRackValue(opponent.rack);
      player.score += rackValue;
      opponent.score -= rackValue;
      if (opponent.score < 0) {
        opponent.score = 0; // No negative score
      }
      if (player.score > opponent.score) {
        game.winnerId = move.playerId;
        game.loserId = move.opponentId;
        player.result = 1;
        opponent.result = -1;
      } else if (player.score < opponent.score) {
        game.winnerId = move.opponentId;
        game.loserId = move.playerId;
        player.result = -1;
        opponent.result = 1;
      } else {
        player.result = 0;
        opponent.result = 0;
      }
    
    }
    game.set(gameUpdate);
    await game.save();
    await player.save();
    await opponent.save();
    if (letters.empty) {
      await updateChatActiveStatus(player.playerId, player.opponentId); //update chat active status
    }
    const savedMove = await db.move.create(move);
    for (const wd of move.wordData) {
      wd.moveId = savedMove.id;
      wd.point = wd.points;
      await db.word.create(wd);
    }

    const newData = await fetchOneGame(game.id);
    if (newData) {
      return res.status(200).json(newData);
    }
    throw "No game is associated with gameId: " + game.id;
  } catch (err) {
    console.log(err);
    res.status(400).json({ message: message.failed, err });
  }
};

exports.submitSoloMove = async (req, res) => {
  try {
    const move = req.body;
    const game = await db.solo.findByPk(move.gameId);
    const letters = pickLetters({
      rack: move.rack,
      tileBag: game.tileBag,
    });
    game.score = game.score + move.point; // Update score
    game.rack = letters.rack;
    const lastPos = move.cells[move.cells.length - 1];
    game.lastMove = move.word;
    game.lastPoints = move.point;
    game.lastRow = lastPos.row;
    game.lastCol = lastPos.col;
    game.dateModified = new Date();
    game.boardState = move.boardState ? move.boardState : [];
    game.passCount = 0; // clear any previous pass count
    game.currentTurn = false;
    game.status = "In progress";
    game.moveCount = game.moveCount + 1;
    game.tileBag = letters.tileBag;
    if (move.point > game.bestPoint) {
      game.bestPoint = move.point;
      game.bestScoringWord = move.word;
    }
    if (move.point > game.currentBestPoint) {
      game.currentBestPoint = move.point;
    }

    if (letters.empty) {
      // game has ended
      game.status = "Completed";
      const rackValue = calculateRackValue(game.botRack);
      game.score += rackValue;
      game.botScore -= rackValue;
      if (game.botScore < 0) {
        game.botScore = 0;
      }
      if (game.score > game.botScore) {
        game.wins = game.wins + 1;
        if (game.level < 10) {
          unlockSoloGame({ playerId: game.playerId, level: game.level + 1 });
        }
      } else if (game.score < game.botScore) {
        game.losses = game.losses + 1;
      } else {
        game.draws = game.draws + 1;
      }
    }
    if (game.score > game.highestScore) {
      game.highestScore = game.score;
    }
    await game.save();

    const newData = await db.solo.findByPk(game.id);
    if (!newData) {
      throw "No game is associated with gameId: " + game.id;
    }
    res.status(200).json(extractSoloGameData(newData));
    if (letters.empty) {
      return;
    }
    // Make bot auto move
    await makeBotMove(game.id);
  } catch (err) {
    console.log(err);
    res.status(400).json({ message: message.failed, err });
  }
};

exports.passTurn = async (req, res) => {
  try {
    const { gameId } = req.body;
    const game = await db.game.findByPk(gameId);
    if (!game) {
      throw "No result found for gameId: " + gameId;
    }

    const player = await db.gamePlayer.findOne({
      where: { gameId: game.id, playerId: game.startedBy },
    });

    const opponent = await db.gamePlayer.findOne({
      where: { gameId: game.id, playerId: game.acceptedBy },
    });
    game.note = "***TURN PASSED***";
    game.passCount = game.passCount + 1;
    if (game.currentTurn === player.playerId) {
      game.currentTurn = opponent.playerId;
    } else {
      game.currentTurn = player.playerId;
    }
    game.dateModified = new Date();
    if (game.passCount >= 6) {
      game.status = "finished";
      game.notify = game.currentTurn;
      if (player.score > opponent.score) {
        game.winnerId = player.playerId;
        game.loserId = player.opponentId;
        player.result = 1;
        opponent.result = -1;
      } else if (player.score < opponent.score) {
        game.winnerId = player.opponentId;
        game.loserId = player.playerId;
        player.result = -1;
        opponent.result = 1;
      } else {
        player.result = 0;
        opponent.result = 0;
      }
    }
    await game.save();
    await player.save();
    await opponent.save();
    if (game.passCount >= 6) {
      await updateChatActiveStatus(player.playerId, player.opponentId); //update chat active status
    }

    //Fetch and send updated game to player
    const newData = await fetchOneGame(game.id);
    return res.status(200).json(newData);
  } catch (err) {
    console.log(err);
    res.status(400).json({ message: message.failed });
  }
};

exports.passSoloTurn = async (req, res) => {
  try {
    const { gameId } = req.body;
    const game = await db.solo.findByPk(gameId);
    if (!game) {
      throw "No result found for gameId: " + gameId;
    }
    game.currentTurn = false;
    game.status = "In progress";
    game.passCount = game.passCount + 1;
    game.dateModified = new Date();
    if (game.passCount >= 4) {
      game.status = "Completed";
      if (game.score > game.botScore) {
        game.wins = game.wins + 1;
        if (game.level < 10) {
          unlockSoloGame({ playerId: game.playerId, level: game.level + 1 });
        }
      } else if (game.score < game.botScore) {
        game.losses = game.losses + 1;
      } else {
        game.draws = game.draws + 1;
      }
    }
    await game.save();
    const newData = await db.solo.findByPk(game.id);
    res.status(200).json(extractSoloGameData(newData));
    if (game.passCount >= 4) {
      return;
    }
    //Make bot move
    await makeBotMove(game.id);
  } catch (err) {
    console.log(err);
    res.status(400).json({ message: message.failed });
  }
};

exports.resign = async (req, res) => {
  try {
    const { gameId, playerId } = req.body;
    const game = await db.game.findByPk(gameId);
    if (!game) {
      throw "No result found for gameId: " + gameId;
    }
    const player = await db.gamePlayer.findOne({
      where: { gameId: game.id, playerId: playerId },
    });

    if (!player) {
      throw "No result found for playerId: " + playerId;
    }

    const opponent = await db.gamePlayer.findOne({
      where: { gameId: game.id, playerId: player.opponentId },
    });

    const move = await db.move.findOne({
      where: { gameId: game.id, playerId: playerId },
    });
    if (move) {
      // If a player resigns after making a move it counts as a loss
      game.winnerId = player.opponentId;
      game.loserId = player.playerId;
      player.result = -1;
      opponent.result = 1;
      await player.save();
      await opponent.save();
    }
    game.note = "***RESIGNED***";
    game.notify = player.opponentId;
    game.currentTurn = player.opponentId;
    game.status = "resigned";
    game.dateModified = new Date();
    await game.save();
    const newData = await fetchOneGame(game.id);
    await updateChatActiveStatus(player.playerId, player.opponentId); //update chat active status
    return res.status(200).json(newData);
  } catch (err) {
    console.log(err);
    res.status(400).json({ message: message.failed });
  }
};

exports.showGameStatus = async (req, res) => {
  try {
    const { gameId } = req.body;
    const game = await db.game.findByPk(gameId, {
      attributes: ["id", "status", "notify", "currentTurn"],
    });
    res.status(200).json(game);
  } catch (err) {
    console.log(err);
    res.status(400).json({ message: message.failed });
  }
};

exports.showPlayerGameStatus = async (req, res) => {
  try {
    const { playerId, opponentId } = req.body;
    const data = {};
    data.player = await fetchPlayerGameStatus(playerId);
    if (opponentId) {
      data.opponent = await fetchPlayerGameStatus(opponentId);
    }
    res.status(200).json(data);
  } catch (err) {
    console.log(err);
    res.status(400).json({ message: message.failed });
  }
};

exports.updateGameStatus = async (req, res) => {
  try {
    const data = req.body;
    let count = 0;
    const game = await db.game.findByPk(data.id);
    if (data.status === "delete") {
      count = await deleteGame(data.id);
      await updateChatActiveStatus(game.startedBy, game.acceptedBy)
      return res.status(200).json({ deleteCount: count });
    }
    await game.set(data);
    await game.save();
    await updateChatActiveStatus(game.startedBy, game.acceptedBy)
    const updatedGame = await fetchOneGame(data.id);
    res.status(200).json(updatedGame);
  } catch (err) {
    console.log(err);
    res.status(400).json({ message: message.failed });
  }
};

exports.challengeResponse = async (req, res) => {
  try {
    const { gameId, accepted } = req.body;
    const game = await db.game.findByPk(gameId);
    if (!game) {
      throw `No game found for gameId: ${gameId}`;
    }

    if (game.status === "pending") {
      if (accepted) {
        game.status = "active";
      } else {
        game.status = "declined";
      }
      await game.save();
      await updateChatActiveStatus(game.startedBy, game.acceptedBy)
      res.status(200).json({ message: accepted ? "accepted" : "declined" });
    } else {
      res.status(200).json({
        message: "Game status not changed. Game already accepted or declined.",
      });
    }
  } catch (error) {
    console.log(err);
    res.status(400).json({ message: message.failed });
  }
};

exports.showPlayerStats = async (req, res) => {
  try {
    const { playerId, opponentId } = req.body;

    const players = await db.player.findAll({
      attributes: ["id", "userName", "photo"],
      where: { id: [playerId, opponentId] },
      order: [["id", "ASC"]],
    });

    //--Games Played
    let query = `SELECT "playerId", count(id) AS "gamesPlayed" 
    FROM "gamePlayers" 
    WHERE "playerId" in (:playerId, :opponentId) 
    GROUP BY 1
    ORDER BY 1`;

    const [results, metadata] = await db.sequelize.query(query, {
      replacements: { playerId: playerId, opponentId: opponentId },
    });
    //-- GamesWon
    query = `SELECT "playerId", count(id) AS "wins" 
    FROM "gamePlayers" 
    WHERE "playerId" IN (:playerId, :opponentId) AND "result" = 1 
    GROUP BY 1
    ORDER BY 1`;
    const [results1, metadata1] = await db.sequelize.query(query, {
      replacements: { playerId: playerId, opponentId: opponentId },
    });
    //-- max/avg score
    query = `SELECT "playerId", sum(score) AS "totalScore", max(score) AS "maxScore", TO_CHAR(avg(score), 'FM999.99') AS "avgScore" 
    FROM "gamePlayers" 
    WHERE "playerId" IN (:playerId, :opponentId)
    GROUP BY 1
    ORDER BY 1`;
    const [results2, metadata2] = await db.sequelize.query(query, {
      replacements: { playerId: playerId, opponentId: opponentId },
    });

    // avg move
    query = `SELECT "playerId", count(DISTINCT word) AS "uniqueWord", TO_CHAR(avg(point), 'FM999.99') AS "avgMove" 
    FROM moves WHERE "playerId" IN (:playerId, :opponentId) 
    GROUP BY 1
    ORDER BY 1`;

    const [results3, metadata3] = await db.sequelize.query(query, {
      replacements: { playerId: playerId, opponentId: opponentId },
    });

    const placeholder = {
      gamesPlayed: 0,
      wins: 0,
      totalScore: 0,
      maxScore: 0,
      avgScore: 0.0,
      avgMove: 0.0,
      uniqueWord: 0,
    };

    const stats = [];
    for (const player of players) {
      const data = { ...player.dataValues, ...placeholder };
      data.photo = convertPhotoToBase64(data.photo);
      if (results[0]?.playerId === player.id) {
        Object.assign(data, results[0]);
      } else if (results[1]?.playerId === player.id) {
        Object.assign(data, results[1]);
      }

      if (results1[0]?.playerId === player.id) {
        Object.assign(data, results1[0]);
      } else if (results1[1]?.playerId === player.id) {
        Object.assign(data, results1[1]);
      }

      if (results2[0]?.playerId === player.id) {
        Object.assign(data, results2[0]);
      } else if (results2[1]?.playerId === player.id) {
        Object.assign(data, results2[1]);
      }

      if (results3[0]?.playerId === player.id) {
        Object.assign(data, results3[0]);
      } else if (results3[1]?.playerId === player.id) {
        Object.assign(data, results3[1]);
      }
      stats.push(data);
    }

    res.status(200).json({ stats });
  } catch (err) {
    console.log(err);
    res.status(400).json({ message: message.failed });
  }
};

exports.showGameStats = async (req, res) => {
  try {
    const { gameId } = req.body;

    const result = await db.game.findByPk(gameId, {
      attributes: { exclude: ["createdAt", "updatedAt"] },
      include: [
        {
          model: db.player,
          attributes: ["id", "userName", "photo"],
        },
      ],
      order: [[{ model: db.player }, "id", "ASC"]],
    });
    const scoreQuery = `SELECT "playerId", score, result FROM "gamePlayers" WHERE "gameId" = :gameId ORDER BY 1`;
    const [scoreResults, metadata0] = await db.sequelize.query(scoreQuery, {
      replacements: { gameId: gameId },
    });

    const query = `SELECT "playerId",  max(point) AS "topPoint", TO_CHAR(avg(point), 'FM999.00') AS "avgPoint", sum("tilesPlayed") AS "tilesPlayed", sum("bonusTilesUsed") AS "bonusTilesPlayed" FROM moves WHERE "gameId" = :gameId GROUP BY "playerId" ORDER BY 1`;
    const [statsResults, metadata] = await db.sequelize.query(query, {
      replacements: { gameId: gameId },
    });
    const stats = [];
    for (let index = 0; index < result.players.length; index++) {
      const player = result.players[index];
      const data = {
        id: player.id,
        userName: player.userName,
        photo: convertPhotoToBase64(player.photo),
        score: scoreResults[index].score,
        result: scoreResults[index].result,
        topPoint: 0,
        avgPoint: 0.0,
        tilesPlayed: 0,
        bonusTilesPlayed: 0,
      };
      if (player.id === statsResults[index]?.playerId) {
        Object.assign(data, statsResults[index]);
      }
      stats.push(data);
    }

    const data = {
      id: result.id,
      winnerId: result.winnerId,
      loserId: result.loserId,
      status: result.status,
      stats,
    };
    res.status(200).json(data);
  } catch (err) {
    console.log(err);
    res.status(400).json({ message: message.failed });
  }
};

//////////// Helper funtions begin here
//Utility function to change photo to base64
const convertPhotoToBase64 = (photo) => {
  if (photo) {
    return photo.toString("base64");
  }
};

const fetchGames = async ({ playerId, status }) => {
  try {
    const results = await db.game.findAll({
      attributes: { exclude: ["createdAt", "updatedAt"] },
      where: {
        [db.Sequelize.Op.or]: [
          { startedBy: playerId },
          { acceptedBy: playerId },
        ],
        status: status,
      },
      include: [
        {
          model: db.player,
          attributes: ["id", "userName", "photo", "status", "lastSeen"],
        },
      ],
      order: [["dateModified", "DESC"]],
    });
    const games = [];
    for (const result of results) {
      games.push(extractGameData(result));
    }
    return games;
  } catch (error) {
    console.log(error);
  }
};

const pickLetters = ({ tileBag, rack }) => {
  const tileBagArr = tileBag.split("");
  const rackArr = rack.split("");
  while (tileBagArr.length > 0 && rackArr.length < 7) {
    const rand = Math.floor(Math.random() * tileBagArr.length);
    const letter = tileBagArr.splice(rand, 1);
    rackArr.push(letter);
  }

  return {
    tileBag: tileBagArr.join(""),
    rack: rackArr.join(""),
    empty: tileBagArr.length === 0 && rackArr.length === 0,
  };
};

// Method to determine the sum of values of letters on a rack
const calculateRackValue = (rack) => {
  if (!rack || rack.length === 0) {
    return 0;
  }
  let sum = 0;
  for (const ch of rack) {
    sum += grid.tiles[ch];
  }
  return sum;
};

const fetchOneGame = async (gameId) => {
  const result = await db.game.findByPk(gameId, {
    attributes: { exclude: ["createdAt", "updatedAt"] },
    include: [
      {
        model: db.player,
        attributes: ["id", "userName", "photo", "status", "lastSeen"],
      },
    ],
  });
  if (result) {
    return extractGameData(result);
  }
};

const fetchLegalMoves = ({ boardState, rack, minPoint = 0 }) => {
  const data = {};
  if (rack && rack.length > 0) {
    const dict = new Dictionary();
    const board = new Board();
    board.fill(boardState);
    const solver = new Solver(dict, board, rack.split(""));
    solver.find();
    const legalMoves = solver.legalMoves.filter(
      (move) => move.points > minPoint
    );
    data.legalMoves = legalMoves.sort((a, b) => a.points - b.points);
    data.legalPositions = solver.getLegalMovePositions();
  } else {
    data.legalMoves = [];
    data.legalPositions = [];
  }
  return data;
};

const extractGameData = (result) => {
  const game = { ...result.dataValues, type: "duo" };
  for (const player of game.players) {
    const boardState = game.boardState;
    const rack = player.gamePlayers.rack;
    const moves = fetchLegalMoves({ boardState, rack });
    player.gamePlayers.dataValues = {
      ...player.gamePlayers.dataValues,
      ...moves,
    };
    player.photo = convertPhotoToBase64(player.photo);
  }
  return game;
};

const extractSoloGameData = (result) => {
  const game = { ...result.dataValues, type: "solo" };
  game.botPhoto = readImageFile(`${filePath}${bot[result.level - 1].image}`);
  game.botName = bot[result.level - 1].name;

  let message = "";
  if (result.status === "Locked") {
    message = `Complete Lv${result.level - 1} to unlock`;
  } else if (result.status === "In progress" || result.status === "Unlocked") {
    message =
      result.currentTurn && result.lastMove
        ? `${result.lastMove}(${result.lastPoints})`
        : `${result.score} vs ${result.botScore}`;
  } else if (result.status === "Completed") {
    if (result.score > result.botScore) {
      message = "YOU WON!";
    } else if (result.score < result.botScore) {
      message = "YOU LOST!";
    } else {
      message = "TIED";
    }
  }
  game.message = message;
  return game;
};
// Function to delete game
const deleteGame = async (gameId) => {
  let count = await db.game.destroy({
    where: { id: gameId },
  });
  count += await db.gamePlayer.destroy({
    where: { gameId: gameId },
  });
  return count;
};

const createNewGame = async ({
  playerId,
  opponentId,
  status = "pending",
  notify = -1,
}) => {
  const date = new Date();
  const tiles = createLetterBag();

  const newGameData = {
    notify,
    status,
    currentTurn: playerId,
    startedBy: playerId,
    acceptedBy: opponentId,
    dateModified: date,
    dateCreated: date,
    tileBag: tiles.bag,
  };
  const game = await db.game.create(newGameData);
  const player = {
    gameId: game.id,
    playerId,
    opponentId,
    rack: tiles.rack1,
  };
  await db.gamePlayer.create(player);
  const opponent = {
    gameId: game.id,
    playerId: opponentId,
    opponentId: playerId,
    rack: tiles.rack2,
  };
  await db.gamePlayer.create(opponent);

  //Create moves
  const legalMoves = fetchLegalMoves({
    boardState: game.boardState,
    rack: player.rack,
    minPoint: 0,
  });

  const newData = await fetchOneGame(game.id);
  newData.message = `0 vs 0`;
  newData.type = "duo";
  newData.legalMoves = legalMoves.legalMoves;
  newData.legalPositions = legalMoves.legalPositions;
  return newData;
};

const createLetterBag = () => {
  const letterBag =
    "AAAAAAAAABBCCDDDDDEEEEEEEEEEEEEFFGGGHHHHIIIIIIIIJKLLLLMMNNNNNOOOOOOOOPPQRRRRRRSSSSSTTTTTTTUUUUVVWWXYYZ**".split(
      ""
    );
  //shuffle letterBag
  for (let i = letterBag.length - 1; i > 0; i--) {
    const rand = Math.floor(Math.random() * (i + 1));
    const temp = letterBag[i];
    letterBag[i] = letterBag[rand];
    letterBag[rand] = temp;
  }
  // create 2 racks
  let rack1 = "";
  let rack2 = "";
  while (rack1.length < 7) {
    const index = Math.floor(Math.random() * letterBag.length);
    const letter = letterBag[index];
    if (!letter) {
      continue;
    }
    rack1 = rack1 + letter;
    letterBag[index] = null;
  }

  while (rack2.length < 7) {
    const index = Math.floor(Math.random() * letterBag.length);
    const letter = letterBag[index];
    if (!letter) {
      continue;
    }
    rack2 = rack2 + letter;
    letterBag[index] = null;
  }
  return {
    rack1,
    rack2,
    bag: letterBag.join(""),
  };
};

const maxed = async (playerId) => {
  const query = `SELECT count(id) FROM games WHERE status IN ('active', 'pending') AND ("startedBy" = :playerId or "acceptedBy" = :playerId)`;
  const [result, metadata] = await db.sequelize.query(query, {
    replacements: { playerId: playerId },
  });
  return result[0].count >= grid.gameLimit;
};

function removeLetters({ rack = "", letters = "" }) {
  const array = rack.toUpperCase().split("");
  for (const letter of letters) {
    const index = array.indexOf(letter.toUpperCase());
    if (index > -1) {
      array[index] = null;
    } else {
      const blankIndex = array.indexOf("*");
      if (blankIndex > -1) {
        array[blankIndex] = null;
      }
    }
  }
  return array.join("");
}

const createSoloGames = (playerId) => {
  const games = [];
  const dateModified = new Date();
  for (let index = 0; index < 10; index++) {
    const letters = createLetterBag();
    const game = {
      level: index + 1,
      status: index === 0 ? "Unlocked" : "Locked",
      currentTurn: index === 0,
      tileBag: letters.bag,
      playerId,
      rack: letters.rack1,
      score: 0,
      played: index === 0 ? 1 : 0,
      wins: 0,
      losses: 0,
      draws: 0,
      highestScore: 0,
      bestScoringWord: null,
      bestPoint: 0,
      passCount: 0,
      highestLegalPoint: 0,
      botRack: letters.rack2,
      botScore: 0,
      lastMove: null,
      lastPoints: null,
      lastRow: -1,
      lastCol: -1,
      boardState: [],
      currentBestPoint: 0,
      botCurrentBestPoint: 0,
      moveCount: 0,
      botMoveCount: 0,
      dateModified,
      hintCount: 5,
    };
    autoPlay(game);
    const move = fetchLegalMoves({
      rack: game.rack,
      boardState: game.boardState,
    });
    if (move.legalMoves.length > 0) {
      game.highestLegalPoint =
        move.legalMoves[move.legalMoves.length - 1].points;
    }

    games.push(game);
  }
  return games;
};

const readImageFile = (file) => {
  const img = fs.readFileSync(file, {
    encoding: "base64",
  });
  return img;
};

const selectMove = ({ legalMoves, level }) => {
  if (level === 10) {
    return legalMoves.pop(); // return move with the highest point
  }
  if (level === 9) {
    // return one of the top 5 moves
    const max = legalMoves.length;
    if (max > 5) {
      const min = max - 5;
      const rand = Math.floor(Math.random() * (max - min) + min);
      return legalMoves[rand];
    } else {
      const rand = Math.floor(Math.random() * max);
      return legalMoves[rand];
    }
  }
  const moves = [];
  let maxIndex = 0;
  for (let index = 0; index < legalMoves.length; index++) {
    const move = legalMoves[index];
    maxIndex = index;
    if (level <= 2) {
      if (move.points >= 10 && move.points <= 20) {
        moves.push(move);
      }
      if (move.points > 20) {
        break;
      }
    } else if (level === 3 || level === 4) {
      if (move.points >= 15 && move.points <= 25) {
        moves.push(move);
      }
      if (move.points > 25) {
        break;
      }
    } else if (level === 5 || level === 6) {
      if (move.points >= 20 && move.points <= 35) {
        moves.push(move);
      }
      if (move.points > 35) {
        break;
      }
    } else if (level === 7 || level === 8) {
      if (move.points >= 30 && move.points <= 50) {
        moves.push(move);
      }
      if (move.points > 50) {
        break;
      }
    }
  }
  if (moves.length === 0) {
    //No move for the selected point range
    //select point just before or after the point range
    maxIndex = maxIndex - 1 > -1 ? maxIndex - 1 : maxIndex;
    return legalMoves[maxIndex];
  } else {
    const rand = Math.floor(Math.random() * moves.length);
    return moves[rand];
  }
};

const autoPlay = (game) => {
  const boardState = game.boardState;
  let rack = game.botRack;
  const level = game.level;

  //Clear highlights
  for (const cell of boardState) {
    cell.highlighted = false;
  }
  const dict = new Dictionary();
  const board = new Board();
  board.fill(boardState);
  const solver = new Solver(dict, board, rack.split(""));
  solver.find();
  game.currentTurn = true;
  const legalMoves = solver.legalMoves.sort((a, b) => a.points - b.points);
  if (legalMoves.length === 0) {
    game.passCount = game.passCount + 1;
    return;
  }
  let move = selectMove({ legalMoves, level });
  let playedLetters = "";
  for (let index = 0; index < move.cells.length; index++) {
    const cell = move.cells[index];
    //Highlight new letters. Locked cells contain existing letters on the board
    const highlighted = !board.getCell({ row: cell.row, col: cell.col }).locked;
    cell.highlighted = highlighted;
    if (board.getCell({ row: cell.row, col: cell.col }).locked) {
      cell.playedBy = board.getCell({ row: cell.row, col: cell.col }).playedBy;
    }
    cell.locked = true; // Lock new cell
    cell.value = board.getCell({ row: cell.row, col: cell.col }).value;

    if (highlighted) {
      //new letter
      playedLetters = playedLetters + cell.letter;
      cell.playedBy = -1;
      boardState.push(cell);
    }
    if (index === move.cells.length - 1) {
      // Last cell played
      game.lastRow = cell.row;
      game.lastCol = cell.col;
    }
  }

  rack = removeLetters({ rack, letters: playedLetters }); // Remove played letters from tilebag
  game.lastMove = move.word;
  game.lastPoints = move.points;
  game.botScore = game.botScore + move.points;
  game.botMoveCount = game.botMoveCount + 1;
  if (move.points > game.botCurrentBestPoint) {
    game.botCurrentBestPoint = move.points;
  }
  // Update botRack
  const tiles = pickLetters({ tileBag: game.tileBag, rack });
  game.tileBag = tiles.tileBag;
  game.botRack = tiles.rack;
  if (tiles.empty) {
    game.status = "Completed";
    const rackValue = calculateRackValue(game.rack);
    game.score -= rackValue;
    if (game.score < 0) {
      game.score = 0;
    }
    game.botScore += rackValue;
    if (game.score > game.botScore) {
      game.wins++;
      if (game.level < 10) {
        unlockSoloGame({ playerId: game.playerId, level: game.level + 1 });
      }
    } else if (game.score < game.botScore) {
      game.losses++;
    } else {
      game.draws++;
    }
  }
  return move;
};

const unlockSoloGame = async ({ playerId, level }) => {
  const game = await db.solo.findOne({
    where: { level: level, playerId: playerId },
  });
  if (game && game.status === "Locked") {
    game.status = "Unlocked";
    game.played = 1;
    await game.save();
  }
};

const fetchPlayerGameStatus = async (playerId) => {
  const query = `SELECT count(id), status FROM games WHERE ("startedBy" = :playerId or "acceptedBy" = :playerId) GROUP BY 2`;
  const [result, metadata] = await db.sequelize.query(query, {
    replacements: { playerId: playerId },
  });
  const data = {
    metadata: {
      gameCount: 0,
      ongoingGames: 0,
      ongoingGamesLimit: grid.gameLimit,
      newGameRoom: grid.gameLimit,
      maxed: false
    },
    status: {
      active: 0,
      finished: 0,
      pending: 0,
      resigned: 0,
      "timed-out": 0,
    },
  };
  for (const r of result) {
    data.status[r.status] = Number(r.count);
    data.metadata.gameCount += Number(r.count);
    if (r.status === "active" || r.status === "pending") {
      data.metadata.ongoingGames += Number(r.count);
    }
  }  
  data.metadata.maxed = data.metadata.ongoingGames >= grid.gameLimit;
  data.metadata.newGameRoom = data.metadata.ongoingGames > grid.gameLimit ? 0 : grid.gameLimit - data.metadata.ongoingGames; 
  return data;
};

const activeGameExists = async (playerId, opponentId) => {
  let query = `SELECT count(id) 
                 FROM games 
                 WHERE "startedBy" IN (:playerId, :opponentId) 
                 AND "acceptedBy" IN (:playerId, :opponentId) 
                 AND status IN ('active', 'pending')`;
  const [results, metadata] = await db.sequelize.query(query, {
    replacements: { playerId: playerId, opponentId: opponentId },
  });
  return results[0].count > 0;
};

const updateChatActiveStatus = async (playerId, opponentId) => {
  const query = `SELECT "chatId" 
                FROM "playerChat" 
                WHERE "playerId" = :playerId 
                AND "chatId" IN (SELECT "chatId" FROM "playerChat" WHERE "playerId" = :opponentId)`;

  const [results, metadata] = await db.sequelize.query(query, {
    replacements: { playerId: playerId, opponentId: opponentId },
  });
  if (results.length > 0) {
    const active = await activeGameExists(playerId, opponentId);
    const chatId = results[0].chatId;
    const chat = await db.chat.findByPk(chatId);
    chat.isActive = active;
    await chat.save();
  }
};

const makeBotMove = async (gameId) => {
  const game = await db.solo.findByPk(gameId);
  const boardState = [];
  autoPlay(game);
  const nextLegalMove = fetchLegalMoves({
    rack: game.rack,
    boardState,
  });
  if (nextLegalMove.legalMoves.length > 0) {
    game.highestLegalPoint =
      nextLegalMove.legalMoves[nextLegalMove.legalMoves.length - 1].points;
  } else {
    game.highestLegalPoint = 0;
  }
  game.changed("boardState", true);
  await game.save();
};

//Function to terminate inactive games (no move for 7 days)
const terminateInactiveGames = async () => {
  console.log("Terminating inactive games....");
  const games = await db.game.findAll({
    where: {
      status: ["active", "pending"],
      [db.Sequelize.Op.and]: db.Sequelize.literal(
        '(EXTRACT(DAY FROM AGE(now(), "dateModified"))> 7)'
      ),
    },
  });
  console.log("Inactive games found:", games.length);
  for (const game of games) {
    //player with current turn loses the game
    if (game.status === "active") {
      const winnerId =
        game.currentTurn === game.startedBy ? game.acceptedBy : game.startedBy;
      const loserId =
        game.currentTurn === game.startedBy ? game.startedBy : game.acceptedBy;
      const player = await db.gamePlayer.findOne({
        where: { gameId: game.id, playerId: game.startedBy },
      });
      player.result = game.currentTurn === player.id ? -1 : 1;
      await player.save();
      const opponent = await db.gamePlayer.findOne({
        where: { gameId: game.id, playerId: game.acceptedBy },
      });
      opponent.result = game.currentTurn === opponent.id ? -1 : 1;
      await opponent.save();
      game.status = "timed-out";
      game.winnerId = winnerId;
      game.loserId = loserId;
      game.notify = 0;
      game.dateModified = new Date();
      game.currentTurn = null;
      await game.save();
    } else {
      deleteGame(game.id);
    }
  }
  console.log("Inactive games terminated:", games.length);
  console.log("Action completed at:", new Date().toLocaleString());
};

try {
  runAtSpecificTimeOfDay(23, 59, terminateInactiveGames);
  runAtSpecificTimeOfDay(23, 59, async () => {
    //Delete unactivated accounts after 24 hours
    console.log("Deleting accounts not activated after 24 hours");
    let count = await db.player.destroy({
      where: {
        isActivated: false,
        [db.Sequelize.Op.and]: db.Sequelize.literal(
          '(EXTRACT(DAY FROM AGE(now(), "dateCreated"))>= 1)'
        ),
      },
    });
    console.log(
      `${count} unactivated account(s) deleted at ${new Date().toLocaleString()}`
    );
  });
} catch (error) {
  console.log(error);
  console.log("Action failed.");
}
