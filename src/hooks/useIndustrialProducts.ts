import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  industrialProducts as initialIndustrialProducts,
  type IndustrialProduct,
  type VoltagePhase,
  type IndustrialGrade,
} from "@/data/industrialProductsData";
import industryImg from "@/assets/industry.jpg";

export const INDUSTRIAL_PRODUCTS_STORAGE_KEY = "ysmed_industrial_products_v1";
export const INDUSTRIAL_PRODUCTS_EVENT = "ysmed_industrial_products_updated";

let realtimeChannelSeq = 0;

export interface ManagedIndustrialProduct extends IndustrialProduct {
  isHidden?: boolean | undefined;
  orderIndex?: number | undefined;
}

function isValidProduct(p: unknown): p is ManagedIndustrialProduct {
  if (!p || typeof p !== "object") return false;
  const obj = p as Record<string, unknown>;
  const title = obj["title"] as Record<string, unknown> | undefined;
  const categoryName = obj["categoryName"] as Record<string, unknown> | undefined;
  const specs = obj["specs"] as Record<string, unknown> | undefined;
  return (
    typeof obj["id"] === "string" &&
    typeof obj["slug"] === "string" &&
    typeof obj["basePriceEGP"] === "number" &&
    !!title &&
    typeof title["en"] === "string" &&
    typeof title["ar"] === "string" &&
    !!categoryName &&
    typeof categoryName["en"] === "string" &&
    typeof categoryName["ar"] === "string" &&
    !!specs &&
    typeof specs["powerRating"] === "string"
  );
}

export function loadLocalIndustrialProducts(): ManagedIndustrialProduct[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(INDUSTRIAL_PRODUCTS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const valid = parsed.filter(isValidProduct);
    return valid.length > 0 ? valid : null;
  } catch {
    return null;
  }
}

export function saveLocalIndustrialProducts(list: ManagedIndustrialProduct[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(INDUSTRIAL_PRODUCTS_STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(INDUSTRIAL_PRODUCTS_EVENT));
  } catch (e) {
    console.warn("Could not persist industrial products locally:", e);
  }
}

export function mapDbRowToIndustrialProduct(row: any): ManagedIndustrialProduct {
  const specsRaw =
    typeof row?.specs === "object" && row.specs !== null ? (row.specs as Record<string, unknown>) : {};
  const featuresEn = Array.isArray(row?.features_en) ? (row.features_en as string[]) : [];
  const featuresAr = Array.isArray(row?.features_ar) ? (row.features_ar as string[]) : [];
  const imagesArr = Array.isArray(row?.images) ? (row.images as string[]) : [];
  const capacitiesArr = Array.isArray(row?.available_capacities)
    ? (row.available_capacities as string[])
    : undefined;
  const gradesArr = Array.isArray(row?.available_grades)
    ? (row.available_grades as IndustrialGrade[])
    : undefined;
  const variantsArr =
    Array.isArray(row?.variants) && row.variants.length > 0
      ? (row.variants as IndustrialProduct["variants"])
      : undefined;

  const maxFeatLen = Math.max(featuresEn.length, featuresAr.length);
  const features = Array.from({ length: maxFeatLen }).map((_, idx) => ({
    en: featuresEn[idx] || featuresAr[idx] || "",
    ar: featuresAr[idx] || featuresEn[idx] || "",
  }));

  // Preserve bundled asset fallback when DB row has empty images array
  const seedMatch = initialIndustrialProducts.find((p) => p.slug === row?.slug || p.sku === row?.sku);
  const resolvedImages =
    imagesArr.length > 0
      ? imagesArr
      : seedMatch?.images && seedMatch.images.length > 0
      ? seedMatch.images
      : [industryImg];

  const stockQty =
    typeof row?.stock_quantity === "number" ? row.stock_quantity : row?.in_stock ? 10 : 0;

  return {
    id: String(row?.id ?? row?.slug ?? `ind-${Date.now()}`),
    slug: String(row?.slug ?? seedMatch?.slug ?? `ind-${Date.now()}`),
    sku: String(row?.sku || seedMatch?.sku || "YSM-IND-001"),
    title: {
      en: String(row?.title_en || seedMatch?.title.en || "Industrial Product"),
      ar: String(row?.title_ar || seedMatch?.title.ar || "منتج صناعي"),
    },
    category: String(row?.category || seedMatch?.category || "power"),
    categoryName: {
      en: String(row?.category_name_en || seedMatch?.categoryName.en || "Industrial"),
      ar: String(row?.category_name_ar || seedMatch?.categoryName.ar || "صناعي"),
    },
    description: {
      en: String(row?.description_en ?? seedMatch?.description.en ?? ""),
      ar: String(row?.description_ar ?? seedMatch?.description.ar ?? ""),
    },
    features:
      features.length > 0
        ? features
        : seedMatch?.features || [
            { en: "Certified heavy-duty industrial equipment", ar: "معدات صناعية معتمدة للخدمة الشاقة" },
          ],
    specs: {
      powerRating: (specsRaw["powerRating"] as string) || seedMatch?.specs.powerRating || "—",
      voltage: (row?.voltage as VoltagePhase) || seedMatch?.voltage || "380V 3-Phase",
      protectionRating:
        (specsRaw["protectionRating"] as string) || seedMatch?.specs.protectionRating || "IP54",
      certification:
        (specsRaw["certification"] as string) || seedMatch?.specs.certification || "CE • ISO 9001",
      warranty:
        (specsRaw["warranty"] as { en: string; ar: string } | undefined) ||
        seedMatch?.specs.warranty || { en: "1–2 Years Official Warranty", ar: "ضمان رسمي من سنة إلى سنتين" },
      origin:
        (specsRaw["origin"] as { en: string; ar: string } | undefined) ||
        seedMatch?.specs.origin || { en: "YSMED Industrial Supply", ar: "توريد YSMED الصناعي" },
      dimensions: (specsRaw["dimensions"] as string | undefined) || seedMatch?.specs.dimensions,
      weight: (specsRaw["weight"] as string | undefined) || seedMatch?.specs.weight,
    },
    basePriceEGP: Number(row?.base_price_egp) || seedMatch?.basePriceEGP || 0,
    originalPriceEGP: row?.original_price_egp ? Number(row.original_price_egp) : undefined,
    images: resolvedImages,
    voltage: (row?.voltage as VoltagePhase) || seedMatch?.voltage || "380V 3-Phase",
    grade: (row?.grade as IndustrialGrade) || seedMatch?.grade || "Heavy Duty",
    inStock: Boolean(row?.in_stock) && stockQty > 0,
    stockQuantity: stockQty,
    isPopular: Boolean(row?.is_popular),
    isDeal: Boolean(row?.is_deal),
    isHidden: Boolean(row?.is_hidden),
    orderIndex: typeof row?.order_index === "number" ? row.order_index : 0,
    rating: Number(row?.rating) || 4.9,
    reviewsCount: Number(row?.reviews_count) || 18,
    availableCapacities:
      capacitiesArr && capacitiesArr.length > 0 ? capacitiesArr : seedMatch?.availableCapacities,
    availableGrades: gradesArr && gradesArr.length > 0 ? gradesArr : seedMatch?.availableGrades,
    variants: variantsArr || seedMatch?.variants,
  };
}

