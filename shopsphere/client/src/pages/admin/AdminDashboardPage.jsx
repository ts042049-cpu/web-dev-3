import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingCart,
  Users,
  Package,
  AlertTriangle,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';
import api, { formatCurrency, resolveAssetUrl } from '../../services/api';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/dashboard');
      setData(res.data);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load admin dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl skeleton-shimmer" />
          ))}
        </div>
        <div className="h-72 rounded-xl skeleton-shimmer" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 rounded-xl bg-red-50 border border-red-200 text-center space-y-3">
        <p className="text-sm font-medium text-red-700">{error}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="px-4 py-2 rounded-lg bg-neutral-950 text-white text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  const { kpis, lowStockProducts, recentOrders, bestSellingProducts, salesChart, statusBreakdown } =
    data;
  const maxChartRev = Math.max(1, ...salesChart.map((d) => d.revenue));

  const kpiCards = [
    {
      label: 'Total Revenue',
      value: formatCurrency(kpis.totalRevenue),
      sub: 'Excludes cancelled orders',
      icon: IndianRupee,
    },
    {
      label: 'Total Orders',
      value: kpis.totalOrders,
      sub: `${statusBreakdown?.pending || 0} pending action`,
      icon: ShoppingCart,
    },
    {
      label: 'Registered Customers',
      value: kpis.totalCustomers,
      sub: 'Active shopper accounts',
      icon: Users,
    },
    {
      label: 'Catalog Products',
      value: kpis.totalProducts,
      sub: `${kpis.lowStockCount} low-stock alert(s)`,
      icon: Package,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-neutral-950">
            Dashboard Overview
          </h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Real-time revenue, inventory health, and fulfillment pipeline.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/admin/products"
            className="px-4 py-2 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800"
          >
            Manage Inventory
          </Link>
          <Link
            to="/admin/orders"
            className="px-4 py-2 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-neutral-900 hover:border-neutral-950"
          >
            Process Orders
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-neutral-200 bg-white p-5 shadow-soft"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  {card.label}
                </span>
                <span className="w-8 h-8 rounded-lg bg-neutral-950 text-champagne-300 border border-champagne-400/30 flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-bold text-neutral-950 tabular-nums">{card.value}</p>
              <p className="text-xs text-neutral-500 mt-1">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Sales Chart & Order Pipeline Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl border border-neutral-200 bg-white p-6 shadow-soft">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-base font-bold text-neutral-950">
                Revenue Trajectory
              </h2>
              <p className="text-xs text-neutral-500">Daily non-cancelled order revenue</p>
            </div>
            <TrendingUp className="w-4 h-4 text-neutral-400" />
          </div>

          {salesChart.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm text-neutral-400">
              No sales data recorded yet.
            </div>
          ) : (
            <div className="h-56 flex items-end gap-3 pt-4 border-b border-neutral-200 pb-2">
              {salesChart.map((point) => {
                const heightPct = Math.max(8, Math.round((point.revenue / maxChartRev) * 100));
                return (
                  <div
                    key={point.label}
                    className="flex-1 flex flex-col items-center justify-end h-full group"
                  >
                    <div className="text-[10px] font-semibold text-neutral-700 opacity-0 group-hover:opacity-100 transition-opacity mb-1 tabular-nums">
                      {formatCurrency(point.revenue)}
                    </div>
                    <div
                      className="w-full max-w-[44px] bg-gradient-to-t from-neutral-950 via-neutral-800 to-champagne-400 hover:brightness-110 rounded-t-md transition-all shadow-soft"
                      style={{ height: `${heightPct}%` }}
                      title={`${point.label}: ${formatCurrency(point.revenue)} (${point.orders} orders)`}
                    />
                    <span className="text-[11px] text-neutral-500 mt-2 tabular-nums">
                      {point.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Order Status Breakdown */}
        <div className="lg:col-span-4 rounded-xl border border-neutral-200 bg-white p-6 shadow-soft">
          <h2 className="font-display text-base font-bold text-neutral-950 mb-1">
            Order Pipeline
          </h2>
          <p className="text-xs text-neutral-500 mb-5">Distribution across fulfillment states</p>

          <div className="space-y-3.5">
            {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map(
              (status) => {
                const count = statusBreakdown?.[status] || 0;
                const pct =
                  kpis.totalOrders > 0 ? Math.round((count / kpis.totalOrders) * 100) : 0;
                return (
                  <div key={status}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium capitalize text-neutral-800">{status}</span>
                      <span className="text-neutral-500 tabular-nums">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          status === 'cancelled'
                            ? 'bg-red-500'
                            : status === 'delivered'
                              ? 'bg-emerald-600'
                              : 'bg-neutral-950'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </div>
      </div>

      {/* Best Selling Products & Low-Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Best Selling Products */}
        <div className="lg:col-span-7 rounded-xl border border-neutral-200 bg-white p-6 shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-neutral-950">
              Best-Selling Products
            </h2>
            <Link
              to="/admin/products"
              className="text-xs font-semibold text-neutral-600 hover:text-neutral-950 inline-flex items-center gap-1"
            >
              <span>All Products</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-neutral-100">
            {bestSellingProducts.map((prod) => (
              <div key={prod._id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={resolveAssetUrl(prod.images?.[0])}
                    alt={prod.name}
                    className="w-11 h-11 rounded-lg object-cover bg-neutral-100 border border-neutral-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-neutral-950 truncate">{prod.name}</p>
                    <p className="text-xs text-neutral-500">
                      {prod.category?.name} · {formatCurrency(prod.price)}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-neutral-950 tabular-nums">
                    {prod.soldCount} sold
                  </p>
                  <p className="text-xs text-neutral-500 tabular-nums">{prod.stock} in stock</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Low Stock Alert Panel */}
        <div className="lg:col-span-5 rounded-xl border border-neutral-200 bg-white p-6 shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <h2 className="font-display text-base font-bold text-neutral-950">
                Low-Stock Alerts (&le; 10)
              </h2>
            </div>
            <Link
              to="/admin/products"
              className="text-xs font-semibold text-neutral-600 hover:text-neutral-950"
            >
              Restock
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <p className="text-sm text-neutral-500 py-8 text-center">
              All active inventory levels are healthy.
            </p>
          ) : (
            <div className="divide-y divide-neutral-100">
              {lowStockProducts.map((prod) => (
                <div key={prod._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={resolveAssetUrl(prod.images?.[0])}
                      alt={prod.name}
                      className="w-10 h-10 rounded-lg object-cover bg-neutral-100 border border-neutral-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-neutral-950 truncate">{prod.name}</p>
                      <p className="text-xs text-neutral-500">{prod.brand}</p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums shrink-0 ${
                      prod.stock === 0
                        ? 'bg-red-50 text-red-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {prod.stock} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-xl border border-neutral-200 bg-white shadow-soft overflow-hidden">
        <div className="p-6 border-b border-neutral-200 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-neutral-950">Recent Orders</h2>
          <Link
            to="/admin/orders"
            className="text-xs font-semibold text-neutral-600 hover:text-neutral-950 inline-flex items-center gap-1"
          >
            <span>Manage All Orders</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-xs uppercase tracking-wider text-neutral-500">
              <tr>
                <th className="py-3 px-6 font-semibold">Order</th>
                <th className="py-3 px-6 font-semibold">Customer</th>
                <th className="py-3 px-6 font-semibold">Date</th>
                <th className="py-3 px-6 font-semibold">Payment</th>
                <th className="py-3 px-6 font-semibold">Status</th>
                <th className="py-3 px-6 font-semibold text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {recentOrders.map((order) => (
                <tr key={order._id} className="hover:bg-neutral-50/70">
                  <td className="py-3.5 px-6 font-mono text-xs font-bold text-neutral-950">
                    {order.orderNumber}
                  </td>
                  <td className="py-3.5 px-6">
                    <p className="font-medium text-neutral-900">
                      {order.userId?.name || order.addressSnapshot?.fullName}
                    </p>
                    <p className="text-xs text-neutral-500">{order.userId?.email}</p>
                  </td>
                  <td className="py-3.5 px-6 text-xs text-neutral-500">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3.5 px-6 text-xs capitalize text-neutral-700">
                    {order.paymentStatus}
                  </td>
                  <td className="py-3.5 px-6">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize bg-neutral-100 text-neutral-900">
                      {order.orderStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-6 text-right font-semibold text-neutral-950 tabular-nums">
                    {formatCurrency(order.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
