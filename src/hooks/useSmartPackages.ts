import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  smartPackages as initialSmartPackages,
  type SmartPackage,
  type Protocol,
} from "@/data/smartHomesData";
import buildingsImg from "@/assets/buildings.jpg";

export const SMART_PACKAGES_STORAGE_KEY = "ysmed_smart_packages_v1";
export const SMART_PACKAGES_EVENT = "ysmed_smart_packages_updated";

let realtimeChannelSeq = 0;

function isValidSmartPackage(p: unknown): p is SmartPackage {
  if (!p || typeof p !== "object") return false;
  const obj = p as Record<string, unknown>;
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

export function loadLocalSmartPackages(): SmartPackage[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SMART_PACKAGES_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const valid = parsed.filter(isValidSmartPackage);
    return valid.length > 0 ? valid : null;
  } catch {
    return null;
  }
}

export function saveLocalSmartPackages(list: SmartPackage[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SMART_PACKAGES_STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(SMART_PACKAGES_EVENT));
  } catch (e) {
    console.warn("Could not persist smart packages locally:", e);
  }
}

export function sortSmartPackages(list: SmartPackage[]): SmartPackage[] {
  return [...list].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
}

export function mapDbRowToSmartPackage(row: any, idx = 0): SmartPackage {
  const seedMatch = initialSmartPackages.find((p) => p.slug === row?.slug);
  const includedDevices = Array.isArray(row?.included_devices)
    ? row.included_devices.map((d: any) => ({
        name: {
          en: String(d?.name?.en ?? d?.name_en ?? ""),
          ar: String(d?.name?.ar ?? d?.name_ar ?? ""),
        },
        quantity: Math.max(1, Number(d?.quantity) || 1),
        icon: String(d?.icon || "Zap"),
      }))
    : seedMatch?.includedDevices ?? [];

  const mainFeatures = Array.isArray(row?.main_features)
    ? row.main_features.map((f: any) => ({
        en: String(f?.en ?? f?.feature_en ?? ""),
        ar: String(f?.ar ?? f?.feature_ar ?? ""),
      }))
    : seedMatch?.mainFeatures ?? [];

  return {
    id: String(row?.id ?? `pkg-${Date.now()}-${idx}`),
    slug: String(row?.slug ?? `pkg-${Date.now()}-${idx}`),
    name: {
      en: String(row?.name_en || seedMatch?.name.en || "Smart Package"),
      ar: String(row?.name_ar || seedMatch?.name.ar || "باقة ذكية"),
    },
    propertyType: {
      en: String(row?.property_type_en || seedMatch?.propertyType.en || "Apartment"),
      ar: String(row?.property_type_ar || seedMatch?.propertyType.ar || "شقة سكنية"),
    },
    roomsCount: Math.max(1, Number(row?.rooms_count) || seedMatch?.roomsCount || 3),
    tagline: {
      en: String(row?.tagline_en ?? seedMatch?.tagline.en ?? ""),
      ar: String(row?.tagline_ar ?? seedMatch?.tagline.ar ?? ""),
    },
    description: {
      en: String(row?.description_en ?? seedMatch?.description.en ?? ""),
      ar: String(row?.description_ar ?? seedMatch?.description.ar ?? ""),
    },
    includedDevices,
    systemType: (row?.system_type || seedMatch?.systemType || "Zigbee") as Protocol,
    mainFeatures,
    equipmentPriceEGP: Number(row?.equipment_price_egp) || 0,
    installationPriceEGP: Number(row?.installation_price_egp) || 0,
    discountPercentage:
      typeof row?.discount_percentage === "number" && row.discount_percentage > 0
        ? row.discount_percentage
        : undefined,
    isPopular: Boolean(row?.is_popular),
    isRecommended: Boolean(row?.is_recommended),
    isHidden: Boolean(row?.is_hidden),
    orderIndex: typeof row?.order_index === "number" ? row.order_index : idx,
    idealFor: {
      en: String(row?.ideal_for_en ?? seedMatch?.idealFor.en ?? ""),
      ar: String(row?.ideal_for_ar ?? seedMatch?.idealFor.ar ?? ""),
    },
    image: String(row?.image || seedMatch?.image || buildingsImg),
  };
}

export function useSmartPackages() {
  const [packages, setPackages] = useState<SmartPackage[]>(
    initialSmartPackages.map((p, i) => ({ ...p, orderIndex: p.orderIndex ?? i }))
  );
  const [loading, setLoading] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);
  const mountedRef = useRef(true);

  const fetchPackages = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("smart_packages" as any)
        .select("*")
        .order("order_index", { ascending: true });

      if (!mountedRef.current) return;

      if (error) {
        setDbConnected(false);
        const local = loadLocalSmartPackages();
        if (local) setPackages(sortSmartPackages(local));
        return;
      }

      setDbConnected(true);
      if (data && data.length > 0) {
        const mapped = data.map((row: any, i: number) => mapDbRowToSmartPackage(row, i));
        setPackages(sortSmartPackages(mapped));
      } else {
        const local = loadLocalSmartPackages();
        if (local) setPackages(sortSmartPackages(local));
      }
    } catch {
      if (!mountedRef.current) return;
      setDbConnected(false);
      const local = loadLocalSmartPackages();
      if (local) setPackages(sortSmartPackages(local));
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    const local = loadLocalSmartPackages();
    if (local) setPackages(sortSmartPackages(local));

    fetchPackages();

    const onLocalUpdate = () => {
      const updated = loadLocalSmartPackages();
      if (updated) setPackages(sortSmartPackages(updated));
    };
    window.addEventListener(SMART_PACKAGES_EVENT, onLocalUpdate);

    realtimeChannelSeq += 1;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      channel = supabase
        .channel(`smart-packages-live-${realtimeChannelSeq}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "smart_packages" },
          () => {
            fetchPackages();
          }
        )
        .subscribe();
    } catch (e) {
      console.warn("Smart packages realtime subscribe warning:", e);
    }

    return () => {
      mountedRef.current = false;
      window.removeEventListener(SMART_PACKAGES_EVENT, onLocalUpdate);
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          // ignore
        }
      }
    };
  }, [fetchPackages]);

  return {
    packages: packages.filter((p) => !p.isHidden),
    allPackages: packages,
    loading,
    dbConnected,
    refresh: fetchPackages,
  };
}
