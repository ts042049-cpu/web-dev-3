import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Package, ArrowRight } from 'lucide-react';
import api, { formatCurrency, resolveAssetUrl } from '../services/api';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/orders/${id}`)
      .then((res) => setOrder(res.data.order))
      .catch((err) => setError(err.friendlyMessage || 'Could not load order confirmation.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 space-y-4">
        <div className="h-12 w-2/3 mx-auto rounded skeleton-shimmer" />
        <div className="h-64 rounded-2xl skeleton-shimmer" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-neutral-950">Order Not Found</h1>
        <p className="text-sm text-neutral-500">{error}</p>
        <Link
          to="/account?tab=orders"
          className="inline-block px-6 py-3 rounded-lg bg-neutral-950 text-white text-sm font-semibold"
        >
          View Order History
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="text-center mb-10">
        <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-4">
          <CheckCircle2 className="w-8 h-8 text-emerald-600" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500 mb-1">
          Thank You For Your Order
        </p>
        <h1 className="font-display text-3xl font-bold text-neutral-950 mb-2">
          Order {order.orderNumber} Confirmed
        </h1>
        <p className="text-sm text-neutral-600">
          Status: <span className="font-semibold capitalize text-neutral-950">{order.orderStatus}</span>
          {' · '}
          Payment: <span className="font-semibold capitalize text-neutral-950">{order.paymentStatus}</span>
        </p>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white overflow-hidden shadow-soft">
        <div className="p-6 border-b border-neutral-200 grid grid-cols-1 sm:grid-cols-2 gap-6 bg-neutral-50/70">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-1.5">
              Shipping Destination
            </p>
            <p className="text-sm font-semibold text-neutral-950">
              {order.addressSnapshot?.fullName}
            </p>
            <p className="text-xs text-neutral-600">{order.addressSnapshot?.street}</p>
            <p className="text-xs text-neutral-600">
              {order.addressSnapshot?.city}, {order.addressSnapshot?.state}{' '}
              {order.addressSnapshot?.postalCode}
            </p>
            <p className="text-xs text-neutral-500 mt-1">{order.addressSnapshot?.phone}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-1.5">
              Payment Summary
            </p>
            <p className="text-xs text-neutral-600">
              Method:{' '}
              <span className="font-semibold text-neutral-950 uppercase">
                {order.paymentMethod.replace('_', ' ')}
              </span>
            </p>
            <p className="text-xs text-neutral-600 mt-1">
              Placed: {new Date(order.createdAt).toLocaleString()}
            </p>
            <p className="text-lg font-bold text-neutral-950 tabular-nums mt-2">
              Total: {formatCurrency(order.total)}
            </p>
          </div>
        </div>

        <div className="p-6 divide-y divide-neutral-100">
          {order.itemsSnapshot.map((item, idx) => (
            <div key={idx} className="py-3.5 flex items-center gap-4">
              <img
                src={resolveAssetUrl(item.image)}
                alt={item.name}
                className="w-14 h-14 rounded-lg object-cover bg-neutral-100 border border-neutral-200"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-neutral-950 truncate">{item.name}</p>
                <p className="text-xs text-neutral-500">
                  Qty {item.quantity}
                  {item.selectedColor ? ` · ${item.selectedColor}` : ''}
                  {item.selectedSize ? ` · ${item.selectedSize}` : ''}
                  {item.selectedWeight ? ` · ${item.selectedWeight}` : ''}
                </p>
              </div>
              <span className="text-sm font-semibold text-neutral-950 tabular-nums">
                {formatCurrency(item.price * item.quantity)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
        <Link
          to="/account?tab=orders"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors"
        >
          <Package className="w-4 h-4" />
          <span>Track Order in Account</span>
        </Link>
        <Link
          to="/shop"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-neutral-300 text-neutral-900 text-sm font-semibold hover:border-neutral-950 transition-colors"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
