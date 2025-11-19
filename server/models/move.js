module.exports = (sequelize, Sequelize) => {
  return sequelize.define(
    "moves",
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
      bingo: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      word: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      point: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      wordCount: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      tilesPlayed: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      bonusTilesUsed: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      date: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: new Date(),
      },
      cells: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: {},
      },
    },
    {
      sequelize,
      modelName: "Move",
      tableName: "moves",
      timestamps: true,
    }
  );
};
