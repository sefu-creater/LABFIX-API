const db = require('../config/database');

async function submitReport(req, res, next) {
  try {
    const equipmentId = Number(req.body.equipment_id);
    const result = await db.$transaction(async (transaction) => {
      const equipment = await transaction.$queryRaw`
        SELECT id FROM equipment WHERE id = ${equipmentId} FOR UPDATE
      `;
      if (equipment.length === 0) return { notFound: true };

      await transaction.$executeRaw`
        UPDATE equipment SET status = ${'UNAVAILABLE'}::"EquipmentStatus" WHERE id = ${equipmentId}
      `;
      const rows = await transaction.$queryRaw`
        INSERT INTO reports (equipment_id, student_id, problem_description, status)
        VALUES (
          ${equipmentId},
          ${req.user.id},
          ${req.body.problem_description.trim()},
          ${'PENDING'}::"ReportStatus"
        )
        RETURNING *
      `;
      const report = rows[0];
      const reportWithDetails = await transaction.$queryRaw`
        SELECT report.*, u.full_name AS student_name, e.name AS equipment_name
        FROM reports report
        JOIN users u ON u.id = report.student_id
        JOIN equipment e ON e.id = report.equipment_id
        WHERE report.id = ${report.id}
      `;

      return { report: reportWithDetails[0] };
    });

    if (result.notFound) {
      return res.status(404).json({ success: false, message: 'Equipment not found', errors: [] });
    }

    res.status(201).json({ success: true, message: 'Fault report submitted successfully', data: result.report });
  } catch (error) {
    next(error);
  }
}

async function myReports(req, res, next) {
  try {
    const rows = await db.$queryRaw`
      SELECT r.*, e.name AS equipment_name, e.location AS equipment_location,
             t.full_name AS technician_name
      FROM reports r
      JOIN equipment e ON e.id = r.equipment_id
      LEFT JOIN users t ON t.id = r.technician_id
      WHERE r.student_id = ${req.user.id}
      ORDER BY r.created_at DESC
    `;
    res.status(200).json({ success: true, message: 'Your reports retrieved successfully', data: rows });
  } catch (error) {
    next(error);
  }
}

async function allReports(req, res, next) {
  try {
    const rows = await db.$queryRaw`
      SELECT r.*, e.name AS equipment_name, s.full_name AS student_name,
             t.full_name AS technician_name
      FROM reports r
      JOIN equipment e ON e.id = r.equipment_id
      JOIN users s ON s.id = r.student_id
      LEFT JOIN users t ON t.id = r.technician_id
      ORDER BY r.created_at DESC
    `;
    res.status(200).json({ success: true, message: 'Reports retrieved successfully', data: rows });
  } catch (error) {
    next(error);
  }
}

async function assignedReports(req, res, next) {
  try {
    const rows = await db.$queryRaw`
      SELECT r.*, e.name AS equipment_name, e.location AS equipment_location,
             s.full_name AS student_name
      FROM reports r
      JOIN equipment e ON e.id = r.equipment_id
      JOIN users s ON s.id = r.student_id
      WHERE r.technician_id = ${req.user.id}
      ORDER BY r.created_at DESC
    `;
    res.status(200).json({ success: true, message: 'Assigned reports retrieved successfully', data: rows });
  } catch (error) {
    next(error);
  }
}

async function getReport(req, res, next) {
  try {
    const rows = await db.$queryRaw`
      SELECT r.*, e.name AS equipment_name, e.location AS equipment_location,
             s.full_name AS student_name, t.full_name AS technician_name
      FROM reports r
      JOIN equipment e ON e.id = r.equipment_id
      JOIN users s ON s.id = r.student_id
      LEFT JOIN users t ON t.id = r.technician_id
      WHERE r.id = ${Number(req.params.id)}
    `;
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
  try {
    const result = await db.$transaction(async (transaction) => {
      const reports = await transaction.$queryRaw`
        SELECT id, equipment_id, status
        FROM reports
        WHERE id = ${Number(req.params.id)}
        FOR UPDATE
      `;
      if (reports.length === 0) return { notFound: true };

      const technicians = await transaction.$queryRaw`
        SELECT id, full_name, email, role
        FROM users
        WHERE id = ${Number(req.body.technician_id)}
      `;
      if (technicians.length === 0) return { technicianNotFound: true };
      if (technicians[0].role !== 'TECHNICIAN') return { notTechnician: true };

      await transaction.$executeRaw`
        UPDATE reports
        SET technician_id = ${Number(req.body.technician_id)}, updated_at = CURRENT_TIMESTAMP
        WHERE id = ${Number(req.params.id)}
      `;
      await transaction.$executeRaw`
        UPDATE equipment
        SET status = ${'UNDER_MAINTENANCE'}::"EquipmentStatus"
        WHERE id = ${reports[0].equipment_id}
      `;
      const rows = await transaction.$queryRaw`
        SELECT * FROM reports WHERE id = ${Number(req.params.id)}
      `;

      return { report: rows[0] };
    });

    if (result.notFound) return res.status(404).json({ success: false, message: 'Report not found', errors: [] });
    if (result.technicianNotFound) return res.status(404).json({ success: false, message: 'Technician not found', errors: [] });
    if (result.notTechnician) return res.status(400).json({ success: false, message: 'The selected user is not a technician', errors: [] });

    res.status(200).json({ success: true, message: 'Report assigned successfully', data: result.report });
  } catch (error) {
    next(error);
  }
}

async function updateReportStatus(req, res, next) {
  try {
    const result = await db.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw`
        SELECT id, equipment_id, technician_id, status
        FROM reports
        WHERE id = ${Number(req.params.id)}
        FOR UPDATE
      `;
      if (rows.length === 0) return { notFound: true };

      const report = rows[0];
      if (report.technician_id !== req.user.id) return { forbidden: true };

      const nextStatus = req.body.status;
      const allowedTransitions = {
        PENDING: ['IN_PROGRESS'],
        IN_PROGRESS: ['RESOLVED'],
        RESOLVED: []
      };
      if (!allowedTransitions[report.status].includes(nextStatus)) {
        return { invalidTransition: true, currentStatus: report.status, nextStatus };
      }

      await transaction.$executeRaw`
        UPDATE reports
        SET status = ${nextStatus}::"ReportStatus", updated_at = CURRENT_TIMESTAMP
        WHERE id = ${Number(req.params.id)}
      `;
      if (nextStatus === 'RESOLVED') {
        await transaction.$executeRaw`
          UPDATE equipment SET status = ${'AVAILABLE'}::"EquipmentStatus" WHERE id = ${report.equipment_id}
        `;
      }
      const updated = await transaction.$queryRaw`
        SELECT * FROM reports WHERE id = ${Number(req.params.id)}
      `;

      return { report: updated[0] };
    });

    if (result.notFound) return res.status(404).json({ success: false, message: 'Report not found', errors: [] });
    if (result.forbidden) {
      return res.status(403).json({ success: false, message: 'Only the assigned technician can update this report', errors: [] });
    }
    if (result.invalidTransition) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from ${result.currentStatus} to ${result.nextStatus}`,
        errors: []
      });
    }

    res.status(200).json({ success: true, message: 'Report status updated successfully', data: result.report });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  submitReport, myReports, allReports, assignedReports, getReport, assignReport, updateReportStatus
};
