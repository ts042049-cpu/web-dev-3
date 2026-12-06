import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { resolveVariantPricing } from '../utils/variantPricing';

const CartContext = createContext(null);
const GUEST_CART_KEY = 'shopsphere_guest_cart';

const emptySummary = {
  itemCount: 0,
  subtotal: 0,
  shipping: 0,
  total: 0,
  itemSavings: 0,
  freeShippingThreshold: 1999,
};

const computeGuestSummary = (items) => {
  const subtotal = Number(
    items
      .reduce((sum, item) => {
        const unit = item.unitPrice ?? resolveVariantPricing(item.product, item.selectedSize).price;
        return sum + unit * item.quantity;
      }, 0)
      .toFixed(2)
  );
  const itemSavings = Number(
    items
      .reduce((sum, item) => {
        const resolved = resolveVariantPricing(item.product, item.selectedSize);
        const unit = item.unitPrice ?? resolved.price;
        const orig = item.unitOriginalPrice ?? resolved.originalPrice;
        return sum + Math.max(0, orig - unit) * item.quantity;
      }, 0)
      .toFixed(2)
  );
  const shipping = subtotal === 0 || subtotal >= 1999 ? 0 : 99;
  return {
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal,
    shipping,
    total: Number((subtotal + shipping).toFixed(2)),
    itemSavings,
    freeShippingThreshold: 1999,
  };
};

export const CartProvider = ({ children }) => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(emptySummary);
  const [cartLoading, setCartLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const loadCart = useCallback(async () => {
    if (authLoading) return;

    if (!isAuthenticated) {
      try {
        const stored = JSON.parse(sessionStorage.getItem(GUEST_CART_KEY) || '[]');
        setItems(stored);
        setSummary(computeGuestSummary(stored));
      } catch {
        setItems([]);
        setSummary(emptySummary);
      }
      return;
    }

    setCartLoading(true);
    try {
      const guestItems = JSON.parse(sessionStorage.getItem(GUEST_CART_KEY) || '[]');
      if (Array.isArray(guestItems) && guestItems.length > 0) {
        for (const g of guestItems) {
          try {
            await api.post('/cart', {
              productId: g.product._id,
              productSlug: g.product.slug || '',
              quantity: g.quantity,
              selectedSize: g.selectedSize || '',
              selectedColor: g.selectedColor || '',
            });
          } catch {
            // Skip unavailable item
          }
        }
        sessionStorage.removeItem(GUEST_CART_KEY);
      }

      const { data } = await api.get('/cart');
      setItems(data.cart?.items || []);
      setSummary(data.summary || emptySummary);
    } catch {
      setItems([]);
      setSummary(emptySummary);
    } finally {
      setCartLoading(false);
    }
  }, [isAuthenticated, authLoading]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const addToCart = async (
    product,
    quantity = 1,
    selectedSize = '',
    selectedColor = '',
    { openDrawer = true } = {}
  ) => {
    if (!product?._id) return false;

    if (!isAuthenticated) {
      const resolved = resolveVariantPricing(product, selectedSize);
      const effectiveSize = resolved.label || selectedSize;
      const unitPrice = resolved.price;
      const unitOriginalPrice = resolved.originalPrice;
      const next = [...items];
      const idx = next.findIndex(
        (i) =>
          i.product._id === product._id &&
          (i.selectedSize || '') === (effectiveSize || '') &&
          (i.selectedColor || '') === (selectedColor || '')
      );
      if (idx > -1) {
        const nextQty = next[idx].quantity + quantity;
        if (nextQty > product.stock) {
          showToast(`Only ${product.stock} unit(s) available in stock.`, 'error');
          return false;
        }
        next[idx] = {
          ...next[idx],
          quantity: nextQty,
          unitPrice,
          unitOriginalPrice,
          selectedWeight: resolved.weight,
          lineTotal: Number((unitPrice * nextQty).toFixed(2)),
        };
      } else {
        if (quantity > product.stock) {
          showToast(`Only ${product.stock} unit(s) available in stock.`, 'error');
          return false;
        }
        next.push({
          _id: `guest-${product._id}-${effectiveSize}-${selectedColor}`,
          product,
          quantity,
          selectedSize: effectiveSize,
          selectedWeight: resolved.weight,
          selectedColor,
          unitPrice,
          unitOriginalPrice,
          lineTotal: Number((unitPrice * quantity).toFixed(2)),
        });
      }
      sessionStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
      setItems(next);
      setSummary(computeGuestSummary(next));
      showToast(`Added "${product.name}" to your bag.`);
      if (openDrawer) setDrawerOpen(true);
      return true;
    }

    try {
      const { data } = await api.post('/cart', {
        productId: product._id,
        productSlug: product.slug || '',
        quantity,
        selectedSize,
        selectedColor,
      });
      setItems(data.cart?.items || []);
      setSummary(data.summary || emptySummary);
      showToast(`Added "${product.name}" to your bag.`);
      if (openDrawer) setDrawerOpen(true);
      return true;
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not add item to bag.', 'error');
      return false;
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    if (quantity < 1) return;

    if (!isAuthenticated) {
      const next = items.map((item) => {
        if (item._id !== itemId) return item;
        const clamped = Math.min(quantity, item.product.stock || quantity);
        const unit =
          item.unitPrice ?? resolveVariantPricing(item.product, item.selectedSize).price;
        return {
          ...item,
          quantity: clamped,
          lineTotal: Number((unit * clamped).toFixed(2)),
        };
      });
      sessionStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
      setItems(next);
      setSummary(computeGuestSummary(next));
      return;
    }

    try {
      const { data } = await api.put(`/cart/${itemId}`, { quantity });
      setItems(data.cart?.items || []);
      setSummary(data.summary || emptySummary);
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to update quantity.', 'error');
    }
  };

  const removeItem = async (itemId) => {
    if (!isAuthenticated) {
      const next = items.filter((i) => i._id !== itemId);
      sessionStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
      setItems(next);
      setSummary(computeGuestSummary(next));
      showToast('Item removed from bag.', 'info');
      return;
    }

    try {
      const { data } = await api.delete(`/cart/${itemId}`);
      setItems(data.cart?.items || []);
      setSummary(data.summary || emptySummary);
      showToast('Item removed from bag.', 'info');
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to remove item.', 'error');
    }
  };

  const clearLocalCartAfterOrder = () => {
    setItems([]);
    setSummary(emptySummary);
    setDrawerOpen(false);
    sessionStorage.removeItem(GUEST_CART_KEY);
  };

  return (
    <CartContext.Provider
      value={{
        items,
        summary,
        cartLoading,
        drawerOpen,
        setDrawerOpen,
        addToCart,
        updateQuantity,
        removeItem,
        refreshCart: loadCart,
        clearLocalCartAfterOrder,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
