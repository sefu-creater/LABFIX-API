const { Prisma } = require('@prisma/client');
const db = require('../config/database');

async function listEquipment(req, res, next) {
  try {
    const rows = await db.$queryRaw`
      SELECT id, name, category, location, description, status, created_at
      FROM equipment
      ORDER BY id DESC
    `;
    res.status(200).json({ success: true, message: 'Equipment retrieved successfully', data: rows });
  } catch (error) {
    next(error);
  }
}

async function getEquipment(req, res, next) {
  try {
    const rows = await db.$queryRaw`
      SELECT id, name, category, location, description, status, created_at
      FROM equipment
      WHERE id = ${Number(req.params.id)}
    `;
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Equipment not found', errors: [] });
    res.status(200).json({ success: true, message: 'Equipment retrieved successfully', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function createEquipment(req, res, next) {
  try {
    const { name, category, location, description = null, status = 'AVAILABLE' } = req.body;
    const equipment = await db.$transaction(async (transaction) => {
      await transaction.$executeRaw`
        INSERT INTO equipment (name, category, location, description, status)
        VALUES (
          ${name.trim()},
          ${category.trim()},
          ${location.trim()},
          ${description ? description.trim() : null},
          ${status}
        )
      `;
      const rows = await transaction.$queryRaw`
        SELECT * FROM equipment WHERE id = LAST_INSERT_ID()
      `;
      return rows[0];
    });
    res.status(201).json({ success: true, message: 'Equipment created successfully', data: equipment });
  } catch (error) {
    next(error);
  }
}

async function updateEquipment(req, res, next) {
  try {
    const existing = await db.$queryRaw`
      SELECT id FROM equipment WHERE id = ${Number(req.params.id)}
    `;
    if (existing.length === 0) return res.status(404).json({ success: false, message: 'Equipment not found', errors: [] });

    const assignments = [];
    for (const field of ['name', 'category', 'location', 'description', 'status']) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        const value = req.body[field];
        const normalizedValue = typeof value === 'string' && field !== 'status' ? value.trim() : value;
        if (field === 'name') assignments.push(Prisma.sql`name = ${normalizedValue}`);
        if (field === 'category') assignments.push(Prisma.sql`category = ${normalizedValue}`);
        if (field === 'location') assignments.push(Prisma.sql`location = ${normalizedValue}`);
        if (field === 'description') assignments.push(Prisma.sql`description = ${normalizedValue}`);
        if (field === 'status') assignments.push(Prisma.sql`status = ${normalizedValue}`);
      }
    }
    if (assignments.length === 0) return res.status(400).json({ success: false, message: 'No equipment fields were provided', errors: [] });

    await db.$executeRaw`
      UPDATE equipment
      SET ${Prisma.join(assignments)}
      WHERE id = ${Number(req.params.id)}
    `;
    const rows = await db.$queryRaw`
      SELECT * FROM equipment WHERE id = ${Number(req.params.id)}
    `;
    res.status(200).json({ success: true, message: 'Equipment updated successfully', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function deleteEquipment(req, res, next) {
  try {
    const equipment = await db.$queryRaw`
      SELECT id FROM equipment WHERE id = ${Number(req.params.id)}
    `;
    if (equipment.length === 0) return res.status(404).json({ success: false, message: 'Equipment not found', errors: [] });

    const reports = await db.$queryRaw`
      SELECT id FROM reports WHERE equipment_id = ${Number(req.params.id)} LIMIT 1
    `;
    if (reports.length > 0) {
      return res.status(409).json({ success: false, message: 'Equipment cannot be deleted because it has associated reports', errors: [] });
    }

    await db.$executeRaw`DELETE FROM equipment WHERE id = ${Number(req.params.id)}`;
    res.status(200).json({ success: true, message: 'Equipment deleted successfully', data: null });
  } catch (error) {
    next(error);
  }
}

module.exports = { listEquipment, getEquipment, createEquipment, updateEquipment, deleteEquipment };

