const logger = require('../utils/logger');

class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Log the error
  if (process.env.NODE_ENV === 'development') {
    console.error('ERROR 💥:', err);
  } else {
    // Write to standard log (using standard winston or console.error depending on utility)
    console.error('Operational/System Error:', err.message);
  }

  // Handle specific Sequelize Validation Errors
  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
    const errors = err.errors.map(el => ({
      field: el.path,
      message: el.message
    }));
    return res.status(400).json({
      success: false,
      status: 'fail',
      message: 'Invalid input data',
      errors
    });
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      status: 'fail',
      message: 'Invalid token. Please log in again.'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      status: 'fail',
      message: 'Your session has expired. Please log in again.'
    });
  }

  // Response for standard API clients
  res.status(err.statusCode).json({
    success: false,
    status: err.status,
    message: err.message || 'Something went wrong on the server',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = {
  AppError,
  errorHandler
};
