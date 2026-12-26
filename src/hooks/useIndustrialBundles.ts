import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  industrialBundles as initialIndustrialBundles,
  type IndustrialBundle,
  type VoltagePhase,
} from "@/data/industrialProductsData";
import industryImg from "@/assets/industry.jpg";

export const INDUSTRIAL_BUNDLES_STORAGE_KEY = "ysmed_industrial_bundles_v1";
export const INDUSTRIAL_BUNDLES_EVENT = "ysmed_industrial_bundles_updated";

let realtimeChannelSeq = 0;

function isValidIndustrialBundle(b: unknown): b is IndustrialBundle {
  if (!b || typeof b !== "object") return false;
  const obj = b as Record<string, unknown>;
  const name = obj["name"] as Record<string, unknown> | undefined;
  return (
    typeof obj["id"] === "string" &&
    typeof obj["slug"] === "string" &&
    !!name &&
    typeof name["en"] === "string" &&
    typeof name["ar"] === "string" &&
    typeof obj["equipmentPriceEGP"] === "number"
  );
}

export function loadLocalIndustrialBundles(): IndustrialBundle[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(INDUSTRIAL_BUNDLES_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const valid = parsed.filter(isValidIndustrialBundle);
    return valid.length > 0 ? valid : null;
  } catch {
    return null;
  }
}

export function saveLocalIndustrialBundles(list: IndustrialBundle[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(INDUSTRIAL_BUNDLES_STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(INDUSTRIAL_BUNDLES_EVENT));
  } catch (e) {
    console.warn("Could not persist industrial bundles locally:", e);
  }
}

export function sortIndustrialBundles(list: IndustrialBundle[]): IndustrialBundle[] {
  return [...list].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
}

export function mapDbRowToIndustrialBundle(row: any, idx = 0): IndustrialBundle {
  const seedMatch = initialIndustrialBundles.find((b) => b.slug === row?.slug);
  const includedItems = Array.isArray(row?.included_items)
    ? row.included_items.map((d: any) => ({
        name: {
          en: String(d?.name?.en ?? d?.name_en ?? ""),
          ar: String(d?.name?.ar ?? d?.name_ar ?? ""),
        },
        quantity: Math.max(1, Number(d?.quantity) || 1),
      }))
    : seedMatch?.includedItems ?? [];

  const mainFeatures = Array.isArray(row?.main_features)
    ? row.main_features.map((f: any) => ({
        en: String(f?.en ?? f?.feature_en ?? ""),
        ar: String(f?.ar ?? f?.feature_ar ?? ""),
      }))
    : seedMatch?.mainFeatures ?? [];

  const segRaw = String(row?.segment || seedMatch?.segment || "workshop");
  const segment: IndustrialBundle["segment"] =
    segRaw === "factory" || segRaw === "energy" ? segRaw : "workshop";

  return {
    id: String(row?.id ?? `bnd-${Date.now()}-${idx}`),
    slug: String(row?.slug ?? `bnd-${Date.now()}-${idx}`),
    name: {
      en: String(row?.name_en || seedMatch?.name.en || "Industrial Bundle"),
      ar: String(row?.name_ar || seedMatch?.name.ar || "باقة صناعية"),
    },
    facilityType: {
      en: String(row?.facility_type_en || seedMatch?.facilityType.en || "Workshop"),
      ar: String(row?.facility_type_ar || seedMatch?.facilityType.ar || "ورشة صناعية"),
    },
    segment,
    zonesCount: Math.max(1, Number(row?.zones_count) || seedMatch?.zonesCount || 2),
    tagline: {
      en: String(row?.tagline_en ?? seedMatch?.tagline.en ?? ""),
      ar: String(row?.tagline_ar ?? seedMatch?.tagline.ar ?? ""),
    },
    description: {
      en: String(row?.description_en ?? seedMatch?.description.en ?? ""),
      ar: String(row?.description_ar ?? seedMatch?.description.ar ?? ""),
    },
    includedItems,
    voltageStandard: (row?.voltage_standard || seedMatch?.voltageStandard || "380V 3-Phase") as VoltagePhase,
    mainFeatures,
    equipmentPriceEGP: Number(row?.equipment_price_egp) || 0,
    commissioningPriceEGP: Number(row?.commissioning_price_egp) || 0,
    discountPercentage:
      typeof row?.discount_percentage === "number" && row.discount_percentage > 0
        ? row.discount_percentage
        : undefined,
    isRecommended: Boolean(row?.is_recommended),
    isHidden: Boolean(row?.is_hidden),
    orderIndex: typeof row?.order_index === "number" ? row.order_index : idx,
    idealFor: {
      en: String(row?.ideal_for_en ?? seedMatch?.idealFor.en ?? ""),
      ar: String(row?.ideal_for_ar ?? seedMatch?.idealFor.ar ?? ""),
    },
    image: String(row?.image || seedMatch?.image || industryImg),
  };
}

export function useIndustrialBundles() {
  const [bundles, setBundles] = useState<IndustrialBundle[]>(
    initialIndustrialBundles.map((b, i) => ({ ...b, orderIndex: b.orderIndex ?? i }))
  );
  const [loading, setLoading] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);
  const mountedRef = useRef(true);

  const fetchBundles = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("industrial_bundles" as any)
        .select("*")
        .order("order_index", { ascending: true });

      if (!mountedRef.current) return;

      if (error) {
        setDbConnected(false);
        const local = loadLocalIndustrialBundles();
        if (local) setBundles(sortIndustrialBundles(local));
        return;
      }

      setDbConnected(true);
      if (data && data.length > 0) {
        const mapped = data.map((row: any, i: number) => mapDbRowToIndustrialBundle(row, i));
        setBundles(sortIndustrialBundles(mapped));
      } else {
        const local = loadLocalIndustrialBundles();
        if (local) setBundles(sortIndustrialBundles(local));
      }
    } catch {
      if (!mountedRef.current) return;
      setDbConnected(false);
      const local = loadLocalIndustrialBundles();
      if (local) setBundles(sortIndustrialBundles(local));
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    const local = loadLocalIndustrialBundles();
    if (local) setBundles(sortIndustrialBundles(local));

    fetchBundles();

    const onLocalUpdate = () => {
      const updated = loadLocalIndustrialBundles();
      if (updated) setBundles(sortIndustrialBundles(updated));
    };
    window.addEventListener(INDUSTRIAL_BUNDLES_EVENT, onLocalUpdate);

    realtimeChannelSeq += 1;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      channel = supabase
        .channel(`industrial-bundles-live-${realtimeChannelSeq}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "industrial_bundles" },
          () => {
            fetchBundles();
          }
        )
        .subscribe();
    } catch (e) {
      console.warn("Industrial bundles realtime subscribe warning:", e);
    }

    return () => {
      mountedRef.current = false;
      window.removeEventListener(INDUSTRIAL_BUNDLES_EVENT, onLocalUpdate);
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          // ignore
        }
      }
    };
  }, [fetchBundles]);

  return {
    bundles: bundles.filter((b) => !b.isHidden),
    allBundles: bundles,
    loading,
    dbConnected,
    refresh: fetchBundles,
  };
}
