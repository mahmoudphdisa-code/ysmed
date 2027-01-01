import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import {
  MoonStar,
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Save,
  Search,
  Database,
  HardDrive,
  Clock,
  Timer,
  Sparkles,
  RotateCcw,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useI18n } from "@/lib/i18n";
import {
  DEFAULT_ADHKAR_SETTINGS,
  type AdhkarSettings,
  type DhikrRecord,
} from "@/data/adhkar";
import {
  addDhikr,
  deleteDhikr,
  getAdhkarSettings,
  listAllAdhkar,
  resetLocalAdhkarDefaults,
  triggerAdhkarPreview,
  updateAdhkarSettings,
  updateDhikr,
} from "@/services/adhkarSettingsService";

const INTERVAL_PRESETS = [15, 30, 60, 120, 300];
const DISPLAY_PRESETS = [10, 15, 20, 30, 45];

export function AdhkarTab({ currentUserId }: { currentUserId?: string | null }) {
  const { lang } = useI18n();
  const isAr = lang === "ar";

  const [settings, setSettings] = useState<AdhkarSettings>(DEFAULT_ADHKAR_SETTINGS);
  const [list, setList] = useState<DhikrRecord[]>([]);
  const [dbConnected, setDbConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  // Add / Edit form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");
  const [draftSource, setDraftSource] = useState("");
  const [savingItem, setSavingItem] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "hidden">("all");

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, lRes] = await Promise.all([getAdhkarSettings(true), listAllAdhkar()]);
      setSettings(sRes.settings);
      setList(lRes.items);
      setDbConnected(sRes.dbConnected && lRes.dbConnected);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredList = useMemo(() => {
    return list.filter((item) => {
      if (statusFilter === "active" && !item.isActive) return false;
      if (statusFilter === "hidden" && item.isActive) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.text.toLowerCase().includes(q) ||
          item.source.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [list, statusFilter, search]);

  const activeCount = useMemo(() => list.filter((d) => d.isActive).length, [list]);

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      const res = await updateAdhkarSettings(settings, currentUserId);
      setSettings(res.settings);
      if (res.synced) {
        setDbConnected(true);
        toast.success(
          isAr
            ? "تم حفظ إعدادات الأذكار في Supabase ومزامنتها فوراً!"
            : "Adhkar settings saved to Supabase & synced live!"
        );
      } else {
        toast.success(
          isAr
            ? "تم حفظ الإعدادات محلياً (شغّل migration 0014 للمزامنة السحابية)"
            : "Saved locally (run migration 0014 for cloud sync)"
        );
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSubmitDhikr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftText.trim()) {
      toast.error(isAr ? "يرجى كتابة نص الذكر" : "Please enter the dhikr text");
      return;
    }

    setSavingItem(true);
    try {
      if (editingId) {
        const res = await updateDhikr(editingId, {
          text: draftText.trim(),
          source: draftSource.trim(),
        });
        setList((prev) =>
          prev.map((d) =>
            d.id === editingId
              ? { ...d, text: draftText.trim(), source: draftSource.trim() }
              : d
          )
        );
        setEditingId(null);
        setDraftText("");
        setDraftSource("");
        toast.success(
          res.synced
            ? isAr ? "تم تحديث الذكر في Supabase!" : "Dhikr updated in Supabase!"
            : isAr ? "تم تحديث الذكر محلياً" : "Dhikr updated locally"
        );
      } else {
        const nextOrder =
          list.reduce((max, d) => Math.max(max, d.sortOrder || 0), 0) + 1;
        const res = await addDhikr({
          text: draftText.trim(),
          source: draftSource.trim(),
          sortOrder: nextOrder,
          createdBy: currentUserId ?? null,
        });
        setList((prev) => [...prev, res.item]);
        setDraftText("");
        setDraftSource("");
        toast.success(
          res.synced
            ? isAr ? "تمت إضافة الذكر وحفظه في Supabase!" : "Dhikr added & saved in Supabase!"
            : isAr ? "تمت إضافة الذكر محلياً" : "Dhikr added locally"
        );
      }
    } finally {
      setSavingItem(false);
    }
  };

  const handleToggleActive = async (item: DhikrRecord) => {
    const nextActive = !item.isActive;
    setList((prev) =>
      prev.map((d) => (d.id === item.id ? { ...d, isActive: nextActive } : d))
    );
    const res = await updateDhikr(item.id, { isActive: nextActive });
    if (res.error && res.synced === false && dbConnected) {
      toast.error(res.error);
      setList((prev) =>
        prev.map((d) => (d.id === item.id ? { ...d, isActive: item.isActive } : d))
      );
      return;
    }
    toast.success(
      nextActive
        ? isAr ? "تم تفعيل ظهور الذكر" : "Dhikr activated"
        : isAr ? "تم إخفاء الذكر مؤقتاً" : "Dhikr hidden"
    );
  };

  const handleDelete = async (item: DhikrRecord) => {
    if (
      !confirm(
        isAr
          ? `هل أنت متأكد من حذف هذا الذكر نهائياً؟\n"${item.text.slice(0, 60)}..."`
          : `Delete this dhikr permanently?\n"${item.text.slice(0, 60)}..."`
      )
    ) {
      return;
    }
    const prevList = list;
    setList((prev) => prev.filter((d) => d.id !== item.id));
    if (editingId === item.id) {
      setEditingId(null);
      setDraftText("");
      setDraftSource("");
    }
    const res = await deleteDhikr(item.id);
    if (res.error && dbConnected) {
      toast.error(res.error);
      setList(prevList);
      return;
    }
    toast.success(isAr ? "تم حذف الذكر بنجاح" : "Dhikr deleted");
  };

  const startEdit = (item: DhikrRecord) => {
    setEditingId(item.id);
    setDraftText(item.text);
    setDraftSource(item.source);
  };

  return (
    <div className="space-y-6">
      {/* Supabase Sync Status Banner */}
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
              ? isAr
                ? "متصل بقاعدة بيانات Supabase (جدولا adhkar و platform_settings) — جميع التعديلات تظهر فوراً لجميع الزوار."
                : "Connected to Supabase (adhkar & platform_settings) — all changes sync live."
              : isAr
              ? "وضع المعاينة المحلية (40 ذكراً جاهزاً) — شغّل ملف drizzle/migrations/0014_islamic_adhkar.sql في Supabase SQL Editor للمزامنة السحابية."
              : "Local fallback mode (40 authentic adhkar loaded) — run drizzle/migrations/0014_islamic_adhkar.sql in Supabase SQL Editor for cloud sync."}
          </span>
        </div>
        {!dbConnected && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              resetLocalAdhkarDefaults();
              void loadAll();
              toast.success(isAr ? "تمت استعادة الـ 40 ذكراً الافتراضية" : "Restored 40 default adhkar");
            }}
            className="h-7 rounded-lg text-[11px] border-gold/40 text-gold hover:bg-gold/10"
          >
            <RotateCcw className="size-3 me-1" />
            {isAr ? "استعادة 40 ذكراً" : "Restore 40 Defaults"}
          </Button>
        )}
      </div>

      {/* ─── Card 1: Popup Settings & Timing Controls ──────────────────────── */}
      <div className="glass glow-border rounded-3xl border border-emerald-500/25 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/50 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-amber-400">
              <MoonStar className="size-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-foreground">
                {isAr ? "الأذكار الإسلامية المنبثقة" : "Islamic Adhkar Pop-up Settings"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {isAr
                  ? "تحكم في تفعيل الظهور، فاصل التكرار، ومدة بقاء الذكر على الشاشة مع خلط عشوائي بدون تكرار."
                  : "Control popup visibility, repeat interval, and display duration with non-repeating shuffle."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-surface/60 px-4 py-2">
            <span className="text-xs font-bold text-foreground">
              {settings.enabled
                ? isAr ? "مفعّلة" : "Enabled"
                : isAr ? "موقوفة" : "Disabled"}
            </span>
            <Switch
              checked={settings.enabled}
              onCheckedChange={(checked) =>
                setSettings((prev) => ({ ...prev, enabled: checked }))
              }
            />
          </div>
        </div>

        {/* Interval & Display Duration Controls */}
        <div className="grid gap-5 md:grid-cols-2">
          {/* Interval Seconds */}
          <div className="rounded-2xl border border-border/70 bg-surface/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Clock className="size-4 text-primary" />
                {isAr ? "فاصل الظهور (بالثواني)" : "Repeat Interval (seconds)"}
              </label>
              <span className="text-[11px] font-mono text-muted-foreground">5 – 3600</span>
            </div>
            <input
              type="number"
              min={5}
              max={3600}
              value={settings.intervalSeconds}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  intervalSeconds: Math.max(5, Math.min(3600, Number(e.target.value) || 30)),
                }))
              }
              className="w-full rounded-xl border border-input bg-surface px-3.5 py-2 text-sm font-mono font-bold text-foreground outline-none focus:border-primary"
              dir="ltr"
            />
            <div className="flex flex-wrap gap-1.5">
              {INTERVAL_PRESETS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSettings((prev) => ({ ...prev, intervalSeconds: sec }))}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                    settings.intervalSeconds === sec
                      ? "border-primary bg-primary text-primary-foreground shadow-glow"
                      : "border-border/70 bg-surface/80 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {sec}s{sec === 30 ? (isAr ? " (افتراضي)" : " (default)") : ""}
                </button>
              ))}
            </div>
          </div>

          {/* Display Seconds */}
          <div className="rounded-2xl border border-border/70 bg-surface/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Timer className="size-4 text-gold" />
                {isAr ? "مدة البقاء على الشاشة (بالثواني)" : "Display Duration (seconds)"}
              </label>
              <span className="text-[11px] font-mono text-muted-foreground">3 – 300</span>
            </div>
            <input
              type="number"
              min={3}
              max={300}
              value={settings.displaySeconds}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  displaySeconds: Math.max(3, Math.min(300, Number(e.target.value) || 20)),
                }))
              }
              className="w-full rounded-xl border border-input bg-surface px-3.5 py-2 text-sm font-mono font-bold text-foreground outline-none focus:border-gold"
              dir="ltr"
            />
            <div className="flex flex-wrap gap-1.5">
              {DISPLAY_PRESETS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSettings((prev) => ({ ...prev, displaySeconds: sec }))}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                    settings.displaySeconds === sec
                      ? "border-gold bg-gold text-slate-950 shadow-gold"
                      : "border-border/70 bg-surface/80 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {sec}s{sec === 20 ? (isAr ? " (افتراضي)" : " (default)") : ""}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="rounded-lg bg-surface border border-border/70 px-2.5 py-1 font-semibold">
              {isAr ? `إجمالي الأذكار: ${list.length}` : `Total: ${list.length}`}
            </span>
            <span className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 font-semibold text-emerald-400">
              {isAr ? `النشطة: ${activeCount}` : `Active: ${activeCount}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => triggerAdhkarPreview(list.find((d) => d.isActive) ?? list[0])}
              className="rounded-xl border-amber-400/40 text-amber-400 hover:bg-amber-400/10"
            >
              <Sparkles className="size-4 me-1.5" />
              {isAr ? "معاينة ذكر الآن" : "Preview Dhikr Now"}
            </Button>

            <Button
              type="button"
              variant="gold"
              size="sm"
              disabled={savingSettings}
              onClick={handleSaveSettings}
              className="rounded-xl shadow-glow"
            >
              <Save className="size-4 me-1.5" />
              {savingSettings
                ? isAr ? "جاري الحفظ..." : "Saving..."
                : isAr ? "حفظ إعدادات الأذكار" : "Save Adhkar Settings"}
            </Button>
          </div>
        </div>
      </div>

      {/* ─── Card 2: Add / Edit Dhikr & Manage List ────────────────────────── */}
      <div className="glass rounded-3xl border border-border/80 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-extrabold text-foreground">
            {isAr ? "إدارة قائمة الأذكار المحفوظة" : "Manage Saved Adhkar List"}
          </h3>
          {editingId && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingId(null);
                setDraftText("");
                setDraftSource("");
              }}
              className="h-7 rounded-lg text-xs"
            >
              <X className="size-3.5 me-1" />
              {isAr ? "إلغاء التعديل" : "Cancel Edit"}
            </Button>
          )}
        </div>

        {/* Add / Edit Form */}
        <form
          onSubmit={handleSubmitDhikr}
          className="rounded-2xl border border-border/70 bg-surface/40 p-4 space-y-3"
        >
          <div>
            <label className="text-xs font-semibold text-foreground mb-1 block">
              {isAr ? "نص الذكر أو الدعاء (بالتشكيل) *" : "Dhikr / Dua Text (with Tashkeel) *"}
            </label>
            <textarea
              rows={2}
              dir="rtl"
              required
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder="سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ"
              className="w-full rounded-xl border border-input bg-surface px-3.5 py-2.5 text-base text-foreground outline-none focus:border-primary"
              style={{ fontFamily: "'Amiri', 'Cairo', serif", lineHeight: 1.9 }}
            />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">
                {isAr ? "المصدر (اختياري)" : "Source / Reference (optional)"}
              </label>
              <input
                type="text"
                dir="rtl"
                value={draftSource}
                onChange={(e) => setDraftSource(e.target.value)}
                placeholder="صحيح البخاري (6406) وصحيح مسلم (2694)"
                className="w-full rounded-xl border border-input bg-surface px-3.5 py-2 text-xs text-foreground outline-none focus:border-primary"
              />
            </div>
            <Button
              type="submit"
              variant="hero"
              size="sm"
              disabled={savingItem}
              className="rounded-xl px-5 h-9 shadow-glow shrink-0"
            >
              {editingId ? (
                <>
                  <Save className="size-4 me-1.5" />
                  {isAr ? "تحديث الذكر" : "Update Dhikr"}
                </>
              ) : (
                <>
                  <Plus className="size-4 me-1.5" />
                  {isAr ? "إضافة ذكر جديد" : "Add Dhikr"}
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Search & Filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? "ابحث في نص الذكر أو المصدر..." : "Search dhikr text or source..."}
              className="w-full rounded-xl border border-input bg-surface/80 ps-10 pe-4 py-2 text-xs text-foreground outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {(["all", "active", "hidden"] as const).map((st) => (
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
                  ? isAr ? `الكل (${list.length})` : `All (${list.length})`
                  : st === "active"
                  ? isAr ? `ظاهر (${activeCount})` : `Active (${activeCount})`
                  : isAr
                  ? `مخفي (${list.length - activeCount})`
                  : `Hidden (${list.length - activeCount})`}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Adhkar List */}
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-20 rounded-2xl bg-surface/60 animate-pulse" />
            ))}
          </div>
        ) : filteredList.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            {isAr ? "لا توجد أذكار مطابقة للبحث." : "No matching adhkar found."}
          </div>
        ) : (
          <div className="max-h-[540px] space-y-2.5 overflow-y-auto pe-1">
            {filteredList.map((item, idx) => (
              <div
                key={item.id}
                className={`flex flex-col gap-3 rounded-2xl border p-4 transition-all sm:flex-row sm:items-center sm:justify-between ${
                  item.isActive
                    ? "border-border/80 bg-surface/50 hover:border-emerald-500/40"
                    : "border-border/50 bg-surface/25 opacity-65"
                }`}
              >
                <div className="flex-1 min-w-0 space-y-1 text-start" dir="rtl">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-surface border border-border/70 font-mono text-[10px] font-bold text-primary">
                      {idx + 1}
                    </span>
                    <p
                      className="text-base sm:text-lg font-bold text-foreground"
                      style={{ fontFamily: "'Amiri', 'Cairo', serif", lineHeight: 1.9 }}
                    >
                      {item.text}
                    </p>
                  </div>
                  {item.source && (
                    <p className="text-[11px] font-medium text-amber-500/90 ps-8">
                      {item.source}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 rounded-xl border border-border/60 bg-background/60 px-2.5 py-1">
                    {item.isActive ? (
                      <Eye className="size-3.5 text-emerald-400" />
                    ) : (
                      <EyeOff className="size-3.5 text-muted-foreground" />
                    )}
                    <Switch
                      checked={item.isActive}
                      onCheckedChange={() => handleToggleActive(item)}
                      aria-label={item.isActive ? "Hide dhikr" : "Show dhikr"}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => triggerAdhkarPreview(item)}
                    title={isAr ? "معاينة هذا الذكر" : "Preview this dhikr"}
                    className="h-8 rounded-xl px-2.5 text-amber-400 border-amber-400/30 hover:bg-amber-400/10"
                  >
                    <Sparkles className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => startEdit(item)}
                    title={isAr ? "تعديل" : "Edit"}
                    className="h-8 rounded-xl px-2.5 text-primary border-primary/40 hover:bg-primary/10"
                  >
                    <Edit className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(item)}
                    title={isAr ? "حذف" : "Delete"}
                    className="h-8 rounded-xl px-2.5 text-destructive border-destructive/40 hover:bg-destructive/10"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
