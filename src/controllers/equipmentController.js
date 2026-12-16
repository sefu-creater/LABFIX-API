const db = require('../config/database');

async function listEquipment(req, res, next) {
  try {
    const [rows] = await db.execute(
      'SELECT id, name, category, location, description, status, created_at FROM equipment ORDER BY id DESC'
    );
    res.status(200).json({ success: true, message: 'Equipment retrieved successfully', data: rows });
  } catch (error) {
    next(error);
  }
}

async function getEquipment(req, res, next) {
  try {
    const [rows] = await db.execute(
      'SELECT id, name, category, location, description, status, created_at FROM equipment WHERE id = ?',
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Equipment not found', errors: [] });
    res.status(200).json({ success: true, message: 'Equipment retrieved successfully', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function createEquipment(req, res, next) {
  try {
    const { name, category, location, description = null, status = 'AVAILABLE' } = req.body;
    const [result] = await db.execute(
      'INSERT INTO equipment (name, category, location, description, status) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), category.trim(), location.trim(), description ? description.trim() : null, status]
    );
    const [rows] = await db.execute('SELECT * FROM equipment WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, message: 'Equipment created successfully', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function updateEquipment(req, res, next) {
  try {
    const [existing] = await db.execute('SELECT id FROM equipment WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ success: false, message: 'Equipment not found', errors: [] });

    const updates = [];
    const values = [];
    for (const field of ['name', 'category', 'location', 'description', 'status']) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates.push(`${field} = ?`);
        const value = req.body[field];
        values.push(typeof value === 'string' && field !== 'status' ? value.trim() : value);
      }
    }
    if (updates.length === 0) return res.status(400).json({ success: false, message: 'No equipment fields were provided', errors: [] });

    values.push(req.params.id);
    await db.execute(`UPDATE equipment SET ${updates.join(', ')} WHERE id = ?`, values);
    const [rows] = await db.execute('SELECT * FROM equipment WHERE id = ?', [req.params.id]);
    res.status(200).json({ success: true, message: 'Equipment updated successfully', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function deleteEquipment(req, res, next) {
  try {
    const [equipment] = await db.execute('SELECT id FROM equipment WHERE id = ?', [req.params.id]);
    if (equipment.length === 0) return res.status(404).json({ success: false, message: 'Equipment not found', errors: [] });

    const [reports] = await db.execute('SELECT id FROM reports WHERE equipment_id = ? LIMIT 1', [req.params.id]);
    if (reports.length > 0) {
      return res.status(409).json({ success: false, message: 'Equipment cannot be deleted because it has associated reports', errors: [] });
    }

    await db.execute('DELETE FROM equipment WHERE id = ?', [req.params.id]);
    res.status(200).json({ success: true, message: 'Equipment deleted successfully', data: null });
  } catch (error) {
    next(error);
  }
}

module.exports = { listEquipment, getEquipment, createEquipment, updateEquipment, deleteEquipment };

