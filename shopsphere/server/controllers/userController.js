const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Order = require('../models/Order');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex } = require('../utils/regex');
const { signToken } = require('../utils/jwt');

// @desc    Get current user profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

// @desc    Update current user profile (and optional addresses)
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    res.status(404);
    throw new Error('User not found.');
  }

  const { name, phone } = req.body;
  if (name !== undefined) user.name = String(name).trim().slice(0, 80);
  if (phone !== undefined) user.phone = String(phone).trim().slice(0, 30);

  await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: user.toJSON(),
  });
});

// @desc    Change user password
// @route   PUT /api/users/change-password
// @access  Private
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  if (!user) {
    res.status(404);
    throw new Error('User not found.');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    res.status(400);
    throw new Error('Current password is incorrect.');
  }

  const salt = await bcrypt.genSalt(10);
  user.passwordHash = await bcrypt.hash(newPassword, salt);
  user.passwordChangedAt = new Date();
  await user.save();

  const token = signToken(user);

  res.json({
    success: true,
    message: 'Password updated successfully.',
    token,
  });
});

// @desc    Add a new delivery address
// @route   POST /api/users/addresses
// @access  Private
const addAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const { label = 'Home', fullName, phone, street, city, state, postalCode, country = 'United States', isDefault = false } =
    req.body;

  if (isDefault || user.addresses.length === 0) {
    user.addresses.forEach((addr) => {
      addr.isDefault = false;
    });
  }

  user.addresses.push({
    label,
    fullName,
    phone,
    street,
    city,
    state,
    postalCode,
    country,
    isDefault: isDefault || user.addresses.length === 0,
  });

  await user.save();
  res.status(201).json({
    success: true,
    message: 'Address saved.',
    user: user.toJSON(),
  });
});

// @desc    Update an existing delivery address
// @route   PUT /api/users/addresses/:addressId
// @access  Private
const updateAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const address = user.addresses.id(req.params.addressId);
  if (!address) {
    res.status(404);
    throw new Error('Address not found.');
  }

  const fields = ['label', 'fullName', 'phone', 'street', 'city', 'state', 'postalCode', 'country'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) address[f] = req.body[f];
  });

  if (req.body.isDefault) {
    user.addresses.forEach((addr) => {
      addr.isDefault = String(addr._id) === String(address._id);
    });
  }

  await user.save();
  res.json({
    success: true,
    message: 'Address updated.',
    user: user.toJSON(),
  });
});

// @desc    Delete a delivery address
// @route   DELETE /api/users/addresses/:addressId
// @access  Private
const deleteAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const address = user.addresses.id(req.params.addressId);
  if (!address) {
    res.status(404);
    throw new Error('Address not found.');
  }

  const wasDefault = address.isDefault;
  address.deleteOne();
  if (wasDefault && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }

  await user.save();
  res.json({
    success: true,
    message: 'Address removed.',
    user: user.toJSON(),
  });
});

// @desc    Admin list all registered customers
// @route   GET /api/admin/users
// @access  Private/Admin
const getAllUsersAdmin = asyncHandler(async (req, res) => {
  const { search, role = 'customer', status } = req.query;
  const filter = {};
  if (role && role !== 'all') filter.role = role;
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 });
  const orderStats = await Order.aggregate([
    {
      $group: {
        _id: '$userId',
        orderCount: { $sum: 1 },
        totalSpent: {
          $sum: { $cond: [{ $ne: ['$orderStatus', 'cancelled'] }, '$total', 0] },
        },
      },
    },
  ]);

  const statsMap = new Map(orderStats.map((s) => [String(s._id), s]));

  const enrichedUsers = users.map((u) => {
    const stats = statsMap.get(String(u._id)) || { orderCount: 0, totalSpent: 0 };
    return {
      ...u.toJSON(),
      orderCount: stats.orderCount,
      totalSpent: Number(stats.totalSpent.toFixed(2)),
    };
  });

  res.json({
    success: true,
    users: enrichedUsers,
  });
});

// @desc    Admin view customer profile and their orders
// @route   GET /api/admin/users/:id
// @access  Private/Admin
const getUserDetailsAdmin = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('Customer not found.');
  }

  const orders = await Order.find({ userId: user._id }).sort({ createdAt: -1 });

  res.json({
    success: true,
    user: user.toJSON(),
    orders,
  });
});

// @desc    Admin activate or deactivate customer account
// @route   PATCH /api/admin/users/:id/status
// @access  Private/Admin
const toggleUserStatusAdmin = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('User not found.');
  }

  if (String(user._id) === String(req.user._id)) {
    res.status(400);
    throw new Error('You cannot deactivate your own admin account.');
  }

  user.isActive = typeof req.body.isActive === 'boolean' ? req.body.isActive : !user.isActive;
  await user.save();

  res.json({
    success: true,
    message: `Account ${user.isActive ? 'activated' : 'deactivated'} successfully.`,
    user: user.toJSON(),
  });
});

module.exports = {
  getUserProfile,
  updateUserProfile,
  changePassword,
  addAddress,
  updateAddress,
  deleteAddress,
  getAllUsersAdmin,
  getUserDetailsAdmin,
  toggleUserStatusAdmin,
};
