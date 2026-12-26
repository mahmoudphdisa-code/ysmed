import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Sparkles,
  ExternalLink,
  Images,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import {
  HERO_AD_FALLBACK_IMAGES,
  type HeroAdSlide,
  type HeroAdAccent,
  type HeroAdAnimationStyle,
} from "@/data/heroAdsData";

interface HeroAdStudioProps {
  slides: HeroAdSlide[];
  className?: string;
  compact?: boolean;
}

const ACCENT_STYLES: Record<
  HeroAdAccent,
  {
    badge: string;
    highlight: string;
    cta: string;
    progress: string;
    glow: string;
    ring: string;
    dot: string;
  }
> = {
  cyan: {
    badge: "bg-primary/15 text-primary border-primary/35",
    highlight: "bg-primary text-primary-foreground shadow-glow",
    cta: "bg-primary text-primary-foreground hover:opacity-95 shadow-glow",
    progress: "bg-primary",
    glow: "from-primary/35 via-cyan-400/15 to-transparent",
    ring: "ring-primary/60",
    dot: "bg-primary",
  },
  gold: {
    badge: "bg-gold/15 text-gold border-gold/35",
    highlight: "bg-gold text-slate-950 shadow-gold",
    cta: "bg-gold text-slate-950 hover:opacity-95 shadow-gold",
    progress: "bg-gold",
    glow: "from-gold/35 via-amber-400/15 to-transparent",
    ring: "ring-gold/70",
    dot: "bg-gold",
  },
  emerald: {
    badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/35",
    highlight: "bg-emerald-500 text-slate-950 shadow-[0_0_24px_-6px_rgba(16,185,129,0.65)]",
    cta: "bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-[0_0_24px_-6px_rgba(16,185,129,0.55)]",
    progress: "bg-emerald-400",
    glow: "from-emerald-500/30 via-teal-400/15 to-transparent",
    ring: "ring-emerald-400/70",
    dot: "bg-emerald-400",
  },
};

function getAnimationClass(style: HeroAdAnimationStyle): string {
  switch (style) {
    case "zoom-pan":
      return "animate-studio-zoom-pan";
    case "slide-left":
      return "animate-studio-slide-left";
    case "blur-reveal":
      return "animate-studio-blur-reveal";
    case "crossfade":
      return "scale-[1.03] transition-transform duration-1000";
    case "ken-burns":
    default:
      return "animate-studio-ken-burns";
  }
}

