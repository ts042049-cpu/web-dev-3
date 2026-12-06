const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { calculateOrderTotals, PROMO_CODES } = require('../utils/promoCodes');
const { escapeRegex } = require('../utils/regex');
const { resolveVariantPricing } = require('../utils/variantPricing');

const generateOrderNumber = () => {
  const year = new Date().getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `SS-${year}-${rand}`;
};

// @desc    Validate a promo code against current cart subtotal
// @route   POST /api/orders/validate-promo
// @access  Private
const validatePromoCode = asyncHandler(async (req, res) => {
  const { promoCode, subtotal = 0 } = req.body;
  const code = String(promoCode || '').trim().toUpperCase();
  const promo = PROMO_CODES[code];

  if (!promo) {
    res.status(400);
    throw new Error('Invalid promo code. Try WELCOME10, SPHERE20, or FLAT500.');
  }

  if (Number(subtotal) < promo.minSubtotal) {
    res.status(400);
    throw new Error(`Promo code ${promo.code} requires a minimum subtotal of ₹${promo.minSubtotal}.`);
  }

  res.json({
    success: true,
    promo,
    message: `Promo ${promo.code} applied (${promo.description}).`,
  });
});

// @desc    Create a new order from user's cart
// @route   POST /api/orders
// @access  Private
const createOrder = asyncHandler(async (req, res) => {
  const {
    addressId,
    address,
    addressFallback,
    saveAddress = false,
    paymentMethod = 'mock_card',
    promoCode = '',
  } = req.body;

  // Resolve shipping address (supports matching by subdocument _id or synced street+postalCode fallback)
  let resolvedAddress = null;
  if (addressId) {
    let found = req.user.addresses.id(addressId);
    if (!found && addressFallback?.street && addressFallback?.postalCode) {
      const targetStreet = String(addressFallback.street).trim().toLowerCase();
      const targetPostal = String(addressFallback.postalCode).trim().toLowerCase();
      found = req.user.addresses.find(
        (a) =>
          String(a.street || '').trim().toLowerCase() === targetStreet &&
          String(a.postalCode || '').trim().toLowerCase() === targetPostal
      );
    }
    if (!found) {
      res.status(404);
      throw new Error('Selected saved address was not found.');
    }
    resolvedAddress = {
      label: found.label || 'Home',
      fullName: found.fullName,
      phone: found.phone,
      street: found.street,
      city: found.city,
      state: found.state,
      postalCode: found.postalCode,
      country: found.country,
    };
  } else if (address) {
    const requiredFields = ['fullName', 'phone', 'street', 'city', 'state', 'postalCode'];
    for (const field of requiredFields) {
      if (!address[field] || !String(address[field]).trim()) {
        res.status(400);
        throw new Error(`Shipping ${field} is required.`);
      }
    }
    resolvedAddress = {
      label: address.label || 'Home',
      fullName: String(address.fullName).trim(),
      phone: String(address.phone).trim(),
      street: String(address.street).trim(),
      city: String(address.city).trim(),
      state: String(address.state).trim(),
      postalCode: String(address.postalCode).trim(),
      country: String(address.country || 'United States').trim(),
    };

    if (saveAddress) {
      const userDoc = await User.findById(req.user._id);
      if (userDoc) {
        if (userDoc.addresses.length === 0) {
          resolvedAddress.isDefault = true;
        }
        userDoc.addresses.push(resolvedAddress);
        await userDoc.save();
      }
    }
  } else {
    res.status(400);
    throw new Error('Please select or enter a delivery address.');
  }

  // Load persisted cart from MongoDB
  const cart = await Cart.findOne({ userId: req.user._id }).populate('items.productId');
  if (!cart || cart.items.length === 0) {
    res.status(400);
    throw new Error('Your shopping cart is empty.');
  }

  // Validate stock & build authoritative snapshot using database prices
  const itemsSnapshot = [];
  for (const cartItem of cart.items) {
    const product = cartItem.productId;
    if (!product || product.status !== 'active') {
      res.status(400);
      throw new Error('One or more items in your cart are no longer available.');
    }
    if (product.stock < cartItem.quantity) {
      res.status(400);
      throw new Error(
        `Insufficient stock for "${product.name}". Available: ${product.stock}, Requested: ${cartItem.quantity}.`
      );
    }
    const variant = resolveVariantPricing(product, cartItem.selectedSize);
    itemsSnapshot.push({
      productId: product._id,
      name: product.name,
      image: product.images[0],
      brand: product.brand,
      price: variant.price,
      originalPrice: variant.originalPrice || variant.price,
      quantity: cartItem.quantity,
      selectedSize: variant.label || cartItem.selectedSize || '',
      selectedWeight: variant.weight || cartItem.selectedWeight || '',
      selectedColor: cartItem.selectedColor || '',
    });
  }

  // Atomically decrement stock and rollback if any concurrent conflict occurs
  const decremented = [];
  try {
    for (const item of itemsSnapshot) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.productId, stock: { $gte: item.quantity }, status: 'active' },
        { $inc: { stock: -item.quantity, soldCount: item.quantity } },
        { new: true }
      );
      if (!updated) {
        throw new Error(`"${item.name}" just went out of stock. Please review your cart.`);
      }
      decremented.push(item);
    }
  } catch (err) {
    // Rollback previously decremented items
    for (const doneItem of decremented) {
      await Product.findByIdAndUpdate(doneItem.productId, {
        $inc: { stock: doneItem.quantity, soldCount: -doneItem.quantity },
      });
    }
    res.status(400);
    throw err;
  }

  const totals = calculateOrderTotals(itemsSnapshot, promoCode);
  const isInstantMockPayment = paymentMethod === 'mock_card' || paymentMethod === 'mock_upi';

  const paymentStatus = isInstantMockPayment ? 'paid' : 'pending';
  const orderStatus = isInstantMockPayment ? 'confirmed' : 'pending';
  const statusHistory = isInstantMockPayment
    ? [
        { status: 'pending', note: 'Order placed', updatedAt: new Date() },
        {
          status: 'confirmed',
          note: `Mock payment verified (${paymentMethod === 'mock_card' ? 'Test Card' : 'Instant Pay'})`,
          updatedAt: new Date(),
        },
      ]
    : [{ status: 'pending', note: 'Order placed with Cash on Delivery', updatedAt: new Date() }];

  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    userId: req.user._id,
    itemsSnapshot,
    addressSnapshot: resolvedAddress,
    subtotal: totals.subtotal,
    shipping: totals.shipping,
    discount: totals.discount,
    promoCode: totals.promoCode,
    total: totals.total,
    paymentMethod,
    paymentStatus,
    orderStatus,
    statusHistory,
  });

  // Clear persisted cart
  cart.items = [];
  await cart.save();

  res.status(201).json({
    success: true,
    message: 'Order placed successfully.',
    order,
  });
});

