const bcrypt = require("bcrypt");

module.exports = (sequelize, Sequelize) => {
  return sequelize.define(
    "players",
    {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      firstName: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      lastName: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      userName: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,
      },
      email: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,
        set(value) {
          const newValue = value ? value.toLowerCase() : value;
          this.setDataValue("email", newValue);
        },
        get() {
          const rawValue = this.getDataValue("email");
          return rawValue ? rawValue.toLowerCase() : null;
        },
      },
      country: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      stateProvince: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      password: {
        type: Sequelize.STRING,
        allowNull: false,
        set(value) {
          const salt = bcrypt.genSaltSync();
          const hashedPassword = bcrypt.hashSync(value, salt);
          this.setDataValue("password", hashedPassword);
        },
      },
      passwordChangedAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      passwordResetToken: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      passwordResetTokenExpiresAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      confirmationToken:{
        type: Sequelize.STRING,
        allowNull: true,
      },
      isActivated:{
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      photo: {
        type: Sequelize.BLOB,
        allowNull: true,
      },
      status: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "offline", //online
      },
      dateCreated: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: new Date(),
      },
      dateDeleted: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      lastSeen: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: "Player",
      tableName: "players",
      timestamps: true,
    }
  );
};
