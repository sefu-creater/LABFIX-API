const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const authenticate = require('../middleware/authMiddleware');
const validate = require('../validators/validation');

const router = express.Router();

router.post('/register',
  body('full_name').trim().isLength({ min: 2, max: 100 }).withMessage('Full name must be between 2 and 100 characters'),
  body('email').trim().isEmail().isLength({ max: 100 }).withMessage('A valid email is required'),
  body('password').isLength({ min: 8, max: 72 }).withMessage('Password must be between 8 and 72 characters'),
  validate,
  authController.register
);

router.post('/login',
  body('email').trim().isEmail().withMessage('A valid email is required'),
  body('password').isLength({ min: 1 }).withMessage('Password is required'),
  validate,
  authController.login
);

router.get('/profile', authenticate, authController.profile);

module.exports = router;

