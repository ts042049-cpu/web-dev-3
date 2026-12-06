const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Category = require('../models/Category');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Admin analytics & dashboard overview
// @route   GET /api/admin/dashboard
// @access  Private/Admin
const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const [
    revenueStats,
    totalOrders,
    totalCustomers,
    totalProducts,
    totalCategories,
    lowStockProducts,
    recentOrders,
    bestSellingProducts,
    monthlyRevenueRaw,
    statusBreakdownRaw,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'cancelled' } } },
      { $group: { _id: null, totalRevenue: { $sum: '$total' } } },
    ]),
    Order.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments(),
    Category.countDocuments(),
    Product.find({ stock: { $lte: 10 }, status: 'active' })
      .populate('category', 'name')
      .sort({ stock: 1 })
      .limit(8),
    Order.find()
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(8),
    Product.find({ status: 'active' })
      .populate('category', 'name')
      .sort({ soldCount: -1 })
      .limit(6),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' },
          },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
      { $limit: 14 },
    ]),
    Order.aggregate([
      { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
    ]),
  ]);

  const totalRevenue = revenueStats[0] ? Number(revenueStats[0].totalRevenue.toFixed(2)) : 0;

  const salesChart = monthlyRevenueRaw.map((entry) => ({
    label: `${entry._id.month}/${entry._id.day}`,
    revenue: Number(entry.revenue.toFixed(2)),
    orders: entry.orders,
  }));

  const statusBreakdown = statusBreakdownRaw.reduce((acc, row) => {
    acc[row._id] = row.count;
    return acc;
  }, {});

  res.json({
    success: true,
    kpis: {
      totalRevenue,
      totalOrders,
      totalCustomers,
      totalProducts,
      totalCategories,
      lowStockCount: lowStockProducts.length,
    },
    lowStockProducts,
    recentOrders,
    bestSellingProducts,
    salesChart,
    statusBreakdown,
  });
});

module.exports = {
  getDashboardAnalytics,
};
