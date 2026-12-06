const Review = require('../models/Review');
const Product = require('../models/Product');
const Order = require('../models/Order');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Create or update a product review
// @route   POST /api/reviews
// @access  Private
const createReview = asyncHandler(async (req, res) => {
  const { productId, rating, title = '', comment } = req.body;

  const product = await Product.findById(productId);
  if (!product) {
    res.status(404);
    throw new Error('Product not found.');
  }

  const hasPurchased = await Order.exists({
    userId: req.user._id,
    orderStatus: { $ne: 'cancelled' },
    'itemsSnapshot.productId': productId,
  });

  let review = await Review.findOne({ userId: req.user._id, productId });
  let isUpdate = false;

  if (review) {
    review.rating = Number(rating);
    review.title = title.trim();
    review.comment = comment.trim();
    review.verifiedPurchase = Boolean(hasPurchased);
    await review.save();
    isUpdate = true;
  } else {
    review = await Review.create({
      userId: req.user._id,
      productId,
      rating: Number(rating),
      title: title.trim(),
      comment: comment.trim(),
      verifiedPurchase: Boolean(hasPurchased),
    });
  }

  await Review.recalculateProductRatings(productId);
  const updatedProduct = await Product.findById(productId).select('ratings');
  await review.populate('userId', 'name');

  res.status(isUpdate ? 200 : 201).json({
    success: true,
    message: isUpdate ? 'Your review has been updated.' : 'Thank you for your review!',
    review,
    ratings: updatedProduct.ratings,
  });
});

// @desc    Get all reviews for a product
// @route   GET /api/products/:id/reviews
// @access  Public
const getProductReviews = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const reviews = await Review.find({ productId: id })
    .populate('userId', 'name')
    .sort({ createdAt: -1 });

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => {
    const key = Math.min(5, Math.max(1, Math.round(r.rating)));
    distribution[key] += 1;
  });

  res.json({
    success: true,
    reviews,
    distribution,
    total: reviews.length,
  });
});

// @desc    Get featured customer reviews for home page
// @route   GET /api/reviews/featured
// @access  Public
const getFeaturedReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ rating: { $gte: 4 } })
    .populate('userId', 'name')
    .populate('productId', 'name slug images')
    .sort({ verifiedPurchase: -1, createdAt: -1 })
    .limit(6);

  res.json({
    success: true,
    reviews,
  });
});

module.exports = {
  createReview,
  getProductReviews,
  getFeaturedReviews,
};
