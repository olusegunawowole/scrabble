module.exports = (sequelize, Sequelize) => {
  return sequelize.define(
    "requests",
    {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      createdBy: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      acceptedBy: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      status: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "pending", // e.g., accepted
      },
    },
    {
      sequelize,
      modelName: "Request",
      tableName: "requests",
      timestamps: true,
    }
  );
};
