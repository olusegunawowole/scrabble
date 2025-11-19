module.exports = (sequelize, Sequelize) => {
  return sequelize.define(
    "userSessionLogs",
    {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: "players",
          key: "id",
        },
      },
      sessionId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        unique: true,
      },
      ipAddress: {
        type: Sequelize.STRING,
      },
      userAgent: {
        type: Sequelize.STRING,
      },
      loginAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: new Date(),
      },
      logoutAt: {
        type: Sequelize.DATE,
      },
    },
    {
      sequelize,
      modelName: "UserSessionLog",
      tableName: "userSessionLogs",
      timestamps: true,
    }
  );
};
