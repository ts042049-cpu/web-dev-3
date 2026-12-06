const express = require('express');
const { body, param } = require('express-validator');
const {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} = require('../controllers/wishlistController');
const { protect } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getWishlist);
router.post(
  '/',
  [body('productId').isMongoId().withMessage('Valid product ID is required')],
  validateRequest,
  addToWishlist
);
router.delete(
  '/:productId',
  [param('productId').isMongoId().withMessage('Invalid product identifier')],
  validateRequest,
  removeFromWishlist
);

module.exports = router;
