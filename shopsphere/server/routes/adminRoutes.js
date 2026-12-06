const express = require('express');
const { param } = require('express-validator');
const { getDashboardAnalytics } = require('../controllers/adminController');
const {
  getAllOrdersAdmin,
  updateOrderStatusAdmin,
} = require('../controllers/orderController');
const {
  getAllUsersAdmin,
  getUserDetailsAdmin,
  toggleUserStatusAdmin,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getDashboardAnalytics);
router.get('/orders', getAllOrdersAdmin);
router.patch(
  '/orders/:id/status',
  [param('id').isMongoId().withMessage('Invalid order identifier')],
  validateRequest,
  updateOrderStatusAdmin
);
router.get('/users', getAllUsersAdmin);
router.get(
  '/users/:id',
  [param('id').isMongoId().withMessage('Invalid user identifier')],
  validateRequest,
  getUserDetailsAdmin
);
router.patch(
  '/users/:id/status',
  [param('id').isMongoId().withMessage('Invalid user identifier')],
  validateRequest,
  toggleUserStatusAdmin
);

module.exports = router;
