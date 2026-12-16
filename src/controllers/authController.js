const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

function publicUser(row) {
  return { id: row.id, full_name: row.full_name, email: row.email, role: row.role };
}

async function register(req, res, next) {
  try {
    const fullName = req.body.full_name.trim();
    const email = req.body.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(req.body.password, 12);

    const user = await db.$transaction(async (transaction) => {
      await transaction.$executeRaw`
        INSERT INTO users (full_name, email, password, role)
        VALUES (${fullName}, ${email}, ${passwordHash}, ${'STUDENT'})
      `;
      const rows = await transaction.$queryRaw`
        SELECT id, full_name, email, role
        FROM users
        WHERE id = LAST_INSERT_ID()
      `;
      return rows[0];
    });

    res.status(201).json({ success: true, message: 'Student account registered successfully', data: user });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const email = req.body.email.trim().toLowerCase();
    const rows = await db.$queryRaw`
      SELECT id, full_name, email, password, role
      FROM users
      WHERE email = ${email}
    `;

    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid email or password', errors: [] });
    }

    const user = rows[0];
    const passwordMatches = await bcrypt.compare(req.body.password, user.password);
    if (!passwordMatches) {
      return res.status(401).json({ success: false, message: 'Invalid email or password', errors: [] });
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: { token, user: publicUser(user) }
    });
  } catch (error) {
    next(error);
  }
}

async function profile(req, res) {
  res.status(200).json({ success: true, message: 'Profile retrieved successfully', data: publicUser(req.user) });
}

module.exports = { register, login, profile };

