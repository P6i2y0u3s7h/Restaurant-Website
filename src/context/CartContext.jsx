import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { calculateOrderTotals } from '../lib/format';
import { validateCouponCode } from '../services/api';

const CartContext = createContext(null);
const LS_CART_KEY = 'aurelia_cart_v2';
const LS_COUPON_KEY = 'aurelia_cart_coupon_v2';

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = window.localStorage.getItem(LS_CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [appliedCoupon, setAppliedCoupon] = useState(() => {
    try {
      const raw = window.localStorage.getItem(LS_COUPON_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [orderType, setOrderType] = useState('delivery');
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(LS_CART_KEY, JSON.stringify(items));
    } catch {
      // ignore quota errors
    }
  }, [items]);

  useEffect(() => {
    try {
      if (appliedCoupon) {
        window.localStorage.setItem(LS_COUPON_KEY, JSON.stringify(appliedCoupon));
      } else {
        window.localStorage.removeItem(LS_COUPON_KEY);
      }
    } catch {
      // ignore
    }
  }, [appliedCoupon]);

  const addItem = useCallback((dish, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.id === dish.id);
      if (existing) {
        return prev.map((i) =>
          i.id === dish.id ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [
        ...prev,
        {
          id: dish.id,
          name: dish.name,
          category: dish.category,
          price: Number(dish.price),
          image_url: dish.image_url,
          quantity,
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((id, quantity) => {
    const qty = Math.floor(Number(quantity));
    setItems((prev) => {
      if (qty <= 0) return prev.filter((i) => i.id !== id);
      return prev.map((i) => (i.id === id ? { ...i, quantity: Math.min(qty, 50) } : i));
    });
  }, []);

  const removeItem = useCallback((id) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
  }, []);

  const getItemQuantity = useCallback(
    (id) => items.find((i) => i.id === id)?.quantity || 0,
    [items]
  );

  const totals = useMemo(
    () => calculateOrderTotals(items, orderType, appliedCoupon),
    [items, orderType, appliedCoupon]
  );

  const itemCount = useMemo(
    () => items.reduce((sum, i) => sum + Number(i.quantity), 0),
    [items]
  );

  const applyCoupon = useCallback(
    async (code) => {
      const result = await validateCouponCode(code, totals.subtotal);
      if (result.valid) {
        setAppliedCoupon(result.coupon);
      }
      return result;
    },
    [totals.subtotal]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  const value = {
    items,
    itemCount,
    orderType,
    setOrderType,
    appliedCoupon,
    totals,
    isOpen,
    setIsOpen,
    openCart: () => setIsOpen(true),
    closeCart: () => setIsOpen(false),
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    getItemQuantity,
    applyCoupon,
    removeCoupon,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
