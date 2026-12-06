import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, ShoppingBag, Heart, ArrowUpRight } from 'lucide-react';
import { formatCurrency, resolveAssetUrl } from '../services/api';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import RatingStars from './RatingStars';
import { getSizeOptions, resolveVariantPricing } from '../utils/variantPricing';

export default function QuickViewModal({ product, onClose }) {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const sizeOptions = getSizeOptions(product);
  const [selectedColor, setSelectedColor] = useState(product.variants?.colors?.[0]?.name || '');
  const [selectedSize, setSelectedSize] = useState(sizeOptions[0]?.label || '');
  const [activeImg, setActiveImg] = useState(0);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!product) return null;

  const activeVariant = resolveVariantPricing(product, selectedSize);
  const hasDiscount = activeVariant.originalPrice && activeVariant.originalPrice > activeVariant.price;
  const saved = isWishlisted(product._id);

  const handleAdd = async () => {
    setAdding(true);
    const ok = await addToCart(product, 1, selectedSize, selectedColor);
    setAdding(false);
    if (ok) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-neutral-200 max-w-3xl w-full overflow-hidden shadow-elevated grid grid-cols-1 md:grid-cols-2 animate-fade-scale relative"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white/90 border border-neutral-200 flex items-center justify-center text-neutral-700 hover:text-neutral-950"
          aria-label="Close quick view"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Image side */}
        <div className="bg-[#F2EFE8] p-6 flex flex-col justify-between">
          <div className="aspect-square rounded-xl overflow-hidden bg-[#F2EFE8]">
            <img
              src={resolveAssetUrl(product.images?.[activeImg] || product.images?.[0])}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
          {product.images?.length > 1 && (
            <div className="flex gap-2 mt-4">
              {product.images.slice(0, 4).map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImg(i)}
                  className={`w-14 h-14 rounded-lg overflow-hidden border-2 transition-all ${
                    i === activeImg ? 'border-champagne-500' : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={resolveAssetUrl(img)} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info side */}
        <div className="p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-neutral-500 mb-1.5">
              {product.brand}
            </p>
            <h2 className="font-display text-2xl font-bold text-neutral-950 leading-tight mb-2">
              {product.name}
            </h2>

            <div className="flex items-center gap-3 mb-4">
              <RatingStars
                average={product.ratings?.average || 0}
                count={product.ratings?.count || 0}
              />
              <span className="text-xs font-semibold text-emerald-700">
                {product.stock > 0 ? `${product.stock} in stock` : 'Sold out'}
              </span>
            </div>

            <div className="flex items-baseline gap-2.5 mb-4">
              <span className="text-2xl font-bold text-neutral-950 tabular-nums">
                {formatCurrency(activeVariant.price)}
              </span>
              {hasDiscount && (
                <span className="text-sm text-neutral-400 line-through tabular-nums">
                  {formatCurrency(activeVariant.originalPrice)}
                </span>
              )}
              {activeVariant.weight && (
                <span className="ml-auto text-[11px] font-mono text-neutral-500">
                  Weight: {activeVariant.weight}
                </span>
              )}
            </div>

            <p className="text-sm text-neutral-600 leading-relaxed line-clamp-3 mb-5">
              {product.description}
            </p>

            {product.variants?.colors?.length > 0 && (
              <div className="mb-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-2">
                  Finish: <span className="text-neutral-950">{selectedColor}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.colors.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(c.name)}
                      className={`w-7 h-7 rounded-full border-2 transition-transform ${
                        selectedColor === c.name
                          ? 'border-neutral-950 scale-110'
                          : 'border-neutral-200'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>
            )}

            {sizeOptions.length > 0 && (
              <div className="mb-6">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-2">
                  Size / Weight
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {sizeOptions.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setSelectedSize(opt.label)}
                      className={`px-3 py-1.5 rounded-md border text-xs font-semibold transition-colors ${
                        selectedSize === opt.label
                          ? 'bg-neutral-950 text-champagne-200 border-neutral-950'
                          : 'border-neutral-200 text-neutral-700 hover:border-champagne-400'
                      }`}
                    >
                      {opt.label} · {formatCurrency(opt.price)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-4 border-t border-neutral-100">
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleAdd}
                disabled={product.stock < 1 || adding}
                className="flex-1 h-11 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 disabled:bg-neutral-300 flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{product.stock < 1 ? 'Out of Stock' : adding ? 'Adding...' : 'Add to Bag'}</span>
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product._id, product.slug)}
                className={`w-11 h-11 rounded-lg border flex items-center justify-center transition-colors ${
                  saved ? 'bg-neutral-950 border-neutral-950 text-champagne-300' : 'border-neutral-300 text-neutral-700 hover:border-neutral-950'
                }`}
                aria-label="Save to wishlist"
              >
                <Heart className={`w-4 h-4 ${saved ? 'fill-champagne-300' : ''}`} />
              </button>
            </div>
            <Link
              to={`/products/${product._id}`}
              onClick={onClose}
              className="w-full py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-950 flex items-center justify-center gap-1"
            >
              <span>View Full Product Details &amp; Reviews</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
