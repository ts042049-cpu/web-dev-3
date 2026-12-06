import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  ChevronDown,
  ShieldCheck,
  LogOut,
  Package,
  ArrowRight,
} from 'lucide-react';
import api, { formatCurrency, resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useDebounce } from '../hooks/useDebounce';
import { useTabTransition } from '../context/TabTransitionContext';

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { summary, setDrawerOpen } = useCart();
  const { wishlistCount } = useWishlist();
  const { triggerTabTransition } = useTabTransition();

  const triggerIfSameRoute = (basePath, targetUrl) => {
    const currentFull = `${location.pathname}${location.search}`;
    if (currentFull === targetUrl) return;
    if (
      location.pathname === basePath ||
      (basePath === '/shop' && location.pathname.startsWith('/category'))
    ) {
      triggerTabTransition();
    }
  };

  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 250);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searching, setSearching] = useState(false);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  const searchWrapperRef = useRef(null);
  const accountRef = useRef(null);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    let cancelled = false;
    setSearching(true);
    api
      .get('/products', { params: { search: trimmed, limit: 5 } })
      .then((res) => {
        if (!cancelled) {
          setSuggestions(res.data.products || []);
        }
      })
      .catch(() => {
        if (!cancelled) setSuggestions([]);
      })
      .finally(() => {
        if (!cancelled) setSearching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedSearch]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowSuggestions(false);
        setAccountOpen(false);
        setCategoriesOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setShowSuggestions(false);
    setMobileOpen(false);
    if (q) {
      navigate(`/shop?search=${encodeURIComponent(q)}`);
    } else {
      navigate('/shop');
    }
  };

  const handleLogout = async () => {
    setAccountOpen(false);
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-neutral-200">
      {/* Top Announcement Strip */}
      <div className="bg-neutral-950 text-white text-[11px] sm:text-xs py-2 px-4 text-center tracking-wide border-b border-champagne-400/20">
        <span className="text-neutral-300">Complimentary Express Shipping on orders over ₹1,999</span>
        <span className="mx-2 text-neutral-600">|</span>
        <Link to="/shop?onSale=true" className="font-semibold text-champagne-300 underline underline-offset-2 hover:text-champagne-200 transition-colors">
          Seasonal Offers · Use WELCOME10
        </Link>
      </div>

      {/* Main Nav Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Mobile Menu Trigger + Logo */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 -ml-2 text-neutral-700 hover:text-neutral-950"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <span className="w-7 h-7 rounded-full bg-neutral-950 ring-1 ring-champagne-400/60 flex items-center justify-center shadow-soft">
              <span className="w-2.5 h-2.5 rounded-full bg-champagne-300" />
            </span>
            <span className="font-display font-bold text-lg tracking-tight text-neutral-950">
              SHOPSPHERE
            </span>
          </Link>
        </div>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-neutral-700">
          <Link
            to="/shop"
            onClick={() => triggerIfSameRoute('/shop', '/shop')}
            className="hover:text-neutral-950 transition-colors"
          >
            Shop All
          </Link>

          <div
            className="relative"
            onMouseEnter={() => setCategoriesOpen(true)}
            onMouseLeave={() => setCategoriesOpen(false)}
          >
            <button
              type="button"
              onClick={() => setCategoriesOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 hover:text-neutral-950 transition-colors py-2"
            >
              <span>Categories</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {categoriesOpen && categories.length > 0 && (
              <div className="absolute left-0 top-full w-64 bg-white border border-neutral-200 rounded-xl shadow-card p-2 z-50">
                {categories.map((cat) => (
                  <Link
                    key={cat._id}
                    to={`/shop?category=${cat.slug}`}
                    onClick={() => {
                      setCategoriesOpen(false);
                      triggerIfSameRoute('/shop', `/shop?category=${cat.slug}`);
                    }}
                    className="flex items-center justify-between px-3 py-2 rounded-lg text-sm text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 transition-colors"
                  >
                    <span>{cat.name}</span>
                    <span className="text-xs text-neutral-400 tabular-nums">{cat.productCount}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link
            to="/shop?newArrival=true"
            onClick={() => triggerIfSameRoute('/shop', '/shop?newArrival=true')}
            className="hover:text-neutral-950 transition-colors"
          >
            New Arrivals
          </Link>
          <Link
            to="/shop?onSale=true"
            onClick={() => triggerIfSameRoute('/shop', '/shop?onSale=true')}
            className="hover:text-neutral-950 transition-colors"
          >
            Offers
          </Link>
        </nav>

        {/* Live Search Bar with Suggestions */}
        <div ref={searchWrapperRef} className="hidden md:block relative flex-1 max-w-sm">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSuggestions(true);
              }}
              placeholder="Search iPhone, AirPods, MacBook, Nike..."
              aria-label="Search products"
              className="w-full h-10 pl-10 pr-4 text-sm bg-neutral-100 border border-transparent focus:bg-white focus:border-champagne-400 rounded-full outline-none transition-all placeholder:text-neutral-400"
            />
          </form>

          {showSuggestions && searchQuery.trim().length >= 2 && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-neutral-200 rounded-xl shadow-card overflow-hidden z-50">
              {searching ? (
                <div className="p-4 text-xs text-neutral-500">Searching catalog...</div>
              ) : suggestions.length > 0 ? (
                <div>
                  {suggestions.map((item) => (
                    <Link
                      key={item._id}
                      to={`/products/${item._id}`}
                      onClick={() => setShowSuggestions(false)}
                      className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-neutral-50 transition-colors border-b border-neutral-100 last:border-none"
                    >
                      <img
                        src={resolveAssetUrl(item.images?.[0])}
                        alt={item.name}
                        className="w-10 h-10 rounded-md object-cover bg-neutral-100 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-neutral-950 truncate">{item.name}</p>
                        <p className="text-xs text-neutral-500">{item.brand}</p>
                      </div>
                      <span className="text-xs font-semibold text-neutral-950 tabular-nums">
                        {formatCurrency(item.price)}
                      </span>
                    </Link>
                  ))}
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="w-full px-3.5 py-2.5 text-xs font-semibold text-neutral-900 bg-neutral-50 hover:bg-neutral-100 flex items-center justify-between transition-colors"
                  >
                    <span>View all results for &ldquo;{searchQuery.trim()}&rdquo;</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="p-4 text-xs text-neutral-500">
                  No products matched &ldquo;{searchQuery.trim()}&rdquo;.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Icons: Account, Wishlist, Cart */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {isAdmin && (
            <Link
              to="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-neutral-950 text-white text-xs font-medium hover:bg-neutral-800 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin</span>
            </Link>
          )}

          {/* Account Menu */}
          <div ref={accountRef} className="relative">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => setAccountOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-sm font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 transition-colors"
                aria-label="Account menu"
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline max-w-[90px] truncate">
                  {user?.name?.split(' ')[0]}
                </span>
              </button>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 transition-colors"
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">Sign In</span>
              </Link>
            )}

            {accountOpen && isAuthenticated && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-neutral-200 rounded-xl shadow-card py-1.5 z-50">
                <div className="px-4 py-2.5 border-b border-neutral-100">
                  <p className="text-sm font-semibold text-neutral-950 truncate">{user?.name}</p>
                  <p className="text-xs text-neutral-500 truncate">{user?.email}</p>
                </div>
                <Link
                  to="/account"
                  onClick={() => {
                    setAccountOpen(false);
                    triggerIfSameRoute('/account', '/account');
                  }}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 hover:text-neutral-950"
                >
                  <User className="w-4 h-4" />
                  <span>My Profile</span>
                </Link>
                <Link
                  to="/account?tab=orders"
                  onClick={() => {
                    setAccountOpen(false);
                    triggerIfSameRoute('/account', '/account?tab=orders');
                  }}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 hover:text-neutral-950"
                >
                  <Package className="w-4 h-4" />
                  <span>My Orders</span>
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 hover:text-neutral-950"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Admin Dashboard</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors border-t border-neutral-100 mt-1"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>

          {/* Wishlist Link */}
          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative p-2 rounded-lg text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 transition-colors"
          >
            <Heart className="w-5 h-5" />
            {wishlistCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-neutral-950 text-champagne-200 text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {wishlistCount}
              </span>
            )}
          </Link>

          {/* Cart Drawer Trigger */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Shopping bag"
            className="relative inline-flex items-center gap-1.5 p-2 rounded-lg text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 transition-colors"
          >
            <ShoppingBag className="w-5 h-5" />
            {summary.itemCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-champagne-300 text-neutral-950 text-[10px] font-bold flex items-center justify-center tabular-nums">
                {summary.itemCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col p-6 overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <span className="font-display font-bold text-lg tracking-tight">SHOPSPHERE</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-md hover:bg-neutral-100"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSearchSubmit} className="relative mb-6">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search catalog..."
                className="w-full h-10 pl-9 pr-3 text-sm bg-neutral-100 rounded-lg outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </form>

            <div className="space-y-1 mb-6">
              <Link
                to="/shop"
                onClick={() => {
                  setMobileOpen(false);
                  triggerIfSameRoute('/shop', '/shop');
                }}
                className="block py-2.5 text-base font-medium text-neutral-900 border-b border-neutral-100"
              >
                Shop All Products
              </Link>
              <Link
                to="/shop?newArrival=true"
                onClick={() => {
                  setMobileOpen(false);
                  triggerIfSameRoute('/shop', '/shop?newArrival=true');
                }}
                className="block py-2.5 text-base font-medium text-neutral-900 border-b border-neutral-100"
              >
                New Arrivals
              </Link>
              <Link
                to="/shop?onSale=true"
                onClick={() => {
                  setMobileOpen(false);
                  triggerIfSameRoute('/shop', '/shop?onSale=true');
                }}
                className="block py-2.5 text-base font-medium text-neutral-900 border-b border-neutral-100"
              >
                Seasonal Offers
              </Link>
            </div>

            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">
                Categories
              </p>
              <div className="space-y-1">
                {categories.map((cat) => (
                  <Link
                    key={cat._id}
                    to={`/shop?category=${cat.slug}`}
                    onClick={() => {
                      setMobileOpen(false);
                      triggerIfSameRoute('/shop', `/shop?category=${cat.slug}`);
                    }}
                    className="flex items-center justify-between py-2 text-sm text-neutral-700 hover:text-neutral-950"
                  >
                    <span>{cat.name}</span>
                    <span className="text-xs text-neutral-400">{cat.productCount}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-auto pt-4 border-t border-neutral-200 space-y-2">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/account"
                    onClick={() => setMobileOpen(false)}
                    className="block w-full py-2.5 text-center text-sm font-medium rounded-lg border border-neutral-300 text-neutral-900"
                  >
                    My Account ({user?.name?.split(' ')[0]})
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="block w-full py-2.5 text-center text-sm font-medium rounded-lg bg-neutral-950 text-white"
                    >
                      Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="block w-full py-2.5 text-center text-sm font-medium text-red-600"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="block w-full py-2.5 text-center text-sm font-medium rounded-lg bg-neutral-950 text-white"
                >
                  Sign In / Register
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
