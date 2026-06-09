const { AppError } = require('./errorMiddleware');

// Middleware to restrict access to specific roles (e.g. 'admin')
const restrictTo = (...roles) => {
  return (req, res, next) => {
    // req.user must exist (loaded via protect middleware)
    if (!req.user) {
      return next(new AppError('User session not found. Please authenticate.', 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403));
    }

    next();
  };
};

module.exports = restrictTo;
