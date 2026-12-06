import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ShieldCheck,
  Truck,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Copy,
  Award,
} from 'lucide-react';
import api, { formatCurrency, resolveAssetUrl } from '../services/api';
import ProductCard from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/Skeletons';
import RatingStars from '../components/RatingStars';
import { useToast } from '../context/ToastContext';
import { useCart } from '../context/CartContext';
import { useTabTransition } from '../context/TabTransitionContext';
import ThreeSphereStage from '../components/three/ThreeSphereStage';
import ThreeAmbientWave from '../components/three/ThreeAmbientWave';

export default function HomePage() {
  const { showToast } = useToast();
  const { addToCart } = useCart();
  const { triggerTabTransition } = useTabTransition();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [trending, setTrending] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [offers, setOffers] = useState([]);
  const [reviews, setReviews] = useState([]);

  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [addingSpotlight, setAddingSpotlight] = useState(false);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const [subscribedMsg, setSubscribedMsg] = useState('');

  const fetchHomeData = async () => {
    setLoading(true);
    setError('');
    try {
      const [catRes, featRes, trendRes, bestRes, newRes, saleRes, revRes] = await Promise.all([
        api.get('/categories'),
        api.get('/products', { params: { featured: true, sort: 'popularity', limit: 12 } }),
        api.get('/products', { params: { trending: true, sort: 'rating', limit: 12 } }),
        api.get('/products', { params: { sort: 'popularity', limit: 12 } }),
        api.get('/products', { params: { newArrival: true, sort: 'rating', limit: 12 } }),
        api.get('/products', { params: { onSale: true, sort: 'price_asc', limit: 12 } }),
        api.get('/reviews/featured'),
      ]);
      setCategories(catRes.data.categories || []);

      // Ensure visual diversity across home sections without duplicating identical items
      const pickDistinct = (list, count, usedIds = new Set()) => {
        const picked = [];
        for (const item of list) {
          if (picked.length >= count) break;
          if (!usedIds.has(item._id)) {
            picked.push(item);
            usedIds.add(item._id);
          }
        }
        for (const item of list) {
          if (picked.length >= count) break;
          if (!picked.some((p) => p._id === item._id)) picked.push(item);
        }
        return picked;
      };

      const featList = featRes.data.products || [];
      const seenBrands = new Set();
      const diverseFeatured = featList.filter((p) => {
        if (seenBrands.has(p.brand)) return false;
        seenBrands.add(p.brand);
        return true;
      });
      const spotlightPool = (diverseFeatured.length >= 4 ? diverseFeatured : featList).slice(0, 4);
      const usedAcrossSections = new Set(spotlightPool.map((p) => p._id));

      setFeatured(spotlightPool);
      setTrending(pickDistinct(trendRes.data.products || [], 4, usedAcrossSections));
      setOffers(pickDistinct(saleRes.data.products || [], 4, usedAcrossSections));
      setBestSellers(pickDistinct(bestRes.data.products || [], 4, usedAcrossSections));
      setNewArrivals(pickDistinct(newRes.data.products || [], 4, usedAcrossSections));
      setReviews(revRes.data.reviews || []);
    } catch (err) {
      setError(err.friendlyMessage || 'Unable to load storefront catalog.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHomeData();
  }, []);

  const handleCopyPromo = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    showToast(`Promo code ${code} copied to clipboard.`);
  };

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    setSubscribedMsg('');
    try {
      const { data } = await api.post('/newsletter', { email: newsletterEmail.trim() });
      setSubscribedMsg(data.message);
      setNewsletterEmail('');
      showToast(data.message);
    } catch (err) {
      showToast(err.friendlyMessage || 'Subscription failed.', 'error');
    } finally {
      setSubscribing(false);
    }
  };

  const spotlightItems = featured.length > 0 ? featured.slice(0, 4) : trending.slice(0, 4);
  const activeSpotlight = spotlightItems[spotlightIndex] || spotlightItems[0];

  const handleSpotlightAdd = async () => {
    if (!activeSpotlight || activeSpotlight.stock < 1) return;
    setAddingSpotlight(true);
    await addToCart(
      activeSpotlight,
      1,
      activeSpotlight.variants?.sizes?.[0] || '',
      activeSpotlight.variants?.colors?.[0]?.name || ''
    );
    setAddingSpotlight(false);
  };

  // Prioritize flagship bento ordering for categories
  const bentoTop = categories.slice(0, 2);
  const bentoRest = categories.slice(2, 8);

  return (
    <div className="overflow-x-hidden">
      {/* 1. Flagship Editorial Hero with Interactive Three.js Sphere Sculpture */}
      <section className="relative bg-neutral-950 text-white overflow-hidden border-b border-champagne-400/20">
        {/* Interactive Three.js Architectural Sphere & Starlight Canvas */}
        <ThreeSphereStage variant="hero" className="absolute inset-0 z-0 opacity-90" />

        {/* Subtle radial warm champagne glow & readability scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-36 right-0 w-[620px] h-[620px] rounded-full bg-champagne-400/[0.08] blur-3xl z-0"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0C0B0A]/90 via-[#0C0B0A]/55 to-transparent z-[1]"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
          <div className="lg:col-span-5 space-y-7">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-champagne-400/35 backdrop-blur-md text-[11px] font-mono uppercase tracking-widest text-champagne-200">
              <Sparkles className="w-3.5 h-3.5 text-champagne-300" />
              <span>Capsule 04 · Winter 2026</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl xl:text-6xl font-bold tracking-tight leading-[1.04]">
              Designed for{' '}
              <span className="font-serif italic font-normal text-champagne-gradient">Quiet</span>{' '}
              Utility.
            </h1>

            <p className="text-base sm:text-lg text-neutral-300 leading-relaxed max-w-md">
              Architectural timepieces, beryllium studio acoustics, Italian calfskin footwear, and sculpted objects engineered for daily permanence.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to="/shop"
                className="btn-champagne inline-flex items-center gap-2.5 px-7 py-4 rounded-xl text-sm font-semibold shadow-gold"
              >
                <span>Explore Collection</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/shop?onSale=true"
                className="inline-flex items-center gap-2 px-6 py-4 rounded-xl bg-white/[0.05] border border-champagne-300/30 text-white text-sm font-semibold hover:bg-champagne-300/15 hover:border-champagne-300/60 transition-all backdrop-blur-sm"
              >
                <span>Seasonal Offers</span>
              </Link>
            </div>

            <div className="pt-6 grid grid-cols-3 gap-4 border-t border-champagne-400/20 text-xs text-neutral-400">
              <div>
                <p className="font-display text-lg font-bold text-champagne-200 tabular-nums">40+</p>
                <p>Studio Objects</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold text-champagne-200 tabular-nums">4.9★</p>
                <p>Verified Rating</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold text-champagne-200 tabular-nums">2-Yr</p>
                <p>Global Warranty</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative rounded-3xl overflow-hidden border border-champagne-400/25 shadow-elevated aspect-[16/10] bg-neutral-900 group">
              <img
                src={resolveAssetUrl('/uploads/products/hero-editorial.jpg')}
                alt="ShopSphere architectural collection showcase"
                className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0C0B0A]/75 via-[#0C0B0A]/15 to-transparent" />

              {/* Floating Frosted Glass Deal Strip */}
              <div className="hidden sm:flex absolute bottom-5 left-5 right-5 flex-row items-center justify-between gap-4 bg-[#0C0B0A]/65 backdrop-blur-xl border border-champagne-400/25 rounded-2xl p-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-champagne-300">
                    Welcome Privilege · Checkout Code
                  </p>
                  <p className="text-sm sm:text-base font-semibold text-white mt-0.5">
                    Save 10% on your first order with <span className="font-mono text-champagne-300">WELCOME10</span>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyPromo('WELCOME10')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-mono font-medium border border-white/15 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5 text-champagne-300" />
                    <span>Copy Code</span>
                  </button>
                  <Link
                    to="/shop?onSale=true"
                    className="btn-champagne px-4 py-2 rounded-lg text-xs font-semibold"
                  >
                    Shop Offers
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Infinite Editorial Ticker */}
      <div className="bg-neutral-900 border-b border-champagne-400/20 py-3 overflow-hidden">
        <div className="animate-marquee text-[11px] font-mono uppercase tracking-[0.2em] text-neutral-200">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-10 pr-10">
              <span>Complimentary Express Shipping Over ₹1,999</span>
              <span className="text-champagne-300">✦</span>
              <span>Code WELCOME10 · 10% Off ₹999+</span>
              <span className="text-champagne-300">✦</span>
              <span>Code SPHERE20 · 20% Off ₹4,999+</span>
              <span className="text-champagne-300">✦</span>
              <span>2-Year Studio Craftsmanship Warranty</span>
              <span className="text-champagne-300">✦</span>
              <span>30-Day Hassle-Free Returns</span>
              <span className="text-champagne-300">✦</span>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          <div className="p-6 rounded-xl border border-red-200 bg-red-50 flex items-center justify-between gap-4">
            <p className="text-sm text-red-700 font-medium">{error}</p>
            <button
              type="button"
              onClick={fetchHomeData}
              className="px-4 py-2 text-xs font-semibold bg-neutral-950 text-white rounded-lg"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* 3. Architectural Bento Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-champagne-600 mb-1.5">
              01 // Curated Departments
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-neutral-950">
              Shop by{' '}
              <span className="font-serif italic font-normal text-champagne-700">Category</span>
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-sm font-semibold text-neutral-950 hover:text-champagne-600 inline-flex items-center gap-1.5 border-b border-champagne-500 pb-0.5 transition-colors"
          >
            <span>Explore Full Catalog</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[4/3] rounded-2xl skeleton-shimmer" />
            ))}
          </div>
        ) : (
          <div className="space-y-5">
            {/* Top 2 Flagship Wide Bento Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {bentoTop.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/shop?category=${cat.slug}`}
                  className="group relative rounded-3xl overflow-hidden border border-neutral-200 bg-[#F2EFE8] p-7 flex items-center justify-between gap-6 min-h-[220px] hover:border-champagne-400 hover:shadow-card transition-all duration-300"
                >
                  <div className="relative z-10 max-w-[55%]">
                    <span className="inline-block font-mono text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-full bg-white border border-champagne-300/70 text-champagne-700 mb-3">
                      {cat.productCount} Pieces
                    </span>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-neutral-950 mb-1.5">
                      {cat.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-500 line-clamp-2 mb-4">
                      {cat.description}
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-950 group-hover:translate-x-1 transition-transform">
                      <span>Shop Department</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="w-40 h-40 sm:w-48 sm:h-48 shrink-0 flex items-center justify-center">
                    <img
                      src={resolveAssetUrl(cat.image)}
                      alt={cat.name}
                      className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>
                </Link>
              ))}
            </div>

            {/* Remaining 6 Category Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {bentoRest.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/shop?category=${cat.slug}`}
                  className="group rounded-2xl border border-neutral-200 bg-[#F2EFE8] p-4 flex flex-col justify-between aspect-[4/5] hover:border-champagne-400 hover:bg-white hover:shadow-card transition-all duration-300"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[10px] text-neutral-500 tabular-nums">
                      ({cat.productCount})
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-neutral-400 group-hover:text-neutral-950 transition-colors" />
                  </div>
                  <div className="my-2 flex-1 flex items-center justify-center overflow-hidden">
                    <img
                      src={resolveAssetUrl(cat.image)}
                      alt={cat.name}
                      loading="lazy"
                      className="max-h-28 w-auto object-contain transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <h3 className="text-xs sm:text-sm font-semibold text-neutral-950 leading-snug">
                    {cat.name}
                  </h3>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 4. Trending Now */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-champagne-600 mb-1.5">
              02 // High Demand
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-neutral-950">
              Trending{' '}
              <span className="font-serif italic font-normal text-champagne-700">Now</span>
            </h2>
          </div>
          <Link
            to="/shop?trending=true"
            className="text-sm font-semibold text-neutral-950 hover:text-neutral-600 inline-flex items-center gap-1"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
            {trending.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 5. Interactive Dark-Mode Flagship Spotlight with Three.js Kinetic Gyroscope */}
      {!loading && activeSpotlight && (
        <section className="relative overflow-hidden mt-24 bg-neutral-950 text-white py-20 border-y border-champagne-400/20">
          <ThreeSphereStage
            variant="spotlight"
            impulseKey={spotlightIndex}
            className="absolute inset-0 z-0 opacity-80"
          />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-champagne-300 mb-1.5">
                  03 // Interactive Studio Spotlight
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold">
                  Signature{' '}
                  <span className="font-serif italic font-normal text-champagne-gradient">Objects</span>
                </h2>
              </div>

              {/* Interactive Product Switcher Tabs */}
              <div className="flex flex-wrap gap-2">
                {spotlightItems.map((item, idx) => (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => {
                      if (idx !== spotlightIndex) {
                        setSpotlightIndex(idx);
                        triggerTabTransition();
                      }
                    }}
                    className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                      idx === spotlightIndex
                        ? 'btn-champagne shadow-gold'
                        : 'bg-white/[0.08] border border-white/10 text-neutral-300 hover:bg-white/15 hover:border-champagne-400/40'
                    }`}
                  >
                    {item.category?.name || item.brand}
                  </button>
                ))}
              </div>
            </div>

            <div
              key={activeSpotlight._id}
              className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center rounded-3xl bg-[#161411]/85 backdrop-blur-xl border border-champagne-400/20 p-6 sm:p-10 shadow-elevated animate-tab-enter"
            >
              <div className="lg:col-span-6">
                <div className="aspect-square max-h-[430px] mx-auto rounded-2xl bg-[#F2EFE8] overflow-hidden shadow-elevated border border-champagne-300/20">
                  <img
                    src={resolveAssetUrl(activeSpotlight.images?.[0])}
                    alt={activeSpotlight.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-6 space-y-6">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs uppercase tracking-widest text-champagne-300">
                    {activeSpotlight.brand}
                  </span>
                  <span className="text-neutral-600">·</span>
                  <span className="text-xs text-neutral-400">
                    {activeSpotlight.category?.name}
                  </span>
                </div>

                <h3 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
                  {activeSpotlight.name}
                </h3>

                <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
                  {activeSpotlight.description}
                </p>

                <div className="flex items-baseline gap-4 pt-1">
                  <span className="text-3xl font-bold text-champagne-200 tabular-nums">
                    {formatCurrency(activeSpotlight.price)}
                  </span>
                  {activeSpotlight.originalPrice > activeSpotlight.price && (
                    <span className="text-base text-neutral-500 line-through tabular-nums">
                      {formatCurrency(activeSpotlight.originalPrice)}
                    </span>
                  )}
                  <span className="ml-auto text-xs font-mono text-emerald-400">
                    {activeSpotlight.stock > 0
                      ? `${activeSpotlight.stock} IN STOCK`
                      : 'SOLD OUT'}
                  </span>
                </div>

                {activeSpotlight.variants?.colors?.length > 0 && (
                  <div className="flex items-center gap-2.5 pt-1">
                    <span className="text-xs text-neutral-400 mr-1">Finishes:</span>
                    {activeSpotlight.variants.colors.map((c) => (
                      <span
                        key={c.name}
                        title={c.name}
                        className="w-5 h-5 rounded-full border border-white/30"
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-3 pt-3">
                  <button
                    type="button"
                    onClick={handleSpotlightAdd}
                    disabled={activeSpotlight.stock < 1 || addingSpotlight}
                    className="btn-champagne px-7 py-3.5 rounded-xl text-sm font-semibold disabled:opacity-50 inline-flex items-center gap-2 shadow-gold"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{addingSpotlight ? 'Adding...' : 'Add to Bag'}</span>
                  </button>
                  <Link
                    to={`/products/${activeSpotlight._id}`}
                    className="px-6 py-3.5 rounded-xl border border-champagne-300/30 text-white text-sm font-semibold hover:bg-champagne-300/10 hover:border-champagne-300/60 transition-colors inline-flex items-center gap-2"
                  >
                    <span>Inspect Specs</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 6. Special Offers & Promo Codes */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24">
        <div className="rounded-3xl bg-gradient-to-br from-[#F7F1E3] via-[#FAF8F5] to-[#EFE5CE] border border-champagne-300/70 p-8 sm:p-10 mb-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-soft">
          <div className="space-y-2 max-w-xl">
            <p className="font-mono text-[11px] uppercase tracking-widest text-champagne-700">
              04 // Limited-Time Privileges
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-neutral-950">
              Seasonal Markdowns &amp; Member Codes
            </h2>
            <p className="text-sm text-neutral-600">
              Tap any privilege code below to copy it for instant savings at checkout.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {[
              { code: 'WELCOME10', label: '10% Off ₹999+' },
              { code: 'FLAT500', label: '₹500 Off ₹2,999+' },
              { code: 'SPHERE20', label: '20% Off ₹4,999+' },
            ].map((p) => (
              <button
                key={p.code}
                type="button"
                onClick={() => handleCopyPromo(p.code)}
                className="px-4 py-2.5 rounded-xl bg-white border border-champagne-300 hover:border-champagne-500 hover:shadow-card text-left transition-all shadow-soft"
              >
                <p className="font-mono text-xs font-bold text-neutral-950 flex items-center gap-1.5">
                  <span>{p.code}</span>
                  <Copy className="w-3 h-3 text-champagne-600" />
                </p>
                <p className="text-[11px] text-neutral-500">{p.label}</p>
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
            {offers.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 7. Best Sellers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-champagne-600 mb-1.5">
              05 // Client Favorites
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-neutral-950">
              Best{' '}
              <span className="font-serif italic font-normal text-champagne-700">Sellers</span>
            </h2>
          </div>
          <Link
            to="/shop?sort=popularity"
            className="text-sm font-semibold text-neutral-950 hover:text-neutral-600 inline-flex items-center gap-1"
          >
            <span>Shop Best Sellers</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
            {bestSellers.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 8. New Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-champagne-600 mb-1.5">
              06 // Latest Releases
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-neutral-950">
              New{' '}
              <span className="font-serif italic font-normal text-champagne-700">Arrivals</span>
            </h2>
          </div>
          <Link
            to="/shop?newArrival=true"
            className="text-sm font-semibold text-neutral-950 hover:text-neutral-600 inline-flex items-center gap-1"
          >
            <span>Explore New</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
            {newArrivals.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 9. Architectural Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: Truck,
              title: 'Express Dispatch',
              desc: 'Complimentary tracked courier delivery on every order over ₹1,999.',
            },
            {
              icon: ShieldCheck,
              title: '2-Year Guarantee',
              desc: 'Every watch, acoustic device, and bag is covered by studio warranty.',
            },
            {
              icon: RefreshCw,
              title: '30-Day Returns',
              desc: 'Effortless returns and size exchanges within 30 days of delivery.',
            },
            {
              icon: Award,
              title: 'Curated Materials',
              desc: '316L steel, full-grain Italian leather, Grade-5 titanium, and merino wool.',
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-2.5 shadow-soft hover:border-champagne-400/70 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-neutral-950 text-champagne-300 border border-champagne-400/30 flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-neutral-950">{pillar.title}</h3>
                <p className="text-xs text-neutral-600 leading-relaxed">{pillar.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 10. Customer Reviews */}
      {reviews.length > 0 && (
        <section className="bg-[#F2EFE8]/70 border-y border-neutral-200 mt-24 py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-10">
              <p className="font-mono text-[11px] uppercase tracking-widest text-champagne-600 mb-1.5">
                07 // Verified Feedback
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-neutral-950">
                Trusted by Our{' '}
                <span className="font-serif italic font-normal text-champagne-700">Community</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.slice(0, 3).map((rev) => (
                <div
                  key={rev._id}
                  className="bg-white rounded-2xl border border-neutral-200 p-7 flex flex-col justify-between shadow-soft hover:shadow-card transition-shadow"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <RatingStars average={rev.rating} showCount={false} />
                      {rev.verifiedPurchase && (
                        <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                          Verified Buyer
                        </span>
                      )}
                    </div>
                    {rev.title && (
                      <h3 className="text-base font-semibold text-neutral-950 mb-2">{rev.title}</h3>
                    )}
                    <p className="text-sm text-neutral-600 leading-relaxed line-clamp-3">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-neutral-100 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-neutral-950">
                        {rev.userId?.name || 'Customer'}
                      </p>
                      {rev.productId && (
                        <Link
                          to={`/products/${rev.productId._id}`}
                          className="text-xs text-neutral-500 hover:text-neutral-950 underline underline-offset-2 line-clamp-1"
                        >
                          {rev.productId.name}
                        </Link>
                      )}
                    </div>
                    {rev.productId?.images?.[0] && (
                      <Link to={`/products/${rev.productId._id}`} className="shrink-0">
                        <img
                          src={resolveAssetUrl(rev.productId.images[0])}
                          alt={rev.productId.name}
                          className="w-11 h-11 rounded-lg object-cover bg-neutral-100 border border-neutral-200"
                        />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 11. Newsletter Subscription with Three.js Champagne Wave Ribbon */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <div className="relative overflow-hidden rounded-3xl bg-neutral-950 border border-champagne-400/25 text-white p-8 sm:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-elevated">
          <ThreeAmbientWave density="compact" className="absolute inset-0 z-0 opacity-75" />
          <div className="max-w-lg relative z-10">
            <p className="font-mono text-[11px] uppercase tracking-widest text-champagne-300 mb-2">
              Studio Dispatches
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold mb-2.5">
              Join the{' '}
              <span className="font-serif italic font-normal text-champagne-gradient">ShopSphere</span>{' '}
              List
            </h2>
            <p className="text-sm text-neutral-300">
              Early access to limited studio drops, restock alerts, and 10% off your first order.
            </p>
          </div>

          <div className="w-full lg:max-w-md relative z-10">
            <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Email address for newsletter"
                className="flex-1 h-12 px-4 rounded-xl bg-white/10 border border-champagne-300/30 text-white text-sm outline-none focus:border-champagne-300 placeholder:text-neutral-400 backdrop-blur-md transition-colors"
              />
              <button
                type="submit"
                disabled={subscribing}
                className="btn-champagne h-12 px-6 rounded-xl text-sm font-semibold disabled:opacity-50 shrink-0 shadow-gold"
              >
                {subscribing ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>
            {subscribedMsg && (
              <p className="mt-3 text-xs font-medium text-emerald-400 flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                <span>{subscribedMsg}</span>
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
