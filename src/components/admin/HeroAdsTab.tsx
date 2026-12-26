import { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import {
  Sparkles,
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  ArrowUpToLine,
  GripVertical,
  ImageIcon,
  Clock,
  Link as LinkIcon,
  Palette,
  Wand2,
  Database,
  HardDrive,
  MonitorPlay,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import {
  initialHeroAds,
  HERO_AD_ANIMATION_OPTIONS,
  HERO_AD_ACCENT_OPTIONS,
  HERO_AD_CTA_PRESETS,
  HERO_AD_FALLBACK_IMAGES,
  type HeroAdSlide,
  type HeroAdAnimationStyle,
  type HeroAdAccent,
} from "@/data/heroAdsData";
import { mapDbRowToHeroAd, saveLocalHeroAds } from "@/hooks/useHeroAds";
import { MultiImageManager } from "./MultiImageManager";
import { HeroAdStudio } from "@/components/home/HeroAdStudio";

interface HeroAdsTabProps {
  slides: HeroAdSlide[];
  setSlides: React.Dispatch<React.SetStateAction<HeroAdSlide[]>>;
  dbConnected: boolean;
  createModalOpen: boolean;
  setCreateModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

interface SlideFormState {
  badge_en: string;
  badge_ar: string;
  title_en: string;
  title_ar: string;
  subtitle_en: string;
  subtitle_ar: string;
  highlight_en: string;
  highlight_ar: string;
  cta_label_en: string;
  cta_label_ar: string;
  cta_url: string;
  images: string[];
  animation_style: HeroAdAnimationStyle;
  duration_seconds: number;
  accent_color: HeroAdAccent;
  is_hidden: boolean;
}

const DEFAULT_FORM: SlideFormState = {
  badge_en: "Featured Offer",
  badge_ar: "عرض مميز",
  title_en: "",
  title_ar: "",
  subtitle_en: "",
  subtitle_ar: "",
  highlight_en: "",
  highlight_ar: "",
  cta_label_en: "Explore Now",
  cta_label_ar: "استكشف الآن",
  cta_url: "/products",
  images: [],
  animation_style: "ken-burns",
  duration_seconds: 5,
  accent_color: "cyan",
  is_hidden: false,
};

const ACCENT_DOT: Record<HeroAdAccent, string> = {
  cyan: "bg-primary",
  gold: "bg-gold",
  emerald: "bg-emerald-400",
};

export function HeroAdsTab({
  slides,
  setSlides,
  dbConnected,
  createModalOpen,
  setCreateModalOpen,
}: HeroAdsTabProps) {
  const { tl, lang } = useI18n();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "visible" | "hidden">("all");
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [editingSlide, setEditingSlide] = useState<HeroAdSlide | null>(null);
  const [form, setForm] = useState<SlideFormState>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  // Sync modal opening from parent top-bar "Add Ad Slide" button
  useEffect(() => {
    if (createModalOpen && !editingSlide) {
      setForm(DEFAULT_FORM);
    }
  }, [createModalOpen, editingSlide]);

  const orderedSlides = useMemo(
    () => [...slides].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)),
    [slides]
  );

  const filteredSlides = useMemo(() => {
    return orderedSlides.filter((s) => {
      if (statusFilter === "visible" && s.isHidden) return false;
      if (statusFilter === "hidden" && !s.isHidden) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          s.title.en.toLowerCase().includes(q) ||
          s.title.ar.toLowerCase().includes(q) ||
          s.subtitle.en.toLowerCase().includes(q) ||
          s.subtitle.ar.toLowerCase().includes(q) ||
          s.badge.en.toLowerCase().includes(q) ||
          s.badge.ar.toLowerCase().includes(q) ||
          s.ctaUrl.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orderedSlides, statusFilter, search]);

  const stats = useMemo(() => {
    const total = slides.length;
    const visible = slides.filter((s) => !s.isHidden).length;
    const hidden = total - visible;
    const totalImages = slides.reduce((sum, s) => sum + (s.images?.length ?? 0), 0);
    return { total, visible, hidden, totalImages };
  }, [slides]);

  const openEditModal = (slide: HeroAdSlide) => {
    setEditingSlide(slide);
    setForm({
      badge_en: slide.badge.en,
      badge_ar: slide.badge.ar,
      title_en: slide.title.en,
      title_ar: slide.title.ar,
      subtitle_en: slide.subtitle.en,
      subtitle_ar: slide.subtitle.ar,
      highlight_en: slide.highlight.en,
      highlight_ar: slide.highlight.ar,
      cta_label_en: slide.ctaLabel.en,
      cta_label_ar: slide.ctaLabel.ar,
      cta_url: slide.ctaUrl,
      images: [...(slide.images ?? [])],
      animation_style: slide.animationStyle,
      duration_seconds: slide.durationSeconds,
      accent_color: slide.accentColor,
      is_hidden: Boolean(slide.isHidden),
    });
    setCreateModalOpen(true);
  };

  const closeModal = () => {
    setCreateModalOpen(false);
    setEditingSlide(null);
    setForm(DEFAULT_FORM);
  };

  const isUuid = (id: string) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

  const persistSlidesLocally = (next: HeroAdSlide[]) => {
    setSlides(next);
    saveLocalHeroAds(next);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title_en.trim() || !form.title_ar.trim()) {
      toast.error(
        lang === "ar"
          ? "يرجى إدخال عنوان الإعلان باللغتين الإنجليزية والعربية"
          : "Please enter the slide title in both English and Arabic"
      );
      return;
    }

    setSaving(true);
    const cleanedImages = form.images.filter((u) => u.trim().length > 0);
    const duration = Math.min(15, Math.max(2, Math.round(Number(form.duration_seconds) || 5)));

    const payload = {
      badge_en: form.badge_en.trim(),
      badge_ar: form.badge_ar.trim(),
      title_en: form.title_en.trim(),
      title_ar: form.title_ar.trim(),
      subtitle_en: form.subtitle_en.trim(),
      subtitle_ar: form.subtitle_ar.trim(),
      highlight_en: form.highlight_en.trim(),
      highlight_ar: form.highlight_ar.trim(),
      cta_label_en: form.cta_label_en.trim() || "Learn More",
      cta_label_ar: form.cta_label_ar.trim() || "اعرف المزيد",
      cta_url: form.cta_url.trim() || "/products",
      images: cleanedImages,
      animation_style: form.animation_style,
      duration_seconds: duration,
      accent_color: form.accent_color,
      is_hidden: form.is_hidden,
      order_index: editingSlide ? editingSlide.orderIndex ?? 0 : slides.length,
    };

    try {
      if (dbConnected) {
        if (editingSlide && isUuid(editingSlide.id)) {
          const { data, error } = await supabase
            .from("hero_ads" as any)
            .update({ ...payload, updated_at: new Date().toISOString() })
            .eq("id", editingSlide.id)
            .select()
            .single();
          if (error) throw error;
          const updated = mapDbRowToHeroAd(data, editingSlide.orderIndex ?? 0);
          const next = orderedSlides.map((s) => (s.id === editingSlide.id ? updated : s));
          persistSlidesLocally(next);
        } else {
          const { data, error } = await supabase
            .from("hero_ads" as any)
            .insert([payload])
            .select()
            .single();
          if (error) throw error;
          const created = mapDbRowToHeroAd(data, slides.length);
          const next = editingSlide
            ? orderedSlides.map((s) => (s.id === editingSlide.id ? created : s))
            : [...orderedSlides, created];
          persistSlidesLocally(next);
        }
        toast.success(
          lang === "ar"
            ? "تم حفظ الإعلان ومزامنته مع الموقع بنجاح!"
            : "Ad slide saved & synced to homepage!"
        );
      } else {
        const slideObj: HeroAdSlide = {
          id: editingSlide?.id ?? `hero-ad-${Date.now()}`,
          badge: { en: payload.badge_en, ar: payload.badge_ar },
          title: { en: payload.title_en, ar: payload.title_ar },
          subtitle: { en: payload.subtitle_en, ar: payload.subtitle_ar },
          highlight: { en: payload.highlight_en, ar: payload.highlight_ar },
          ctaLabel: { en: payload.cta_label_en, ar: payload.cta_label_ar },
          ctaUrl: payload.cta_url,
          images:
            cleanedImages.length > 0
              ? cleanedImages
              : [HERO_AD_FALLBACK_IMAGES[slides.length % HERO_AD_FALLBACK_IMAGES.length]!],
          animationStyle: payload.animation_style,
          durationSeconds: payload.duration_seconds,
          accentColor: payload.accent_color,
          isHidden: payload.is_hidden,
          orderIndex: payload.order_index,
        };
        const next = editingSlide
          ? orderedSlides.map((s) => (s.id === editingSlide.id ? slideObj : s))
          : [...orderedSlides, slideObj];
        persistSlidesLocally(next);
        toast.success(
          lang === "ar"
            ? "تم الحفظ محلياً وتحديث الرئيسية فوراً (فعّل migration 0010 للمزامنة السحابية)"
            : "Saved locally & live on homepage (run migration 0010 for cloud sync)"
        );
      }
      closeModal();
    } catch (err) {
      console.error("Save hero ad error:", err);
      toast.error(err instanceof Error ? err.message : "Failed to save ad slide");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleHidden = async (slide: HeroAdSlide) => {
    const nextHidden = !slide.isHidden;
    const next = orderedSlides.map((s) =>
      s.id === slide.id ? { ...s, isHidden: nextHidden } : s
    );
    persistSlidesLocally(next);

    if (dbConnected && isUuid(slide.id)) {
      const { error } = await supabase
        .from("hero_ads" as any)
        .update({ is_hidden: nextHidden, updated_at: new Date().toISOString() })
        .eq("id", slide.id);
      if (error) {
        toast.error(error.message);
        persistSlidesLocally(orderedSlides);
        return;
      }
    }
    toast.success(
      nextHidden
        ? lang === "ar"
          ? "تم إخفاء الإعلان من الصفحة الرئيسية"
          : "Ad slide hidden from homepage"
        : lang === "ar"
        ? "تم إظهار الإعلان في الصفحة الرئيسية"
        : "Ad slide is now live on homepage"
    );
  };

  const handleDelete = async (slide: HeroAdSlide) => {
    if (
      !confirm(
        lang === "ar"
          ? `هل أنت متأكد من حذف الإعلان "${slide.title.ar}"؟`
          : `Delete ad slide "${slide.title.en}"?`
      )
    ) {
      return;
    }

    const next = orderedSlides
      .filter((s) => s.id !== slide.id)
      .map((s, idx) => ({ ...s, orderIndex: idx }));
    persistSlidesLocally(next);

    if (dbConnected && isUuid(slide.id)) {
      const { error } = await supabase.from("hero_ads" as any).delete().eq("id", slide.id);
      if (error) {
        toast.error(error.message);
        persistSlidesLocally(orderedSlides);
        return;
      }
    }
    toast.success(lang === "ar" ? "تم حذف الإعلان بنجاح" : "Ad slide deleted");
  };

  const persistReorder = async (reordered: HeroAdSlide[]) => {
    const indexed = reordered.map((s, idx) => ({ ...s, orderIndex: idx }));
    persistSlidesLocally(indexed);

    if (dbConnected) {
      try {
        await Promise.all(
          indexed
            .filter((s) => isUuid(s.id))
            .map((s) =>
              supabase
                .from("hero_ads" as any)
                .update({ order_index: s.orderIndex, updated_at: new Date().toISOString() })
                .eq("id", s.id)
            )
        );
      } catch (err) {
        console.warn("Reorder hero ads warning:", err);
      }
    }
  };

  const moveSlide = (id: string, direction: "up" | "down" | "top") => {
    const idx = orderedSlides.findIndex((s) => s.id === id);
    if (idx === -1) return;
    const copy = [...orderedSlides];
    const [item] = copy.splice(idx, 1);
    if (!item) return;

    if (direction === "top") {
      copy.unshift(item);
    } else if (direction === "up" && idx > 0) {
      copy.splice(idx - 1, 0, item);
    } else if (direction === "down" && idx < copy.length) {
      copy.splice(idx + 1, 0, item);
    } else {
      return;
    }
    persistReorder(copy);
    toast.success(lang === "ar" ? "تم تحديث ترتيب الإعلانات" : "Slide display order updated");
  };

  const handleDropOnSlide = (targetId: string) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }
    const fromIdx = orderedSlides.findIndex((s) => s.id === draggedId);
    const toIdx = orderedSlides.findIndex((s) => s.id === targetId);
    if (fromIdx === -1 || toIdx === -1) {
      setDraggedId(null);
      return;
    }
    const copy = [...orderedSlides];
    const [moved] = copy.splice(fromIdx, 1);
    if (!moved) {
      setDraggedId(null);
      return;
    }
    copy.splice(toIdx, 0, moved);
    setDraggedId(null);
    persistReorder(copy);
    toast.success(lang === "ar" ? "تم إعادة ترتيب الشرائح بنجاح" : "Slides reordered");
  };

  const handleResetDefaults = () => {
    if (
      !confirm(
        lang === "ar"
          ? "هل تريد استعادة الشرائح الإعلانية الافتراضية؟"
          : "Restore the default starter ad slides?"
      )
    ) {
      return;
    }
    persistSlidesLocally(initialHeroAds);
    toast.success(lang === "ar" ? "تم استعادة الشرائح الافتراضية" : "Default slides restored");
  };

  // Live preview object for modal
  const modalPreviewSlide: HeroAdSlide = {
    id: "modal-preview",
    badge: { en: form.badge_en || "Featured", ar: form.badge_ar || "مميز" },
    title: {
      en: form.title_en || "Your Headline Here",
      ar: form.title_ar || "عنوان الإعلان يظهر هنا",
    },
    subtitle: {
      en: form.subtitle_en || "Add compelling marketing copy to showcase beside the hero.",
      ar: form.subtitle_ar || "أضف نصاً تسويقياً جذاباً يظهر بجانب العنوان الرئيسي.",
    },
    highlight: { en: form.highlight_en, ar: form.highlight_ar },
    ctaLabel: {
      en: form.cta_label_en || "Explore Now",
      ar: form.cta_label_ar || "استكشف الآن",
    },
    ctaUrl: form.cta_url || "/products",
    images:
      form.images.length > 0 ? form.images : [HERO_AD_FALLBACK_IMAGES[0]!],
    animationStyle: form.animation_style,
    durationSeconds: Math.min(15, Math.max(2, Number(form.duration_seconds) || 5)),
    accentColor: form.accent_color,
    isHidden: false,
    orderIndex: 0,
  };

  return (
    <div className="space-y-6">
      {/* Sync Status Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
          dbConnected
            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
            : "border-gold/30 bg-gold/10 text-gold"
        }`}
      >
        <div className="flex items-center gap-2">
          {dbConnected ? (
            <Database className="size-4 shrink-0" />
          ) : (
            <HardDrive className="size-4 shrink-0" />
          )}
          <span>
            {dbConnected
              ? lang === "ar"
                ? "متصل بقاعدة بيانات Supabase (hero_ads) — أي تعديل يظهر لجميع الزوار فوراً."
                : "Connected to Supabase (hero_ads) — edits sync live for all visitors."
              : lang === "ar"
              ? "وضع المعاينة المحلية — شغّل ملف drizzle/migrations/0010_hero_ads.sql في Supabase للمزامنة السحابية بين جميع الأجهزة."
              : "Local preview mode — run drizzle/migrations/0010_hero_ads.sql in Supabase SQL Editor for cloud sync across all devices."}
          </span>
        </div>
        {!dbConnected && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetDefaults}
            className="h-7 rounded-lg text-[11px] border-gold/40 text-gold hover:bg-gold/10"
          >
            <RotateCcw className="size-3 me-1" />
            {lang === "ar" ? "استعادة الافتراضي" : "Reset Defaults"}
          </Button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="glass rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-muted-foreground">
            {lang === "ar" ? "إجمالي الشرائح" : "Total Slides"}
          </p>
          <p className="mt-1 text-2xl font-black text-foreground">{stats.total}</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-emerald-400">
            {lang === "ar" ? "ظاهرة بالرئيسية" : "Live on Homepage"}
          </p>
          <p className="mt-1 text-2xl font-black text-emerald-400">{stats.visible}</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-muted-foreground">
            {lang === "ar" ? "مخفية" : "Hidden"}
          </p>
          <p className="mt-1 text-2xl font-black text-foreground">{stats.hidden}</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-primary">
            {lang === "ar" ? "إجمالي الصور المتحركة" : "Studio Images"}
          </p>
          <p className="mt-1 text-2xl font-black text-primary">{stats.totalImages}</p>
        </div>
      </div>

      {/* Live Preview Accordion */}
      <div className="glass rounded-3xl border border-border/70 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-border/60">
          <div className="flex items-center gap-2">
            <MonitorPlay className="size-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">
              {lang === "ar"
                ? "معاينة حية لاستوديو الإعلانات في الصفحة الرئيسية"
                : "Live Homepage Ad Studio Preview"}
            </h3>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowLivePreview((p) => !p)}
            className="h-8 rounded-xl text-xs"
          >
            {showLivePreview ? (
              <>
                <EyeOff className="size-3.5 me-1" />
                {lang === "ar" ? "إخفاء المعاينة" : "Hide Preview"}
              </>
            ) : (
              <>
                <Eye className="size-3.5 me-1" />
                {lang === "ar" ? "عرض المعاينة" : "Show Preview"}
              </>
            )}
          </Button>
        </div>
        {showLivePreview && (
          <div className="p-5 sm:p-6 bg-background/40">
            {orderedSlides.some((s) => !s.isHidden) ? (
              <div className="mx-auto max-w-lg">
                <HeroAdStudio slides={orderedSlides} compact />
              </div>
            ) : (
              <p className="text-center py-8 text-sm text-muted-foreground">
                {lang === "ar"
                  ? "جميع الشرائح مخفية حالياً — فعّل شريحة واحدة على الأقل لإظهار الاستوديو في الرئيسية."
                  : "All slides are hidden — enable at least one slide to display the studio on the homepage."}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Toolbar: Search & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              lang === "ar" ? "بحث في الإعلانات والنصوص..." : "Search slides, badges, URLs..."
            }
            className="w-full rounded-xl border border-input bg-surface/80 ps-10 pe-4 py-2 text-xs text-foreground outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", "visible", "hidden"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                statusFilter === st
                  ? "border-primary bg-primary text-primary-foreground shadow-glow"
                  : "border-border/70 bg-surface/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              {st === "all"
                ? lang === "ar"
                  ? "الكل"
                  : "All"
                : st === "visible"
                ? lang === "ar"
                  ? "ظاهر"
                  : "Visible"
                : lang === "ar"
                ? "مخفي"
                : "Hidden"}
            </button>
          ))}
        </div>
      </div>

      {/* Slides List */}
      {filteredSlides.length === 0 ? (
        <div className="glass rounded-3xl p-12 text-center">
          <Sparkles className="mx-auto size-10 text-muted-foreground/60 mb-3" />
          <p className="text-sm font-bold text-foreground">
            {lang === "ar" ? "لا توجد شرائح إعلانية مطابقة" : "No matching ad slides"}
          </p>
          <Button
            type="button"
            variant="gold"
            size="sm"
            onClick={() => {
              setEditingSlide(null);
              setForm(DEFAULT_FORM);
              setCreateModalOpen(true);
            }}
            className="mt-4 rounded-xl"
          >
            <Plus className="size-4 me-1" />
            {lang === "ar" ? "إضافة شريحة إعلانية" : "Add Ad Slide"}
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSlides.map((slide, listIdx) => {
            const globalIdx = orderedSlides.findIndex((s) => s.id === slide.id);
            const cover = slide.images[0] || HERO_AD_FALLBACK_IMAGES[0]!;
            const animLabel =
              HERO_AD_ANIMATION_OPTIONS.find((o) => o.id === slide.animationStyle)?.label ??
              HERO_AD_ANIMATION_OPTIONS[0]!.label;

            return (
              <div
                key={slide.id}
                draggable
                onDragStart={() => setDraggedId(slide.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnSlide(slide.id)}
                className={`glass group flex flex-col gap-4 rounded-2xl border p-4 transition-all lg:flex-row lg:items-center ${
                  draggedId === slide.id
                    ? "opacity-50 border-primary border-dashed"
                    : slide.isHidden
                    ? "border-border/50 opacity-75"
                    : "border-border/80 hover:border-primary/40"
                }`}
              >
                {/* Drag + Order Badge */}
                <div className="flex items-center gap-2 shrink-0">
                  <GripVertical className="size-4 text-muted-foreground cursor-grab active:cursor-grabbing" />
                  <span className="flex size-7 items-center justify-center rounded-lg bg-surface border border-border/70 font-mono text-xs font-black text-foreground">
                    #{globalIdx + 1}
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={() => moveSlide(slide.id, "up")}
                      disabled={globalIdx <= 0}
                      title={lang === "ar" ? "تحريك لأعلى" : "Move up"}
                      className="rounded p-0.5 text-muted-foreground hover:bg-surface hover:text-foreground disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="size-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSlide(slide.id, "down")}
                      disabled={globalIdx >= orderedSlides.length - 1}
                      title={lang === "ar" ? "تحريك لأسفل" : "Move down"}
                      className="rounded p-0.5 text-muted-foreground hover:bg-surface hover:text-foreground disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="size-3" />
                    </button>
                  </div>
                  {globalIdx > 0 && (
                    <button
                      type="button"
                      onClick={() => moveSlide(slide.id, "top")}
                      title={lang === "ar" ? "نقل للأول" : "Move to #1"}
                      className="rounded-lg border border-border/60 bg-surface/70 p-1 text-muted-foreground hover:text-gold hover:border-gold/50 cursor-pointer"
                    >
                      <ArrowUpToLine className="size-3.5" />
                    </button>
                  )}
                </div>

                {/* Thumbnail Stack */}
                <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-xl border border-border/70 bg-slate-950">
                  <img
                    src={cover}
                    alt={tl(slide.title)}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute bottom-1 end-1 inline-flex items-center gap-1 rounded-md bg-slate-950/75 px-1.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                    <ImageIcon className="size-2.5" />
                    {slide.images.length}
                  </span>
                </div>

                {/* Copy & Metadata */}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`size-2 rounded-full ${ACCENT_DOT[slide.accentColor]}`}
                      title={slide.accentColor}
                    />
                    {tl(slide.badge) && (
                      <span className="rounded-full border border-border/70 bg-surface/80 px-2 py-0.5 text-[10px] font-bold text-foreground">
                        {tl(slide.badge)}
                      </span>
                    )}
                    {tl(slide.highlight) && (
                      <span className="rounded-full bg-gold/15 border border-gold/30 px-2 py-0.5 text-[10px] font-bold text-gold">
                        {tl(slide.highlight)}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        slide.isHidden
                          ? "bg-muted text-muted-foreground"
                          : "bg-emerald-500/15 text-emerald-400"
                      }`}
                    >
                      {slide.isHidden
                        ? lang === "ar"
                          ? "مخفي"
                          : "Hidden"
                        : lang === "ar"
                        ? "ظاهر"
                        : "Visible"}
                    </span>
                  </div>

                  <h4 className="text-sm font-extrabold text-foreground truncate">
                    {tl(slide.title)}
                  </h4>
                  <p className="text-xs text-muted-foreground line-clamp-1">
                    {tl(slide.subtitle)}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Wand2 className="size-3 text-primary" />
                      {tl(animLabel)}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Clock className="size-3 text-gold" />
                      {slide.durationSeconds}s
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono truncate max-w-[180px]">
                      <LinkIcon className="size-3 text-emerald-400" />
                      {slide.ctaUrl}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggleHidden(slide)}
                    className={`h-8 rounded-xl text-xs ${
                      slide.isHidden
                        ? "border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                        : "border-border/70 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {slide.isHidden ? (
                      <>
                        <Eye className="size-3.5 me-1" />
                        {lang === "ar" ? "إظهار" : "Show"}
                      </>
                    ) : (
                      <>
                        <EyeOff className="size-3.5 me-1" />
                        {lang === "ar" ? "إخفاء" : "Hide"}
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEditModal(slide)}
                    className="h-8 rounded-xl text-xs border-primary/40 text-primary hover:bg-primary/10"
                  >
                    <Edit className="size-3.5 me-1" />
                    {lang === "ar" ? "تعديل" : "Edit"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(slide)}
                    className="h-8 rounded-xl text-xs border-destructive/40 text-destructive hover:bg-destructive/10"
                    aria-label={lang === "ar" ? "حذف" : "Delete"}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>

                {/* Keep listIdx referenced only conceptually if needed */}
                <span className="sr-only">{listIdx}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Dialog open={createModalOpen} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto glass glow-border rounded-3xl border-border/80 p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
              <Sparkles className="size-5 text-gold" />
              {editingSlide
                ? lang === "ar"
                  ? "تعديل الشريحة الإعلانية"
                  : "Edit Hero Ad Slide"
                : lang === "ar"
                ? "إضافة شريحة إعلانية جديدة"
                : "Add New Hero Ad Slide"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {lang === "ar"
                ? "أضف عدة صور لتعمل كاستوديو متحرك بجانب العنوان الرئيسي مع نصوص ثنائية اللغة ورابط توجيه مباشر."
                : "Upload multiple images to play as an animated studio beside the hero text with bilingual copy and a CTA link."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-5 pt-2">
            {/* Live Modal Preview */}
            <div className="rounded-2xl border border-border/70 bg-background/50 p-4">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <MonitorPlay className="size-3.5 text-primary" />
                {lang === "ar" ? "معاينة مباشرة أثناء التعديل" : "Live Studio Preview"}
              </p>
              <div className="mx-auto max-w-md">
                <HeroAdStudio slides={[modalPreviewSlide]} compact />
              </div>
            </div>

            {/* Bilingual Title */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "عنوان الإعلان (إنجليزي) *" : "Title (English) *"}
                </label>
                <input
                  required
                  value={form.title_en}
                  onChange={(e) => setForm((f) => ({ ...f, title_en: e.target.value }))}
                  placeholder="Heavy-Duty Machines & CNC"
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "عنوان الإعلان (عربي) *" : "Title (Arabic) *"}
                </label>
                <input
                  required
                  value={form.title_ar}
                  onChange={(e) => setForm((f) => ({ ...f, title_ar: e.target.value }))}
                  placeholder="ماكينات صناعية وأنظمة CNC"
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  dir="rtl"
                />
              </div>
            </div>

            {/* Bilingual Subtitle */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1 block">
                  {lang === "ar" ? "وصف مختصر (إنجليزي)" : "Subtitle (English)"}
                </label>
                <textarea
                  rows={2}
                  value={form.subtitle_en}
                  onChange={(e) => setForm((f) => ({ ...f, subtitle_en: e.target.value }))}
                  placeholder="Air compressors, servo stabilizers, and automation systems..."
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary resize-none"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1 block">
                  {lang === "ar" ? "وصف مختصر (عربي)" : "Subtitle (Arabic)"}
                </label>
                <textarea
                  rows={2}
                  value={form.subtitle_ar}
                  onChange={(e) => setForm((f) => ({ ...f, subtitle_ar: e.target.value }))}
                  placeholder="ضواغط هواء ومنظمات جهد وأنظمة أتمتة صناعية..."
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary resize-none"
                  dir="rtl"
                />
              </div>
            </div>

            {/* Badge + Highlight Pill */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                  {lang === "ar" ? "شارة عليا (EN)" : "Top Badge (EN)"}
                </label>
                <input
                  value={form.badge_en}
                  onChange={(e) => setForm((f) => ({ ...f, badge_en: e.target.value }))}
                  placeholder="Featured Offer"
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                  {lang === "ar" ? "شارة عليا (AR)" : "Top Badge (AR)"}
                </label>
                <input
                  value={form.badge_ar}
                  onChange={(e) => setForm((f) => ({ ...f, badge_ar: e.target.value }))}
                  placeholder="عرض مميز"
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-gold mb-1 block">
                  {lang === "ar" ? "ملصق عرض (EN)" : "Offer Pill (EN)"}
                </label>
                <input
                  value={form.highlight_en}
                  onChange={(e) => setForm((f) => ({ ...f, highlight_en: e.target.value }))}
                  placeholder="Up to -20%"
                  className="w-full rounded-xl border border-gold/40 bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-gold"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-gold mb-1 block">
                  {lang === "ar" ? "ملصق عرض (AR)" : "Offer Pill (AR)"}
                </label>
                <input
                  value={form.highlight_ar}
                  onChange={(e) => setForm((f) => ({ ...f, highlight_ar: e.target.value }))}
                  placeholder="خصم حتى 20%"
                  className="w-full rounded-xl border border-gold/40 bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-gold"
                  dir="rtl"
                />
              </div>
            </div>

            {/* CTA Label + URL + Route Presets */}
            <div className="rounded-2xl border border-border/70 bg-surface/40 p-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                    {lang === "ar" ? "نص الزر (EN)" : "Button Label (EN)"}
                  </label>
                  <input
                    value={form.cta_label_en}
                    onChange={(e) => setForm((f) => ({ ...f, cta_label_en: e.target.value }))}
                    placeholder="Explore Products"
                    className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                    {lang === "ar" ? "نص الزر (AR)" : "Button Label (AR)"}
                  </label>
                  <input
                    value={form.cta_label_ar}
                    onChange={(e) => setForm((f) => ({ ...f, cta_label_ar: e.target.value }))}
                    placeholder="تصفح المنتجات"
                    className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                    dir="rtl"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-primary mb-1 block">
                    {lang === "ar" ? "رابط التوجيه" : "Button Link URL"}
                  </label>
                  <input
                    value={form.cta_url}
                    onChange={(e) => setForm((f) => ({ ...f, cta_url: e.target.value }))}
                    placeholder="/products"
                    className="w-full rounded-xl border border-primary/40 bg-surface/90 px-3 py-2 text-xs font-mono text-foreground outline-none focus:border-primary"
                    dir="ltr"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-muted-foreground me-1">
                  {lang === "ar" ? "روابط سريعة:" : "Quick links:"}
                </span>
                {HERO_AD_CTA_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, cta_url: preset.url }))}
                    className={`rounded-lg border px-2 py-0.5 text-[10px] font-semibold transition-all cursor-pointer ${
                      form.cta_url === preset.url
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border/70 bg-surface/80 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {tl(preset.label)}
                  </button>
                ))}
              </div>
            </div>

            {/* Studio Animation, Duration & Accent Color */}
            <div className="rounded-2xl border border-border/70 bg-surface/40 p-4 space-y-4">
              <div>
                <label className="text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">
                  <Wand2 className="size-3.5 text-primary" />
                  <span>{lang === "ar" ? "نمط الحركة في الاستوديو" : "Animation Style"}</span>
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {HERO_AD_ANIMATION_OPTIONS.map((opt) => {
                    const active = form.animation_style === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, animation_style: opt.id }))}
                        className={`rounded-xl border p-2.5 text-start transition-all cursor-pointer ${
                          active
                            ? "border-primary bg-primary/15 text-foreground shadow-glow"
                            : "border-border/70 bg-surface/70 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <p className="text-[11px] font-bold">{tl(opt.label)}</p>
                        <p className="text-[10px] opacity-80 mt-0.5">{tl(opt.desc)}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-foreground mb-1.5 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Clock className="size-3.5 text-gold" />
                      {lang === "ar" ? "مدة عرض الشريحة" : "Slide Duration"}
                    </span>
                    <span className="font-mono text-primary">{form.duration_seconds}s</span>
                  </label>
                  <input
                    type="range"
                    min={2}
                    max={15}
                    step={1}
                    value={form.duration_seconds}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, duration_seconds: Number(e.target.value) }))
                    }
                    className="w-full accent-primary cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                    <span>2s</span>
                    <span>8s</span>
                    <span>15s</span>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">
                    <Palette className="size-3.5 text-emerald-400" />
                    {lang === "ar" ? "لون الإضاءة والزر" : "Accent Color"}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {HERO_AD_ACCENT_OPTIONS.map((opt) => {
                      const active = form.accent_color === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, accent_color: opt.id }))}
                          className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                            active
                              ? "border-foreground bg-surface text-foreground"
                              : "border-border/70 bg-surface/60 text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <span className={`size-2.5 rounded-full ${ACCENT_DOT[opt.id]}`} />
                          {tl(opt.label)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Multi-Image Studio Uploader */}
            <MultiImageManager
              images={form.images}
              onChange={(images) => setForm((f) => ({ ...f, images }))}
              storageFolder="hero-ads"
              label={
                lang === "ar"
                  ? "صور الاستوديو المتحرك (ارفع صورة أو عدة صور)"
                  : "Studio Images (upload one or multiple images)"
              }
            />

            {/* Visibility Switch */}
            <label className="flex items-center justify-between rounded-2xl border border-border/70 bg-surface/50 px-4 py-3 cursor-pointer">
              <div>
                <p className="text-xs font-bold text-foreground">
                  {lang === "ar" ? "إظهار الإعلان في الصفحة الرئيسية" : "Show on Homepage"}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {lang === "ar"
                    ? "يمكنك إخفاء الشريحة مؤقتاً دون حذفها"
                    : "Temporarily hide this slide without deleting it"}
                </p>
              </div>
              <input
                type="checkbox"
                checked={!form.is_hidden}
                onChange={(e) => setForm((f) => ({ ...f, is_hidden: !e.target.checked }))}
                className="size-4 accent-primary cursor-pointer"
              />
            </label>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={closeModal}
                className="rounded-xl"
              >
                {lang === "ar" ? "إلغاء" : "Cancel"}
              </Button>
              <Button
                type="submit"
                variant="gold"
                disabled={saving}
                className="rounded-xl shadow-glow"
              >
                {saving
                  ? lang === "ar"
                    ? "جاري الحفظ..."
                    : "Saving..."
                  : editingSlide
                  ? lang === "ar"
                    ? "حفظ التعديلات"
                    : "Save Changes"
                  : lang === "ar"
                  ? "إضافة الشريحة"
                  : "Create Slide"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
