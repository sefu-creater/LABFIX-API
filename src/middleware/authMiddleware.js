const jwt = require('jsonwebtoken');
const db = require('../config/database');

async function authenticate(req, res, next) {
  try {
    const authorization = req.headers.authorization;
    if (!authorization || !authorization.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Authentication token is required', errors: [] });
    }

    const token = authorization.slice(7);
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const rows = await db.$queryRaw`
      SELECT id, full_name, email, role
      FROM users
      WHERE id = ${payload.userId}
    `;

    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'User account is no longer available', errors: [] });
    }

    req.user = rows[0];
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Invalid or expired authentication token', errors: [] });
    }
    next(error);
  }
}

module.exports = authenticate;

