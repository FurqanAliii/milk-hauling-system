'use strict';

module.exports = (sequelize, DataTypes) => {
  const Ticket = sequelize.define('Ticket', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    ticketNumber: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true,
    },
    driverId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'drivers',
        key: 'id',
      },
    },
    haulerId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'haulers',
        key: 'id',
      },
    },
    plantId: {
      type: DataTypes.UUID,
      references: {
        model: 'plants',
        key: 'id',
      },
    },
    routeNumber: {
      type: DataTypes.STRING(20),
      comment: 'Hauler route number',
    },
    pickupDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    truckId: {
      type: DataTypes.STRING(50),
    },
    trailerId: {
      type: DataTypes.STRING(50),
    },
    status: {
      type: DataTypes.ENUM('in_progress', 'closed', 'arrived', 'completed'),
      defaultValue: 'in_progress',
    },
    // Totals
    totalVolume: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 0,
      comment: 'Total volume in gallons',
    },
    totalWeight: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 0,
      comment: 'Total weight in pounds',
    },
    // Close Load fields
    closedAt: {
      type: DataTypes.DATE,
    },
    estimatedArrivalTime: {
      type: DataTypes.DATE,
    },
    // Arrival at Plant fields
    arrivedAt: {
      type: DataTypes.DATE,
    },
    commingledSampleBarcode: {
      type: DataTypes.STRING(100),
    },
    plantScaleWeight: {
      type: DataTypes.DECIMAL(12, 2),
      comment: 'Final weight at plant scale in pounds',
    },
    // Signature
    driverSignature: {
      type: DataTypes.TEXT,
      comment: 'Base64 encoded signature image',
    },
    // PDF
    pdfPath: {
      type: DataTypes.STRING(255),
    },
    pdfGeneratedAt: {
      type: DataTypes.DATE,
    },
    // Sync tracking
    syncedAt: {
      type: DataTypes.DATE,
    },
    localId: {
      type: DataTypes.STRING(50),
      comment: 'Client-side ID for offline sync',
    },
    // Notes
    notes: {
      type: DataTypes.TEXT,
    },
  }, {
    tableName: 'tickets',
    timestamps: true,
  });

  return Ticket;
};
