const Cart = require('../models/Cart');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const { calculateOrderTotals } = require('../utils/promoCodes');
const { resolveVariantPricing } = require('../utils/variantPricing');

const populateAndSummarizeCart = async (userId) => {
  let cart = await Cart.findOne({ userId }).populate({
    path: 'items.productId',
    select: 'name slug price originalPrice images stock brand variants status',
  });

  if (!cart) {
    cart = await Cart.create({ userId, items: [] });
  }

  // Filter out items whose product was deleted or archived
  const validItems = cart.items.filter(
    (item) => item.productId && item.productId.status === 'active'
  );
  if (validItems.length !== cart.items.length) {
    cart.items = validItems.map((i) => ({
      _id: i._id,
      productId: i.productId._id,
      quantity: i.quantity,
      selectedSize: i.selectedSize,
      selectedColor: i.selectedColor,
    }));
    await cart.save();
    await cart.populate({
      path: 'items.productId',
      select: 'name slug price originalPrice images stock brand variants status',
    });
  }

  const normalizedItems = cart.items.map((item) => {
    const product = item.productId;
    const variant = resolveVariantPricing(product, item.selectedSize);
    const price = variant.price;
    const originalPrice = variant.originalPrice || price;
    return {
      _id: item._id,
      product,
      quantity: item.quantity,
      selectedSize: variant.label || item.selectedSize,
      selectedWeight: variant.weight || item.selectedWeight || '',
      selectedColor: item.selectedColor,
      unitPrice: price,
      unitOriginalPrice: originalPrice,
      lineTotal: Number((price * item.quantity).toFixed(2)),
      lineSavings: Number(((originalPrice - price) * item.quantity).toFixed(2)),
    };
  });

  const totalsInput = normalizedItems.map((i) => ({
    price: i.unitPrice,
    quantity: i.quantity,
  }));
  const totals = calculateOrderTotals(totalsInput);
  const itemSavings = Number(
    normalizedItems.reduce((sum, i) => sum + Math.max(0, i.lineSavings), 0).toFixed(2)
  );
  const itemCount = normalizedItems.reduce((sum, i) => sum + i.quantity, 0);

  return {
    cart: {
      _id: cart._id,
      userId: cart.userId,
      items: normalizedItems,
    },
    summary: {
      itemCount,
      subtotal: totals.subtotal,
      shipping: totals.shipping,
      total: totals.total,
      itemSavings,
      freeShippingThreshold: totals.freeShippingThreshold,
    },
  };
};

// @desc    Get logged-in user's cart
// @route   GET /api/cart
// @access  Private
const getCart = asyncHandler(async (req, res) => {
  const data = await populateAndSummarizeCart(req.user._id);
  res.json({ success: true, ...data });
});

// @desc    Add item to cart
// @route   POST /api/cart
// @access  Private
const addToCart = asyncHandler(async (req, res) => {
  const { productId, productSlug = '', quantity = 1, selectedSize = '', selectedColor = '' } = req.body;
  const qty = Math.max(1, parseInt(quantity, 10) || 1);

  let product = await Product.findById(productId);
  if ((!product || product.status !== 'active') && productSlug) {
    product = await Product.findOne({
      slug: String(productSlug).trim().toLowerCase(),
      status: 'active',
    });
  }
  if (!product || product.status !== 'active') {
    res.status(404);
    throw new Error('Product not found or no longer available.');
  }

  if (product.stock < 1) {
    res.status(400);
    throw new Error('This product is currently out of stock.');
  }

  let cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    cart = new Cart({ userId: req.user._id, items: [] });
  }

  const variant = resolveVariantPricing(product, selectedSize);
  const sizeNormalized = String(variant.label || selectedSize || '').trim();
  const weightNormalized = String(variant.weight || '').trim();
  const colorNormalized = String(selectedColor || '').trim();

  const existingIndex = cart.items.findIndex(
    (item) =>
      String(item.productId) === String(product._id) &&
      item.selectedSize === sizeNormalized &&
      item.selectedColor === colorNormalized
  );

  if (existingIndex > -1) {
    const newQty = cart.items[existingIndex].quantity + qty;
    if (newQty > product.stock) {
      res.status(400);
      throw new Error(`Only ${product.stock} unit(s) available in stock.`);
    }
    cart.items[existingIndex].quantity = newQty;
    cart.items[existingIndex].selectedWeight = weightNormalized;
  } else {
    if (qty > product.stock) {
      res.status(400);
      throw new Error(`Only ${product.stock} unit(s) available in stock.`);
    }
    cart.items.push({
      productId: product._id,
      quantity: qty,
      selectedSize: sizeNormalized,
      selectedWeight: weightNormalized,
      selectedColor: colorNormalized,
    });
  }

  await cart.save();
  const data = await populateAndSummarizeCart(req.user._id);

  res.status(201).json({
    success: true,
    message: 'Added to cart.',
    ...data,
  });
});

// @desc    Update cart item quantity
// @route   PUT /api/cart/:itemId
// @access  Private
const updateCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const quantity = parseInt(req.body.quantity, 10);

  if (!Number.isInteger(quantity) || quantity < 1) {
    res.status(400);
    throw new Error('Quantity must be at least 1.');
  }

  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    res.status(404);
    throw new Error('Cart not found.');
  }

  const item = cart.items.id(itemId);
  if (!item) {
    res.status(404);
    throw new Error('Cart item not found.');
  }

  const product = await Product.findById(item.productId);
  if (!product || product.status !== 'active') {
    res.status(404);
    throw new Error('Product is no longer available.');
  }

  if (quantity > product.stock) {
    res.status(400);
    throw new Error(`Only ${product.stock} unit(s) available in stock.`);
  }

  item.quantity = quantity;
  await cart.save();

  const data = await populateAndSummarizeCart(req.user._id);
  res.json({
    success: true,
    message: 'Cart updated.',
    ...data,
  });
});

// @desc    Remove item from cart
// @route   DELETE /api/cart/:itemId
// @access  Private
const removeCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    res.status(404);
    throw new Error('Cart not found.');
  }

  const item = cart.items.id(itemId);
  if (!item) {
    res.status(404);
    throw new Error('Cart item not found.');
  }

  item.deleteOne();
  await cart.save();

  const data = await populateAndSummarizeCart(req.user._id);
  res.json({
    success: true,
    message: 'Item removed from cart.',
    ...data,
  });
});

// @desc    Clear cart
// @route   DELETE /api/cart
// @access  Private
const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate({ userId: req.user._id }, { $set: { items: [] } }, { upsert: true });
  const data = await populateAndSummarizeCart(req.user._id);
  res.json({
    success: true,
    message: 'Cart cleared.',
    ...data,
  });
});

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
