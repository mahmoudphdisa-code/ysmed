import { describe, it, expect, vi, beforeEach } from "vitest";
import React, { act } from "react";
import { createRoot } from "react-dom/client";

type MockCartRow = {
  user_id: string;
  item_id: string;
  product_id: string;
  title_en: string;
  title_ar: string;
  variant_label_en: string | null;
  variant_label_ar: string | null;
  gang_count: number | null;
  protocol: string | null;
  color: string | null;
  price_egp: number;
  original_price_egp: number | null;
  quantity: number;
  image: string;
  updated_at?: string;
};

let mockDbRows: MockCartRow[] = [];
let mockUser: { id: string } | null = null;
let authListeners: Array<(event: string, session: { user: { id: string } } | null) => void> = [];

vi.mock("@/integrations/supabase/client", () => {
  return {
    supabase: {
      auth: {
        getUser: vi.fn(async () => ({ data: { user: mockUser } })),
        onAuthStateChange: vi.fn(
          (cb: (event: string, session: { user: { id: string } } | null) => void) => {
            authListeners.push(cb);
            Promise.resolve().then(() => {
              cb("INITIAL_SESSION", mockUser ? { user: mockUser } : null);
            });
            return {
              data: {
                subscription: {
                  unsubscribe: () => {
                    authListeners = authListeners.filter((x) => x !== cb);
                  },
                },
              },
            };
          }
        ),
      },
      from: vi.fn((table: string) => {
        if (table !== "cart_items") {
          return {
            select: () => ({ eq: async () => ({ data: [], error: null }) }),
          };
        }
        return {
          select: () => ({
            eq: async (_col: string, uid: string) => ({
              data: mockDbRows.filter((r) => r.user_id === uid).map((r) => ({ ...r })),
              error: null,
            }),
          }),
          upsert: async (payload: MockCartRow | MockCartRow[]) => {
            const rows = Array.isArray(payload) ? payload : [payload];
            for (const row of rows) {
              const idx = mockDbRows.findIndex(
                (r) => r.user_id === row.user_id && r.item_id === row.item_id
              );
              if (idx >= 0) {
                mockDbRows[idx] = { ...row };
              } else {
                mockDbRows.push({ ...row });
              }
            }
            return { error: null };
          },
          update: (patch: Partial<MockCartRow>) => ({
            match: async (cond: { user_id: string; item_id: string }) => {
              const idx = mockDbRows.findIndex(
                (r) => r.user_id === cond.user_id && r.item_id === cond.item_id
              );
              if (idx >= 0 && mockDbRows[idx]) {
                mockDbRows[idx] = { ...mockDbRows[idx]!, ...patch };
              }
              return { error: null };
            },
          }),
          delete: () => ({
            match: async (cond: { user_id: string; item_id: string }) => {
              mockDbRows = mockDbRows.filter(
                (r) => !(r.user_id === cond.user_id && r.item_id === cond.item_id)
              );
              return { error: null };
            },
            eq: async (_col: string, uid: string) => {
              mockDbRows = mockDbRows.filter((r) => r.user_id !== uid);
              return { error: null };
            },
          }),
        };
      }),
    },
  };
});

import { useSmartCart, __resetSmartCartSyncForTests } from "@/hooks/useSmartCart";

function mountCartConsumer() {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  let latest: ReturnType<typeof useSmartCart> | null = null;

  function Consumer() {
    latest = useSmartCart();
    return React.createElement("span", { "data-qty": String(latest.totalItems) });
  }

  act(() => {
    root.render(React.createElement(Consumer));
  });

  return {
    get current() {
      return latest!;
    },
    unmount() {
      act(() => root.unmount());
      container.remove();
    },
  };
}

