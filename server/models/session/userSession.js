module.exports = (sequelize, Sequelize) => {
  return sequelize.define(
    "userSessions",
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
      sessionToken: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,
      },
      dateCreated: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: new Date(),
      },
    },
    {
      sequelize,
      modelName: "UserSession",
      tableName: "userSessions",
      timestamps: true,
    }
  );
};
