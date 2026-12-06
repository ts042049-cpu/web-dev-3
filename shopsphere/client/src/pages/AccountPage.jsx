import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  User,
  MapPin,
  Package,
  Lock,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  Truck,
  Star,
} from 'lucide-react';
import api, { formatCurrency, resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTabTransition } from '../context/TabTransitionContext';

const TRACKING_STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

const EMPTY_ADDRESS = {
  label: 'Home',
  fullName: '',
  phone: '',
  street: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  isDefault: false,
};

export default function AccountPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'profile';

  const { user, updateUserState, updateToken } = useAuth();
  const { showToast } = useToast();
  const { triggerTabTransition } = useTabTransition();

  // Profile State
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Addresses State
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState({
    ...EMPTY_ADDRESS,
    fullName: user?.name || '',
    phone: user?.phone || '',
  });
  const [savingAddress, setSavingAddress] = useState(false);

  // Orders State
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  // Password State
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({ name: user.name || '', phone: user.phone || '' });
    }
  }, [user]);

  const fetchOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const { data } = await api.get('/orders/my-orders');
      setOrders(data.orders || []);
      if (data.orders?.length > 0 && !expandedOrderId) {
        setExpandedOrderId(data.orders[0]._id);
      }
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not load order history.', 'error');
    } finally {
      setOrdersLoading(false);
    }
  }, [expandedOrderId, showToast]);

  useEffect(() => {
    if (activeTab === 'orders') {
      fetchOrders();
    }
  }, [activeTab, fetchOrders]);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/users/profile', profileForm);
      updateUserState(data.user);
      showToast(data.message);
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setSavingAddress(true);
    try {
      const { data } = await api.post('/users/addresses', addressForm);
      updateUserState(data.user);
      setAddressForm({ ...EMPTY_ADDRESS, fullName: user?.name || '', phone: user?.phone || '' });
      setShowAddressForm(false);
      showToast('Delivery address added.');
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not save address.', 'error');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleSetDefaultAddress = async (addressId) => {
    try {
      const { data } = await api.put(`/users/addresses/${addressId}`, { isDefault: true });
      updateUserState(data.user);
      showToast('Default delivery address updated.');
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to update address.', 'error');
    }
  };

  const handleDeleteAddress = async (addressId) => {
    try {
      const { data } = await api.delete(`/users/addresses/${addressId}`);
      updateUserState(data.user);
      showToast('Address removed.', 'info');
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to delete address.', 'error');
    }
  };

  const handleCancelOrder = async (orderId) => {
    setCancellingId(orderId);
    try {
      const { data } = await api.patch(`/orders/${orderId}/cancel`, {
        reason: 'Cancelled from customer account dashboard',
      });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
      showToast('Order cancelled and stock restored.');
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not cancel order.', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setChangingPassword(true);
    try {
      const { data } = await api.put('/users/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      if (data.token) {
        updateToken(data.token);
      }
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast(data.message);
    } catch (err) {
      showToast(err.friendlyMessage || 'Password update failed.', 'error');
    } finally {
      setChangingPassword(false);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'orders', label: 'Orders & Tracking', icon: Package },
    { id: 'security', label: 'Security', icon: Lock },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="pb-6 border-b border-neutral-200 mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500 mb-1">
          Customer Portal
        </p>
        <h1 className="font-display text-3xl font-bold text-neutral-950">
          Welcome, {user?.name}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Tabs */}
        <aside className="lg:col-span-3 flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (activeTab !== tab.id) {
                    triggerTabTransition();
                    setSearchParams({ tab: tab.id });
                  }
                }}
                className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-neutral-950 text-champagne-200 border border-champagne-400/30 shadow-soft'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Tab Panels */}
        <div key={activeTab} className="lg:col-span-9 animate-tab-enter">
          {/* 1. Profile Tab */}
          {activeTab === 'profile' && (
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 max-w-2xl">
              <h2 className="font-display text-xl font-bold text-neutral-950 mb-1">
                Personal Information
              </h2>
              <p className="text-sm text-neutral-500 mb-6">
                Update your contact details for order confirmations and deliveries.
              </p>

              <form onSubmit={handleProfileUpdate} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-lg border border-neutral-200 text-sm outline-none focus:border-neutral-950"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    disabled
                    value={user?.email || ''}
                    className="w-full h-11 px-3.5 rounded-lg border border-neutral-200 bg-neutral-50 text-sm text-neutral-500 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    placeholder="+1 (555) 000-0000"
                    className="w-full h-11 px-3.5 rounded-lg border border-neutral-200 text-sm outline-none focus:border-neutral-950"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-6 h-11 rounded-lg bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 disabled:opacity-50 transition-colors"
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </div>
          )}

          {/* 2. Addresses Tab */}
          {activeTab === 'addresses' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl font-bold text-neutral-950">
                    Saved Delivery Addresses
                  </h2>
                  <p className="text-sm text-neutral-500">
                    Manage your shipping destinations for faster checkout.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddressForm((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800"
                >
                  <Plus className="w-4 h-4" />
                  <span>{showAddressForm ? 'Cancel' : 'Add Address'}</span>
                </button>
              </div>

              {showAddressForm && (
                <form
                  onSubmit={handleAddAddress}
                  className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-6 grid grid-cols-1 sm:grid-cols-2 gap-4"
                >
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Label
                    </label>
                    <input
                      type="text"
                      value={addressForm.label}
                      onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Recipient Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={addressForm.fullName}
                      onChange={(e) =>
                        setAddressForm({ ...addressForm, fullName: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Phone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={addressForm.phone}
                      onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Country *
                    </label>
                    <input
                      type="text"
                      required
                      value={addressForm.country}
                      onChange={(e) => setAddressForm({ ...addressForm, country: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Street Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={addressForm.street}
                      onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={addressForm.city}
                      onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        State *
                      </label>
                      <input
                        type="text"
                        required
                        value={addressForm.state}
                        onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Postal Code *
                      </label>
                      <input
                        type="text"
                        required
                        value={addressForm.postalCode}
                        onChange={(e) =>
                          setAddressForm({ ...addressForm, postalCode: e.target.value })
                        }
                        className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-sm"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2 flex items-center justify-between pt-2">
                    <label className="inline-flex items-center gap-2 text-xs text-neutral-700">
                      <input
                        type="checkbox"
                        checked={addressForm.isDefault}
                        onChange={(e) =>
                          setAddressForm({ ...addressForm, isDefault: e.target.checked })
                        }
                        className="accent-neutral-950"
                      />
                      <span>Set as default address</span>
                    </label>
                    <button
                      type="submit"
                      disabled={savingAddress}
                      className="px-5 py-2.5 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800"
                    >
                      {savingAddress ? 'Saving...' : 'Save Address'}
                    </button>
                  </div>
                </form>
              )}

              {(user?.addresses || []).length === 0 ? (
                <div className="p-10 rounded-2xl border border-dashed border-neutral-300 text-center text-sm text-neutral-500">
                  No delivery addresses saved yet. Add one above to streamline checkout.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {user.addresses.map((addr) => (
                    <div
                      key={addr._id}
                      className="rounded-xl border border-neutral-200 bg-white p-5 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-neutral-900">
                            {addr.label || 'Address'}
                          </span>
                          {addr.isDefault && (
                            <span className="px-2 py-0.5 rounded-full bg-neutral-950 text-white text-[10px] font-semibold">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-neutral-950">{addr.fullName}</p>
                        <p className="text-xs text-neutral-600 mt-1">{addr.street}</p>
                        <p className="text-xs text-neutral-600">
                          {addr.city}, {addr.state} {addr.postalCode}
                        </p>
                        <p className="text-xs text-neutral-500 mt-1">{addr.phone}</p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between">
                        {!addr.isDefault ? (
                          <button
                            type="button"
                            onClick={() => handleSetDefaultAddress(addr._id)}
                            className="text-xs font-semibold text-neutral-700 hover:text-neutral-950"
                          >
                            Set as Default
                          </button>
                        ) : (
                          <span className="text-xs text-neutral-400">Primary Destination</span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr._id)}
                          className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. Orders & Tracking Tab */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-neutral-950">
                  Order History &amp; Live Tracking
                </h2>
                <p className="text-sm text-neutral-500">
                  Inspect shipment milestones, cancel eligible orders, or review purchased items.
                </p>
              </div>

              {ordersLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-32 rounded-xl skeleton-shimmer" />
                  ))}
                </div>
              ) : orders.length === 0 ? (
                <div className="p-12 rounded-2xl border border-dashed border-neutral-300 text-center space-y-3">
                  <Package className="w-8 h-8 text-neutral-400 mx-auto" />
                  <p className="text-sm text-neutral-600">You haven&apos;t placed any orders yet.</p>
                  <Link
                    to="/shop"
                    className="inline-block px-5 py-2.5 rounded-lg bg-neutral-950 text-white text-xs font-semibold"
                  >
                    Start Shopping
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => {
                    const isExpanded = expandedOrderId === order._id;
                    const canCancel = ['pending', 'confirmed'].includes(order.orderStatus);
                    const stepIndex = TRACKING_STEPS.indexOf(order.orderStatus);

                    return (
                      <div
                        key={order._id}
                        className="rounded-2xl border border-neutral-200 bg-white overflow-hidden"
                      >
                        <div
                          onClick={() =>
                            setExpandedOrderId(isExpanded ? null : order._id)
                          }
                          className="p-5 flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-neutral-50/70 transition-colors"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2.5">
                              <span className="font-mono text-sm font-bold text-neutral-950">
                                {order.orderNumber}
                              </span>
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
                            </div>
                            <p className="text-xs text-neutral-500">
                              Placed on {new Date(order.createdAt).toLocaleDateString()} ·{' '}
                              {order.itemsSnapshot.length} item(s) · Payment:{' '}
                              <span className="capitalize">{order.paymentStatus}</span>
                            </p>
                          </div>

                          <div className="flex items-center gap-4">
                            <span className="text-base font-bold text-neutral-950 tabular-nums">
                              {formatCurrency(order.total)}
                            </span>
                            <span className="text-xs font-semibold text-neutral-600 underline">
                              {isExpanded ? 'Hide Details' : 'Track & View'}
                            </span>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="px-5 pb-6 pt-4 border-t border-neutral-200 space-y-6 bg-neutral-50/40">
                            {/* Visual Tracking Stepper */}
                            {order.orderStatus === 'cancelled' ? (
                              <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center gap-3 text-sm text-red-700">
                                <XCircle className="w-5 h-5 shrink-0" />
                                <span>
                                  This order was cancelled.{' '}
                                  {order.paymentStatus === 'refunded'
                                    ? 'Payment has been marked as refunded.'
                                    : ''}
                                </span>
                              </div>
                            ) : (
                              <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-3">
                                  Shipment Tracking
                                </p>
                                <div className="grid grid-cols-5 gap-2">
                                  {TRACKING_STEPS.map((step, idx) => {
                                    const completed = stepIndex >= idx;
                                    return (
                                      <div key={step} className="flex flex-col items-center text-center">
                                        <div
                                          className={`w-8 h-8 rounded-full flex items-center justify-center mb-1.5 ${
                                            completed
                                              ? 'bg-neutral-950 text-white'
                                              : 'bg-neutral-200 text-neutral-400'
                                          }`}
                                        >
                                          {step === 'delivered' ? (
                                            <CheckCircle2 className="w-4 h-4" />
                                          ) : step === 'shipped' ? (
                                            <Truck className="w-4 h-4" />
                                          ) : (
                                            <Clock className="w-4 h-4" />
                                          )}
                                        </div>
                                        <span
                                          className={`text-[11px] font-semibold capitalize ${
                                            completed ? 'text-neutral-950' : 'text-neutral-400'
                                          }`}
                                        >
                                          {step}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {/* Items */}
                            <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white">
                              {order.itemsSnapshot.map((item, idx) => (
                                <div
                                  key={idx}
                                  className="p-4 flex flex-wrap items-center justify-between gap-4"
                                >
                                  <div className="flex items-center gap-3.5 min-w-0">
                                    <img
                                      src={resolveAssetUrl(item.image)}
                                      alt={item.name}
                                      className="w-14 h-14 rounded-lg object-cover bg-neutral-100 border border-neutral-200 shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <Link
                                        to={`/products/${item.productId}`}
                                        className="text-sm font-semibold text-neutral-950 hover:underline truncate block"
                                      >
                                        {item.name}
                                      </Link>
                                      <p className="text-xs text-neutral-500">
                                        Qty {item.quantity} · {formatCurrency(item.price)}
                                        {item.selectedColor ? ` · ${item.selectedColor}` : ''}
                                        {item.selectedSize ? ` · ${item.selectedSize}` : ''}
                                        {item.selectedWeight ? ` · ${item.selectedWeight}` : ''}
                                      </p>
                                    </div>
                                  </div>

                                  <Link
                                    to={`/products/${item.productId}#reviews-section`}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-medium text-neutral-800 hover:border-neutral-950 transition-colors"
                                  >
                                    <Star className="w-3.5 h-3.5" />
                                    <span>Write Review</span>
                                  </Link>
                                </div>
                              ))}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-neutral-600">
                              <div>
                                <span className="font-semibold text-neutral-900">Ship to:</span>{' '}
                                {order.addressSnapshot?.fullName}, {order.addressSnapshot?.street},{' '}
                                {order.addressSnapshot?.city}, {order.addressSnapshot?.state}
                              </div>

                              {canCancel && (
                                <button
                                  type="button"
                                  disabled={cancellingId === order._id}
                                  onClick={() => handleCancelOrder(order._id)}
                                  className="px-4 py-2 rounded-lg border border-red-200 bg-white text-red-600 font-semibold hover:bg-red-50 transition-colors"
                                >
                                  {cancellingId === order._id ? 'Cancelling...' : 'Cancel Order'}
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 4. Security Tab */}
          {activeTab === 'security' && (
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 max-w-xl">
              <h2 className="font-display text-xl font-bold text-neutral-950 mb-1">
                Change Password
              </h2>
              <p className="text-sm text-neutral-500 mb-6">
                Keep your ShopSphere account protected with a strong password.
              </p>

              <form onSubmit={handlePasswordChange} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    required
                    value={passwordForm.currentPassword}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                    }
                    className="w-full h-11 px-3.5 rounded-lg border border-neutral-200 text-sm outline-none focus:border-neutral-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    New Password (min 6 characters)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordForm.newPassword}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                    }
                    className="w-full h-11 px-3.5 rounded-lg border border-neutral-200 text-sm outline-none focus:border-neutral-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordForm.confirmPassword}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                    }
                    className="w-full h-11 px-3.5 rounded-lg border border-neutral-200 text-sm outline-none focus:border-neutral-950"
                  />
                </div>

                <button
                  type="submit"
                  disabled={changingPassword}
                  className="px-6 h-11 rounded-lg bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 disabled:opacity-50"
                >
                  {changingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