// @desc    Get authenticated customer's orders
// @route   GET /api/orders/my-orders
// @access  Private
const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
  res.json({
    success: true,
    orders,
  });
});

// @desc    Get single order details with ownership check
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('userId', 'name email phone');
  if (!order) {
    res.status(404);
    throw new Error('Order not found.');
  }

  const isOwner = order.userId && String(order.userId._id) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Access denied. You do not have permission to view this order.');
  }

  res.json({
    success: true,
    order,
  });
});

// @desc    Customer cancels eligible order (pending or confirmed)
// @route   PATCH /api/orders/:id/cancel
// @access  Private
const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error('Order not found.');
  }

  if (String(order.userId) !== String(req.user._id) && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Access denied.');
  }

  if (!['pending', 'confirmed'].includes(order.orderStatus)) {
    res.status(400);
    throw new Error(
      `Orders in "${order.orderStatus}" status can no longer be cancelled.`
    );
  }

  for (const item of order.itemsSnapshot) {
    await Product.findByIdAndUpdate(item.productId, {
      $inc: { stock: item.quantity, soldCount: -item.quantity },
    });
  }

  order.orderStatus = 'cancelled';
  if (order.paymentStatus === 'paid') {
    order.paymentStatus = 'refunded';
  }
  order.statusHistory.push({
    status: 'cancelled',
    note:
      typeof req.body.reason === 'string' && req.body.reason.trim()
        ? req.body.reason.trim().slice(0, 200)
        : 'Cancelled by customer',
    updatedAt: new Date(),
  });
  await order.save();

  res.json({
    success: true,
    message: 'Order cancelled and inventory restored.',
    order,
  });
});

// @desc    Admin get all orders
// @route   GET /api/admin/orders
// @access  Private/Admin
const getAllOrdersAdmin = asyncHandler(async (req, res) => {
  const { status, search, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status && status !== 'all') {
    filter.orderStatus = status;
  }
  if (search && search.trim()) {
    filter.orderNumber = new RegExp(escapeRegex(search.trim()), 'i');
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    orders,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

// @desc    Admin update order status & payment status
// @route   PATCH /api/admin/orders/:id/status
// @access  Private/Admin
const updateOrderStatusAdmin = asyncHandler(async (req, res) => {
  const { orderStatus, paymentStatus, note = '' } = req.body;
  const order = await Order.findById(req.params.id).populate('userId', 'name email phone');
  if (!order) {
    res.status(404);
    throw new Error('Order not found.');
  }

  const allowedStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
  if (orderStatus && !allowedStatuses.includes(orderStatus)) {
    res.status(400);
    throw new Error('Invalid order status.');
  }

  const prevStatus = order.orderStatus;

  if (prevStatus === 'cancelled' && orderStatus && orderStatus !== 'cancelled') {
    res.status(400);
    throw new Error('Cancelled orders cannot be reopened after inventory has been restored.');
  }

  if (orderStatus && orderStatus !== prevStatus) {
    if (orderStatus === 'cancelled' && prevStatus !== 'cancelled') {
      for (const item of order.itemsSnapshot) {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: { stock: item.quantity, soldCount: -item.quantity },
        });
      }
      if (order.paymentStatus === 'paid') {
        order.paymentStatus = 'refunded';
      }
    }

    order.orderStatus = orderStatus;
    if (orderStatus === 'delivered' && order.paymentMethod === 'cod' && !paymentStatus) {
      order.paymentStatus = 'paid';
    }

    order.statusHistory.push({
      status: orderStatus,
      note: note || `Order marked as ${orderStatus} by admin`,
      updatedAt: new Date(),
    });
  }

  if (paymentStatus && ['pending', 'paid', 'refunded', 'failed'].includes(paymentStatus)) {
    order.paymentStatus = paymentStatus;
  }

  await order.save();

  res.json({
    success: true,
    message: `Order updated to ${order.orderStatus}.`,
    order,
  });
});

module.exports = {
  validatePromoCode,
  createOrder,
  getMyOrders,
  getOrderById,
  cancelMyOrder,
  getAllOrdersAdmin,
  updateOrderStatusAdmin,
};
