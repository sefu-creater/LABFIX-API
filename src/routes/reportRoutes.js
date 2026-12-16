const express = require('express');
const { body, param } = require('express-validator');
const authenticate = require('../middleware/authMiddleware');
const allowRoles = require('../middleware/roleMiddleware');
const validate = require('../validators/validation');
const controller = require('../controllers/reportController');

const router = express.Router();

router.use(authenticate);

router.post('/',
  allowRoles('STUDENT'),
  body('equipment_id').isInt({ min: 1 }).withMessage('Equipment ID must be a positive integer'),
  body('problem_description').trim().isLength({ min: 5, max: 5000 }).withMessage('Problem description must be between 5 and 5000 characters'),
  validate,
  controller.submitReport
);
router.get('/my-reports', allowRoles('STUDENT'), controller.myReports);
router.get('/', allowRoles('ADMIN'), controller.allReports);
router.get('/assigned', allowRoles('TECHNICIAN'), controller.assignedReports);
router.get('/:id',
  param('id').isInt({ min: 1 }).withMessage('Report ID must be a positive integer'),
  validate,
  controller.getReport
);
router.patch('/:id/assign',
  allowRoles('ADMIN'),
  param('id').isInt({ min: 1 }).withMessage('Report ID must be a positive integer'),
  body('technician_id').isInt({ min: 1 }).withMessage('Technician ID must be a positive integer'),
  validate,
  controller.assignReport
);
router.patch('/:id/status',
  allowRoles('TECHNICIAN'),
  param('id').isInt({ min: 1 }).withMessage('Report ID must be a positive integer'),
  body('status').isIn(['IN_PROGRESS', 'RESOLVED']).withMessage('Status must be IN_PROGRESS or RESOLVED'),
  validate,
  controller.updateReportStatus
);

module.exports = router;

