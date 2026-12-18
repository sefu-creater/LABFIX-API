function notFound(req, res) {
  res.status(404).json({ success: false, message: 'Route not found', errors: [] });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ success: false, message: 'Malformed JSON request body', errors: [] });
  }

  const databaseMessage = error && error.meta && typeof error.meta.message === 'string'
    ? error.meta.message
    : '';
  const databaseCode = error && error.meta ? String(error.meta.code || '') : '';

  if (
    error
    && (error.code === 'P2002'
      || error.code === 'ER_DUP_ENTRY'
      || (error.code === 'P2010' && (
        /^Duplicate entry\b/i.test(databaseMessage)
        || databaseCode === '23505'
      )))
  ) {
    return res.status(409).json({ success: false, message: 'A record with that value already exists', errors: [] });
  }

  if (
    error
    && (error.code === 'ER_NO_REFERENCED_ROW_2'
      || error.code === 'ER_ROW_IS_REFERENCED_2'
      || (error.code === 'P2010' && ['1451', '1452', '23503'].includes(databaseCode)))
  ) {
    return res.status(400).json({ success: false, message: 'The request conflicts with an existing database relationship', errors: [] });
  }

  console.error(`Request failed (${error.code || error.name || 'UNKNOWN'}).`);
  res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred',
    errors: process.env.NODE_ENV === 'development' && error.message ? [error.message] : []
  });
}

module.exports = { notFound, errorHandler };

