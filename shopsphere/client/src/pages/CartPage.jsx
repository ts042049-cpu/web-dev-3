import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Truck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, resolveAssetUrl } from '../services/api';

export default function CartPage() {
  const navigate = useNavigate();
  const { items, summary, cartLoading, updateQuantity, removeItem } = useCart();
  const { isAuthenticated } = useAuth();

  const freeShippingRemaining = Math.max(0, summary.freeShippingThreshold - summary.subtotal);
  const progressPct = Math.min(100, (summary.subtotal / summary.freeShippingThreshold) * 100);

  if (cartLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-9 w-56 rounded skeleton-shimmer mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-32 rounded-xl skeleton-shimmer" />
            ))}
          </div>
          <div className="lg:col-span-4 h-72 rounded-xl skeleton-shimmer" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="pb-6 border-b border-neutral-200 mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500 mb-1">
            Review Items
          </p>
          <h1 className="font-display text-3xl font-bold text-neutral-950">
            Shopping Bag ({summary.itemCount})
          </h1>
        </div>
        <Link to="/shop" className="text-sm font-medium text-neutral-600 hover:text-neutral-950">
          Continue Shopping
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="py-20 text-center border border-dashed border-neutral-300 rounded-2xl px-6">
          <div className="w-14 h-14 mx-auto rounded-full bg-neutral-100 flex items-center justify-center mb-4">
            <ShoppingBag className="w-6 h-6 text-neutral-500" />
          </div>
          <h2 className="text-xl font-semibold text-neutral-950 mb-2">Your shopping bag is empty</h2>
          <p className="text-sm text-neutral-500 max-w-md mx-auto mb-6">
            Explore our collection of curated audio gear, minimalist watches, apparel, and everyday objects.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors"
          >
            <span>Browse Catalog</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Cart Items */}
          <div className="lg:col-span-8 space-y-4">
            {/* Free Shipping Progress */}
            <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-neutral-800 mb-2">
                <Truck className="w-4 h-4 text-neutral-950" />
                {freeShippingRemaining > 0 ? (
                  <span>
                    Add <strong>{formatCurrency(freeShippingRemaining)}</strong> more to unlock complimentary express shipping
                  </span>
                ) : (
                  <span className="text-emerald-700 font-semibold">
                    You unlocked complimentary express shipping!
                  </span>
                )}
              </div>
              <div className="h-1.5 w-full bg-neutral-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#A97F34] via-[#C89E4C] to-[#DFBC77] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {items.map((item) => {
              const prod = item.product;
              const lineTotal = item.lineTotal ?? prod.price * item.quantity;
              return (
                <div
                  key={item._id}
                  className="flex flex-col sm:flex-row gap-5 p-4 sm:p-5 rounded-xl border border-neutral-200 bg-white"
                >
                  <Link
                    to={`/products/${prod._id}`}
                    className="w-28 h-28 rounded-lg bg-[#F2EFE8] overflow-hidden shrink-0 border border-neutral-200/70"
                  >
                    <img
                      src={resolveAssetUrl(prod.images?.[0])}
                      alt={prod.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                          {prod.brand}
                        </p>
                        <Link
                          to={`/products/${prod._id}`}
                          className="text-base font-semibold text-neutral-950 hover:underline line-clamp-1"
                        >
                          {prod.name}
                        </Link>
                        <div className="flex flex-wrap gap-2 mt-1.5 text-xs text-neutral-500">
                          {item.selectedColor && (
                            <span className="px-2 py-0.5 rounded bg-neutral-100">
                              Color: {item.selectedColor}
                            </span>
                          )}
                          {item.selectedSize && (
                            <span className="px-2 py-0.5 rounded bg-neutral-100">
                              Size: {item.selectedSize}
                            </span>
                          )}
                          {item.selectedWeight && (
                            <span className="px-2 py-0.5 rounded bg-neutral-100">
                              Weight: {item.selectedWeight}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-base font-semibold text-neutral-950 tabular-nums">
                          {formatCurrency(lineTotal)}
                        </p>
                        <p className="text-xs text-neutral-400 tabular-nums">
                          {formatCurrency(item.unitPrice ?? prod.price)} each
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-neutral-100">
                      <div className="inline-flex items-center border border-neutral-200 rounded-lg h-9 px-1">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item._id, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          className="p-1.5 text-neutral-600 hover:text-neutral-950 disabled:opacity-30"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item._id, item.quantity + 1)}
                          disabled={item.quantity >= prod.stock}
                          className="p-1.5 text-neutral-600 hover:text-neutral-950 disabled:opacity-30"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item._id)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Order Summary Sidebar */}
          <aside className="lg:col-span-4 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-6 sticky top-24">
            <h2 className="font-display text-lg font-bold text-neutral-950 mb-5">
              Order Summary
            </h2>

            <div className="space-y-3 text-sm pb-5 border-b border-neutral-200">
              <div className="flex justify-between text-neutral-600">
                <span>Subtotal</span>
                <span className="font-medium text-neutral-950 tabular-nums">
                  {formatCurrency(summary.subtotal)}
                </span>
              </div>

              {summary.itemSavings > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Catalog Markdown Savings</span>
                  <span className="font-medium tabular-nums">
                    -{formatCurrency(summary.itemSavings)}
                  </span>
                </div>
              )}

              <div className="flex justify-between text-neutral-600">
                <span>Estimated Shipping</span>
                <span className="font-medium text-neutral-950 tabular-nums">
                  {summary.shipping === 0 ? 'FREE' : formatCurrency(summary.shipping)}
                </span>
              </div>
            </div>

            <div className="flex items-baseline justify-between py-5">
              <span className="text-base font-semibold text-neutral-950">Estimated Total</span>
              <span className="text-xl font-bold text-neutral-950 tabular-nums">
                {formatCurrency(summary.total)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full h-12 rounded-lg bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2"
            >
              <span>{isAuthenticated ? 'Proceed to Checkout' : 'Sign In to Checkout'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-[11px] text-neutral-500 text-center mt-3">
              Promo codes (WELCOME10, SPHERE20, FLAT500) can be applied at checkout.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
