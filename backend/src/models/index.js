'use strict';

const { Sequelize, DataTypes } = require('sequelize');
const config = require('../../config/database');

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];

let sequelize;
if (dbConfig.use_env_variable) {
  sequelize = new Sequelize(process.env[dbConfig.use_env_variable], dbConfig);
} else {
  sequelize = new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, dbConfig);
}

// Import models
const User = require('./User')(sequelize, DataTypes);
const Hauler = require('./Hauler')(sequelize, DataTypes);
const Driver = require('./Driver')(sequelize, DataTypes);
const Farm = require('./Farm')(sequelize, DataTypes);
const Plant = require('./Plant')(sequelize, DataTypes);
const Tank = require('./Tank')(sequelize, DataTypes);
const Ticket = require('./Ticket')(sequelize, DataTypes);
const FarmStop = require('./FarmStop')(sequelize, DataTypes);
const RouteTracking = require('./RouteTracking')(sequelize, DataTypes);

const db = {
  sequelize,
  Sequelize,
  User,
  Hauler,
  Driver,
  Farm,
  Plant,
  Tank,
  Ticket,
  FarmStop,
  RouteTracking,
};

// Define associations
// Hauler has many Drivers
Hauler.hasMany(Driver, { foreignKey: 'haulerId', as: 'drivers' });
Driver.belongsTo(Hauler, { foreignKey: 'haulerId', as: 'hauler' });

// Driver belongs to User (for auth)
Driver.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasOne(Driver, { foreignKey: 'userId', as: 'driver' });

// Farm has many Tanks
Farm.hasMany(Tank, { foreignKey: 'farmId', as: 'tanks' });
Tank.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });

// Ticket belongs to Driver, Hauler, Plant
Ticket.belongsTo(Driver, { foreignKey: 'driverId', as: 'driver' });
Driver.hasMany(Ticket, { foreignKey: 'driverId', as: 'tickets' });

Ticket.belongsTo(Hauler, { foreignKey: 'haulerId', as: 'hauler' });
Hauler.hasMany(Ticket, { foreignKey: 'haulerId', as: 'tickets' });

Ticket.belongsTo(Plant, { foreignKey: 'plantId', as: 'plant' });
Plant.hasMany(Ticket, { foreignKey: 'plantId', as: 'tickets' });

// Ticket has many FarmStops
Ticket.hasMany(FarmStop, { foreignKey: 'ticketId', as: 'farmStops' });
FarmStop.belongsTo(Ticket, { foreignKey: 'ticketId', as: 'ticket' });

// FarmStop belongs to Farm and Tank
FarmStop.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });
Farm.hasMany(FarmStop, { foreignKey: 'farmId', as: 'farmStops' });

FarmStop.belongsTo(Tank, { foreignKey: 'tankId', as: 'tank' });
Tank.hasMany(FarmStop, { foreignKey: 'tankId', as: 'farmStops' });

// Ticket has many RouteTracking points
Ticket.hasMany(RouteTracking, { foreignKey: 'ticketId', as: 'routePoints' });
RouteTracking.belongsTo(Ticket, { foreignKey: 'ticketId', as: 'ticket' });

module.exports = db;
