import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { cartService } from '../services/cartService';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

const EMPTY_CART = { id: null, userId: null, items: [], totalAmount: 0 };

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    }
    setLoading(true);
    try {
      const data = await cartService.getMyCart();
      setCart(data);
      return data;
    } catch {
      return EMPTY_CART;
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addItem = useCallback(
    async (productId, quantity = 1) => {
      await cartService.addItem(productId, quantity);
      return refreshCart();
    },
    [refreshCart]
  );

  const updateQuantity = useCallback(
    async (cartItemId, quantity) => {
      await cartService.updateItemQuantity(cartItemId, quantity);
      return refreshCart();
    },
    [refreshCart]
  );

  const removeItem = useCallback(
    async (cartItemId) => {
      await cartService.removeItem(cartItemId);
      return refreshCart();
    },
    [refreshCart]
  );

  const clearCart = useCallback(async () => {
    await cartService.clearMyCart();
    return refreshCart();
  }, [refreshCart]);

  const itemCount = useMemo(
    () => (cart?.items || []).reduce((sum, item) => sum + (item.quantity || 0), 0),
    [cart]
  );

  const value = useMemo(
    () => ({
      cart,
      itemCount,
      loading,
      refreshCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [cart, itemCount, loading, refreshCart, addItem, updateQuantity, removeItem, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
