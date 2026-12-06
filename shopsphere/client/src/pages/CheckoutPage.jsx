import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Plus,
  CreditCard,
  Smartphone,
  Banknote,
  ShieldCheck,
  Tag,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import api, { formatCurrency, resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import ThreeOrderCelebration from '../components/three/ThreeOrderCelebration';

const EMPTY_ADDRESS = {
  label: 'Home',
  fullName: '',
  phone: '',
  street: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
};

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const { items, summary, clearLocalCartAfterOrder } = useCart();
  const { showToast } = useToast();

  const savedAddresses = useMemo(() => user?.addresses || [], [user?.addresses]);
  const defaultAddr = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];

  const [selectedAddressId, setSelectedAddressId] = useState(defaultAddr?._id || '');
  const [useNewAddress, setUseNewAddress] = useState(savedAddresses.length === 0);
  const [newAddress, setNewAddress] = useState({
    ...EMPTY_ADDRESS,
    fullName: user?.name || '',
    phone: user?.phone || '',
  });
  const [saveAddressToProfile, setSaveAddressToProfile] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState('mock_card');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoLoading, setPromoLoading] = useState(false);

  const [placingOrder, setPlacingOrder] = useState(false);
  const [celebrationPhase, setCelebrationPhase] = useState(null);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const navTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
    };
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (savedAddresses.length > 0) {
      const exists = savedAddresses.some((a) => a._id === selectedAddressId);
      if (!exists) {
        const def = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
        setSelectedAddressId(def._id);
        setUseNewAddress(false);
      }
    } else {
      if (selectedAddressId) setSelectedAddressId('');
      setUseNewAddress(true);
    }
  }, [savedAddresses, selectedAddressId]);

  const discountAmount = useMemo(() => {
    if (!appliedPromo) return 0;
    if (appliedPromo.type === 'percent') {
      return Number(((summary.subtotal * appliedPromo.value) / 100).toFixed(2));
    }
    return Math.min(summary.subtotal, appliedPromo.value);
  }, [appliedPromo, summary.subtotal]);

  const discountedSubtotal = Math.max(0, summary.subtotal - discountAmount);
  const shippingFee =
    summary.subtotal === 0 || discountedSubtotal >= summary.freeShippingThreshold ? 0 : 99;
  const finalTotal = Number((discountedSubtotal + shippingFee).toFixed(2));

  const handleApplyPromo = async (e) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    setPromoLoading(true);
    try {
      const { data } = await api.post('/orders/validate-promo', {
        promoCode: promoInput.trim(),
        subtotal: summary.subtotal,
      });
      setAppliedPromo(data.promo);
      showToast(data.message);
    } catch (err) {
      setAppliedPromo(null);
      showToast(err.friendlyMessage || 'Invalid promo code.', 'error');
    } finally {
      setPromoLoading(false);
    }
  };

  const finalizeOrderNavigation = (orderId) => {
    if (navTimerRef.current) {
      clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
    clearLocalCartAfterOrder();
    navigate(`/orders/${orderId}/confirmation`, { replace: true });
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (placingOrder) return;
    if (items.length === 0) {
      showToast('Your shopping bag is empty.', 'error');
      return;
    }

    const payload = {
      paymentMethod,
      promoCode: appliedPromo?.code || '',
    };

    if (useNewAddress) {
      const required = ['fullName', 'phone', 'street', 'city', 'state', 'postalCode'];
      for (const field of required) {
        if (!newAddress[field]?.trim()) {
          showToast(`Please complete the ${field} field in your delivery address.`, 'error');
          return;
        }
      }
      payload.address = newAddress;
      payload.saveAddress = saveAddressToProfile;
    } else {
      if (!selectedAddressId) {
        showToast('Please select a delivery address.', 'error');
        return;
      }
      const chosen = savedAddresses.find((a) => a._id === selectedAddressId);
      payload.addressId = selectedAddressId;
      if (chosen) {
        payload.addressFallback = {
          street: chosen.street,
          postalCode: chosen.postalCode,
        };
      }
    }

    setPlacingOrder(true);
    setConfirmedOrder(null);
    setCelebrationPhase('authorizing');
    const startedAt = Date.now();

    try {
      const { data } = await api.post('/orders', payload);
      if (useNewAddress && saveAddressToProfile) {
        await refreshUser();
      }

      // Let the WebGL orbital convergence phase complete smoothly before the gold particle burst
      const elapsed = Date.now() - startedAt;
      if (elapsed < 750) {
        await new Promise((r) => setTimeout(r, 750 - elapsed));
      }

      setConfirmedOrder(data.order);
      setCelebrationPhase('confirmed');
      showToast('Order confirmed!');

      navTimerRef.current = setTimeout(() => {
        finalizeOrderNavigation(data.order._id);
      }, 1550);
    } catch (err) {
      setCelebrationPhase(null);
      setConfirmedOrder(null);
      setPlacingOrder(false);
      showToast(err.friendlyMessage || 'Unable to place order.', 'error');
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-neutral-950">Your bag is empty</h1>
        <p className="text-sm text-neutral-500">
          Add items to your shopping bag before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-neutral-950 text-white text-sm font-semibold"
        >
          <span>Shop Catalog</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {celebrationPhase && (
        <ThreeOrderCelebration
          phase={celebrationPhase}
          order={confirmedOrder}
          total={finalTotal}
          paymentMethod={paymentMethod}
          onContinueNow={
            confirmedOrder ? () => finalizeOrderNavigation(confirmedOrder._id) : undefined
          }
        />
      )}
      <div className="pb-6 border-b border-neutral-200 mb-8">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-champagne-600 mb-1">
          Secure Checkout
        </p>
        <h1 className="font-display text-3xl font-bold text-neutral-950">
          Delivery &amp; Payment
        </h1>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Column: Address + Mock Payment */}
        <div className="lg:col-span-7 space-y-8">
          {/* Step 1: Delivery Address */}
          <section className="rounded-2xl border border-neutral-200 bg-white p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-neutral-950 text-white text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <h2 className="font-display text-lg font-bold text-neutral-950">
                  Delivery Address
                </h2>
              </div>

              {savedAddresses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setUseNewAddress((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-900 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{useNewAddress ? 'Choose Saved Address' : 'Add New Address'}</span>
                </button>
              )}
            </div>

            {!useNewAddress && savedAddresses.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {savedAddresses.map((addr) => {
                  const selected = selectedAddressId === addr._id;
                  return (
                    <label
                      key={addr._id}
                      onClick={() => setSelectedAddressId(addr._id)}
                      className={`cursor-pointer rounded-xl border p-4 transition-all ${
                        selected
                          ? 'border-neutral-950 bg-neutral-50 ring-1 ring-neutral-950'
                          : 'border-neutral-200 hover:border-neutral-400'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-900">
                          <MapPin className="w-3.5 h-3.5" />
                          {addr.label || 'Saved'}
                        </span>
                        <input
                          type="radio"
                          name="savedAddress"
                          checked={selected}
                          onChange={() => setSelectedAddressId(addr._id)}
                          className="accent-neutral-950"
                        />
                      </div>
                      <p className="text-sm font-semibold text-neutral-950">{addr.fullName}</p>
                      <p className="text-xs text-neutral-600 mt-0.5">{addr.street}</p>
                      <p className="text-xs text-neutral-600">
                        {addr.city}, {addr.state} {addr.postalCode}
                      </p>
                      <p className="text-xs text-neutral-500 mt-1">{addr.phone}</p>
                    </label>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Address Label
                  </label>
                  <input
                    type="text"
                    value={newAddress.label}
                    onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                    placeholder="Home / Studio"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm outline-none focus:border-neutral-950"
                  />
                </div>
                <div>
                  <label
                    htmlFor="checkout-addr-fullname"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    Full Name *
                  </label>
                  <input
                    id="checkout-addr-fullname"
                    type="text"
                    required
                    value={newAddress.fullName}
                    onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm outline-none focus:border-neutral-950"
                  />
                </div>
                <div>
                  <label
                    htmlFor="checkout-addr-phone"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    Phone Number *
                  </label>
                  <input
                    id="checkout-addr-phone"
                    type="tel"
                    required
                    value={newAddress.phone}
                    onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm outline-none focus:border-neutral-950"
                  />
                </div>
                <div>
                  <label
                    htmlFor="checkout-addr-country"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    Country *
                  </label>
                  <input
                    id="checkout-addr-country"
                    type="text"
                    required
                    value={newAddress.country}
                    onChange={(e) => setNewAddress({ ...newAddress, country: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm outline-none focus:border-neutral-950"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="checkout-addr-street"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    Street Address *
                  </label>
                  <input
                    id="checkout-addr-street"
                    type="text"
                    required
                    value={newAddress.street}
                    onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                    placeholder="House / Street / Apartment"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm outline-none focus:border-neutral-950"
                  />
                </div>
                <div>
                  <label
                    htmlFor="checkout-addr-city"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    City *
                  </label>
                  <input
                    id="checkout-addr-city"
                    type="text"
                    required
                    value={newAddress.city}
                    onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm outline-none focus:border-neutral-950"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="checkout-addr-state"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      State *
                    </label>
                    <input
                      id="checkout-addr-state"
                      type="text"
                      required
                      value={newAddress.state}
                      onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm outline-none focus:border-neutral-950"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-addr-postal"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      Postal Code *
                    </label>
                    <input
                      id="checkout-addr-postal"
                      type="text"
                      required
                      value={newAddress.postalCode}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, postalCode: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm outline-none focus:border-neutral-950"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveAddressToProfile}
                      onChange={(e) => setSaveAddressToProfile(e.target.checked)}
                      className="rounded accent-neutral-950"
                    />
                    <span>Save this address to my ShopSphere profile</span>
                  </label>
                </div>
              </div>
            )}
          </section>

          {/* Step 2: Mock Payment Gateway */}
          <section className="rounded-2xl border border-neutral-200 bg-white p-6">
            <div className="flex items-center gap-2.5 mb-5">
              <span className="w-7 h-7 rounded-full bg-neutral-950 text-white text-xs font-bold flex items-center justify-center">
                2
              </span>
              <h2 className="font-display text-lg font-bold text-neutral-950">
                Mock Payment Gateway
              </h2>
            </div>

            <div className="space-y-3">
              {[
                {
                  id: 'mock_card',
                  title: 'Simulated Test Card (Demo Visa **** 4242)',
                  subtitle: 'Instant mock authorization — zero real card details required',
                  icon: CreditCard,
                },
                {
                  id: 'mock_upi',
                  title: 'Simulated Instant Pay / Digital Wallet',
                  subtitle: 'One-click sandbox wallet payment verification',
                  icon: Smartphone,
                },
                {
                  id: 'cod',
                  title: 'Cash on Delivery',
                  subtitle: 'Pay upon physical parcel delivery (status starts as Pending)',
                  icon: Banknote,
                },
              ].map((method) => {
                const Icon = method.icon;
                const active = paymentMethod === method.id;
                return (
                  <label
                    key={method.id}
                    className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition-all ${
                      active
                        ? 'border-neutral-950 bg-neutral-50 ring-1 ring-neutral-950'
                        : 'border-neutral-200 hover:border-neutral-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method.id}
                      checked={active}
                      onChange={() => setPaymentMethod(method.id)}
                      className="mt-1 accent-neutral-950"
                    />
                    <Icon className="w-5 h-5 text-neutral-800 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-neutral-950">{method.title}</p>
                      <p className="text-xs text-neutral-500 mt-0.5">{method.subtitle}</p>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="mt-4 p-3.5 rounded-lg bg-neutral-100 border border-neutral-200 flex items-start gap-2.5 text-xs text-neutral-600">
              <ShieldCheck className="w-4 h-4 text-neutral-900 shrink-0 mt-0.5" />
              <span>
                Security Guarantee: ShopSphere operates in sandbox checkout mode and never collects real credit card numbers, CVVs, or banking credentials.
              </span>
            </div>
          </section>
        </div>

        {/* Right Column: Order Summary */}
        <aside className="lg:col-span-5 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-6 sticky top-24">
          <h2 className="font-display text-lg font-bold text-neutral-950 mb-4">Order Summary</h2>

          <div className="divide-y divide-neutral-200 max-h-72 overflow-y-auto pr-1 mb-5">
            {items.map((item) => (
              <div key={item._id} className="py-3 flex items-center gap-3.5">
                <img
                  src={resolveAssetUrl(item.product.images?.[0])}
                  alt={item.product.name}
                  className="w-14 h-14 rounded-lg object-cover bg-white border border-neutral-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-neutral-950 truncate">
                    {item.product.name}
                  </p>
                  <p className="text-xs text-neutral-500">
                    Qty {item.quantity}
                    {item.selectedColor ? ` · ${item.selectedColor}` : ''}
                    {item.selectedSize ? ` · ${item.selectedSize}` : ''}
                    {item.selectedWeight ? ` · ${item.selectedWeight}` : ''}
                  </p>
                </div>
                <span className="text-sm font-semibold text-neutral-950 tabular-nums">
                  {formatCurrency(item.lineTotal ?? (item.unitPrice ?? item.product.price) * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Promo Code */}
          <div className="pb-5 border-b border-neutral-200">
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-700 mb-2">
              Promo Code
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyPromo(e);
                    }
                  }}
                  placeholder="WELCOME10 / SPHERE20 / FLAT500"
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-neutral-300 bg-white text-sm uppercase outline-none focus:border-neutral-950"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyPromo}
                disabled={promoLoading}
                className="px-4 h-10 rounded-lg bg-neutral-900 text-white text-xs font-semibold hover:bg-neutral-800 disabled:opacity-50 transition-colors"
              >
                {promoLoading ? '...' : 'Apply'}
              </button>
            </div>
            {appliedPromo && (
              <p className="mt-2 text-xs font-medium text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {appliedPromo.code} applied ({appliedPromo.description})
                </span>
              </p>
            )}
          </div>

          {/* Totals */}
          <div className="py-5 space-y-2.5 text-sm border-b border-neutral-200">
            <div className="flex justify-between text-neutral-600">
              <span>Subtotal</span>
              <span className="font-medium text-neutral-950 tabular-nums">
                {formatCurrency(summary.subtotal)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Promo Discount ({appliedPromo?.code})</span>
                <span className="font-medium tabular-nums">-{formatCurrency(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-neutral-600">
              <span>Shipping</span>
              <span className="font-medium text-neutral-950 tabular-nums">
                {shippingFee === 0 ? 'FREE' : formatCurrency(shippingFee)}
              </span>
            </div>
          </div>

          <div className="flex items-baseline justify-between py-5">
            <span className="text-base font-bold text-neutral-950">Final Total</span>
            <span className="text-2xl font-bold text-neutral-950 tabular-nums">
              {formatCurrency(finalTotal)}
            </span>
          </div>

          <button
            type="submit"
            disabled={placingOrder}
            className="w-full h-12 rounded-xl bg-neutral-950 text-white border border-champagne-400/30 text-sm font-semibold hover:bg-neutral-900 hover:shadow-gold disabled:opacity-50 transition-all flex items-center justify-center gap-2"
          >
            <span>
              {placingOrder
                ? 'Confirming Order...'
                : paymentMethod === 'cod'
                  ? 'Confirm Cash on Delivery Order'
                  : `Authorize & Pay ${formatCurrency(finalTotal)}`}
            </span>
          </button>
        </aside>
      </form>
    </div>
  );
}
