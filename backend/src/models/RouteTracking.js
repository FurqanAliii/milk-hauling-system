'use strict';

module.exports = (sequelize, DataTypes) => {
  const RouteTracking = sequelize.define('RouteTracking', {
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
    latitude: {
      type: DataTypes.DECIMAL(10, 8),
      allowNull: false,
    },
    longitude: {
      type: DataTypes.DECIMAL(11, 8),
      allowNull: false,
    },
    accuracy: {
      type: DataTypes.DECIMAL(10, 2),
      comment: 'GPS accuracy in meters',
    },
    speed: {
      type: DataTypes.DECIMAL(10, 2),
      comment: 'Speed in mph',
    },
    heading: {
      type: DataTypes.DECIMAL(5, 2),
      comment: 'Heading in degrees',
    },
    recordedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    // Event type for significant points
    eventType: {
      type: DataTypes.ENUM('tracking', 'start', 'stop_arrival', 'stop_departure', 'plant_arrival', 'end'),
      defaultValue: 'tracking',
    },
    // Reference to farm stop if applicable
    farmStopId: {
      type: DataTypes.UUID,
      references: {
        model: 'farm_stops',
        key: 'id',
      },
    },
  }, {
    tableName: 'route_tracking',
    timestamps: true,
    indexes: [
      {
        fields: ['ticketId', 'recordedAt'],
      },
    ],
  });

  return RouteTracking;
};
