const express = require('express');
const { body, param } = require('express-validator');
const rateLimit = require('express-rate-limit');
const {
  register,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
});

router.post(
  '/register',
  authLimiter,
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
    body('email').trim().isEmail().toLowerCase().withMessage('Valid email address is required'),
    body('password')
      .isLength({ min: 6, max: 128 })
      .withMessage('Password must be 6-128 characters long'),
  ],
  validateRequest,
  register
);

router.post(
  '/login',
  authLimiter,
  [
    body('email').trim().isEmail().toLowerCase().withMessage('Valid email address is required'),
    body('password')
      .isString()
      .isLength({ min: 1, max: 128 })
      .withMessage('Password is required'),
  ],
  validateRequest,
  login
);

router.post('/logout', logout);
router.get('/me', protect, getMe);

router.post(
  '/forgot-password',
  authLimiter,
  [body('email').trim().isEmail().toLowerCase().withMessage('Valid email address is required')],
  validateRequest,
  forgotPassword
);

router.post(
  '/reset-password/:token',
  authLimiter,
  [
    param('token')
      .trim()
      .isHexadecimal()
      .isLength({ min: 32, max: 64 })
      .withMessage('Invalid reset token format'),
    body('password')
      .isLength({ min: 6, max: 128 })
      .withMessage('New password must be 6-128 characters long'),
  ],
  validateRequest,
  resetPassword
);

module.exports = router;
