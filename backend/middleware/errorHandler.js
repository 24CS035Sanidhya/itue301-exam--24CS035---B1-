export default function errorHandler(err, _req, res, _next) {
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid resource identifier.',
    });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map(
      (item) => item.message
    );
    return res.status(400).json({
      success: false,
      message: messages[0] || 'Validation failed.',
      errors: messages,
    });
  }

  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || {})[0];
    return res.status(409).json({
      success: false,
      message: duplicateField
        ? `A record with this ${duplicateField} already exists.`
        : 'A record with the same unique value already exists.',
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
