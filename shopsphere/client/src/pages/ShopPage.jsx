import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, Search, RotateCcw } from 'lucide-react';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/Skeletons';
import Pagination from '../components/Pagination';
import { useDebounce } from '../hooks/useDebounce';
import { useTabTransition } from '../context/TabTransitionContext';
import ThreeAmbientWave from '../components/three/ThreeAmbientWave';

export default function ShopPage() {
  const { slug: routeCategorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { triggerTabTransition } = useTabTransition();

  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [priceBounds, setPriceBounds] = useState({ min: 0, max: 2000 });

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const currentSearch = searchParams.get('search') || '';
  const [searchInput, setSearchInput] = useState(currentSearch);
  const debouncedSearchInput = useDebounce(searchInput, 300);

  const activeCategory = routeCategorySlug || searchParams.get('category') || 'all';
  const activeBrand = searchParams.get('brand') || '';
  const activeMinPrice = searchParams.get('minPrice') || '';
  const activeMaxPrice = searchParams.get('maxPrice') || '';
  const activeMinRating = searchParams.get('minRating') || '';
  const activeSort = searchParams.get('sort') || 'newest';
  const activeOnSale = searchParams.get('onSale') === 'true';
  const activeNewArrival = searchParams.get('newArrival') === 'true';
  const activeTrending = searchParams.get('trending') === 'true';
  const activePage = parseInt(searchParams.get('page') || '1', 10) || 1;

  // Sync local search box when URL search param changes externally (e.g. from Navbar)
  useEffect(() => {
    setSearchInput(currentSearch);
  }, [currentSearch]);

  useEffect(() => {
    if (debouncedSearchInput !== currentSearch) {
      const next = new URLSearchParams(searchParams);
      if (debouncedSearchInput.trim()) {
        next.set('search', debouncedSearchInput.trim());
      } else {
        next.delete('search');
      }
      next.delete('page');
      setSearchParams(next, { replace: true });
    }
  }, [debouncedSearchInput, currentSearch, searchParams, setSearchParams]);

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/products/filters')])
      .then(([catRes, filterRes]) => {
        setCategories(catRes.data.categories || []);
        setBrands(filterRes.data.brands || []);
        if (filterRes.data.priceRange) {
          setPriceBounds(filterRes.data.priceRange);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!mobileFiltersOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileFiltersOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileFiltersOpen]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page: activePage,
        limit: 12,
        sort: activeSort,
      };
      if (currentSearch) params.search = currentSearch;
      if (activeCategory && activeCategory !== 'all') params.category = activeCategory;
      if (activeBrand) params.brand = activeBrand;
      if (activeMinPrice) params.minPrice = activeMinPrice;
      if (activeMaxPrice) params.maxPrice = activeMaxPrice;
      if (activeMinRating) params.minRating = activeMinRating;
      if (activeOnSale) params.onSale = true;
      if (activeNewArrival) params.newArrival = true;
      if (activeTrending) params.trending = true;

      const { data } = await api.get('/products', { params });
      setProducts(data.products || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load products.');
    } finally {
      setLoading(false);
    }
  }, [
    activePage,
    activeSort,
    currentSearch,
    activeCategory,
    activeBrand,
    activeMinPrice,
    activeMaxPrice,
    activeMinRating,
    activeOnSale,
    activeNewArrival,
    activeTrending,
  ]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === '' || value === null || value === false || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);

    if (key === 'category' && (value || 'all') !== activeCategory) {
      triggerTabTransition();
    }
  };

  const toggleBrandFilter = (brandName) => {
    const current = activeBrand ? activeBrand.split(',').filter(Boolean) : [];
    const exists = current.includes(brandName);
    const updated = exists ? current.filter((b) => b !== brandName) : [...current, brandName];
    updateParam('brand', updated.join(','));
  };

  const resetAllFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  };

  const selectedBrandsList = useMemo(
    () => (activeBrand ? activeBrand.split(',').filter(Boolean) : []),
    [activeBrand]
  );

  const hasActiveFilters = Boolean(
    currentSearch ||
      (activeCategory && activeCategory !== 'all') ||
      activeBrand ||
      activeMinPrice ||
      activeMaxPrice ||
      activeMinRating ||
      activeOnSale ||
      activeNewArrival ||
      activeTrending
  );

  const filterSidebarContent = (
    <div className="space-y-7">
      {/* Search inside filter panel */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-900 mb-3">
          Keyword Search
        </h3>
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Filter by keyword..."
            className="w-full h-10 pl-9 pr-3 text-sm rounded-lg border border-neutral-200 focus:border-neutral-950 outline-none"
          />
        </div>
      </div>

      {/* Category Filter */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-900 mb-3">
          Categories
        </h3>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => updateParam('category', 'all')}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
              activeCategory === 'all'
                ? 'bg-neutral-950 text-white font-medium'
                : 'text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => updateParam('category', cat.slug)}
              className={`w-full flex items-center justify-between text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                activeCategory === cat.slug
                  ? 'bg-neutral-950 text-white font-medium'
                  : 'text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              <span>{cat.name}</span>
              <span
                className={`text-xs tabular-nums ${
                  activeCategory === cat.slug ? 'text-neutral-300' : 'text-neutral-400'
                }`}
              >
                {cat.productCount}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-900 mb-3">
          Price Range (₹)
        </h3>
        <div className="grid grid-cols-2 gap-2.5 mb-2.5">
          <input
            type="number"
            min="0"
            placeholder={`Min (${priceBounds.min})`}
            value={activeMinPrice}
            onChange={(e) => updateParam('minPrice', e.target.value)}
            className="h-9 px-3 text-sm rounded-lg border border-neutral-200 focus:border-neutral-950 outline-none tabular-nums"
          />
          <input
            type="number"
            min="0"
            placeholder={`Max (${priceBounds.max})`}
            value={activeMaxPrice}
            onChange={(e) => updateParam('maxPrice', e.target.value)}
            className="h-9 px-3 text-sm rounded-lg border border-neutral-200 focus:border-neutral-950 outline-none tabular-nums"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: 'Under ₹2,000', min: '', max: '2000' },
            { label: '₹2,000 – ₹15,000', min: '2000', max: '15000' },
            { label: '₹15,000+', min: '15000', max: '' },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                if (preset.min) next.set('minPrice', preset.min);
                else next.delete('minPrice');
                if (preset.max) next.set('maxPrice', preset.max);
                else next.delete('maxPrice');
                next.delete('page');
                setSearchParams(next);
              }}
              className="px-2.5 py-1 text-xs rounded-md border border-neutral-200 text-neutral-600 hover:border-neutral-900 hover:text-neutral-950 transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Brand Filter */}
      {brands.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-900 mb-3">
            Brands
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {brands.map((brand) => {
              const checked = selectedBrandsList.includes(brand);
              return (
                <label
                  key={brand}
                  className="flex items-center gap-2.5 text-sm text-neutral-700 cursor-pointer hover:text-neutral-950"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleBrandFilter(brand)}
                    className="w-4 h-4 rounded border-neutral-300 text-neutral-950 focus:ring-neutral-950"
                  />
                  <span>{brand}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Rating Filter */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-900 mb-3">
          Minimum Rating
        </h3>
        <div className="space-y-1.5">
          {[
            { label: 'All Ratings', value: '' },
            { label: '4.5 ★ & up', value: '4.5' },
            { label: '4.0 ★ & up', value: '4' },
            { label: '3.0 ★ & up', value: '3' },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => updateParam('minRating', opt.value)}
              className={`w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors ${
                activeMinRating === opt.value
                  ? 'bg-neutral-950 text-white font-medium'
                  : 'text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Toggles */}
      <div className="pt-2 border-t border-neutral-200 space-y-2.5">
        <label className="flex items-center gap-2.5 text-sm text-neutral-700 cursor-pointer">
          <input
            type="checkbox"
            checked={activeOnSale}
            onChange={(e) => updateParam('onSale', e.target.checked ? 'true' : '')}
            className="w-4 h-4 rounded border-neutral-300 text-neutral-950 focus:ring-neutral-950"
          />
          <span>Special Offers / On Sale</span>
        </label>
        <label className="flex items-center gap-2.5 text-sm text-neutral-700 cursor-pointer">
          <input
            type="checkbox"
            checked={activeNewArrival}
            onChange={(e) => updateParam('newArrival', e.target.checked ? 'true' : '')}
            className="w-4 h-4 rounded border-neutral-300 text-neutral-950 focus:ring-neutral-950"
          />
          <span>New Arrivals</span>
        </label>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetAllFilters}
          className="w-full py-2.5 rounded-lg border border-neutral-300 text-xs font-semibold text-neutral-800 hover:bg-neutral-100 flex items-center justify-center gap-1.5 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset All Filters</span>
        </button>
      )}
    </div>
  );

  return (
    <div>
      {/* Editorial Catalog Header Banner with Three.js Champagne Wave */}
      <section className="relative overflow-hidden bg-neutral-950 text-white border-b border-champagne-400/20">
        <ThreeAmbientWave density="compact" className="absolute inset-0 z-0 opacity-70" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#0C0B0A]/60 z-[1]"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 flex flex-col sm:flex-row sm:items-end justify-between gap-6 relative z-10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-champagne-300 mb-2">
              ShopSphere Catalog // Curated Index
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              {activeCategory !== 'all'
                ? categories.find((c) => c.slug === activeCategory)?.name || 'Curated Selection'
                : activeOnSale
                  ? 'Seasonal Offers'
                  : activeNewArrival
                    ? 'New Arrivals'
                    : 'All Products'}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-champagne-300/30 bg-white/10 text-sm font-medium text-white backdrop-blur-sm"
            >
              <SlidersHorizontal className="w-4 h-4 text-champagne-300" />
              <span>Filters</span>
            </button>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs font-medium text-neutral-300 hidden sm:inline">
                Sort:
              </label>
              <select
                id="sort-select"
                value={activeSort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="h-10 px-3.5 rounded-xl border border-champagne-300/30 bg-neutral-900/90 text-sm font-medium text-white outline-none focus:border-champagne-300"
              >
                <option value="newest">Newest Arrivals</option>
                <option value="popularity">Most Popular</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Quick Category Pills Strip */}
        {categories.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-5 flex items-center gap-2 overflow-x-auto relative z-10">
            <button
              type="button"
              onClick={() => updateParam('category', 'all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                activeCategory === 'all'
                  ? 'btn-champagne shadow-gold'
                  : 'bg-white/10 text-neutral-200 border border-white/10 hover:bg-white/15 hover:border-champagne-300/40'
              }`}
            >
              All Departments
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => updateParam('category', cat.slug)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  activeCategory === cat.slug
                    ? 'btn-champagne shadow-gold'
                    : 'bg-white/10 text-neutral-200 border border-white/10 hover:bg-white/15 hover:border-champagne-300/40'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">{filterSidebarContent}</aside>

        {/* Product Grid Area */}
        <div className="lg:col-span-9">
          {/* Active Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <p className="text-sm text-neutral-500 tabular-nums">
              {loading
                ? 'Loading products...'
                : `Showing ${products.length} of ${pagination.total} product${pagination.total === 1 ? '' : 's'}`}
            </p>

            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2">
                {currentSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      updateParam('search', '');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-100 text-xs font-medium text-neutral-800 hover:bg-neutral-200"
                  >
                    <span>&ldquo;{currentSearch}&rdquo;</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {activeCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => updateParam('category', 'all')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-100 text-xs font-medium text-neutral-800 hover:bg-neutral-200"
                  >
                    <span>{categories.find((c) => c.slug === activeCategory)?.name || activeCategory}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {selectedBrandsList.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleBrandFilter(b)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-100 text-xs font-medium text-neutral-800 hover:bg-neutral-200"
                  >
                    <span>{b}</span>
                    <X className="w-3 h-3" />
                  </button>
                ))}
                {(activeMinPrice || activeMaxPrice) && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = new URLSearchParams(searchParams);
                      next.delete('minPrice');
                      next.delete('maxPrice');
                      next.delete('page');
                      setSearchParams(next);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-100 text-xs font-medium text-neutral-800 hover:bg-neutral-200"
                  >
                    <span>
                      Price: {activeMinPrice ? `₹${activeMinPrice}` : '₹0'} –{' '}
                      {activeMaxPrice ? `₹${activeMaxPrice}` : 'Max'}
                    </span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {activeMinRating && (
                  <button
                    type="button"
                    onClick={() => updateParam('minRating', '')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-100 text-xs font-medium text-neutral-800 hover:bg-neutral-200"
                  >
                    <span>{activeMinRating} ★ &amp; up</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {activeOnSale && (
                  <button
                    type="button"
                    onClick={() => updateParam('onSale', '')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-100 text-xs font-medium text-neutral-800 hover:bg-neutral-200"
                  >
                    <span>On Sale</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {activeNewArrival && (
                  <button
                    type="button"
                    onClick={() => updateParam('newArrival', '')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-100 text-xs font-medium text-neutral-800 hover:bg-neutral-200"
                  >
                    <span>New Arrivals</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {activeTrending && (
                  <button
                    type="button"
                    onClick={() => updateParam('trending', '')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-100 text-xs font-medium text-neutral-800 hover:bg-neutral-200"
                  >
                    <span>Trending</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
          </div>

          {error ? (
            <div className="p-8 rounded-xl border border-red-200 bg-red-50 text-center space-y-3">
              <p className="text-sm font-medium text-red-700">{error}</p>
              <button
                type="button"
                onClick={fetchProducts}
                className="px-4 py-2 rounded-lg bg-neutral-950 text-white text-xs font-semibold"
              >
                Try Again
              </button>
            </div>
          ) : loading ? (
            <ProductGridSkeleton count={9} />
          ) : products.length === 0 ? (
            <div className="py-20 text-center border border-dashed border-neutral-300 rounded-2xl px-6">
              <h2 className="text-lg font-semibold text-neutral-950 mb-2">
                No matching products found
              </h2>
              <p className="text-sm text-neutral-500 max-w-md mx-auto mb-6">
                Try adjusting your price range, clearing brand filters, or searching with a broader keyword.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-5 py-2.5 rounded-lg bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-10">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              <div className="mt-12">
                <Pagination
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  onPageChange={(nextPage) => {
                    updateParam('page', nextPage);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-white h-full p-6 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-neutral-200">
              <span className="font-display font-bold text-base">Filter Catalog</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1.5 rounded-md hover:bg-neutral-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterSidebarContent}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
