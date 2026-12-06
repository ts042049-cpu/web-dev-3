const express = require('express');
const { body } = require('express-validator');
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', getCategories);

router.post(
  '/',
  protect,
  authorize('admin'),
  (req, res, next) => {
    req.query.folder = 'categories';
    next();
  },
  upload.single('image'),
  upload.validateImageSignature,
  [body('name').trim().notEmpty().withMessage('Category name is required')],
  validateRequest,
  createCategory
);

router.put(
  '/:id',
  protect,
  authorize('admin'),
  (req, res, next) => {
    req.query.folder = 'categories';
    next();
  },
  upload.single('image'),
  upload.validateImageSignature,
  updateCategory
);

router.delete('/:id', protect, authorize('admin'), deleteCategory);

module.exports = router;
