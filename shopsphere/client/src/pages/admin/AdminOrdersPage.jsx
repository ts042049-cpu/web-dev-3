import { useCallback, useEffect, useState } from 'react';
import { Search, Eye, X } from 'lucide-react';
import api, { formatCurrency, resolveAssetUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { TableRowSkeleton } from '../../components/Skeletons';

const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
const PAYMENT_STATUSES = ['pending', 'paid', 'refunded', 'failed'];

export default function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [nextOrderStatus, setNextOrderStatus] = useState('');
  const [nextPaymentStatus, setNextPaymentStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [updating, setUpdating] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/orders', {
        params: {
          limit: 50,
          ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      });
      setOrders(data.orders || []);
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not load orders.', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, showToast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const openOrderModal = (order) => {
    setSelectedOrder(order);
    setNextOrderStatus(order.orderStatus);
    setNextPaymentStatus(order.paymentStatus);
    setStatusNote('');
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setUpdating(true);
    try {
      const { data } = await api.patch(`/admin/orders/${selectedOrder._id}/status`, {
        orderStatus: nextOrderStatus,
        paymentStatus: nextPaymentStatus,
        note: statusNote,
      });
      setOrders((prev) => prev.map((o) => (o._id === selectedOrder._id ? data.order : o)));
      setSelectedOrder(data.order);
      showToast(data.message);
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to update order status.', 'error');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-neutral-950">
          Order Management
        </h1>
        <p className="text-sm text-neutral-500 mt-0.5">
          Confirm customer orders, dispatch shipments, update delivery milestones, and verify payments.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order number (e.g. SS-2026...)"
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-neutral-200 bg-white text-sm outline-none focus:border-neutral-950"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3 rounded-lg border border-neutral-200 bg-white text-sm outline-none focus:border-neutral-950 capitalize"
        >
          <option value="all">All Order Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Orders Table */}
      <div className="rounded-xl border border-neutral-200 bg-white shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-xs uppercase tracking-wider text-neutral-500">
              <tr>
                <th className="py-3.5 px-5 font-semibold">Order #</th>
                <th className="py-3.5 px-4 font-semibold">Customer</th>
                <th className="py-3.5 px-4 font-semibold">Date</th>
                <th className="py-3.5 px-4 font-semibold">Payment</th>
                <th className="py-3.5 px-4 font-semibold">Order Status</th>
                <th className="py-3.5 px-4 font-semibold">Total</th>
                <th className="py-3.5 px-5 font-semibold text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <TableRowSkeleton cols={7} rows={6} />
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-neutral-500">
                    No orders matched your filter.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order._id} className="hover:bg-neutral-50/70">
                    <td className="py-3.5 px-5 font-mono text-xs font-bold text-neutral-950">
                      {order.orderNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-neutral-950">
                        {order.userId?.name || order.addressSnapshot?.fullName}
                      </p>
                      <p className="text-xs text-neutral-500">{order.userId?.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-500">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                          order.paymentStatus === 'paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : order.paymentStatus === 'refunded'
                              ? 'bg-neutral-100 text-neutral-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                          order.orderStatus === 'delivered'
                            ? 'bg-emerald-50 text-emerald-700'
                            : order.orderStatus === 'cancelled'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-neutral-950 text-white'
                        }`}
                      >
                        {order.orderStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-neutral-950 tabular-nums">
                      {formatCurrency(order.total)}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => openOrderModal(order)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-semibold text-neutral-800 hover:border-neutral-950"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail & Status Update Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-neutral-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-neutral-200 flex items-center justify-between z-10">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Order Details
                </span>
                <h2 className="font-mono text-lg font-bold text-neutral-950">
                  {selectedOrder.orderNumber}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg hover:bg-neutral-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-neutral-50 border border-neutral-200 text-xs">
                <div>
                  <p className="font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                    Customer &amp; Shipping
                  </p>
                  <p className="text-sm font-semibold text-neutral-950">
                    {selectedOrder.addressSnapshot?.fullName}
                  </p>
                  <p className="text-neutral-600">{selectedOrder.userId?.email}</p>
                  <p className="text-neutral-600 mt-1">{selectedOrder.addressSnapshot?.street}</p>
                  <p className="text-neutral-600">
                    {selectedOrder.addressSnapshot?.city}, {selectedOrder.addressSnapshot?.state}{' '}
                    {selectedOrder.addressSnapshot?.postalCode}
                  </p>
                </div>
                <div>
                  <p className="font-semibold uppercase tracking-wider text-neutral-500 mb-1">
                    Financial Summary
                  </p>
                  <p className="text-neutral-600">
                    Subtotal: {formatCurrency(selectedOrder.subtotal)}
                  </p>
                  <p className="text-neutral-600">
                    Discount: -{formatCurrency(selectedOrder.discount)}
                  </p>
                  <p className="text-neutral-600">
                    Shipping: {formatCurrency(selectedOrder.shipping)}
                  </p>
                  <p className="text-sm font-bold text-neutral-950 mt-1">
                    Total: {formatCurrency(selectedOrder.total)}
                  </p>
                  <p className="text-neutral-500 mt-1 uppercase">
                    Method: {selectedOrder.paymentMethod.replace('_', ' ')}
                  </p>
                </div>
              </div>

              {/* Items */}
              <div className="divide-y divide-neutral-100 border border-neutral-200 rounded-xl">
                {selectedOrder.itemsSnapshot.map((item, idx) => (
                  <div key={idx} className="p-3.5 flex items-center gap-3.5">
                    <img
                      src={resolveAssetUrl(item.image)}
                      alt={item.name}
                      className="w-12 h-12 rounded-lg object-cover bg-neutral-100 border border-neutral-200"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-neutral-950 truncate">{item.name}</p>
                      <p className="text-xs text-neutral-500">
                        Qty {item.quantity} × {formatCurrency(item.price)}
                        {item.selectedColor ? ` · ${item.selectedColor}` : ''}
                        {item.selectedSize ? ` · ${item.selectedSize}` : ''}
                        {item.selectedWeight ? ` · ${item.selectedWeight}` : ''}
                      </p>
                    </div>
                    <span className="text-sm font-semibold tabular-nums">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Update Order Status Form */}
              <form
                onSubmit={handleUpdateStatus}
                className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/70 space-y-4"
              >
                <h3 className="text-sm font-bold text-neutral-950">Update Fulfillment &amp; Payment</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Order Status
                    </label>
                    <select
                      value={nextOrderStatus}
                      disabled={selectedOrder.orderStatus === 'cancelled'}
                      onChange={(e) => setNextOrderStatus(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-sm capitalize disabled:bg-neutral-100 disabled:text-neutral-500 disabled:cursor-not-allowed"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    {selectedOrder.orderStatus === 'cancelled' && (
                      <p className="text-[11px] text-neutral-500 mt-1">
                        Cancelled orders are locked after inventory restoration.
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Payment Status
                    </label>
                    <select
                      value={nextPaymentStatus}
                      onChange={(e) => setNextPaymentStatus(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-sm capitalize"
                    >
                      {PAYMENT_STATUSES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Audit Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="e.g. Dispatched via DHL Express #8912"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="submit"
                    disabled={updating}
                    className="px-5 py-2.5 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 disabled:opacity-50"
                  >
                    {updating ? 'Updating...' : 'Save Order Status'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
