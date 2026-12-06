import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Check, Eye } from 'lucide-react';
import { formatCurrency, resolveAssetUrl } from '../services/api';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import RatingStars from './RatingStars';
import QuickViewModal from './QuickViewModal';
import { getSizeOptions } from '../utils/variantPricing';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  const saved = isWishlisted(product._id);
  const hasDiscount = product.originalPrice && product.originalPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.stock < 1 || adding) return;

    setAdding(true);
    const defaultSize = getSizeOptions(product)[0]?.label || product.variants?.sizes?.[0] || '';
    const defaultColor = product.variants?.colors?.[0]?.name || '';
    const ok = await addToCart(product, 1, defaultSize, defaultColor);
    setAdding(false);
    if (ok) {
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1400);
    }
  };

  const handleWishlistClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleWishlist(product._id, product.slug);
  };

  const handleQuickViewClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickViewOpen(true);
  };

  return (
    <>
      <div className="group flex flex-col transition-transform duration-300 hover:-translate-y-1">
        <Link
          to={`/products/${product._id}`}
          className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#F2EFE8] border border-neutral-200/80 group-hover:border-champagne-400/70 mb-3.5 shadow-soft group-hover:shadow-card transition-all duration-300"
        >
          {/* Primary Product Image (smooth zoom on hover without swapping items) */}
          <img
            src={resolveAssetUrl(product.images?.[0])}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.07]"
          />

          {/* Status / Discount Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
            {product.stock < 1 ? (
              <span className="px-2.5 py-1 text-[10px] font-mono font-semibold tracking-wider uppercase bg-neutral-950 text-white rounded-md">
                Sold Out
              </span>
            ) : hasDiscount ? (
              <span className="px-2.5 py-1 text-[10px] font-mono font-semibold tracking-wider uppercase bg-neutral-950 text-champagne-300 border border-champagne-400/30 rounded-md">
                Save {discountPercent}%
              </span>
            ) : product.isNewArrival ? (
              <span className="px-2.5 py-1 text-[10px] font-mono font-semibold tracking-wider uppercase bg-champagne-50/95 text-champagne-700 border border-champagne-300 rounded-md backdrop-blur-sm">
                New Drop
              </span>
            ) : null}
          </div>

          {/* Top-right Action Pills: Wishlist & Quick View */}
          <div className="absolute top-3 right-3 flex flex-col gap-2 z-10">
            <button
              type="button"
              onClick={handleWishlistClick}
              aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
              className="w-9 h-9 rounded-full bg-white/90 backdrop-blur-md border border-neutral-200/80 flex items-center justify-center text-neutral-800 hover:bg-white hover:scale-105 transition-all shadow-sm"
            >
              <Heart className={`w-4 h-4 ${saved ? 'fill-champagne-500 text-champagne-500' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleQuickViewClick}
              aria-label={`Quick view ${product.name}`}
              className="w-9 h-9 rounded-full bg-white/90 backdrop-blur-md border border-neutral-200/80 flex items-center justify-center text-neutral-800 hover:bg-white hover:scale-105 transition-all shadow-sm opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 duration-200"
            >
              <Eye className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Add Overlay */}
          {product.stock > 0 && (
            <div className="absolute inset-x-3 bottom-3 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 z-10">
              <button
                type="button"
                onClick={handleQuickAdd}
                disabled={adding}
                className="w-full py-2.5 px-3 rounded-xl bg-neutral-950/90 hover:bg-neutral-950 text-champagne-200 border border-champagne-400/40 text-xs font-semibold tracking-wide flex items-center justify-center gap-2 shadow-elevated backdrop-blur-md transition-colors"
              >
                {justAdded ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Added to Bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>{adding ? 'Adding...' : 'Quick Add'}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </Link>

        {/* Product Info */}
        <div className="flex flex-col flex-1 px-0.5">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-neutral-500">
              {product.brand}
            </span>
            {product.variants?.colors?.length > 0 && (
              <div className="flex items-center gap-1">
                {product.variants.colors.slice(0, 3).map((c) => (
                  <span
                    key={c.name}
                    title={c.name}
                    className="w-2.5 h-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            )}
          </div>

          <Link
            to={`/products/${product._id}`}
            className="text-sm font-semibold text-neutral-950 hover:text-champagne-600 transition-colors line-clamp-1 mb-1.5"
          >
            {product.name}
          </Link>

          <div className="flex items-center justify-between gap-2 mt-auto pt-1">
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-bold text-neutral-950 tabular-nums">
                {formatCurrency(product.price)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-neutral-400 line-through tabular-nums">
                  {formatCurrency(product.originalPrice)}
                </span>
              )}
            </div>

            <RatingStars
              average={product.ratings?.average || 0}
              count={product.ratings?.count || 0}
            />
          </div>
        </div>
      </div>

      {quickViewOpen && (
        <QuickViewModal product={product} onClose={() => setQuickViewOpen(false)} />
      )}
    </>
  );
}
