import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  initialHeroAds,
  HERO_AD_FALLBACK_IMAGES,
  type HeroAdSlide,
  type HeroAdAnimationStyle,
  type HeroAdAccent,
} from "@/data/heroAdsData";

export const HERO_ADS_STORAGE_KEY = "ysmed_hero_ads_v1";
export const HERO_ADS_EVENT = "ysmed_hero_ads_updated";

let realtimeChannelSeq = 0;

const VALID_ANIMATIONS = new Set<HeroAdAnimationStyle>([
  "ken-burns",
  "zoom-pan",
  "crossfade",
  "slide-left",
  "blur-reveal",
]);

const VALID_ACCENTS = new Set<HeroAdAccent>(["cyan", "gold", "emerald"]);

function isValidSlide(s: unknown): s is HeroAdSlide {
  if (!s || typeof s !== "object") return false;
  const obj = s as Record<string, unknown>;
  const title = obj["title"] as Record<string, unknown> | undefined;
  return (
    typeof obj["id"] === "string" &&
    !!title &&
    typeof title["en"] === "string" &&
    typeof title["ar"] === "string" &&
    typeof obj["ctaUrl"] === "string" &&
    Array.isArray(obj["images"])
  );
}

export function loadLocalHeroAds(): HeroAdSlide[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(HERO_ADS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const valid = parsed.filter(isValidSlide);
    return valid.length > 0 ? valid : null;
  } catch {
    return null;
  }
}

export function saveLocalHeroAds(list: HeroAdSlide[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(HERO_ADS_STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(HERO_ADS_EVENT));
  } catch (e) {
    console.warn("Could not persist hero ads locally:", e);
  }
}

export function mapDbRowToHeroAd(row: any, idx = 0): HeroAdSlide {
  const imagesArr = Array.isArray(row?.images)
    ? (row.images as string[]).filter((u) => typeof u === "string" && u.trim().length > 0)
    : [];

  // Match seeded fallback image if DB row has empty images array
  const seedMatch =
    initialHeroAds.find((s) => s.title.en === row?.title_en) ||
    initialHeroAds[idx % initialHeroAds.length];

  const resolvedImages =
    imagesArr.length > 0
      ? imagesArr
      : seedMatch?.images && seedMatch.images.length > 0
      ? seedMatch.images
      : [HERO_AD_FALLBACK_IMAGES[idx % HERO_AD_FALLBACK_IMAGES.length]!];

  const animRaw = String(row?.animation_style || "ken-burns") as HeroAdAnimationStyle;
  const accentRaw = String(row?.accent_color || "cyan") as HeroAdAccent;
  const durRaw = Number(row?.duration_seconds);

  return {
    id: String(row?.id ?? `hero-ad-${Date.now()}-${idx}`),
    badge: {
      en: String(row?.badge_en || ""),
      ar: String(row?.badge_ar || ""),
    },
    title: {
      en: String(row?.title_en || "Featured Highlight"),
      ar: String(row?.title_ar || "عرض مميز"),
    },
    subtitle: {
      en: String(row?.subtitle_en || ""),
      ar: String(row?.subtitle_ar || ""),
    },
    highlight: {
      en: String(row?.highlight_en || ""),
      ar: String(row?.highlight_ar || ""),
    },
    ctaLabel: {
      en: String(row?.cta_label_en || "Learn More"),
      ar: String(row?.cta_label_ar || "اعرف المزيد"),
    },
    ctaUrl: String(row?.cta_url || "/products"),
    images: resolvedImages,
    animationStyle: VALID_ANIMATIONS.has(animRaw) ? animRaw : "ken-burns",
    durationSeconds: Number.isFinite(durRaw) ? Math.min(15, Math.max(2, Math.round(durRaw))) : 5,
    accentColor: VALID_ACCENTS.has(accentRaw) ? accentRaw : "cyan",
    isHidden: Boolean(row?.is_hidden),
    orderIndex: typeof row?.order_index === "number" ? row.order_index : idx,
  };
}

export function sortHeroAds(list: HeroAdSlide[]): HeroAdSlide[] {
  return [...list].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
}

export function useHeroAds() {
  const [slides, setSlides] = useState<HeroAdSlide[]>(initialHeroAds);
  const [loading, setLoading] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);
  const mountedRef = useRef(true);

  const fetchAds = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("hero_ads" as any)
        .select("*")
        .order("order_index", { ascending: true });

      if (!mountedRef.current) return;

      if (error) {
        setDbConnected(false);
        const local = loadLocalHeroAds();
        if (local) setSlides(sortHeroAds(local));
        return;
      }

      setDbConnected(true);
      if (data && data.length > 0) {
        const mapped = data.map((row: any, idx: number) => mapDbRowToHeroAd(row, idx));
        setSlides(sortHeroAds(mapped));
      } else {
        const local = loadLocalHeroAds();
        setSlides(sortHeroAds(local ?? initialHeroAds));
      }
    } catch {
      if (!mountedRef.current) return;
      setDbConnected(false);
      const local = loadLocalHeroAds();
      if (local) setSlides(sortHeroAds(local));
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    // Hydrate from localStorage on client mount (SSR-safe)
    const local = loadLocalHeroAds();
    if (local) {
      setSlides(sortHeroAds(local));
    }

    fetchAds();

    // Local cross-component updates (same tab)
    const onLocalUpdate = () => {
      const updated = loadLocalHeroAds();
      if (updated) {
        setSlides(sortHeroAds(updated));
      }
    };
    window.addEventListener(HERO_ADS_EVENT, onLocalUpdate);

    // Unique Realtime channel name per hook instance (prevents duplicate subscription crash)
    realtimeChannelSeq += 1;
    const channelName = `hero-ads-live-${realtimeChannelSeq}`;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      channel = supabase
        .channel(channelName)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "hero_ads" },
          () => {
            fetchAds();
          }
        )
        .subscribe();
    } catch (e) {
      console.warn("Hero ads realtime subscribe warning:", e);
    }

    return () => {
      mountedRef.current = false;
      window.removeEventListener(HERO_ADS_EVENT, onLocalUpdate);
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          // ignore cleanup error
        }
      }
    };
  }, [fetchAds]);

  const visibleSlides = slides.filter((s) => !s.isHidden);

  return {
    slides: visibleSlides,
    allSlides: slides,
    loading,
    dbConnected,
    refresh: fetchAds,
  };
}
