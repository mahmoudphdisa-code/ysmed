import { useState } from "react";
import {
  Factory,
  ShoppingBag,
  Package,
  Wrench,
  CheckCircle2,
  Zap,
  Gauge,
  Cpu,
  Wind,
  Cog,
  Flame,
  ShieldCheck,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import industryImg from "@/assets/industry.jpg";

type LoadKey = "compressor" | "pump" | "welder" | "conveyor";
type PhaseMode = "380V" | "220V";
type DutyPreset = "eco" | "balanced" | "peak" | "backup";

const LOAD_DEFS: Record<
  LoadKey,
  { kw: number; labelEn: string; labelAr: string; icon: React.ElementType; pos: string }
> = {
  compressor: {
    kw: 11,
    labelEn: "Screw Compressor",
    labelAr: "ضاغط هواء",
    icon: Wind,
    pos: "top-[24%] end-[12%]",
  },
  pump: {
    kw: 7.5,
    labelEn: "Centrifugal Pump",
    labelAr: "مضخة صناعية",
    icon: Cog,
    pos: "bottom-[22%] start-[10%]",
  },
  welder: {
    kw: 9.5,
    labelEn: "MIG/TIG Welder",
    labelAr: "ماكينة لحام",
    icon: Flame,
    pos: "top-[50%] start-[12%]",
  },
  conveyor: {
    kw: 4.5,
    labelEn: "Conveyor + PLC",
    labelAr: "سير + لوحة PLC",
    icon: Cpu,
    pos: "bottom-[22%] end-[14%]",
  },
};

export function ProductsHero() {
  const { lang } = useI18n();
  const { settings, loaded } = useSiteSettings();
  const showLoadSizer = loaded && settings.showInteractiveLoadSizer;

  const [activeLoads, setActiveLoads] = useState<LoadKey[]>(["compressor", "conveyor"]);
  const [phase, setPhase] = useState<PhaseMode>("380V");
  const [preset, setPreset] = useState<DutyPreset>("balanced");

  const toggleLoad = (key: LoadKey) => {
    setActiveLoads((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const applyPreset = (mode: DutyPreset) => {
    setPreset(mode);
    if (mode === "eco") {
      setActiveLoads(["conveyor"]);
      setPhase("220V");
    } else if (mode === "balanced") {
      setActiveLoads(["compressor", "conveyor"]);
      setPhase("380V");
    } else if (mode === "peak") {
      setActiveLoads(["compressor", "pump", "welder", "conveyor"]);
      setPhase("380V");
    } else if (mode === "backup") {
      setActiveLoads(["pump", "conveyor"]);
      setPhase("380V");
    }
  };

  const totalKw = activeLoads.reduce((sum, key) => sum + LOAD_DEFS[key].kw, 0);
  // Assume 0.85 power factor + 25% industrial safety headroom
  const recommendedKva =
    totalKw === 0 ? 0 : Math.ceil((totalKw / 0.85) * 1.25 / 5) * 5;
  const estAmps =
    totalKw === 0
      ? 0
      : phase === "380V"
      ? Math.round((totalKw * 1000) / (Math.sqrt(3) * 380 * 0.85))
      : Math.round((totalKw * 1000) / (220 * 0.85));

  const recommendedKit =
    totalKw === 0
      ? lang === "ar"
        ? "اختر معدة لحساب السعة"
        : "Select a load to size"
      : preset === "backup"
      ? lang === "ar"
        ? `UPS أونلاين + لوحة ATS (${recommendedKva} ك.ف.أ)`
        : `Online UPS + ATS (${recommendedKva} kVA)`
      : recommendedKva <= 15
      ? lang === "ar"
        ? `منظم جهد ${phase} (${recommendedKva} ك.ف.أ)`
        : `${phase} Stabilizer (${recommendedKva} kVA)`
      : lang === "ar"
      ? `منظم سيرفو ثلاثي + VFD (${recommendedKva} ك.ف.أ)`
      : `3-Ph Servo Stabilizer + VFD (${recommendedKva} kVA)`;

  return (
    <section className="relative overflow-hidden pt-24 pb-16 lg:pt-32 lg:pb-24 border-b border-border/40">
      {/* Subtle Circuit Grid & Ambient Glow */}
      <div className="absolute inset-0 circuit-grid pointer-events-none opacity-40" />
      <div
        className="absolute -top-40 start-1/2 -translate-x-1/2 w-[720px] h-[460px] rounded-full blur-[140px] pointer-events-none transition-colors duration-700"
        style={{
          background:
            preset === "peak"
              ? "radial-gradient(circle, rgba(255, 208, 0, 0.32) 0%, transparent 70%)"
              : preset === "backup"
              ? "radial-gradient(circle, rgba(16, 185, 129, 0.30) 0%, transparent 70%)"
              : "radial-gradient(circle, rgba(4, 184, 244, 0.36) 0%, transparent 70%)",
        }}
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* ─── LEFT: HEADLINE & CTAs ──────────────────────────────────────── */}
          <div className={showLoadSizer ? "lg:col-span-7 space-y-6 text-start" : "lg:col-span-12 max-w-4xl mx-auto space-y-6 text-center flex flex-col items-center"}>
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-surface/80 px-4 py-1.5 backdrop-blur-md shadow-glow">
              <Factory className="size-4 text-gold" />
              <span className="text-xs font-semibold tracking-wide uppercase text-foreground">
                {lang === "ar"
                  ? "YSMED Industrial Store — المعدات والماكينات الصناعية"
                  : "YSMED Industrial Supply — Machines & Equipment"}
              </span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl leading-[1.12]">
              {lang === "ar" ? (
                <>
                  جهّز مصنعك بأحدث{" "}
                  <span className="text-gradient">المنتجات والماكينات</span>{" "}
                  الصناعية
                </>
              ) : (
                <>
                  Power Your Facility With{" "}
                  <span className="text-gradient">Industrial Machinery</span>{" "}
                  & Gear
                </>
              )}
            </h1>

            <p className="text-lg font-semibold text-primary sm:text-xl">
              {lang === "ar"
                ? "أداء شاق. استقرار طاقة. تسليم جاهز للتشغيل."
                : "Heavy-Duty Engineering. Certified Reliability. Turnkey Supply."}
            </p>

            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl">
              {lang === "ar"
                ? "تسوّق منظمات الجهد الصناعية، أنظمة UPS، لوحات التحكم PLC، مغيرات السرعة VFD، ضواغط الهواء، ماكينات اللحام، المضخات، وخطوط التعبئة المعتمدة من YSMED إحدى شركات مجدي جروب — مع ضمان رسمي ودعم هندسي وتركيب ميداني بكافة محافظات مصر."
                : "Shop certified voltage stabilizers, online UPS systems, PLC automation panels, VFD drives, screw air compressors, welding machines, industrial pumps, and packaging conveyors from YSMED, a Magdy Group company — backed by official warranties and turnkey engineering support across Egypt."}
            </p>

            {/* Primary Action Buttons */}
            <div className={`flex flex-wrap items-center gap-3 pt-2 ${showLoadSizer ? "" : "justify-center"}`}>
              <Button
                asChild
                variant="hero"
                size="lg"
                className="rounded-full px-6 shadow-glow font-bold text-sm"
              >
                <a href="#catalog" className="flex items-center gap-2">
                  <ShoppingBag className="size-4" />
                  <span>
                    {lang === "ar" ? "تصفح المنتجات والماكينات" : "Explore Industrial Catalog"}
                  </span>
                </a>
              </Button>

              <Button
                asChild
                variant="gold"
                size="lg"
                className="rounded-full px-6 font-bold text-sm shadow-gold"
              >
                <a href="#bundles" className="flex items-center gap-2">
                  <Package className="size-4" />
                  <span>
                    {lang === "ar" ? "باقات تجهيز المصانع" : "Turnkey Equipment Bundles"}
                  </span>
                </a>
              </Button>

              <Button
                asChild
                variant="outline"
                size="lg"
                className="rounded-full px-6 font-semibold text-sm bg-surface/60 border-border hover:border-primary"
              >
                <a href="#rfq" className="flex items-center gap-2">
                  <Wrench className="size-4 text-primary" />
                  <span>
                    {lang === "ar" ? "طلب عرض سعر رسمي (RFQ)" : "Request Official RFQ"}
                  </span>
                </a>
              </Button>
            </div>

            {/* Trust Highlights */}
            <div className="pt-4 border-t border-border/40 grid grid-cols-3 gap-3 text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                <span className="text-muted-foreground">
                  {lang === "ar" ? "ضمان رسمي وقطع غيار" : "Official Warranty & Parts"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                <span className="text-muted-foreground">
                  {lang === "ar" ? "فواتير ضريبية للشركات" : "B2B Tax Invoices Ready"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                <span className="text-muted-foreground">
                  {lang === "ar" ? "شحن وتركيب لكل المحافظات" : "Nationwide Delivery & Setup"}
                </span>
              </div>
            </div>
          </div>

          {/* ─── RIGHT: INTERACTIVE LOAD & SIZING SIMULATOR (5 COLS) ─────────── */}
          {showLoadSizer && (
          <div className="lg:col-span-5">
            <div className="glass relative rounded-3xl p-6 border border-border/80 shadow-2xl backdrop-blur-xl glow-border text-start">
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-border/40">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-2.5 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-xs font-bold uppercase tracking-wider text-primary">
                    {lang === "ar" ? "حاسبة الأحمال الصناعية" : "Interactive Load Sizer"}
                  </span>
                </div>
                <span className="text-[10px] rounded-full bg-surface px-2.5 py-0.5 text-muted-foreground border border-border">
                  {phase}
                </span>
              </div>

              {/* Factory Preview Image with Active Machine Telemetry Pins */}
              <div className="relative mt-4 aspect-video w-full overflow-hidden rounded-2xl border border-border/60 bg-surface">
                <img
                  src={industryImg}
                  alt="Industrial Machinery Floor"
                  className={`h-full w-full object-cover transition-all duration-500 ${
                    activeLoads.length > 0
                      ? "brightness-95 contrast-105"
                      : "brightness-[0.35] grayscale"
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent pointer-events-none" />

                {/* Active Machine Pins */}
                {activeLoads.map((key) => {
                  const def = LOAD_DEFS[key];
                  return (
                    <div
                      key={key}
                      className={`absolute ${def.pos} flex items-center gap-1.5 animate-rise`}
                    >
                      <span className="size-2 rounded-full bg-primary shadow-glow animate-pulse" />
                      <span className="rounded-md bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-white backdrop-blur-sm border border-primary/40">
                        {lang === "ar" ? def.labelAr : def.labelEn} · {def.kw}kW
                      </span>
                    </div>
                  );
                })}

                {/* Live kVA Readout Overlay */}
                <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between text-[11px] font-bold">
                  <span className="flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 text-white backdrop-blur-sm border border-white/15">
                    <Activity className="size-3 text-emerald-400" />
                    {totalKw.toFixed(1)} kW
                  </span>
                  <span className="flex items-center gap-1.5 rounded-full bg-gold/90 px-2.5 py-1 text-slate-950 font-black">
                    <Gauge className="size-3" />
                    {recommendedKva} kVA ({estAmps}A)
                  </span>
                </div>
              </div>

              {/* Interactive Controls */}
              <div className="mt-5 space-y-4">
                {/* 1. Toggle Equipment Loads */}
                <div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5 font-medium">
                    <span>{lang === "ar" ? "اختر المعدات المتصلة:" : "Toggle Connected Machines:"}</span>
                    <span className="text-foreground font-semibold">
                      {activeLoads.length} / 4 {lang === "ar" ? "نشط" : "active"}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(LOAD_DEFS) as LoadKey[]).map((key) => {
                      const def = LOAD_DEFS[key];
                      const Icon = def.icon;
                      const isOn = activeLoads.includes(key);
                      return (
                        <button
                          key={key}
                          onClick={() => toggleLoad(key)}
                          className={`flex items-center justify-between rounded-xl p-2.5 border text-xs font-bold transition-all ${
                            isOn
                              ? "bg-primary/15 border-primary/50 text-primary shadow-glow"
                              : "bg-surface/60 border-border text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <Icon className="size-3.5 shrink-0" />
                            <span className="truncate">
                              {lang === "ar" ? def.labelAr : def.labelEn}
                            </span>
                          </span>
                          <span className="text-[10px] font-mono opacity-80 shrink-0 ms-1">
                            {def.kw}kW
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Phase Selector */}
                <div className="grid grid-cols-2 gap-2">
                  {(["380V", "220V"] as PhaseMode[]).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPhase(p)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold border transition-all ${
                        phase === p
                          ? "bg-gold text-slate-950 border-gold shadow-gold"
                          : "bg-surface/60 border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Zap className="size-3.5" />
                      <span>
                        {p === "380V"
                          ? lang === "ar"
                            ? "380V ثلاثي الطور"
                            : "380V 3-Phase"
                          : lang === "ar"
                          ? "220V أحادي الطور"
                          : "220V 1-Phase"}
                      </span>
                    </button>
                  ))}
                </div>

                {/* 3. Operation Mode Presets */}
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { id: "eco", label: lang === "ar" ? "خفيف" : "Light", icon: Zap },
                    { id: "balanced", label: lang === "ar" ? "متوسط" : "Normal", icon: Gauge },
                    { id: "peak", label: lang === "ar" ? "أقصى" : "Peak", icon: Flame },
                    { id: "backup", label: lang === "ar" ? "طوارئ" : "Backup", icon: ShieldCheck },
                  ].map((m) => {
                    const Icon = m.icon;
                    const active = preset === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => applyPreset(m.id as DutyPreset)}
                        className={`flex flex-col items-center justify-center p-2 rounded-xl border text-[11px] font-semibold transition-all ${
                          active
                            ? "bg-primary text-background border-primary shadow-glow"
                            : "bg-surface/60 border-border text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <Icon className="size-3.5 mb-0.5" />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Recommended Solution Bar */}
                <div className="rounded-2xl bg-surface/80 border border-primary/30 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
                      {lang === "ar" ? "التوصية الهندسية (+25% أمان):" : "Recommended (+25% Margin):"}
                    </span>
                    <span className="font-bold text-primary truncate block">
                      {recommendedKit}
                    </span>
                  </div>
                  <a
                    href="#catalog"
                    className="shrink-0 rounded-full bg-primary/15 px-3 py-1 text-[11px] font-bold text-primary hover:bg-primary hover:text-background transition-colors"
                  >
                    {lang === "ar" ? "عرض" : "Browse"}
                  </a>
                </div>
              </div>
            </div>
          </div>
          )}
        </div>
      </div>
    </section>
  );
}
