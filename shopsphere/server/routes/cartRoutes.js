const express = require('express');
const { body } = require('express-validator');
const {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
} = require('../controllers/cartController');
const { protect } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getCart);
router.post(
  '/',
  [
    body('productId').isMongoId().withMessage('Valid product ID is required'),
    body('quantity').optional().isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  ],
  validateRequest,
  addToCart
);
router.put(
  '/:itemId',
  [body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1')],
  validateRequest,
  updateCartItem
);
router.delete('/:itemId', removeCartItem);
router.delete('/', clearCart);

module.exports = router;