export function useIndustrialProducts(options?: { includeHidden?: boolean }) {
  const includeHidden = options?.includeHidden ?? false;
  const channelNameRef = useRef<string | null>(null);

  const filterVisible = useCallback(
    (list: ManagedIndustrialProduct[]) => (includeHidden ? list : list.filter((p) => !p.isHidden)),
    [includeHidden]
  );

  // Initialize with seed catalog for SSR/hydration parity; sync localStorage/DB in useEffect
  const [products, setProducts] = useState<ManagedIndustrialProduct[]>(() =>
    filterVisible(initialIndustrialProducts)
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    try {
      const { data, error: fetchErr } = await supabase
        .from("industrial_products" as any)
        .select("*")
        .order("order_index", { ascending: true });

      if (fetchErr) {
        // Table not migrated yet — fall back cleanly to local overrides or seed catalog
        const local = loadLocalIndustrialProducts();
        setProducts(filterVisible(local ?? initialIndustrialProducts));
        setError(fetchErr.message);
        return;
      }

      if (data && data.length > 0) {
        const mapped = data.map(mapDbRowToIndustrialProduct);
        mapped.sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
        setProducts(filterVisible(mapped));
        saveLocalIndustrialProducts(mapped);
        setError(null);
      } else {
        const local = loadLocalIndustrialProducts();
        setProducts(filterVisible(local ?? initialIndustrialProducts));
      }
    } catch (err) {
      console.warn("Could not fetch industrial_products:", err);
      const local = loadLocalIndustrialProducts();
      setProducts(filterVisible(local ?? initialIndustrialProducts));
    } finally {
      setLoading(false);
    }
  }, [filterVisible]);

  useEffect(() => {
    // Hydrate any local admin overrides immediately on the client
    const local = loadLocalIndustrialProducts();
    if (local) {
      setProducts(filterVisible(local));
    }

    fetchProducts();

    const handleLocalUpdate = () => {
      const updatedLocal = loadLocalIndustrialProducts();
      if (updatedLocal) {
        setProducts(filterVisible(updatedLocal));
      }
    };

    window.addEventListener(INDUSTRIAL_PRODUCTS_EVENT, handleLocalUpdate);
    window.addEventListener("storage", handleLocalUpdate);

    // Use a unique channel name per hook instance so multiple consumers on the same page
    // (e.g. ProductsCatalog + ProductsWishlistModal) never collide on postgres_changes
    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      if (!channelNameRef.current) {
        realtimeChannelSeq += 1;
        channelNameRef.current = `industrial-products-live-${realtimeChannelSeq}`;
      }
      channel = supabase
        .channel(channelNameRef.current)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "industrial_products" },
          () => {
            fetchProducts();
          }
        )
        .subscribe();
    } catch (subErr) {
      console.warn("Could not subscribe to industrial_products realtime updates:", subErr);
    }

    return () => {
      window.removeEventListener(INDUSTRIAL_PRODUCTS_EVENT, handleLocalUpdate);
      window.removeEventListener("storage", handleLocalUpdate);
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          // ignore cleanup failures
        }
      }
    };
  }, [fetchProducts, filterVisible]);

  return {
    products,
    loading,
    error,
    refetch: fetchProducts,
  };
}
