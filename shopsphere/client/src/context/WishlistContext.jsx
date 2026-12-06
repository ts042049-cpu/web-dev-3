import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const WishlistContext = createContext(null);

export const WishlistProvider = ({ children }) => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [wishlistProducts, setWishlistProducts] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  const loadWishlist = useCallback(async () => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setWishlistProducts([]);
      return;
    }
    setWishlistLoading(true);
    try {
      const { data } = await api.get('/wishlist');
      setWishlistProducts(data.products || []);
    } catch {
      setWishlistProducts([]);
    } finally {
      setWishlistLoading(false);
    }
  }, [isAuthenticated, authLoading]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  const isWishlisted = useCallback(
    (productId) => wishlistProducts.some((p) => p._id === productId),
    [wishlistProducts]
  );

  const toggleWishlist = async (productId, productSlug = '') => {
    if (!isAuthenticated) {
      showToast('Please sign in to save items to your wishlist.', 'info');
      return false;
    }

    const currentlySaved = isWishlisted(productId);
    try {
      if (currentlySaved) {
        const { data } = await api.delete(`/wishlist/${productId}`);
        setWishlistProducts(data.products || []);
        showToast('Removed from wishlist.', 'info');
      } else {
        const { data } = await api.post('/wishlist', { productId, productSlug });
        setWishlistProducts(data.products || []);
        showToast('Saved to wishlist.');
      }
      return true;
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not update wishlist.', 'error');
      return false;
    }
  };

  const removeFromWishlist = async (productId) => {
    if (!isAuthenticated) return;
    try {
      const { data } = await api.delete(`/wishlist/${productId}`);
      setWishlistProducts(data.products || []);
      showToast('Removed from wishlist.', 'info');
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not remove item.', 'error');
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistProducts,
        wishlistCount: wishlistProducts.length,
        wishlistLoading,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
        refreshWishlist: loadWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
};
