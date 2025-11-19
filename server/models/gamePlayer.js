module.exports = (sequelize, Sequelize) => {
  return sequelize.define(
    "gamePlayers",
    {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      gameId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      playerId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      opponentId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      score: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      rack: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      result: {
        type: Sequelize.INTEGER, // 1 = win, 0 = draw, -1 = loss
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: "GamePlayer",
      tableName: "gamePlayers",
      timestamps: true,
    }
  );
};