export function HeroAdStudio({ slides, className = "", compact = false }: HeroAdStudioProps) {
  const { tl, lang } = useI18n();
  const [activeIndex, setActiveIndex] = useState(0);
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [imageRatios, setImageRatios] = useState<Record<string, number>>({});

  const safeSlides = useMemo(() => slides.filter((s) => !s.isHidden), [slides]);

  useEffect(() => {
    if (activeIndex >= safeSlides.length) {
      setActiveIndex(0);
      setFrameIndex(0);
    }
  }, [safeSlides.length, activeIndex]);

  const currentSlide = safeSlides[activeIndex];
  const slideImages = useMemo(() => {
    if (!currentSlide) return [];
    const valid = currentSlide.images.filter((u) => typeof u === "string" && u.trim().length > 0);
    return valid.length > 0
      ? valid
      : [HERO_AD_FALLBACK_IMAGES[activeIndex % HERO_AD_FALLBACK_IMAGES.length]!];
  }, [currentSlide, activeIndex]);

  const activeDurationMs = Math.max(2000, (currentSlide?.durationSeconds ?? 5) * 1000);
  const effectivelyPaused = isPaused || isHovered;

  const goToSlide = useCallback(
    (nextIdx: number) => {
      if (safeSlides.length === 0) return;
      const wrapped = ((nextIdx % safeSlides.length) + safeSlides.length) % safeSlides.length;
      setActiveIndex(wrapped);
      setFrameIndex(0);
    },
    [safeSlides.length]
  );

  // Auto-advance slides
  useEffect(() => {
    if (effectivelyPaused || safeSlides.length <= 1) return;
    const timer = window.setTimeout(() => {
      goToSlide(activeIndex + 1);
    }, activeDurationMs);
    return () => window.clearTimeout(timer);
  }, [activeIndex, activeDurationMs, effectivelyPaused, safeSlides.length, goToSlide]);

  // Inside-slide multi-image studio animation cycle
  useEffect(() => {
    if (effectivelyPaused || slideImages.length <= 1) return;
    const frameIntervalMs = Math.max(1600, Math.floor(activeDurationMs / slideImages.length));
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % slideImages.length);
    }, frameIntervalMs);
    return () => window.clearInterval(timer);
  }, [activeIndex, slideImages.length, activeDurationMs, effectivelyPaused]);

  if (!currentSlide) return null;

  const accent = ACCENT_STYLES[currentSlide.accentColor] ?? ACCENT_STYLES.cyan;
  const activeImage = slideImages[frameIndex % slideImages.length] ?? slideImages[0]!;
  const rawRatio = imageRatios[activeImage];
  // Clamp aspect ratio so the studio hugs every image naturally without overflowing the hero
  const clampedAspectRatio = rawRatio
    ? Math.max(compact ? 1 : 0.85, Math.min(2.2, rawRatio))
    : 16 / 10;

  const handleImageLoad = (src: string, e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      const ratio = img.naturalWidth / img.naturalHeight;
      setImageRatios((prev) =>
        prev[src] && Math.abs(prev[src] - ratio) < 0.01 ? prev : { ...prev, [src]: ratio }
      );
    }
  };
  const isExternal = /^https?:\/\//i.test(currentSlide.ctaUrl);
  const badgeText = tl(currentSlide.badge);
  const highlightText = tl(currentSlide.highlight);
  const subtitleText = tl(currentSlide.subtitle);
  const ctaText = tl(currentSlide.ctaLabel);

  return (
    <div
      className={`relative w-full ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      role="region"
      aria-roledescription="carousel"
      aria-label={lang === "ar" ? "استوديو الإعلانات والعروض المميزة" : "Featured Advertising Studio"}
    >
      {/* Ambient Animated Studio Glow Behind Card */}
      <div
        className={`pointer-events-none absolute -inset-3 rounded-[2rem] bg-gradient-to-br ${accent.glow} blur-2xl opacity-75 animate-studio-float transition-colors duration-700`}
      />

      {/* Main Studio Frame */}
      <div className="glass glow-border relative overflow-hidden rounded-3xl border border-border/80 shadow-2xl">
        {/* Top Studio Control Header */}
        <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-background/55 px-4 py-2.5 backdrop-blur-xl">
          <div className="flex items-center gap-2 min-w-0">
            <span className="relative flex size-2 shrink-0">
              <span
                className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  effectivelyPaused ? "" : "animate-ping"
                } ${accent.dot}`}
              />
              <span className={`relative inline-flex size-2 rounded-full ${accent.dot}`} />
            </span>
            {badgeText ? (
              <span
                className={`truncate rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${accent.badge}`}
              >
                {badgeText}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                <Sparkles className="size-3 text-gold" />
                {lang === "ar" ? "استوديو YSMED" : "YSMED Studio"}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {slideImages.length > 1 && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-surface/80 border border-border/60 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                <Images className="size-2.5" />
                {frameIndex + 1}/{slideImages.length}
              </span>
            )}
            <span className="font-mono text-[11px] font-bold text-muted-foreground tabular-nums">
              {String(activeIndex + 1).padStart(2, "0")} / {String(safeSlides.length).padStart(2, "0")}
            </span>
            {safeSlides.length > 1 && (
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                aria-label={
                  isPaused
                    ? lang === "ar"
                      ? "تشغيل العرض التلقائي"
                      : "Play slideshow"
                    : lang === "ar"
                    ? "إيقاف العرض التلقائي"
                    : "Pause slideshow"
                }
                className="flex size-7 items-center justify-center rounded-full border border-border/70 bg-surface/80 text-foreground transition-colors hover:border-primary/60 hover:text-primary cursor-pointer"
              >
                {isPaused ? <Play className="size-3 ms-0.5" /> : <Pause className="size-3" />}
              </button>
            )}
          </div>
        </div>

        {/* Animated Visual Image Studio Stage (auto-fits each image's real aspect ratio) */}
        <div
          className={`relative w-full overflow-hidden bg-slate-950 transition-[aspect-ratio] duration-500 ease-out ${
            compact ? "max-h-60" : "max-h-[420px] sm:max-h-[460px] lg:max-h-[520px]"
          }`}
          style={{ aspectRatio: clampedAspectRatio }}
        >
          {/* Render active image layer: blurred ambient fill + full uncropped foreground */}
          {slideImages.map((src, i) => {
            const isCurrent = i === frameIndex % slideImages.length;
            return (
              <div
                key={`${currentSlide.id}-img-${i}`}
                className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                  isCurrent ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
                }`}
              >
                {/* Soft blurred ambient background fills any clamped margin cleanly */}
                <img
                  src={src}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full object-cover scale-110 blur-2xl opacity-45 pointer-events-none"
                />
                {/* Crisp uncropped image fitted completely inside the studio */}
                <img
                  src={src}
                  alt={tl(currentSlide.title)}
                  loading="eager"
                  onLoad={(e) => handleImageLoad(src, e)}
                  className={`relative z-10 h-full w-full object-contain ${
                    isCurrent && !effectivelyPaused ? getAnimationClass(currentSlide.animationStyle) : ""
                  }`}
                  style={
                    isCurrent && !effectivelyPaused
                      ? { animationDuration: `${Math.max(5, currentSlide.durationSeconds + 2)}s` }
                      : undefined
                  }
                />
              </div>
            );
          })}

          {/* Subtle cinematic gradient overlay + circuit accent */}
          <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-slate-950/10" />
          <div className="pointer-events-none absolute inset-0 z-20 bg-[radial-gradient(circle_at_top_right,rgba(4,184,244,0.18),transparent_48%)]" />

          {/* Floating Highlight Pill (Offer / Badge) */}
          {highlightText && (
            <div
              key={`${currentSlide.id}-hl`}
              className="animate-studio-text-in absolute top-3.5 start-3.5 z-30"
            >
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black tracking-wide ${accent.highlight}`}
              >
                <Sparkles className="size-3" />
                {highlightText}
              </span>
            </div>
          )}

          {/* Prev / Next Studio Controls */}
          {safeSlides.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => goToSlide(activeIndex - 1)}
                aria-label={lang === "ar" ? "الإعلان السابق" : "Previous slide"}
                className="absolute start-3 top-1/2 z-30 flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-slate-950/55 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-slate-950/80 cursor-pointer"
              >
                <ChevronLeft className="size-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => goToSlide(activeIndex + 1)}
                aria-label={lang === "ar" ? "الإعلان التالي" : "Next slide"}
                className="absolute end-3 top-1/2 z-30 flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-slate-950/55 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-slate-950/80 cursor-pointer"
              >
                <ChevronRight className="size-4 rtl:rotate-180" />
              </button>
            </>
          )}

          {/* Inside-slide Multi-Image Mini Frame Selector */}
          {slideImages.length > 1 && (
            <div className="absolute bottom-3 end-3 z-30 flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/55 px-2 py-1 backdrop-blur-md">
              {slideImages.map((thumb, idx) => {
                const isActiveFrame = idx === frameIndex % slideImages.length;
                return (
                  <button
                    key={`${currentSlide.id}-frame-${idx}`}
                    type="button"
                    onClick={() => setFrameIndex(idx)}
                    aria-label={`${lang === "ar" ? "صورة" : "Image"} ${idx + 1}`}
                    className={`relative h-5 w-7 overflow-hidden rounded-sm border transition-all cursor-pointer ${
                      isActiveFrame
                        ? "border-white scale-110 opacity-100"
                        : "border-white/30 opacity-65 hover:opacity-100"
                    }`}
                  >
                    <img src={thumb} alt="" className="h-full w-full object-cover" />
                  </button>
                );
              })}
            </div>
          )}

          {/* Bottom-Start Caption Chip on Image */}
          <div className="pointer-events-none absolute bottom-3 start-3.5 z-30 max-w-[65%]">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/75 truncate">
              {lang === "ar" ? "معرض العروض المتحرك" : "Animated Showcase"}
            </p>
          </div>
        </div>

        {/* Bottom Copy + CTA Panel */}
        <div className={`bg-background/80 backdrop-blur-xl ${compact ? "p-4" : "p-4 sm:p-5"}`}>
          <div
            key={`${currentSlide.id}-copy-${lang}`}
            className="animate-studio-text-in space-y-2"
          >
            <h3
              className={`font-extrabold leading-snug text-foreground ${
                compact ? "text-base" : "text-lg sm:text-xl"
              }`}
            >
              {tl(currentSlide.title)}
            </h3>
            {subtitleText && (
              <p
                className={`text-muted-foreground leading-relaxed line-clamp-2 ${
                  compact ? "text-xs" : "text-xs sm:text-sm"
                }`}
              >
                {subtitleText}
              </p>
            )}
          </div>

          {/* CTA + Slide Filmstrip Thumbnails */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            {isExternal ? (
              <a
                href={currentSlide.ctaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition-all hover:-translate-y-0.5 ${accent.cta}`}
              >
                <span>{ctaText || (lang === "ar" ? "اعرف المزيد" : "Learn More")}</span>
                <ExternalLink className="size-3.5" />
              </a>
            ) : (
              <Link
                to={currentSlide.ctaUrl as any}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition-all hover:-translate-y-0.5 ${accent.cta}`}
              >
                <span>{ctaText || (lang === "ar" ? "اعرف المزيد" : "Learn More")}</span>
                <ArrowRight className="size-3.5 rtl:rotate-180" />
              </Link>
            )}

            {/* Filmstrip Switcher for All Slides */}
            {safeSlides.length > 1 && (
              <div className="flex items-center gap-1.5">
                {safeSlides.map((s, idx) => {
                  const thumb = s.images[0] || activeImage;
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => goToSlide(idx)}
                      title={tl(s.title)}
                      className={`group relative overflow-hidden rounded-lg transition-all cursor-pointer ${
                        isActive
                          ? `h-8 w-12 ring-2 ${accent.ring} shadow-md`
                          : "h-7 w-9 opacity-60 hover:opacity-100 border border-border/60"
                      }`}
                    >
                      <img src={thumb} alt="" className="h-full w-full object-cover" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Live Slide Progress Bar */}
          {safeSlides.length > 1 && (
            <div className="mt-3.5 flex items-center gap-1.5">
              {safeSlides.map((s, idx) => {
                const isDone = idx < activeIndex;
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={`${s.id}-bar`}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    aria-label={`${lang === "ar" ? "الشريحة" : "Slide"} ${idx + 1}`}
                    className="relative h-1 flex-1 overflow-hidden rounded-full bg-border/60 cursor-pointer"
                  >
                    {isDone && <span className={`absolute inset-0 ${accent.progress} opacity-50`} />}
                    {isActive && (
                      <span
                        key={`${s.id}-progress-${activeIndex}-${isPaused ? "p" : "r"}`}
                        className={`absolute inset-0 origin-left rtl:origin-right ${accent.progress}`}
                        style={{
                          animationName: "studio-progress",
                          animationDuration: `${activeDurationMs}ms`,
                          animationTimingFunction: "linear",
                          animationFillMode: "forwards",
                          animationPlayState: effectivelyPaused ? "paused" : "running",
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
