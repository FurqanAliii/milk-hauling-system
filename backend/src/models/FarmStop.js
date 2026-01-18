'use strict';

module.exports = (sequelize, DataTypes) => {
  const FarmStop = sequelize.define('FarmStop', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    ticketId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'tickets',
        key: 'id',
      },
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
      type: DataTypes.UUID,
      references: {
        model: 'tanks',
        key: 'id',
      },
    },
    stopNumber: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    // Barcode scan data
    sampleBarcode: {
      type: DataTypes.STRING(100),
    },
    trackingNumber: {
      type: DataTypes.STRING(50),
    },
    // Timestamps
    arrivedAt: {
      type: DataTypes.DATE,
    },
    departedAt: {
      type: DataTypes.DATE,
    },
    // Measurement method
    measurementMethod: {
      type: DataTypes.ENUM('stick_calibration', 'scale_at_farm', 'scale_at_plant', 'estimate'),
      allowNull: false,
    },
    // Stick readings
    startReading: {
      type: DataTypes.DECIMAL(10, 2),
      comment: 'Start stick reading in inches',
    },
    endReading: {
      type: DataTypes.DECIMAL(10, 2),
      comment: 'End stick reading in inches',
    },
    // Temperature
    temperature: {
      type: DataTypes.DECIMAL(5, 2),
      comment: 'Temperature in Fahrenheit',
    },
    // Volume and weight
    volume: {
      type: DataTypes.DECIMAL(10, 2),
      comment: 'Volume in gallons',
    },
    weight: {
      type: DataTypes.DECIMAL(10, 2),
      comment: 'Weight in pounds',
    },
    // Scale readings (if using scale)
    scaleWeight: {
      type: DataTypes.DECIMAL(10, 2),
      comment: 'Direct scale weight in pounds',
    },
    // GPS coordinates at pickup
    latitude: {
      type: DataTypes.DECIMAL(10, 8),
    },
    longitude: {
      type: DataTypes.DECIMAL(11, 8),
    },
    // Notes
    notes: {
      type: DataTypes.TEXT,
    },
    // Rejection tracking
    isRejected: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    rejectionReason: {
      type: DataTypes.TEXT,
    },
    // Sync tracking
    localId: {
      type: DataTypes.STRING(50),
      comment: 'Client-side ID for offline sync',
    },
  }, {
    tableName: 'farm_stops',
    timestamps: true,
  });

  return FarmStop;
};
