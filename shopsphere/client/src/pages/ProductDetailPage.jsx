import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Heart,
  ShoppingBag,
  Minus,
  Plus,
  ZoomIn,
  X,
  ChevronLeft,
  ChevronRight,
  Check,
  ShieldCheck,
  Truck,
  Star,
} from 'lucide-react';
import api, { formatCurrency, resolveAssetUrl } from '../services/api';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import RatingStars from '../components/RatingStars';
import ProductCard from '../components/ProductCard';
import { ProductDetailSkeleton } from '../components/Skeletons';
import { getSizeOptions, resolveVariantPricing } from '../utils/variantPricing';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [distribution, setDistribution] = useState({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [isZooming, setIsZooming] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [addingToBag, setAddingToBag] = useState(false);

  // Review Form State
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProductAndReviews = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const prodRes = await api.get(`/products/${id}`);
      const prod = prodRes.data.product;
      setProduct(prod);
      setRelated(prodRes.data.relatedProducts || []);
      setActiveImageIdx(0);
      setQuantity(1);
      const firstSize = prod.variants?.sizeOptions?.[0]?.label || prod.variants?.sizes?.[0] || '';
      setSelectedSize(firstSize);
      setSelectedColor(prod.variants?.colors?.[0]?.name || '');

      const revRes = await api.get(`/products/${prod._id}/reviews`);
      setReviews(revRes.data.reviews || []);
      setDistribution(revRes.data.distribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load product details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLightboxOpen(false);
    setIsZooming(false);
    setReviewTitle('');
    setReviewComment('');
    setReviewRating(5);
    loadProductAndReviews();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [loadProductAndReviews]);

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const count = product?.images?.length || 0;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight' && count > 1) {
        setActiveImageIdx((idx) => (idx + 1) % count);
      }
      if (e.key === 'ArrowLeft' && count > 1) {
        setActiveImageIdx((idx) => (idx - 1 + count) % count);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, product?.images?.length]);

  const handleMouseMoveZoom = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({ x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) });
  };

  const handleAddToBag = async () => {
    if (!product || product.stock < 1) return;
    setAddingToBag(true);
    await addToCart(product, quantity, selectedSize, selectedColor);
    setAddingToBag(false);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!product) return;
    setSubmittingReview(true);
    try {
      const { data } = await api.post('/reviews', {
        productId: product._id,
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
      });
      showToast(data.message);
      setReviewTitle('');
      setReviewComment('');
      const revRes = await api.get(`/products/${product._id}/reviews`);
      setReviews(revRes.data.reviews || []);
      setDistribution(revRes.data.distribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
      setProduct((prev) => (prev ? { ...prev, ratings: data.ratings } : prev));
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <ProductDetailSkeleton />;

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-neutral-950">Product Unavailable</h1>
        <p className="text-sm text-neutral-500">{error || 'The requested product was not found.'}</p>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 rounded-lg bg-neutral-950 text-white text-sm font-semibold"
        >
          Back to Catalog
        </Link>
      </div>
    );
  }

  const images = product.images?.length ? product.images : [];
  const currentImgUrl = resolveAssetUrl(images[activeImageIdx] || images[0]);
  const sizeOptions = getSizeOptions(product);
  const activeVariant = resolveVariantPricing(product, selectedSize);
  const displayPrice = activeVariant.price;
  const displayOriginalPrice = activeVariant.originalPrice;
  const hasDiscount = displayOriginalPrice && displayOriginalPrice > displayPrice;
  const discountPct = hasDiscount
    ? Math.round(((displayOriginalPrice - displayPrice) / displayOriginalPrice) * 100)
    : 0;
  const savedInWishlist = isWishlisted(product._id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-neutral-500 mb-8">
        <Link to="/" className="hover:text-neutral-950">
          Home
        </Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-neutral-950">
          Shop
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link to={`/shop?category=${product.category.slug}`} className="hover:text-neutral-950">
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-neutral-950 font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Product Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Left: Image Gallery + Interactive Zoom */}
        <div className="lg:col-span-7 space-y-4">
          <div
            onMouseEnter={() => setIsZooming(true)}
            onMouseLeave={() => setIsZooming(false)}
            onMouseMove={handleMouseMoveZoom}
            onClick={() => setLightboxOpen(true)}
            className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#F2EFE8] border border-neutral-200 cursor-zoom-in group"
          >
            <img
              src={currentImgUrl}
              alt={product.name}
              style={
                isZooming
                  ? {
                      transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                      transform: 'scale(1.85)',
                    }
                  : undefined
              }
              className="w-full h-full object-cover object-center transition-transform duration-150 ease-out"
            />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxOpen(true);
              }}
              className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 backdrop-blur-sm border border-neutral-200 text-xs font-medium text-neutral-800 shadow-sm opacity-90 group-hover:opacity-100"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              <span>Click to enlarge</span>
            </button>
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-square rounded-xl overflow-hidden bg-[#F2EFE8] border-2 transition-all ${
                    idx === activeImageIdx
                      ? 'border-champagne-500 ring-1 ring-champagne-400'
                      : 'border-transparent hover:border-neutral-300 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={resolveAssetUrl(img)}
                    alt={`${product.name} view ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Info & Purchase Controls */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="pb-6 border-b border-neutral-200">
            <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500 mb-2">
              {product.brand}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-neutral-950 leading-tight mb-3">
              {product.name}
            </h1>

            <div className="flex items-center gap-4 mb-4">
              <a href="#reviews-section" className="hover:opacity-80">
                <RatingStars
                  average={product.ratings?.average || 0}
                  count={product.ratings?.count || 0}
                  size="lg"
                />
              </a>
              <span className="text-neutral-300">|</span>
              <span
                className={`text-xs font-semibold ${
                  product.stock > 10
                    ? 'text-emerald-700'
                    : product.stock > 0
                      ? 'text-amber-700'
                      : 'text-red-600'
                }`}
              >
                {product.stock > 10
                  ? `In Stock (${product.stock} available)`
                  : product.stock > 0
                    ? `Low Stock — Only ${product.stock} left`
                    : 'Currently Out of Stock'}
              </span>
            </div>

            <div className="flex items-baseline gap-3">
              <span
                data-testid="pdp-price"
                className="text-2xl font-bold text-neutral-950 tabular-nums"
              >
                {formatCurrency(displayPrice)}
              </span>
              {hasDiscount && (
                <>
                  <span
                    data-testid="pdp-original-price"
                    className="text-base text-neutral-400 line-through tabular-nums"
                  >
                    {formatCurrency(displayOriginalPrice)}
                  </span>
                  <span className="px-2.5 py-0.5 rounded bg-neutral-950 text-champagne-300 border border-champagne-400/30 text-xs font-mono font-semibold">
                    Save {discountPct}%
                  </span>
                </>
              )}
              {activeVariant.weight && (
                <span className="ml-auto text-xs font-mono text-neutral-500">
                  Weight: {activeVariant.weight}
                </span>
              )}
            </div>
          </div>

          <p className="py-6 text-sm sm:text-base text-neutral-600 leading-relaxed border-b border-neutral-200">
            {product.description}
          </p>

          {/* Variants & Quantity */}
          <div className="py-6 space-y-6">
            {product.variants?.colors?.length > 0 && (
              <div>
                <div className="flex items-center justify-between text-xs mb-2.5">
                  <span className="font-semibold uppercase tracking-wider text-neutral-900">
                    Finish / Color
                  </span>
                  <span className="text-neutral-600 font-medium">{selectedColor}</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {product.variants.colors.map((color) => {
                    const active = selectedColor === color.name;
                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => setSelectedColor(color.name)}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-all ${
                          active
                            ? 'border-neutral-950 bg-neutral-950 text-white'
                            : 'border-neutral-200 text-neutral-700 hover:border-neutral-400'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: color.hex }}
                        />
                        <span>{color.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {sizeOptions.length > 0 && (
              <div>
                <div className="flex items-center justify-between text-xs mb-2.5">
                  <span className="font-semibold uppercase tracking-wider text-neutral-900">
                    Size / Weight / Capacity
                  </span>
                  {activeVariant.weight && (
                    <span className="text-neutral-600 font-mono text-[11px]">
                      {activeVariant.label} · {activeVariant.weight}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {sizeOptions.map((opt) => {
                    const active = selectedSize === opt.label;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setSelectedSize(opt.label)}
                        className={`min-w-[84px] px-3.5 py-2 rounded-lg border text-left transition-colors ${
                          active
                            ? 'border-neutral-950 bg-neutral-950 text-white ring-1 ring-champagne-400/60 shadow-soft'
                            : 'border-neutral-200 bg-white text-neutral-900 hover:border-champagne-400'
                        }`}
                      >
                        <span className="block text-xs font-semibold leading-tight">
                          {opt.label}
                        </span>
                        {(opt.weight || sizeOptions.length > 1) && (
                          <span
                            className={`block text-[10px] font-mono mt-0.5 tabular-nums ${
                              active ? 'text-champagne-200' : 'text-neutral-500'
                            }`}
                          >
                            {formatCurrency(opt.price)}
                            {opt.weight ? ` · ${opt.weight}` : ''}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity + Actions */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <div className="inline-flex items-center justify-between border border-neutral-300 rounded-lg h-12 px-2 sm:w-36">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1 || product.stock < 1}
                  className="p-2 text-neutral-700 hover:text-neutral-950 disabled:opacity-40"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-sm font-semibold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  disabled={quantity >= product.stock || product.stock < 1}
                  className="p-2 text-neutral-700 hover:text-neutral-950 disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToBag}
                disabled={product.stock < 1 || addingToBag}
                className="flex-1 h-12 px-6 rounded-lg bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 disabled:bg-neutral-300 disabled:text-neutral-500 transition-colors flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>
                  {product.stock < 1
                    ? 'Out of Stock'
                    : addingToBag
                      ? 'Adding to Bag...'
                      : 'Add to Bag'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product._id, product.slug)}
                aria-label={savedInWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
                className={`h-12 w-12 rounded-lg border flex items-center justify-center transition-colors shrink-0 ${
                  savedInWishlist
                    ? 'border-neutral-950 bg-neutral-950 text-champagne-300'
                    : 'border-neutral-300 text-neutral-700 hover:border-neutral-950'
                }`}
              >
                <Heart className={`w-5 h-5 ${savedInWishlist ? 'fill-champagne-300' : ''}`} />
              </button>
            </div>
          </div>

          {/* Fulfillment Promises */}
          <div className="mt-auto rounded-xl bg-neutral-50 border border-neutral-200 p-4 space-y-2.5 text-xs text-neutral-600">
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-neutral-900 shrink-0" />
              <span>Complimentary express shipping on orders over ₹1,999</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-neutral-900 shrink-0" />
              <span>2-year craftsmanship guarantee &amp; 30-day hassle-free returns</span>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section id="reviews-section" className="mt-20 pt-14 border-t border-neutral-200">
        <h2 className="font-display text-2xl font-bold text-neutral-950 mb-8">
          Ratings &amp; Customer Reviews
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Rating Summary & Write Review */}
          <div className="lg:col-span-5 space-y-8">
            <div className="rounded-xl border border-neutral-200 p-6 bg-neutral-50/70">
              <div className="flex items-center gap-4 mb-5">
                <span className="text-4xl font-bold text-neutral-950 tabular-nums">
                  {Number(product.ratings?.average || 0).toFixed(1)}
                </span>
                <div>
                  <RatingStars
                    average={product.ratings?.average || 0}
                    count={product.ratings?.count || 0}
                    showCount={false}
                    size="lg"
                  />
                  <p className="text-xs text-neutral-500 mt-1">
                    Based on {reviews.length} customer review{reviews.length === 1 ? '' : 's'}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = distribution[star] || 0;
                  const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
                  return (
                    <div key={star} className="flex items-center gap-3 text-xs">
                      <span className="w-8 font-medium text-neutral-700 tabular-nums">{star} ★</span>
                      <div className="flex-1 h-2 bg-neutral-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#A97F34] to-[#DFBC77] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-neutral-500 tabular-nums">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Write a Review Form */}
            <div className="rounded-xl border border-neutral-200 p-6">
              <h3 className="text-base font-semibold text-neutral-950 mb-1">Write a Review</h3>
              <p className="text-xs text-neutral-500 mb-4">
                Share your hands-on experience with this piece.
              </p>

              {isAuthenticated ? (
                <form onSubmit={handleReviewSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                      Rating
                    </label>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setReviewRating(num)}
                          className="p-1"
                          aria-label={`Rate ${num} stars`}
                        >
                          <Star
                            className={`w-6 h-6 transition-colors ${
                              num <= reviewRating
                                ? 'fill-champagne-400 text-champagne-400'
                                : 'text-neutral-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Headline (Optional)
                    </label>
                    <input
                      type="text"
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      placeholder="Summarize your impression"
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm outline-none focus:border-neutral-950"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Review
                    </label>
                    <textarea
                      rows={3}
                      required
                      minLength={5}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="What stood out about craftsmanship, fit, or performance?"
                      className="w-full p-3 rounded-lg border border-neutral-200 text-sm outline-none focus:border-neutral-950"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="w-full h-10 rounded-lg bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 disabled:opacity-50 transition-colors"
                  >
                    {submittingReview ? 'Publishing...' : 'Submit Review'}
                  </button>
                </form>
              ) : (
                <div className="p-4 rounded-lg bg-neutral-50 border border-neutral-200 text-center space-y-2.5">
                  <p className="text-xs text-neutral-600">
                    Sign in to publish a verified product review.
                  </p>
                  <Link
                    to="/login"
                    className="inline-block px-4 py-2 rounded-lg bg-neutral-950 text-white text-xs font-semibold"
                  >
                    Sign In to Review
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Review List */}
          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="p-10 rounded-xl border border-dashed border-neutral-300 text-center text-sm text-neutral-500">
                No reviews yet. Be the first to review {product.name}.
              </div>
            ) : (
              reviews.map((rev) => (
                <div key={rev._id} className="rounded-xl border border-neutral-200 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-3">
                      <RatingStars average={rev.rating} showCount={false} />
                      <span className="text-sm font-semibold text-neutral-950">
                        {rev.userId?.name || 'Customer'}
                      </span>
                      {rev.verifiedPurchase && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          <Check className="w-3 h-3" />
                          Verified Buyer
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-neutral-400">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {rev.title && (
                    <h4 className="text-sm font-semibold text-neutral-900 mb-1">{rev.title}</h4>
                  )}
                  <p className="text-sm text-neutral-600 leading-relaxed">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 pt-14 border-t border-neutral-200">
          <h2 className="font-display text-2xl font-bold text-neutral-950 mb-8">
            You May Also Consider
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-5 right-5 p-2 rounded-full bg-white/10 text-white hover:bg-white/20"
            aria-label="Close image zoom"
          >
            <X className="w-6 h-6" />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIdx((idx) => (idx - 1 + images.length) % images.length);
                }}
                className="absolute left-4 sm:left-8 p-3 rounded-full bg-white/10 text-white hover:bg-white/20"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIdx((idx) => (idx + 1) % images.length);
                }}
                className="absolute right-4 sm:right-8 p-3 rounded-full bg-white/10 text-white hover:bg-white/20"
                aria-label="Next image"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <img
            src={currentImgUrl}
            alt={product.name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-[90vw] object-contain rounded-xl"
          />
        </div>
      )}
    </div>
  );
}
