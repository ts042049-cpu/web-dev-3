const express = require('express');
const { body } = require('express-validator');
const { createReview, getFeaturedReviews } = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/featured', getFeaturedReviews);

router.post(
  '/',
  protect,
  [
    body('productId').isMongoId().withMessage('Valid product ID is required'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    body('comment')
      .trim()
      .isLength({ min: 5, max: 1000 })
      .withMessage('Review comment must be between 5 and 1000 characters'),
  ],
  validateRequest,
  createReview
);

module.exports = router;
