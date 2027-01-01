import { useState, useEffect, useCallback, useRef } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type DbCartRow = Database["public"]["Tables"]["cart_items"]["Row"];

export interface CartItem {
  id: string; // unique cart item id (e.g. productId + variant)
  productId: string;
  titleEn: string;
  titleAr: string;
  variantLabelEn?: string | undefined;
  variantLabelAr?: string | undefined;
  gangCount?: number | undefined;
  protocol?: string | undefined;
  color?: string | undefined;
  priceEGP: number;
  originalPriceEGP?: number | undefined;
  quantity: number;
  image: string;
}

const STORAGE_KEY = "ysmed_smart_cart_v1";
const OWNER_KEY = "ysmed_smart_cart_owner_v1";
const EVENT_NAME = "ysmed_cart_updated";
const MAX_ITEM_QUANTITY = 999;

// Module-level single-flight sync lock so multiple mounted consumers on the same page
// never execute overlapping guest-cart merges or double-count quantities.
let activeSyncPromise: Promise<void> | null = null;
let activeSyncUserId: string | null = null;
let lastSyncedUserId: string | null = null;

function clampQty(raw: unknown): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 1) return 1;
  return Math.min(MAX_ITEM_QUANTITY, Math.floor(num));
}

function readLocalCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((i): i is CartItem => !!i && typeof i === "object" && typeof i.id === "string")
      .map((i) => ({ ...i, quantity: clampQty(i.quantity) }));
  } catch (e) {
    console.error("Failed to load cart from localStorage", e);
    return [];
  }
}

function readCartOwner(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(OWNER_KEY);
  } catch {
    return null;
  }
}

function writeCartOwner(owner: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(OWNER_KEY, owner);
  } catch {
    // ignore storage errors
  }
}

function writeLocalCart(newItems: CartItem[]) {
  if (typeof window === "undefined") return;
  const sanitized = newItems.map((i) => ({ ...i, quantity: clampQty(i.quantity) }));
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
    window.dispatchEvent(new Event(EVENT_NAME));
  } catch (e) {
    console.error("Failed to save cart to localStorage", e);
  }
}

function mapDbRowToCartItem(row: DbCartRow): CartItem {
  return {
    id: row.item_id,
    productId: row.product_id,
    titleEn: row.title_en,
    titleAr: row.title_ar,
    variantLabelEn: row.variant_label_en || undefined,
    variantLabelAr: row.variant_label_ar || undefined,
    gangCount: row.gang_count || undefined,
    protocol: row.protocol || undefined,
    color: row.color || undefined,
    priceEGP: row.price_egp,
    originalPriceEGP: row.original_price_egp || undefined,
    quantity: clampQty(row.quantity),
    image: row.image,
  };
}

function mapCartItemToDbRow(item: CartItem, userId: string) {
  return {
    user_id: userId,
    item_id: item.id,
    product_id: item.productId,
    title_en: item.titleEn,
    title_ar: item.titleAr,
    variant_label_en: item.variantLabelEn || null,
    variant_label_ar: item.variantLabelAr || null,
    gang_count: item.gangCount || null,
    protocol: item.protocol || null,
    color: item.color || null,
    price_egp: item.priceEGP,
    original_price_egp: item.originalPriceEGP || null,
    quantity: clampQty(item.quantity),
    image: item.image,
    updated_at: new Date().toISOString(),
  };
}

/**
 * Single-flight Supabase cart synchronization.
 * Only merges localStorage into DB when localStorage explicitly belongs to an anonymous "guest".
 * When localStorage already belongs to `uid` (normal reload while signed in) or another user,
 * Supabase DB is the authoritative source of truth and replaces localStorage without adding.
 */
async function syncCartWithSupabaseOnce(uid: string): Promise<void> {
  if (activeSyncPromise && activeSyncUserId === uid) {
    return activeSyncPromise;
  }

  activeSyncUserId = uid;
  const run = (async () => {
    try {
      const { data, error } = await supabase
        .from("cart_items")
        .select("*")
        .eq("user_id", uid);

      if (error) {
        console.warn("Could not query cart_items from Supabase:", error.message);
        return;
      }

      const dbCartItems: CartItem[] = (data || []).map(mapDbRowToCartItem);
      const owner = readCartOwner();
      const localItems = readLocalCart();

      // Genuine guest -> signed-in handoff happens strictly ONCE
      if (owner === "guest" && localItems.length > 0) {
        // Flip owner immediately before async upsert so no concurrent call can re-merge
        writeCartOwner(uid);

        const mergedMap = new Map<string, CartItem>();
        dbCartItems.forEach((item) => mergedMap.set(item.id, item));

        for (const guestItem of localItems) {
          const existing = mergedMap.get(guestItem.id);
          if (existing) {
            mergedMap.set(guestItem.id, {
              ...existing,
              quantity: clampQty(existing.quantity + guestItem.quantity),
            });
          } else {
            mergedMap.set(guestItem.id, { ...guestItem, quantity: clampQty(guestItem.quantity) });
          }
        }

        const mergedItems = Array.from(mergedMap.values());
        writeLocalCart(mergedItems);

        const payload = mergedItems.map((item) => mapCartItemToDbRow(item, uid));
        const { error: upsertErr } = await supabase
          .from("cart_items")
          .upsert(payload, { onConflict: "user_id, item_id" });
        if (upsertErr) {
          console.warn("Supabase cart merge upsert error:", upsertErr.message);
        }
      } else {
        // Already owned by `uid`, unknown legacy owner, or switched user -> DB is truth
        writeCartOwner(uid);
        writeLocalCart(dbCartItems);
      }

      lastSyncedUserId = uid;
    } catch (err) {
      console.error("Failed to sync cart with Supabase:", err);
    } finally {
      activeSyncPromise = null;
      activeSyncUserId = null;
    }
  })();

  activeSyncPromise = run;
  return run;
}

