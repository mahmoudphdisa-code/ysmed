import { toast } from "sonner";
import { Eye, EyeOff, Home, Factory, Sliders, Database, HardDrive } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useSiteSettings, type SiteSettingKey } from "@/hooks/useSiteSettings";

export function InteractiveWidgetsControl({
  only,
}: {
  only?: SiteSettingKey;
}) {
  const { lang } = useI18n();
  const { settings, dbConnected, updateSetting } = useSiteSettings();

  const items: {
    key: SiteSettingKey;
    titleEn: string;
    titleAr: string;
    pageEn: string;
    pageAr: string;
    icon: typeof Home;
  }[] = [
    {
      key: "showInteractiveRoomPreview",
      titleEn: "Interactive Room Preview",
      titleAr: "محاكي الغرفة التفاعلي",
      pageEn: "Smart Homes Page (/smart-homes)",
      pageAr: "صفحة المنازل الذكية (/smart-homes)",
      icon: Home,
    },
    {
      key: "showInteractiveLoadSizer",
      titleEn: "Interactive Load Sizer",
      titleAr: "حاسبة الأحمال الصناعية",
      pageEn: "Products Page (/products)",
      pageAr: "صفحة المنتجات (/products)",
      icon: Factory,
    },
  ];

  const visibleItems = only ? items.filter((it) => it.key === only) : items;

  const handleToggle = async (key: SiteSettingKey, nextVal: boolean, label: string) => {
    const res = await updateSetting(key, nextVal);
    if (!res.ok) {
      toast.error(res.error || "Failed to update visibility");
      return;
    }
    toast.success(
      lang === "ar"
        ? nextVal
          ? `تم إظهار "${label}" على الموقع${res.synced ? " ومزامنته!" : " (حفظ محلي)"}`
          : `تم إخفاء "${label}" من الموقع${res.synced ? " ومزامنته!" : " (حفظ محلي)"}`
        : nextVal
        ? `"${label}" is now visible${res.synced ? " & synced!" : " (local preview)"}`
        : `"${label}" is now hidden${res.synced ? " & synced!" : " (local preview)"}`
    );
  };

  return (
    <div className="glass rounded-2xl border border-border/80 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sliders className="size-4 text-primary" />
          <h3 className="text-xs sm:text-sm font-bold text-foreground">
            {lang === "ar"
              ? "التحكم في ظهور الأدوات التفاعلية بالموقع"
              : "Interactive Widgets Visibility"}
          </h3>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
            dbConnected
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
              : "border-gold/30 bg-gold/10 text-gold"
          }`}
        >
          {dbConnected ? <Database className="size-3" /> : <HardDrive className="size-3" />}
          {dbConnected
            ? lang === "ar" ? "متزامن سحابياً" : "Supabase Synced"
            : lang === "ar" ? "حفظ محلي (migration 0012)" : "Local (run migration 0012)"}
        </span>
      </div>

      <div className={`grid gap-3 ${visibleItems.length > 1 ? "sm:grid-cols-2" : "grid-cols-1"}`}>
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isVisible = settings[item.key];
          const label = lang === "ar" ? item.titleAr : item.titleEn;

          return (
            <div
              key={item.key}
              className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition-all ${
                isVisible
                  ? "border-emerald-500/30 bg-emerald-500/5"
                  : "border-border/60 bg-surface/40 opacity-80"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`flex size-9 shrink-0 items-center justify-center rounded-xl border ${
                    isVisible
                      ? "bg-primary/15 text-primary border-primary/30"
                      : "bg-muted text-muted-foreground border-border"
                  }`}
                >
                  <Icon className="size-4" />
                </div>
                <div className="min-w-0 text-start">
                  <p className="text-xs font-bold text-foreground truncate">{label}</p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {lang === "ar" ? item.pageAr : item.pageEn}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleToggle(item.key, !isVisible, label)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  isVisible
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
                    : "border-border/80 bg-surface text-muted-foreground hover:text-foreground hover:border-primary/40"
                }`}
              >
                {isVisible ? (
                  <>
                    <Eye className="size-3.5" />
                    <span>{lang === "ar" ? "ظاهر" : "Visible"}</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="size-3.5" />
                    <span>{lang === "ar" ? "مخفي" : "Hidden"}</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
