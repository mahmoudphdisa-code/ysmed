import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";

export interface IndustrialCartItem {
  id: string; // unique cart item id (productId + variant)
  productId: string;
  sku?: string | undefined;
  titleEn: string;
  titleAr: string;
  variantLabelEn?: string | undefined;
  variantLabelAr?: string | undefined;
  capacity?: string | undefined;
  voltage?: string | undefined;
  grade?: string | undefined;
  priceEGP: number;
  originalPriceEGP?: number | undefined;
  quantity: number;
  image: string;
}

const STORAGE_KEY = "ysmed_industrial_cart_v1";
const EVENT_NAME = "ysmed_industrial_cart_updated";

function readStorage(): IndustrialCartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? (JSON.parse(saved) as IndustrialCartItem[]) : [];
  } catch (e) {
    console.error("Failed to load industrial cart from localStorage", e);
    return [];
  }
}

export function useIndustrialCart() {
  const [items, setItems] = useState<IndustrialCartItem[]>(readStorage);

  const persist = useCallback((newItems: IndustrialCartItem[]) => {
    setItems(newItems);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newItems));
      window.dispatchEvent(new Event(EVENT_NAME));
    } catch (e) {
      console.error("Failed to save industrial cart to localStorage", e);
    }
  }, []);

  useEffect(() => {
    const handleUpdate = () => setItems(readStorage());
    window.addEventListener(EVENT_NAME, handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener(EVENT_NAME, handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  const addToCart = useCallback(
    (
      item: Omit<IndustrialCartItem, "quantity"> & { quantity?: number | undefined },
      lang: "en" | "ar" = "en"
    ) => {
      const qtyToAdd = item.quantity || 1;
      const current = readStorage();
      const existingIndex = current.findIndex((i) => i.id === item.id);
      let updated: IndustrialCartItem[];

      if (existingIndex > -1 && current[existingIndex]) {
        const existing = current[existingIndex];
        updated = [...current];
        updated[existingIndex] = { ...existing, quantity: existing.quantity + qtyToAdd };
      } else {
        const { quantity: _q, ...rest } = item;
        updated = [...current, { ...rest, quantity: qtyToAdd }];
      }

      persist(updated);

      toast.success(
        lang === "ar"
          ? `تمت إضافة "${item.titleAr}" إلى سلة الطلبات`
          : `Added "${item.titleEn}" to your order cart`
      );
    },
    [persist]
  );

  const updateQuantity = useCallback(
    (id: string, delta: number) => {
      const current = readStorage();
      const updated = current
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter((i): i is IndustrialCartItem => i !== null);

      persist(updated);
    },
    [persist]
  );

  const removeFromCart = useCallback(
    (id: string, lang: "en" | "ar" = "en") => {
      const current = readStorage();
      const existed = current.some((i) => i.id === id);
      persist(current.filter((i) => i.id !== id));
      if (existed) {
        toast.info(
          lang === "ar" ? "تم حذف المنتج من سلة الطلبات" : "Removed item from order cart"
        );
      }
    },
    [persist]
  );

  const clearCart = useCallback(() => {
    persist([]);
  }, [persist]);

  const totalItems = items.reduce((acc, curr) => acc + curr.quantity, 0);
  const subtotalEGP = items.reduce((acc, curr) => acc + curr.priceEGP * curr.quantity, 0);
  const originalSubtotalEGP = items.reduce(
    (acc, curr) => acc + (curr.originalPriceEGP || curr.priceEGP) * curr.quantity,
    0
  );
  const totalSavingsEGP = Math.max(0, originalSubtotalEGP - subtotalEGP);

  return {
    items,
    totalItems,
    subtotalEGP,
    originalSubtotalEGP,
    totalSavingsEGP,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
  };
}
