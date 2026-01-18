// Migration script to add OTP verification columns to users table
require('dotenv').config();
const { Sequelize } = require('sequelize');
const config = require('./config/database');

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];

let sequelize;
if (dbConfig.use_env_variable) {
  sequelize = new Sequelize(process.env[dbConfig.use_env_variable], dbConfig);
} else {
  sequelize = new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, dbConfig);
}

async function migrate() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connection established');

    // Check if columns exist before adding
    const [results] = await sequelize.query(`PRAGMA table_info(users);`);
    const columnNames = results.map(col => col.name);

    // Add emailVerified column if not exists
    if (!columnNames.includes('emailVerified')) {
      await sequelize.query(`ALTER TABLE users ADD COLUMN emailVerified BOOLEAN DEFAULT 0;`);
      console.log('✅ Added emailVerified column');
    } else {
      console.log('ℹ️  emailVerified column already exists');
    }

    // Add emailOtp column if not exists
    if (!columnNames.includes('emailOtp')) {
      await sequelize.query(`ALTER TABLE users ADD COLUMN emailOtp VARCHAR(6);`);
      console.log('✅ Added emailOtp column');
    } else {
      console.log('ℹ️  emailOtp column already exists');
    }

    // Add emailOtpExpires column if not exists
    if (!columnNames.includes('emailOtpExpires')) {
      await sequelize.query(`ALTER TABLE users ADD COLUMN emailOtpExpires DATETIME;`);
      console.log('✅ Added emailOtpExpires column');
    } else {
      console.log('ℹ️  emailOtpExpires column already exists');
    }

    // Set existing users as verified (so they can still login)
    await sequelize.query(`UPDATE users SET emailVerified = 1 WHERE emailVerified IS NULL OR emailVerified = 0;`);
    console.log('✅ Set existing users as email verified');

    console.log('✅ Migration completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

migrate();
