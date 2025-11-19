module.exports = (sequelize, Sequelize) => {
  return sequelize.define(
    "solo",
    {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      playerId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      level: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      status: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "Locked", // e.g., Unlocked, In-progress, Completed
      },
      currentTurn: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      tileBag: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "",
      },
      rack: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "",
      },
      score: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      played: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      wins: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      losses: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      draws: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      highestScore: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      currentBestPoint: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      bestScoringWord: {
        type: Sequelize.STRING,
        allowNull: true,
        set(value) {
          const newValue = value ? value.toUpperCase() : value;
          this.setDataValue("bestScoringWord", newValue);
        },
      },
      bestPoint: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
           hintCount: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 5,
      },
      moveCount: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      highestLegalPoint: {
        // Highest obtainable point by a player for a given boardState and rack.
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 0,
      },
      passCount: {
        // To keep track of turn passed
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      botRack: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "",
      },
      botScore: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      botCurrentBestPoint: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      botMoveCount: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      boardState: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: {},
      },
      lastMove: {
        type: Sequelize.STRING,
        allowNull: true,
        set(value) {
          const newValue = value ? value.toUpperCase() : value;
          this.setDataValue("lastMove", newValue);
        },
      },
      lastPoints: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      lastRow: {
        // end row of the last move
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: -1,
      },
      lastCol: {
        // end col of the last move
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: -1,
      },
      dateModified: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: new Date(),
      },
    },
    {
      sequelize,
      modelName: "Solo",
      tableName: "solo",
      timestamps: true,
    }
  );
};
