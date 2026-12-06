import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Minus, Plus, Trash2, ShoppingBag, ArrowRight, Truck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatCurrency, resolveAssetUrl } from '../services/api';

export default function CartDrawer() {
  const navigate = useNavigate();
  const { items, summary, drawerOpen, setDrawerOpen, updateQuantity, removeItem } = useCart();

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, setDrawerOpen]);

  if (!drawerOpen) return null;

  const remaining = Math.max(0, summary.freeShippingThreshold - summary.subtotal);
  const progressPct = Math.min(100, (summary.subtotal / summary.freeShippingThreshold) * 100);

  const goTo = (path) => {
    setDrawerOpen(false);
    navigate(path);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={() => setDrawerOpen(false)}
      />

      {/* Drawer Panel */}
      <aside
        aria-label="Shopping Bag Drawer"
        className="relative w-full max-w-md bg-white h-full shadow-elevated flex flex-col animate-slide-in-right"
      >
        <div className="px-6 py-5 border-b border-neutral-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-neutral-950" />
            <h2 className="font-display text-lg font-bold text-neutral-950">
              Your Bag ({summary.itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="p-2 -mr-2 rounded-full hover:bg-neutral-100 text-neutral-600 hover:text-neutral-950 transition-colors"
            aria-label="Close bag drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Meter */}
        {items.length > 0 && (
          <div className="px-6 py-3.5 bg-neutral-50 border-b border-neutral-200">
            <div className="flex items-center gap-2 text-xs font-medium text-neutral-800 mb-2">
              <Truck className="w-3.5 h-3.5 text-neutral-950 shrink-0" />
              {remaining > 0 ? (
                <span>
                  Add <strong>{formatCurrency(remaining)}</strong> for complimentary shipping
                </span>
              ) : (
                <span className="text-emerald-700 font-semibold">
                  Complimentary Express Shipping unlocked
                </span>
              )}
            </div>
            <div className="h-1.5 bg-neutral-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#A97F34] via-[#C89E4C] to-[#DFBC77] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Item List */}
        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-neutral-100">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-full bg-neutral-100 flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6 text-neutral-400" />
              </div>
              <p className="text-base font-semibold text-neutral-950 mb-1">Your bag is empty</p>
              <p className="text-xs text-neutral-500 max-w-xs mb-6">
                Explore curated audio, minimalist watches, Italian footwear, and workspace essentials.
              </p>
              <button
                type="button"
                onClick={() => goTo('/shop')}
                className="px-5 py-2.5 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            items.map((item) => {
              const prod = item.product;
              return (
                <div key={item._id} className="py-4 flex gap-4">
                  <Link
                    to={`/products/${prod._id}`}
                    onClick={() => setDrawerOpen(false)}
                    className="w-20 h-20 rounded-xl bg-[#F2EFE8] border border-neutral-200/80 overflow-hidden shrink-0"
                  >
                    <img
                      src={resolveAssetUrl(prod.images?.[0])}
                      alt={prod.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">
                          {prod.brand}
                        </p>
                        <Link
                          to={`/products/${prod._id}`}
                          onClick={() => setDrawerOpen(false)}
                          className="text-sm font-semibold text-neutral-950 hover:underline line-clamp-1"
                        >
                          {prod.name}
                        </Link>
                        {(item.selectedColor || item.selectedSize || item.selectedWeight) && (
                          <p className="text-[11px] text-neutral-500 mt-0.5">
                            {[item.selectedColor, item.selectedSize, item.selectedWeight]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </div>
                      <span className="text-sm font-semibold text-neutral-950 tabular-nums shrink-0">
                        {formatCurrency(
                          item.lineTotal ?? (item.unitPrice ?? prod.price) * item.quantity
                        )}
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-neutral-200 rounded-lg h-8 px-1">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item._id, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          className="p-1 text-neutral-600 hover:text-neutral-950 disabled:opacity-30"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item._id, item.quantity + 1)}
                          disabled={item.quantity >= prod.stock}
                          className="p-1 text-neutral-600 hover:text-neutral-950 disabled:opacity-30"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item._id)}
                        className="text-xs text-neutral-400 hover:text-red-600 transition-colors p-1"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Drawer Footer */}
        {items.length > 0 && (
          <div className="p-6 border-t border-neutral-200 bg-neutral-50/70 space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-neutral-600">
                <span>Subtotal</span>
                <span className="font-semibold text-neutral-950 tabular-nums">
                  {formatCurrency(summary.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-neutral-500">
                <span>Shipping</span>
                <span>{summary.shipping === 0 ? 'Complimentary' : formatCurrency(summary.shipping)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => goTo('/cart')}
                className="h-11 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-neutral-900 hover:border-neutral-950 transition-colors"
              >
                View Full Bag
              </button>
              <button
                type="button"
                onClick={() => goTo('/checkout')}
                className="h-11 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <span>Checkout</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
