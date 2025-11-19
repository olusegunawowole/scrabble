module.exports = (sequelize, Sequelize) => {
  return sequelize.define(
    "games",
    {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      status: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "pending", // e.g., pending, active, finished, timed-out, resigned
      },
      currentTurn: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      startedBy: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      acceptedBy: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      boardState: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: [],
      },
      lastMove: {
        // word of the last move
        type: Sequelize.STRING,
        allowNull: true,
        set(value) {
          const newValue = value ? value.toUpperCase() : value;
          this.setDataValue("lastMove", newValue);
        },
      },
      lastPoints: {
        // points of the last move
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
      tileBag: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "",
      },
      winnerId: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      loserId: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      notify: {
        type: Sequelize.INTEGER, // completed, resigned, terminated
        allowNull: false,
        defaultValue: -1, // e.g. -1 = notify to none, 0 = notify to all, playerId = notify to specific player
      },
      passCount: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      note: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      dateCreated: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: new Date(),
      },
      dateModified: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: new Date(),
      },
    },
    {
      sequelize,
      modelName: "Game",
      tableName: "games",
      timestamps: true,
    }
  );
};
