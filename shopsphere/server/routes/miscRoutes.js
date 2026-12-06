const express = require('express');
const fs = require('fs');
const { body } = require('express-validator');
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const { isCloudinaryConfigured, uploadToCloudinary } = require('../config/cloudinary');
const asyncHandler = require('../utils/asyncHandler');
const Newsletter = require('../models/Newsletter');
const validateRequest = require('../middleware/validateMiddleware');

const uploadRouter = express.Router();

uploadRouter.post(
  '/',
  protect,
  authorize('admin'),
  upload.array('images', 8),
  upload.validateImageSignature,
  asyncHandler(async (req, res) => {
    if (!req.files || req.files.length === 0) {
      res.status(400);
      throw new Error('No image files uploaded.');
    }

    const folder = req.query.folder === 'categories' ? 'categories' : 'products';
    const urls = [];

    for (const file of req.files) {
      if (isCloudinaryConfigured()) {
        const cloudUrl = await uploadToCloudinary(file.path, `shopsphere/${folder}`);
        if (cloudUrl) {
          urls.push(cloudUrl);
          fs.unlink(file.path, () => {});
          continue;
        }
      }
      urls.push(`/uploads/${folder}/${file.filename}`);
    }

    res.status(201).json({
      success: true,
      message: `${urls.length} image(s) uploaded successfully.`,
      urls,
    });
  })
);

const newsletterRouter = express.Router();

newsletterRouter.post(
  '/',
  [body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email address')],
  validateRequest,
  asyncHandler(async (req, res) => {
    const { email } = req.body;
    const existing = await Newsletter.findOne({ email });
    if (existing) {
      return res.json({
        success: true,
        message: 'You are already subscribed to ShopSphere dispatches.',
      });
    }
    await Newsletter.create({ email });
    res.status(201).json({
      success: true,
      message: 'Welcome to ShopSphere. Use code WELCOME10 for 10% off your first order.',
    });
  })
);

module.exports = {
  uploadRouter,
  newsletterRouter,
};
