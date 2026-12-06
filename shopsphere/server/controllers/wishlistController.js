const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');

const fetchPopulatedWishlist = async (userId) => {
  let wishlist = await Wishlist.findOne({ userId }).populate({
    path: 'productIds',
    select: 'name slug price originalPrice images stock brand ratings variants status category',
    populate: { path: 'category', select: 'name slug' },
  });

  if (!wishlist) {
    wishlist = await Wishlist.create({ userId, productIds: [] });
  }

  const activeProducts = wishlist.productIds.filter((p) => p && p.status === 'active');
  return {
    wishlistId: wishlist._id,
    products: activeProducts,
  };
};

// @desc    Get user wishlist
// @route   GET /api/wishlist
// @access  Private
const getWishlist = asyncHandler(async (req, res) => {
  const data = await fetchPopulatedWishlist(req.user._id);
  res.json({ success: true, ...data });
});

// @desc    Add product to wishlist
// @route   POST /api/wishlist
// @access  Private
const addToWishlist = asyncHandler(async (req, res) => {
  const { productId, productSlug = '' } = req.body;
  let product = await Product.findById(productId);
  if ((!product || product.status !== 'active') && productSlug) {
    product = await Product.findOne({
      slug: String(productSlug).trim().toLowerCase(),
      status: 'active',
    });
  }
  if (!product || product.status !== 'active') {
    res.status(404);
    throw new Error('Product not found.');
  }

  await Wishlist.findOneAndUpdate(
    { userId: req.user._id },
    { $addToSet: { productIds: product._id } },
    { upsert: true, new: true }
  );

  const data = await fetchPopulatedWishlist(req.user._id);
  res.status(201).json({
    success: true,
    message: 'Saved to wishlist.',
    ...data,
  });
});

// @desc    Remove product from wishlist
// @route   DELETE /api/wishlist/:productId
// @access  Private
const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  await Wishlist.findOneAndUpdate(
    { userId: req.user._id },
    { $pull: { productIds: productId } }
  );

  const data = await fetchPopulatedWishlist(req.user._id);
  res.json({
    success: true,
    message: 'Removed from wishlist.',
    ...data,
  });
});

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
};
