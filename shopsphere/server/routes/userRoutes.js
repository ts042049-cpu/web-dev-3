const express = require('express');
const { body, param } = require('express-validator');
const {
  getUserProfile,
  updateUserProfile,
  changePassword,
  addAddress,
  updateAddress,
  deleteAddress,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/profile', getUserProfile);
router.put(
  '/profile',
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
  ],
  validateRequest,
  updateUserProfile
);

router.put(
  '/change-password',
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 6, max: 128 })
      .withMessage('New password must be 6-128 characters'),
  ],
  validateRequest,
  changePassword
);

router.post(
  '/addresses',
  [
    body('fullName').trim().notEmpty().withMessage('Recipient name is required'),
    body('phone').trim().notEmpty().withMessage('Phone number is required'),
    body('street').trim().notEmpty().withMessage('Street address is required'),
    body('city').trim().notEmpty().withMessage('City is required'),
    body('state').trim().notEmpty().withMessage('State is required'),
    body('postalCode').trim().notEmpty().withMessage('Postal code is required'),
  ],
  validateRequest,
  addAddress
);

router.put(
  '/addresses/:addressId',
  [param('addressId').isMongoId().withMessage('Invalid address identifier')],
  validateRequest,
  updateAddress
);
router.delete(
  '/addresses/:addressId',
  [param('addressId').isMongoId().withMessage('Invalid address identifier')],
  validateRequest,
  deleteAddress
);

module.exports = router;
