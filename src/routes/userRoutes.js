const express = require('express');
const { body, param } = require('express-validator');
const authenticate = require('../middleware/authMiddleware');
const allowRoles = require('../middleware/roleMiddleware');
const validate = require('../validators/validation');
const controller = require('../controllers/userController');

const router = express.Router();

router.use(authenticate, allowRoles('ADMIN'));

router.get('/', controller.listUsers);
router.post('/',
  body('full_name').trim().isLength({ min: 2, max: 100 }).withMessage('Full name must be between 2 and 100 characters'),
  body('email').trim().isEmail().isLength({ max: 100 }).withMessage('A valid email is required'),
  body('password').isLength({ min: 8, max: 72 }).withMessage('Password must be between 8 and 72 characters'),
  validate,
  controller.createTechnician
);
router.patch('/:id/role',
  param('id').isInt({ min: 1 }).withMessage('User ID must be a positive integer'),
  body('role').isIn(['STUDENT', 'ADMIN', 'TECHNICIAN']).withMessage('Role must be STUDENT, ADMIN, or TECHNICIAN'),
  validate,
  controller.updateRole
);

module.exports = router;

