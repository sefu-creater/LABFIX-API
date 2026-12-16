const express = require('express');
const { body, param } = require('express-validator');
const authenticate = require('../middleware/authMiddleware');
const allowRoles = require('../middleware/roleMiddleware');
const validate = require('../validators/validation');
const controller = require('../controllers/equipmentController');

const router = express.Router();
const statuses = ['AVAILABLE', 'UNAVAILABLE', 'UNDER_MAINTENANCE'];

router.use(authenticate);

router.get('/', controller.listEquipment);
router.get('/:id',
  param('id').isInt({ min: 1 }).withMessage('Equipment ID must be a positive integer'),
  validate,
  controller.getEquipment
);
router.post('/',
  allowRoles('ADMIN'),
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
  body('category').trim().isLength({ min: 2, max: 100 }).withMessage('Category must be between 2 and 100 characters'),
  body('location').trim().isLength({ min: 2, max: 150 }).withMessage('Location must be between 2 and 150 characters'),
  body('description').optional({ nullable: true }).isLength({ max: 5000 }).withMessage('Description is too long'),
  body('status').optional().isIn(statuses).withMessage('Invalid equipment status'),
  validate,
  controller.createEquipment
);
router.put('/:id',
  allowRoles('ADMIN'),
  param('id').isInt({ min: 1 }).withMessage('Equipment ID must be a positive integer'),
  body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
  body('category').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Category must be between 2 and 100 characters'),
  body('location').optional().trim().isLength({ min: 2, max: 150 }).withMessage('Location must be between 2 and 150 characters'),
  body('description').optional({ nullable: true }).isLength({ max: 5000 }).withMessage('Description is too long'),
  body('status').optional().isIn(statuses).withMessage('Invalid equipment status'),
  validate,
  controller.updateEquipment
);
router.delete('/:id',
  allowRoles('ADMIN'),
  param('id').isInt({ min: 1 }).withMessage('Equipment ID must be a positive integer'),
  validate,
  controller.deleteEquipment
);

module.exports = router;

