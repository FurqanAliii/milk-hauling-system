'use strict';

module.exports = (sequelize, DataTypes) => {
  const Farm = sequelize.define('Farm', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    patronId: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    // patronIds removed as it does not exist in DB schema
    /*
    patronIds: {
      type: DataTypes.JSON,
      defaultValue: [],
      get() {
        const raw = this.getDataValue('patronIds');
        const primary = this.getDataValue('patronId');
        if (Array.isArray(raw) && raw.length > 0) {
          return [...new Set([primary, ...raw])];
        }
        return primary ? [primary] : [];
      },
    },
    */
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
    latitude: {
      type: DataTypes.DECIMAL(10, 8),
    },
    longitude: {
      type: DataTypes.DECIMAL(11, 8),
    },
    phone: {
      type: DataTypes.STRING(20),
    },
    contactName: {
      type: DataTypes.STRING(100),
    },
    notes: {
      type: DataTypes.TEXT,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  }, {
    tableName: 'farms',
    timestamps: true,
  });

  return Farm;
};
