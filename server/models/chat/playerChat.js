module.exports = (sequelize, Sequelize) => {
  return sequelize.define(
    "playerChat",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      chatId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      playerId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: "PlayerChat",
      tableName: "playerChat",
      timestamps: true,
    }
  );
};
