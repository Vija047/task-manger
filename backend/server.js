const app = require('./src/app');
const { sequelize } = require('./src/models');
const logger = require('./src/utils/logger');
require('dotenv').config();

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  logger.error(err.name, err.message, err.stack);
  process.exit(1);
});

const PORT = process.env.PORT || 5000;

// Sync database and start server
const startServer = async () => {
  try {
    // Authenticate Sequelize connection
    await sequelize.authenticate();
    logger.info('Database connection established successfully.');

    // Sync database schemas (does not drop existing tables, alter: true updates structure if needed)
    await sequelize.sync({ force: false, alter: true });
    logger.info('Database synced successfully.');

    // Start server
    const server = app.listen(PORT, () => {
      logger.info(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
      logger.info(`API Documentation: http://localhost:${PORT}/api-docs`);
    });

    // Handle unhandled rejections gracefully
    process.on('unhandledRejection', (err) => {
      logger.error('UNHANDLED REJECTION! 💥 Shutting down gracefully...');
      logger.error(err.name, err.message, err.stack);
      server.close(() => {
        process.exit(1);
      });
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
