import { useState, useEffect, useCallback } from "react";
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

export interface ManagedIndustrialProduct extends IndustrialProduct {
  isHidden?: boolean | undefined;
}

export function loadLocalIndustrialProducts(): ManagedIndustrialProduct[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(INDUSTRIAL_PRODUCTS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as ManagedIndustrialProduct[]) : null;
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
    typeof row.specs === "object" && row.specs !== null ? (row.specs as Record<string, unknown>) : {};
  const featuresEn = Array.isArray(row.features_en) ? (row.features_en as string[]) : [];
  const featuresAr = Array.isArray(row.features_ar) ? (row.features_ar as string[]) : [];
  const imagesArr = Array.isArray(row.images) ? (row.images as string[]) : [];
  const capacitiesArr = Array.isArray(row.available_capacities)
    ? (row.available_capacities as string[])
    : undefined;
  const gradesArr = Array.isArray(row.available_grades)
    ? (row.available_grades as IndustrialGrade[])
    : undefined;
  const variantsArr =
    Array.isArray(row.variants) && row.variants.length > 0
      ? (row.variants as IndustrialProduct["variants"])
      : undefined;

  const maxFeatLen = Math.max(featuresEn.length, featuresAr.length);
  const features = Array.from({ length: maxFeatLen }).map((_, idx) => ({
    en: featuresEn[idx] || featuresAr[idx] || "",
    ar: featuresAr[idx] || featuresEn[idx] || "",
  }));

  // Preserve bundled asset fallback when DB row has empty images array
  const seedMatch = initialIndustrialProducts.find((p) => p.slug === row.slug || p.sku === row.sku);
  const resolvedImages =
    imagesArr.length > 0
      ? imagesArr
      : seedMatch?.images && seedMatch.images.length > 0
      ? seedMatch.images
      : [industryImg];

  const stockQty =
    typeof row.stock_quantity === "number" ? row.stock_quantity : row.in_stock ? 10 : 0;

  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku || seedMatch?.sku || "YSM-IND-001",
    title: {
      en: row.title_en,
      ar: row.title_ar,
    },
    category: row.category,
    categoryName: {
      en: row.category_name_en,
      ar: row.category_name_ar,
    },
    description: {
      en: row.description_en || "",
      ar: row.description_ar || "",
    },
    features:
      features.length > 0
        ? features
        : seedMatch?.features || [
            { en: "Certified heavy-duty industrial equipment", ar: "معدات صناعية معتمدة للخدمة الشاقة" },
          ],
    specs: {
      powerRating: (specsRaw["powerRating"] as string) || seedMatch?.specs.powerRating || "—",
      voltage: (row.voltage as VoltagePhase) || seedMatch?.voltage || "380V 3-Phase",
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
    basePriceEGP: Number(row.base_price_egp) || 0,
    originalPriceEGP: row.original_price_egp ? Number(row.original_price_egp) : undefined,
    images: resolvedImages,
    voltage: (row.voltage as VoltagePhase) || seedMatch?.voltage || "380V 3-Phase",
    grade: (row.grade as IndustrialGrade) || seedMatch?.grade || "Heavy Duty",
    inStock: Boolean(row.in_stock) && stockQty > 0,
    stockQuantity: stockQty,
    isPopular: Boolean(row.is_popular),
    isDeal: Boolean(row.is_deal),
    isHidden: Boolean(row.is_hidden),
    rating: Number(row.rating) || 4.9,
    reviewsCount: Number(row.reviews_count) || 18,
    availableCapacities:
      capacitiesArr && capacitiesArr.length > 0 ? capacitiesArr : seedMatch?.availableCapacities,
    availableGrades: gradesArr && gradesArr.length > 0 ? gradesArr : seedMatch?.availableGrades,
    variants: variantsArr || seedMatch?.variants,
  };
}

export function useIndustrialProducts(options?: { includeHidden?: boolean }) {
  const includeHidden = options?.includeHidden ?? false;

  const filterVisible = useCallback(
    (list: ManagedIndustrialProduct[]) => (includeHidden ? list : list.filter((p) => !p.isHidden)),
    [includeHidden]
  );

  const [products, setProducts] = useState<ManagedIndustrialProduct[]>(() => {
    const local = loadLocalIndustrialProducts();
    return filterVisible(local ?? initialIndustrialProducts);
  });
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
    fetchProducts();

    const handleLocalUpdate = () => {
      const local = loadLocalIndustrialProducts();
      if (local) {
        setProducts(filterVisible(local));
      }
    };

    window.addEventListener(INDUSTRIAL_PRODUCTS_EVENT, handleLocalUpdate);
    window.addEventListener("storage", handleLocalUpdate);

    const channel = supabase
      .channel("industrial-products-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "industrial_products" },
        () => {
          fetchProducts();
        }
      )
      .subscribe();

    return () => {
      window.removeEventListener(INDUSTRIAL_PRODUCTS_EVENT, handleLocalUpdate);
      window.removeEventListener("storage", handleLocalUpdate);
      supabase.removeChannel(channel);
    };
  }, [fetchProducts, filterVisible]);

  return {
    products,
    loading,
    error,
    refetch: fetchProducts,
  };
}
