require('dotenv').config();
const path = require('path');

module.exports = {
  development: {
    dialect: 'sqlite',
    storage: path.join(__dirname, '../milk_hauling.sqlite'),
    logging: console.log,
  },
  development_postgres: {
    username: process.env.DB_USER || 'milk_admin',
    password: process.env.DB_PASSWORD || 'milk_secret_2024',
    database: process.env.DB_NAME || 'milk_hauling',
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    dialect: 'postgres',
    logging: console.log,
  },
  test: {
    username: process.env.DB_USER || 'milk_admin',
    password: process.env.DB_PASSWORD || 'milk_secret_2024',
    database: process.env.DB_NAME + '_test' || 'milk_hauling_test',
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    dialect: 'postgres',
    logging: false,
  },
  production: {
    use_env_variable: 'DATABASE_URL',
    dialect: 'postgres',
    logging: false,
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false,
      },
    },
  },
};
