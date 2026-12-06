import { useCallback, useEffect, useState } from 'react';
import { Search, Eye, ShieldAlert, CheckCircle2, X } from 'lucide-react';
import api, { formatCurrency } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { TableRowSkeleton } from '../../components/Skeletons';

export default function AdminCustomersPage() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [detailModal, setDetailModal] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/users', {
        params: {
          role: 'customer',
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
        },
      });
      setCustomers(data.users || []);
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not load customers.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, showToast]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleToggleAccountStatus = async (customer) => {
    const nextState = !customer.isActive;
    try {
      const { data } = await api.patch(`/admin/users/${customer._id}/status`, {
        isActive: nextState,
      });
      setCustomers((prev) =>
        prev.map((c) => (c._id === customer._id ? { ...c, isActive: data.user.isActive } : c))
      );
      showToast(data.message);
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to update account status.', 'error');
    }
  };

  const inspectCustomer = async (customerId) => {
    setDetailLoading(true);
    setDetailModal({ user: null, orders: [] });
    try {
      const { data } = await api.get(`/admin/users/${customerId}`);
      setDetailModal({ user: data.user, orders: data.orders || [] });
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not load customer profile.', 'error');
      setDetailModal(null);
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-neutral-950">
          Customer Management
        </h1>
        <p className="text-sm text-neutral-500 mt-0.5">
          Inspect registered customer profiles, order history, and account activation state.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name or email..."
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-neutral-200 bg-white text-sm outline-none focus:border-neutral-950"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3 rounded-lg border border-neutral-200 bg-white text-sm outline-none focus:border-neutral-950"
        >
          <option value="all">All Accounts</option>
          <option value="active">Active Only</option>
          <option value="inactive">Deactivated Only</option>
        </select>
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-xs uppercase tracking-wider text-neutral-500">
              <tr>
                <th className="py-3.5 px-5 font-semibold">Customer</th>
                <th className="py-3.5 px-4 font-semibold">Phone</th>
                <th className="py-3.5 px-4 font-semibold">Orders</th>
                <th className="py-3.5 px-4 font-semibold">Total Spent</th>
                <th className="py-3.5 px-4 font-semibold">Account Status</th>
                <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <TableRowSkeleton cols={6} rows={5} />
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-neutral-500">
                    No customers found.
                  </td>
                </tr>
              ) : (
                customers.map((cust) => (
                  <tr key={cust._id} className="hover:bg-neutral-50/70">
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-neutral-950">{cust.name}</p>
                      <p className="text-xs text-neutral-500">{cust.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-600">
                      {cust.phone || '—'}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums font-medium">{cust.orderCount}</td>
                    <td className="py-3.5 px-4 tabular-nums font-semibold text-neutral-950">
                      {formatCurrency(cust.totalSpent)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          cust.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {cust.isActive ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Active</span>
                          </>
                        ) : (
                          <>
                            <ShieldAlert className="w-3 h-3" />
                            <span>Deactivated</span>
                          </>
                        )}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => inspectCustomer(cust._id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-semibold text-neutral-800 hover:border-neutral-950"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Orders</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleAccountStatus(cust)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                            cust.isActive
                              ? 'border-red-200 text-red-600 hover:bg-red-50'
                              : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                          }`}
                        >
                          {cust.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Profile & Orders Modal */}
      {detailModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-neutral-200 w-full max-w-2xl max-h-[85vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-neutral-950">
                Customer Profile &amp; Orders
              </h2>
              <button
                type="button"
                onClick={() => setDetailModal(null)}
                className="p-1.5 rounded-lg hover:bg-neutral-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailLoading ? (
              <div className="p-8 space-y-3">
                <div className="h-20 rounded-xl skeleton-shimmer" />
                <div className="h-40 rounded-xl skeleton-shimmer" />
              </div>
            ) : (
              <div className="p-6 space-y-6">
                <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200">
                  <p className="text-base font-bold text-neutral-950">{detailModal.user?.name}</p>
                  <p className="text-xs text-neutral-600">{detailModal.user?.email}</p>
                  <p className="text-xs text-neutral-500 mt-1">
                    Joined: {new Date(detailModal.user?.createdAt).toLocaleDateString()} · Saved
                    Addresses: {detailModal.user?.addresses?.length || 0}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-3">
                    Order History ({detailModal.orders.length})
                  </h3>
                  {detailModal.orders.length === 0 ? (
                    <p className="text-sm text-neutral-500 py-6 text-center border border-dashed border-neutral-200 rounded-xl">
                      No orders placed by this customer yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-neutral-200 border border-neutral-200 rounded-xl">
                      {detailModal.orders.map((ord) => (
                        <div
                          key={ord._id}
                          className="p-3.5 flex items-center justify-between text-sm"
                        >
                          <div>
                            <p className="font-mono text-xs font-bold text-neutral-950">
                              {ord.orderNumber}
                            </p>
                            <p className="text-xs text-neutral-500">
                              {new Date(ord.createdAt).toLocaleDateString()} · {ord.itemsSnapshot.length}{' '}
                              item(s)
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-neutral-950 tabular-nums">
                              {formatCurrency(ord.total)}
                            </p>
                            <span className="text-[11px] capitalize text-neutral-600">
                              {ord.orderStatus}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
