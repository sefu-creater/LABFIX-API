const db = require('../config/database');

async function submitReport(req, res, next) {
  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    const equipmentId = req.body.equipment_id;
    const [equipment] = await connection.execute('SELECT id FROM equipment WHERE id = ? FOR UPDATE', [equipmentId]);
    if (equipment.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Equipment not found', errors: [] });
    }

    await connection.execute('UPDATE equipment SET status = ? WHERE id = ?', ['UNAVAILABLE', equipmentId]);
    const [result] = await connection.execute(
      'INSERT INTO reports (equipment_id, student_id, problem_description, status) VALUES (?, ?, ?, ?)',
      [equipmentId, req.user.id, req.body.problem_description.trim(), 'PENDING']
    );
    const [rows] = await connection.execute(
      `SELECT r.*, u.full_name AS student_name, e.name AS equipment_name
       FROM reports r
       JOIN users u ON u.id = r.student_id
       JOIN equipment e ON e.id = r.equipment_id
       WHERE r.id = ?`,
      [result.insertId]
    );
    await connection.commit();
    res.status(201).json({ success: true, message: 'Fault report submitted successfully', data: rows[0] });
  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally {
    if (connection) connection.release();
  }
}

async function myReports(req, res, next) {
  try {
    const [rows] = await db.execute(
      `SELECT r.*, e.name AS equipment_name, e.location AS equipment_location,
              t.full_name AS technician_name
       FROM reports r
       JOIN equipment e ON e.id = r.equipment_id
       LEFT JOIN users t ON t.id = r.technician_id
       WHERE r.student_id = ? ORDER BY r.created_at DESC`,
      [req.user.id]
    );
    res.status(200).json({ success: true, message: 'Your reports retrieved successfully', data: rows });
  } catch (error) {
    next(error);
  }
}

async function allReports(req, res, next) {
  try {
    const [rows] = await db.execute(
      `SELECT r.*, e.name AS equipment_name, s.full_name AS student_name,
              t.full_name AS technician_name
       FROM reports r
       JOIN equipment e ON e.id = r.equipment_id
       JOIN users s ON s.id = r.student_id
       LEFT JOIN users t ON t.id = r.technician_id
       ORDER BY r.created_at DESC`
    );
    res.status(200).json({ success: true, message: 'Reports retrieved successfully', data: rows });
  } catch (error) {
    next(error);
  }
}

async function assignedReports(req, res, next) {
  try {
    const [rows] = await db.execute(
      `SELECT r.*, e.name AS equipment_name, e.location AS equipment_location,
              s.full_name AS student_name
       FROM reports r
       JOIN equipment e ON e.id = r.equipment_id
       JOIN users s ON s.id = r.student_id
       WHERE r.technician_id = ? ORDER BY r.created_at DESC`,
      [req.user.id]
    );
    res.status(200).json({ success: true, message: 'Assigned reports retrieved successfully', data: rows });
  } catch (error) {
    next(error);
  }
}

async function getReport(req, res, next) {
  try {
    const [rows] = await db.execute(
      `SELECT r.*, e.name AS equipment_name, e.location AS equipment_location,
              s.full_name AS student_name, t.full_name AS technician_name
       FROM reports r
       JOIN equipment e ON e.id = r.equipment_id
       JOIN users s ON s.id = r.student_id
       LEFT JOIN users t ON t.id = r.technician_id
       WHERE r.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Report not found', errors: [] });

    const report = rows[0];
    const authorized = req.user.role === 'ADMIN'
      || (req.user.role === 'STUDENT' && report.student_id === req.user.id)
      || (req.user.role === 'TECHNICIAN' && report.technician_id === req.user.id);
    if (!authorized) return res.status(403).json({ success: false, message: 'You do not have permission to view this report', errors: [] });

    res.status(200).json({ success: true, message: 'Report retrieved successfully', data: report });
  } catch (error) {
    next(error);
  }
}

async function assignReport(req, res, next) {
  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    const [reports] = await connection.execute('SELECT id, equipment_id, status FROM reports WHERE id = ? FOR UPDATE', [req.params.id]);
    if (reports.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Report not found', errors: [] });
    }

    const [technicians] = await connection.execute(
      'SELECT id, full_name, email, role FROM users WHERE id = ?',
      [req.body.technician_id]
    );
    if (technicians.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Technician not found', errors: [] });
    }
    if (technicians[0].role !== 'TECHNICIAN') {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'The selected user is not a technician', errors: [] });
    }

    await connection.execute('UPDATE reports SET technician_id = ? WHERE id = ?', [req.body.technician_id, req.params.id]);
    await connection.execute('UPDATE equipment SET status = ? WHERE id = ?', ['UNDER_MAINTENANCE', reports[0].equipment_id]);
    const [rows] = await connection.execute('SELECT * FROM reports WHERE id = ?', [req.params.id]);
    await connection.commit();
    res.status(200).json({ success: true, message: 'Report assigned successfully', data: rows[0] });
  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally {
    if (connection) connection.release();
  }
}

async function updateReportStatus(req, res, next) {
  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      'SELECT id, equipment_id, technician_id, status FROM reports WHERE id = ? FOR UPDATE',
      [req.params.id]
    );
    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Report not found', errors: [] });
    }

    const report = rows[0];
    if (report.technician_id !== req.user.id) {
      await connection.rollback();
      return res.status(403).json({ success: false, message: 'Only the assigned technician can update this report', errors: [] });
    }

    const nextStatus = req.body.status;
    const allowedTransitions = {
      PENDING: ['IN_PROGRESS'],
      IN_PROGRESS: ['RESOLVED'],
      RESOLVED: []
    };
    if (!allowedTransitions[report.status].includes(nextStatus)) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from ${report.status} to ${nextStatus}`,
        errors: []
      });
    }

    await connection.execute('UPDATE reports SET status = ? WHERE id = ?', [nextStatus, req.params.id]);
    if (nextStatus === 'RESOLVED') {
      await connection.execute('UPDATE equipment SET status = ? WHERE id = ?', ['AVAILABLE', report.equipment_id]);
    }
    const [updated] = await connection.execute('SELECT * FROM reports WHERE id = ?', [req.params.id]);
    await connection.commit();
    res.status(200).json({ success: true, message: 'Report status updated successfully', data: updated[0] });
  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally {
    if (connection) connection.release();
  }
}

module.exports = {
  submitReport, myReports, allReports, assignedReports, getReport, assignReport, updateReportStatus
};

