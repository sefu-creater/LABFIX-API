const bcrypt = require('bcrypt');
const db = require('../config/database');

function publicUser(row) {
  return { id: row.id, full_name: row.full_name, email: row.email, role: row.role, created_at: row.created_at };
}

async function listUsers(req, res, next) {
  try {
    const [rows] = await db.execute(
      'SELECT id, full_name, email, role, created_at FROM users ORDER BY id'
    );
    res.status(200).json({ success: true, message: 'Users retrieved successfully', data: rows });
  } catch (error) {
    next(error);
  }
}

async function createTechnician(req, res, next) {
  try {
    const fullName = req.body.full_name.trim();
    const email = req.body.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const [result] = await db.execute(
      'INSERT INTO users (full_name, email, password, role) VALUES (?, ?, ?, ?)',
      [fullName, email, passwordHash, 'TECHNICIAN']
    );
    const [rows] = await db.execute(
      'SELECT id, full_name, email, role, created_at FROM users WHERE id = ?',
      [result.insertId]
    );
    res.status(201).json({ success: true, message: 'Technician account created successfully', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function updateRole(req, res, next) {
  try {
    if (Number(req.params.id) === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot change your own role', errors: [] });
    }

    const [rows] = await db.execute('SELECT id, role FROM users WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'User not found', errors: [] });

    if (rows[0].role === 'ADMIN' && req.body.role !== 'ADMIN') {
      const [admins] = await db.execute("SELECT COUNT(*) AS count FROM users WHERE role = 'ADMIN'");
      if (admins[0].count <= 1) {
        return res.status(400).json({ success: false, message: 'At least one administrator must remain', errors: [] });
      }
    }

    await db.execute('UPDATE users SET role = ? WHERE id = ?', [req.body.role, req.params.id]);
    const [updated] = await db.execute(
      'SELECT id, full_name, email, role, created_at FROM users WHERE id = ?',
      [req.params.id]
    );
    res.status(200).json({ success: true, message: 'User role updated successfully', data: publicUser(updated[0]) });
  } catch (error) {
    next(error);
  }
}

module.exports = { listUsers, createTechnician, updateRole };

