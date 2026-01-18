'use strict';

module.exports = (sequelize, DataTypes) => {
  const Tank = sequelize.define('Tank', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    farmId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'farms',
        key: 'id',
      },
    },
    tankId: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING(100),
    },
    capacity: {
      type: DataTypes.DECIMAL(10, 2),
      comment: 'Capacity in gallons',
    },
    // Dimensions for stick calibration
    shape: {
      type: DataTypes.ENUM('cylindrical_horizontal', 'cylindrical_vertical', 'rectangular'),
      defaultValue: 'cylindrical_horizontal',
    },
    diameter: {
      type: DataTypes.DECIMAL(10, 2),
      comment: 'Diameter in inches (for cylindrical)',
    },
    length: {
      type: DataTypes.DECIMAL(10, 2),
      comment: 'Length in inches',
    },
    width: {
      type: DataTypes.DECIMAL(10, 2),
      comment: 'Width in inches (for rectangular)',
    },
    height: {
      type: DataTypes.DECIMAL(10, 2),
      comment: 'Height in inches (for rectangular/vertical)',
    },
    // Calibration chart data (JSON array of {inches, gallons})
    calibrationChart: {
      type: DataTypes.JSONB,
      defaultValue: [],
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  }, {
    tableName: 'tanks',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['farmId', 'tankId'],
      },
    ],
  });

  return Tank;
};
