const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config();

let sequelize;

if (process.env.DATABASE_URL) {
  // If a production database URL is provided (e.g., PostgreSQL, MySQL)
  sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: process.env.DATABASE_URL.startsWith('postgres') ? 'postgres' : 'mysql',
    logging: false, // Set to console.log in development if needed
    dialectOptions: (process.env.DATABASE_URL.startsWith('postgres') && process.env.NODE_ENV === 'production') ? {
      ssl: {
        require: true,
        rejectUnauthorized: false
      }
    } : {},
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  });
} else {
  // Local development fallback: SQLite database
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, '../../database.sqlite'),
    logging: false // Disable logging for cleaner console logs
  });
}

module.exports = sequelize;
