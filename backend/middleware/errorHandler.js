export default function errorHandler(err, _req, res, _next) {
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid resource identifier.',
    });
  }

  if (err.name === 'ValidationError') {
    const firstMessage = Object.values(err.errors || {})[0]?.message;
    return res.status(400).json({
      success: false,
      message: firstMessage || 'Validation failed.',
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'A record with the same unique value already exists.',
    });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON request body.',
    });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode >= 500
      ? 'An unexpected server error occurred.'
      : err.message || 'Request could not be processed.';

  return res.status(statusCode).json({
    success: false,
    message,
  });
}
