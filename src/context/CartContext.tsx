import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ShopProductItem } from './DataContext';

export interface CartItem {
  productId: number;
  slug: string;
  sku: string;
  titleEn: string;
  titleNe: string;
  imageUrl: string;
  priceNpr: number;
  variant: string;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotalNpr: number;
  deliveryFeeNpr: number;
  totalNpr: number;
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
  addItem: (product: ShopProductItem, quantity?: number, variant?: string) => void;
  updateQty: (productId: number, variant: string, quantity: number) => void;
  removeItem: (productId: number, variant: string) => void;
  clearCart: () => void;
}

const STORAGE_KEY = 'nagriksewa_cart_v1';

const CartContext = createContext<CartContextValue | undefined>(undefined);

function loadStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadStoredCart);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const addItem = useCallback((product: ShopProductItem, quantity = 1, variant?: string) => {
    let parsedVariants: string[] = [];
    try {
      const p = JSON.parse(product.variantsJson || '[]');
      if (Array.isArray(p)) parsedVariants = p.map(String);
    } catch {
      // ignore
    }
    const chosenVariant = (variant || parsedVariants[0] || 'Standard').trim();
    const qtyToAdd = Math.max(1, Math.min(20, Math.round(quantity)));

    setItems((prev) => {
      const idx = prev.findIndex(
        (it) => it.productId === product.id && it.variant === chosenVariant
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(20, next[idx].quantity + qtyToAdd),
          priceNpr: product.priceNpr,
          titleEn: product.titleEn,
          titleNe: product.titleNe,
          imageUrl: product.imageUrl,
        };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          sku: product.sku,
          titleEn: product.titleEn,
          titleNe: product.titleNe,
          imageUrl: product.imageUrl,
          priceNpr: product.priceNpr,
          variant: chosenVariant,
          quantity: qtyToAdd,
        },
      ];
    });
  }, []);

  const updateQty = useCallback((productId: number, variant: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) =>
        prev.filter((it) => !(it.productId === productId && it.variant === variant))
      );
      return;
    }
    const clamped = Math.max(1, Math.min(20, Math.round(quantity)));
    setItems((prev) =>
      prev.map((it) =>
        it.productId === productId && it.variant === variant ? { ...it, quantity: clamped } : it
      )
    );
  }, []);

  const removeItem = useCallback((productId: number, variant: string) => {
    setItems((prev) =>
      prev.filter((it) => !(it.productId === productId && it.variant === variant))
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalCount = items.reduce((sum, it) => sum + it.quantity, 0);
  const subtotalNpr = items.reduce((sum, it) => sum + it.priceNpr * it.quantity, 0);
  const deliveryFeeNpr = subtotalNpr === 0 || subtotalNpr >= 2500 ? 0 : 120;
  const totalNpr = subtotalNpr + deliveryFeeNpr;

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotalNpr,
        deliveryFeeNpr,
        totalNpr,
        isDrawerOpen,
        setIsDrawerOpen,
        addItem,
        updateQty,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
