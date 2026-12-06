const express = require('express');
const { body } = require('express-validator');
const {
  getProducts,
  getProductFilters,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { getProductReviews } = require('../controllers/reviewController');
const { protect, optionalAuth, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/filters', getProductFilters);
router.get('/', optionalAuth, getProducts);
router.get('/:id/reviews', getProductReviews);
router.get('/:id', optionalAuth, getProductById);

router.post(
  '/',
  protect,
  authorize('admin'),
  upload.array('images', 8),
  upload.validateImageSignature,
  [
    body('name').trim().notEmpty().withMessage('Product name is required'),
    body('description').trim().notEmpty().withMessage('Product description is required'),
    body('price').isFloat({ min: 0 }).withMessage('Valid non-negative price is required'),
    body('category').notEmpty().withMessage('Product category is required'),
    body('brand').trim().notEmpty().withMessage('Product brand is required'),
    body('stock').isInt({ min: 0 }).withMessage('Valid stock quantity is required'),
  ],
  validateRequest,
  createProduct
);

router.put(
  '/:id',
  protect,
  authorize('admin'),
  upload.array('images', 8),
  upload.validateImageSignature,
  [
    body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a valid non-negative number'),
    body('originalPrice')
      .optional({ values: 'falsy' })
      .isFloat({ min: 0 })
      .withMessage('Original price must be a valid non-negative number'),
    body('stock').optional().isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
    body('status').optional().isIn(['active', 'draft', 'archived']).withMessage('Invalid product status'),
  ],
  validateRequest,
  updateProduct
);

router.delete('/:id', protect, authorize('admin'), deleteProduct);

module.exports = router;
