'use strict';

module.exports = (sequelize, DataTypes) => {
  const Hauler = sequelize.define('Hauler', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    shipperNumber: {
      type: DataTypes.STRING(2),
      allowNull: false,
      unique: true,
      validate: {
        len: [2, 2],
      },
    },
    address: {
      type: DataTypes.TEXT,
    },
    city: {
      type: DataTypes.STRING(100),
    },
    state: {
      type: DataTypes.STRING(50),
    },
    zipCode: {
      type: DataTypes.STRING(20),
    },
    phone: {
      type: DataTypes.STRING(20),
    },
    email: {
      type: DataTypes.STRING(255),
      validate: {
        isEmail: true,
      },
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  }, {
    tableName: 'haulers',
    timestamps: true,
  });

  return Hauler;
};
