import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2, ArrowRight } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, resolveAssetUrl } from '../services/api';
import RatingStars from '../components/RatingStars';
import { getSizeOptions } from '../utils/variantPricing';

export default function WishlistPage() {
  const { isAuthenticated } = useAuth();
  const { wishlistProducts, wishlistLoading, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();
  const [movingId, setMovingId] = useState(null);

  const handleMoveToCart = async (product) => {
    if (movingId === product._id) return;
    setMovingId(product._id);
    const defaultSize = getSizeOptions(product)[0]?.label || product.variants?.sizes?.[0] || '';
    const defaultColor = product.variants?.colors?.[0]?.name || '';
    const ok = await addToCart(product, 1, defaultSize, defaultColor);
    if (ok) {
      await removeFromWishlist(product._id);
    }
    setMovingId(null);
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-full bg-neutral-100 flex items-center justify-center">
          <Heart className="w-6 h-6 text-neutral-500" />
        </div>
        <h1 className="font-display text-2xl font-bold text-neutral-950">Sign in to view your Wishlist</h1>
        <p className="text-sm text-neutral-500">
          Your saved pieces sync directly to your ShopSphere account across every device.
        </p>
        <Link
          to="/login"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-neutral-950 text-white text-sm font-semibold"
        >
          <span>Sign In</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="pb-6 border-b border-neutral-200 mb-8 flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500 mb-1">
            Saved Collection
          </p>
          <h1 className="font-display text-3xl font-bold text-neutral-950">
            Wishlist ({wishlistProducts.length})
          </h1>
        </div>
        <Link to="/shop" className="text-sm font-medium text-neutral-600 hover:text-neutral-950">
          Explore More
        </Link>
      </div>

      {wishlistLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-80 rounded-xl skeleton-shimmer" />
          ))}
        </div>
      ) : wishlistProducts.length === 0 ? (
        <div className="py-20 text-center border border-dashed border-neutral-300 rounded-2xl px-6">
          <Heart className="w-8 h-8 text-neutral-400 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-neutral-950 mb-1">Your wishlist is empty</h2>
          <p className="text-sm text-neutral-500 mb-6">
            Tap the heart icon on any product to save it here for later.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-neutral-950 text-white text-sm font-semibold"
          >
            <span>Browse Products</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {wishlistProducts.map((product) => (
            <div
              key={product._id}
              className="rounded-xl border border-neutral-200 bg-white overflow-hidden flex flex-col"
            >
              <Link
                to={`/products/${product._id}`}
                className="aspect-square bg-[#F2EFE8] overflow-hidden"
              >
                <img
                  src={resolveAssetUrl(product.images?.[0])}
                  alt={product.name}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </Link>

              <div className="p-4 flex-1 flex flex-col">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  {product.brand}
                </p>
                <Link
                  to={`/products/${product._id}`}
                  className="text-sm font-semibold text-neutral-950 hover:underline line-clamp-1 mt-0.5 mb-1.5"
                >
                  {product.name}
                </Link>
                <RatingStars
                  average={product.ratings?.average || 0}
                  count={product.ratings?.count || 0}
                />
                <p className="text-sm font-bold text-neutral-950 tabular-nums mt-2 mb-4">
                  {formatCurrency(product.price)}
                </p>

                <div className="mt-auto flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleMoveToCart(product)}
                    disabled={product.stock < 1 || movingId === product._id}
                    className="flex-1 h-9 px-3 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 disabled:bg-neutral-200 disabled:text-neutral-500 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>
                      {product.stock < 1
                        ? 'Sold Out'
                        : movingId === product._id
                          ? 'Moving...'
                          : 'Move to Bag'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFromWishlist(product._id)}
                    aria-label="Remove from wishlist"
                    className="h-9 w-9 rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-500 hover:text-red-600 hover:border-red-200 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
