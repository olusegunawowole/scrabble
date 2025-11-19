module.exports = (sequelize, Sequelize) => {
  return sequelize.define(
    "words",
    {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      moveId: {
        type: Sequelize.INTEGER,
        allowNull: false,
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
    },
    {
      sequelize,
      modelName: "Word",
      tableName: "words",
      timestamps: true,
    }
  );
};
