import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-neutral-950 text-neutral-300 border-t border-champagne-400/25 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-neutral-800">
          <div className="md:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2.5 mb-4">
              <span className="w-7 h-7 rounded-full bg-champagne-300 ring-1 ring-champagne-200/40 flex items-center justify-center">
                <span className="w-2.5 h-2.5 rounded-full bg-neutral-950" />
              </span>
              <span className="font-display font-bold text-lg tracking-tight text-white">
                SHOPSPHERE
              </span>
            </Link>
            <p className="text-sm text-neutral-400 leading-relaxed">
              Curated everyday objects engineered for longevity, material honesty, and architectural simplicity.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white mb-4">
              Shop
            </h3>
            <ul className="space-y-2.5 text-sm text-neutral-400">
              <li>
                <Link to="/shop" className="hover:text-white transition-colors">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/shop?newArrival=true" className="hover:text-white transition-colors">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link to="/shop?sort=popularity" className="hover:text-white transition-colors">
                  Best Sellers
                </Link>
              </li>
              <li>
                <Link to="/shop?onSale=true" className="hover:text-white transition-colors">
                  Seasonal Offers
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white mb-4">
              Customer
            </h3>
            <ul className="space-y-2.5 text-sm text-neutral-400">
              <li>
                <Link to="/account" className="hover:text-white transition-colors">
                  Account Profile
                </Link>
              </li>
              <li>
                <Link to="/account?tab=orders" className="hover:text-white transition-colors">
                  Track Orders
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-white transition-colors">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-white transition-colors">
                  Shopping Bag
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white mb-4">
              Promise &amp; Support
            </h3>
            <ul className="space-y-2.5 text-sm text-neutral-400">
              <li>Free express shipping over ₹1,999</li>
              <li>30-day studio returns</li>
              <li>2-year product warranty</li>
              <li className="text-neutral-300 pt-1">support@shopsphere.com</li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>&copy; {new Date().getFullYear()} ShopSphere Commerce. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span className="text-champagne-300 font-mono">Codes: WELCOME10 &middot; SPHERE20 &middot; FLAT500</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
