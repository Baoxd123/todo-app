// Centralized error handling middleware
function errorHandler(err, req, res, next) {
  console.error('Error:', err);

  // If response already sent, delegate to default error handler
  if (res.headersSent) {
    return next(err);
  }

  // Default to 500 for unhandled exceptions
  const statusCode = err.statusCode || 500;
  const errorCode = err.code || 'INTERNAL_SERVER_ERROR';
  const message = err.message || 'An unexpected error occurred';
  const details = err.details || undefined;

  res.status(statusCode).json({
    error: {
      code: errorCode,
      message: message,
      ...(details && { details })
    }
  });
}

// Utility to create API errors
class ApiError extends Error {
  constructor(statusCode, code, message, details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.name = 'ApiError';
  }

  static badRequest(message, details) {
    return new ApiError(400, 'BAD_REQUEST', message, details);
  }

  static notFound(message) {
    return new ApiError(404, 'NOT_FOUND', message);
  }

  static internal(message) {
    return new ApiError(500, 'INTERNAL_SERVER_ERROR', message);
  }
}

module.exports = { errorHandler, ApiError };