describe("useSmartCart runaway sync regression", () => {
  beforeEach(() => {
    localStorage.clear();
    __resetSmartCartSyncForTests();
    mockDbRows = [];
    authListeners = [];
    mockUser = { id: "user-staging-1" };
    (globalThis as Record<string, unknown>)["IS_REACT_ACT_ENVIRONMENT"] = true;
  });

  it("keeps quantity at 1 across multiple mounted hooks and repeated reloads", async () => {
    const seededItem = {
      id: "mini-switch-1-Wi-Fi-Black",
      productId: "mini-switch",
      titleEn: "Mini Wi-Fi/Zigbee Smart Switch",
      titleAr: "مفتاح ذكي ميني",
      priceEGP: 1,
      quantity: 1,
      image: "test.jpg",
    };
    mockDbRows = [
      {
        user_id: "user-staging-1",
        item_id: seededItem.id,
        product_id: seededItem.productId,
        title_en: seededItem.titleEn,
        title_ar: seededItem.titleAr,
        variant_label_en: "1G • Wi-Fi • Black",
        variant_label_ar: null,
        gang_count: 1,
        protocol: "Wi-Fi",
        color: "Black",
        price_egp: 1,
        original_price_egp: null,
        quantity: 1,
        image: "test.jpg",
      },
    ];
    localStorage.setItem("ysmed_smart_cart_v1", JSON.stringify([seededItem]));

    for (let reload = 1; reload <= 3; reload++) {
      const h1 = mountCartConsumer();
      const h2 = mountCartConsumer();
      const h3 = mountCartConsumer();
      const h4 = mountCartConsumer();

      await act(async () => {
        await new Promise((r) => setTimeout(r, 40));
      });

      expect(mockDbRows[0]?.quantity).toBe(1);
      expect(h1.current.totalItems).toBe(1);

      h1.unmount();
      h2.unmount();
      h3.unmount();
      h4.unmount();
    }
  });

  it("merges a genuine guest cart once upon sign-in, then does not re-merge on reload", async () => {
    localStorage.setItem(
      "ysmed_smart_cart_v1",
      JSON.stringify([
        {
          id: "mini-switch-1-Wi-Fi-Black",
          productId: "mini-switch",
          titleEn: "Mini Wi-Fi/Zigbee Smart Switch",
          titleAr: "مفتاح ذكي ميني",
          priceEGP: 1,
          quantity: 1,
          image: "test.jpg",
        },
      ])
    );
    localStorage.setItem("ysmed_smart_cart_owner_v1", "guest");

    mockDbRows = [
      {
        user_id: "user-staging-1",
        item_id: "mini-switch-1-Wi-Fi-Black",
        product_id: "mini-switch",
        title_en: "Mini Wi-Fi/Zigbee Smart Switch",
        title_ar: "مفتاح ذكي ميني",
        variant_label_en: "1G • Wi-Fi • Black",
        variant_label_ar: null,
        gang_count: 1,
        protocol: "Wi-Fi",
        color: "Black",
        price_egp: 1,
        original_price_egp: null,
        quantity: 1,
        image: "test.jpg",
      },
    ];

    const loginHook = mountCartConsumer();
    await act(async () => {
      await new Promise((r) => setTimeout(r, 40));
    });
    expect(mockDbRows[0]?.quantity).toBe(2);
    expect(loginHook.current.totalItems).toBe(2);
    loginHook.unmount();

    const r1 = mountCartConsumer();
    const r2 = mountCartConsumer();
    const r3 = mountCartConsumer();
    await act(async () => {
      await new Promise((r) => setTimeout(r, 40));
    });
    expect(mockDbRows[0]?.quantity).toBe(2);
    expect(r1.current.totalItems).toBe(2);
    r1.unmount();
    r2.unmount();
    r3.unmount();
  });

  it("clamps corrupted huge quantities defensively when loading", async () => {
    mockDbRows = [
      {
        user_id: "user-staging-1",
        item_id: "mini-switch-1-Wi-Fi-Black",
        product_id: "mini-switch",
        title_en: "Mini Wi-Fi/Zigbee Smart Switch",
        title_ar: "مفتاح ذكي ميني",
        variant_label_en: null,
        variant_label_ar: null,
        gang_count: 1,
        protocol: "Wi-Fi",
        color: "Black",
        price_egp: 1,
        original_price_egp: null,
        quantity: 165597850,
        image: "test.jpg",
      },
    ];
    const h = mountCartConsumer();
    await act(async () => {
      await new Promise((r) => setTimeout(r, 40));
    });
    expect(h.current.totalItems).toBe(999);
    h.unmount();
  });
});
