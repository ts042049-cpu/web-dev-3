const express = require('express');
const { body, param } = require('express-validator');
const {
  validatePromoCode,
  createOrder,
  getMyOrders,
  getOrderById,
  cancelMyOrder,
} = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.post('/validate-promo', validatePromoCode);

router.post(
  '/',
  [
    body('paymentMethod')
      .isIn(['mock_card', 'mock_upi', 'cod'])
      .withMessage('Invalid payment method selected'),
  ],
  validateRequest,
  createOrder
);

router.get('/my-orders', getMyOrders);
router.get('/:id', [param('id').isMongoId().withMessage('Invalid order identifier')], validateRequest, getOrderById);
router.patch(
  '/:id/cancel',
  [param('id').isMongoId().withMessage('Invalid order identifier')],
  validateRequest,
  cancelMyOrder
);

module.exports = router;