/** Test-only reset helper for isolated Vitest runs. */
export function __resetSmartCartSyncForTests() {
  activeSyncPromise = null;
  activeSyncUserId = null;
  lastSyncedUserId = null;
}

export function useSmartCart() {
  const [items, setItems] = useState<CartItem[]>(() => readLocalCart());
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const userIdRef = useRef<string | null>(null);
  userIdRef.current = currentUserId;

  const persistLocally = useCallback((newItems: CartItem[]) => {
    const sanitized = newItems.map((i) => ({ ...i, quantity: clampQty(i.quantity) }));
    setItems(sanitized);
    writeLocalCart(sanitized);
  }, []);

  // Auth state listener — deduplicated via module-level single-flight sync lock
  useEffect(() => {
    let active = true;

    const handleAuthUser = (event: string, uid: string | null) => {
      if (!active) return;
      setCurrentUserId(uid);

      if (uid) {
        // Only run DB sync if this user hasn't already been synced in this session,
        // or on explicit sign-in / initial session handoff
        if (lastSyncedUserId !== uid || event === "SIGNED_IN") {
          void syncCartWithSupabaseOnce(uid);
        } else {
          // Already synced: simply ensure local React state matches localStorage
          setItems(readLocalCart());
        }
      } else if (event === "SIGNED_OUT") {
        lastSyncedUserId = null;
        writeCartOwner("guest");
        writeLocalCart([]);
        setItems([]);
      } else if (!readCartOwner()) {
        writeCartOwner("guest");
      }
    };

    supabase.auth.getUser().then(({ data: userRes }) => {
      if (!active) return;
      handleAuthUser("GET_USER", userRes?.user?.id || null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      handleAuthUser(event, session?.user?.id || null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Listen for cross-component / cross-tab updates
  useEffect(() => {
    const handleUpdate = () => {
      setItems(readLocalCart());
    };
    window.addEventListener(EVENT_NAME, handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener(EVENT_NAME, handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  const addToCart = useCallback(
    (
      item: Omit<CartItem, "quantity"> & { quantity?: number | undefined },
      lang: "en" | "ar" = "en"
    ) => {
      const qtyToAdd = clampQty(item.quantity ?? 1);
      const current = readLocalCart();

      const existingIndex = current.findIndex((i) => i.id === item.id);
      let updated: CartItem[];
      let targetItem: CartItem;

      const existing = existingIndex > -1 ? current[existingIndex] : undefined;
      if (existing) {
        targetItem = {
          ...existing,
          quantity: clampQty(existing.quantity + qtyToAdd),
        };
        updated = [...current];
        updated[existingIndex] = targetItem;
      } else {
        const { quantity: _q, ...rest } = item;
        targetItem = {
          ...rest,
          quantity: qtyToAdd,
        };
        updated = [...current, targetItem];
      }

      const uid = userIdRef.current;
      writeCartOwner(uid ?? "guest");
      persistLocally(updated);

      if (uid) {
        supabase
          .from("cart_items")
          .upsert(mapCartItemToDbRow(targetItem, uid), { onConflict: "user_id, item_id" })
          .then(({ error }) => {
            if (error) console.warn("Supabase cart upsert error:", error.message);
          });
      }

      toast.success(
        lang === "ar"
          ? `تمت إضافة "${item.titleAr}" إلى سلة المشتريات!`
          : `Added "${item.titleEn}" to your cart!`
      );
    },
    [persistLocally]
  );

  const updateQuantity = useCallback(
    (id: string, delta: number) => {
      const current = readLocalCart();
      let updatedTarget: CartItem | null = null;
      let willDelete = false;

      const updated = current
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            if (newQty > 0) {
              updatedTarget = { ...item, quantity: clampQty(newQty) };
              return updatedTarget;
            }
            willDelete = true;
            return null;
          }
          return item;
        })
        .filter((i): i is CartItem => i !== null);

      persistLocally(updated);

      const uid = userIdRef.current;
      if (uid) {
        if (willDelete) {
          supabase
            .from("cart_items")
            .delete()
            .match({ user_id: uid, item_id: id })
            .then(({ error }) => {
              if (error) console.warn("Supabase cart delete error:", error.message);
            });
        } else if (updatedTarget) {
          supabase
            .from("cart_items")
            .update({
              quantity: (updatedTarget as CartItem).quantity,
              updated_at: new Date().toISOString(),
            })
            .match({ user_id: uid, item_id: id })
            .then(({ error }) => {
              if (error) console.warn("Supabase cart update error:", error.message);
            });
        }
      }
    },
    [persistLocally]
  );

  const removeFromCart = useCallback(
    (id: string, lang: "en" | "ar" = "en") => {
      const current = readLocalCart();
      const item = current.find((i) => i.id === id);
      const updated = current.filter((i) => i.id !== id);
      persistLocally(updated);

      const uid = userIdRef.current;
      if (uid) {
        supabase
          .from("cart_items")
          .delete()
          .match({ user_id: uid, item_id: id })
          .then(({ error }) => {
            if (error) console.warn("Supabase cart delete error:", error.message);
          });
      }

      if (item) {
        toast.info(lang === "ar" ? "تم حذف المنتج من السلة" : "Removed item from cart");
      }
    },
    [persistLocally]
  );

  const clearCart = useCallback(() => {
    persistLocally([]);
    const uid = userIdRef.current;
    if (uid) {
      supabase
        .from("cart_items")
        .delete()
        .eq("user_id", uid)
        .then(({ error }) => {
          if (error) console.warn("Supabase cart clear error:", error.message);
        });
    }
  }, [persistLocally]);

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
    isUserLoggedIn: !!currentUserId,
  };
}
