import { useState, useMemo, useEffect } from "react";
import {
  Sliders,
  Factory,
  Wrench,
  HeartPulse,
  Sprout,
  PackageCheck,
  CheckCircle2,
  Zap,
  Gauge,
  BatteryCharging,
  Cpu,
  Wind,
  Flame,
  Sun,
  ShoppingCart,
  FileText,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useIndustrialCart } from "@/hooks/useIndustrialCart";
import type { IndustrialBundle } from "@/data/industrialProductsData";
import industryImg from "@/assets/industry.jpg";

interface IndustrialBundleCustomizerProps {
  initialBundle?: IndustrialBundle | null;
  onRequestRFQ?: (summary: string) => void;
}

const FACILITY_OPTIONS = [
  { id: "workshop", labelEn: "Workshop", labelAr: "ورشة إنتاجية", icon: Wrench },
  { id: "factory", labelEn: "Factory Line", labelAr: "مصنع / خط إنتاج", icon: Factory },
  { id: "medical", labelEn: "Clinic / Lab", labelAr: "عيادة / معمل", icon: HeartPulse },
  { id: "farm", labelEn: "Farm / Site", labelAr: "مزرعة / موقع", icon: Sprout },
  { id: "logistics", labelEn: "Packaging / Store", labelAr: "تعبئة / مخزن", icon: PackageCheck },
];

const SYSTEM_OPTIONS = [
  { id: "stabilizer", labelEn: "Servo Voltage Stabilizer", labelAr: "منظم جهد سيرفو", unitEGP: 28500, kw: 0, icon: Gauge },
  { id: "ups", labelEn: "Online Backup UPS", labelAr: "نظام UPS أونلاين", unitEGP: 36900, kw: 0, icon: BatteryCharging },
  { id: "plc", labelEn: "PLC + HMI Control Panel", labelAr: "لوحة تحكم PLC", unitEGP: 42000, kw: 2, icon: Cpu },
  { id: "vfd", labelEn: "VFD Motor Drives (×2)", labelAr: "مغيرات سرعة VFD (×2)", unitEGP: 22500, kw: 5.5, icon: Zap },
  { id: "compressor", labelEn: "Rotary Screw Compressor", labelAr: "ضاغط هواء حلزوني", unitEGP: 118000, kw: 11, icon: Wind },
  { id: "welder", labelEn: "MIG/MMA Inverter Welder", labelAr: "ماكينة لحام صناعية", unitEGP: 24900, kw: 7.5, icon: Flame },
  { id: "solar", labelEn: "Hybrid Solar Inverter", labelAr: "إنفرتر طاقة شمسية هجين", unitEGP: 68500, kw: 0, icon: Sun },
  { id: "conveyor", labelEn: "Stainless Packaging Conveyor", labelAr: "سير تعبئة ستانلس", unitEGP: 39500, kw: 1.5, icon: PackageCheck },
];

export function IndustrialBundleCustomizer({
  initialBundle,
  onRequestRFQ,
}: IndustrialBundleCustomizerProps) {
  const { lang } = useI18n();
  const { addToCart } = useIndustrialCart();

  const [step, setStep] = useState(1);
  const [facility, setFacility] = useState("factory");
  const [scaleMultiplier, setScaleMultiplier] = useState(1);
  const [shifts, setShifts] = useState(2);
  const [selectedSystems, setSelectedSystems] = useState<string[]>([
    "stabilizer",
    "plc",
    "vfd",
  ]);
  const [voltageStandard, setVoltageStandard] = useState<"380V 3-Phase" | "220V 1-Phase" | "Hybrid">(
    "380V 3-Phase"
  );

  useEffect(() => {
    if (!initialBundle) return;
    setFacility(
      initialBundle.segment === "workshop"
        ? "workshop"
        : initialBundle.segment === "energy"
        ? "farm"
        : "factory"
    );
    setVoltageStandard(
      initialBundle.voltageStandard === "220V 1-Phase"
        ? "220V 1-Phase"
        : initialBundle.voltageStandard === "Hybrid"
        ? "Hybrid"
        : "380V 3-Phase"
    );
    if (initialBundle.id === "bnd-workshop") {
      setSelectedSystems(["stabilizer", "welder", "vfd"]);
    } else if (initialBundle.id === "bnd-power-shield") {
      setSelectedSystems(["stabilizer", "ups"]);
    } else if (initialBundle.id === "bnd-automation") {
      setSelectedSystems(["conveyor", "plc", "vfd"]);
    } else if (initialBundle.id === "bnd-solar-pump") {
      setSelectedSystems(["solar", "vfd"]);
    } else if (initialBundle.id === "bnd-clinic-backup") {
      setSelectedSystems(["ups", "stabilizer"]);
    } else if (initialBundle.id === "bnd-pneumatic-plant") {
      setSelectedSystems(["compressor", "stabilizer"]);
    }
    setStep(3);
  }, [initialBundle]);

  const toggleSystem = (id: string) => {
    setSelectedSystems((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const estimate = useMemo(() => {
    const chosen = SYSTEM_OPTIONS.filter((s) => selectedSystems.includes(s.id));
    const baseEquipment = chosen.reduce((sum, s) => sum + s.unitEGP, 0);
    const scaledEquipment = Math.round(baseEquipment * (1 + (scaleMultiplier - 1) * 0.45));
    const discountRate = selectedSystems.length >= 3 ? 0.15 : 0.08;
    const discountAmount = Math.round(scaledEquipment * discountRate);
    const finalEquipment = scaledEquipment - discountAmount;
    const commissioning = Math.round(finalEquipment * (shifts === 3 ? 0.12 : 0.09));
    const estKw = chosen.reduce((sum, s) => sum + s.kw, 0) * scaleMultiplier;
    const estKva = estKw > 0 ? Math.ceil((estKw / 0.85) * 1.25 / 5) * 5 : Math.round(15 * scaleMultiplier);

    return {
      chosen,
      scaledEquipment,
      discountRate,
      discountAmount,
      finalEquipment,
      commissioning,
      total: finalEquipment + commissioning,
      estKva,
    };
  }, [selectedSystems, scaleMultiplier, shifts]);

  const handleAddCustomToCart = () => {
    if (selectedSystems.length === 0) return;
    addToCart(
      {
        id: `custom-ind-${facility}-${voltageStandard}-${selectedSystems.slice().sort().join("_")}-${scaleMultiplier}`,
        productId: "custom-industrial-bundle",
        titleEn: `Custom Industrial Line (${estimate.chosen.length} Systems)`,
        titleAr: `باقة صناعية مخصصة (${estimate.chosen.length} أنظمة)`,
        variantLabelEn: `${voltageStandard} • ~${estimate.estKva} kVA • ${Math.round(estimate.discountRate * 100)}% OFF`,
        variantLabelAr: `${voltageStandard} • ~${estimate.estKva} ك.ف.أ • خصم ${Math.round(estimate.discountRate * 100)}%`,
        voltage: voltageStandard,
        priceEGP: estimate.finalEquipment,
        originalPriceEGP: estimate.scaledEquipment,
        image: industryImg,
      },
      lang
    );
  };

  const handleSendToRFQ = () => {
    const names = estimate.chosen.map((c) => c.labelEn).join(", ");
    const summary = `Custom Line Config: Facility=${facility}, Voltage=${voltageStandard}, Scale=${scaleMultiplier}x, Shifts=${shifts}/day, Systems=[${names}], Est. Load=${estimate.estKva} kVA, Est. Equipment=${estimate.finalEquipment.toLocaleString()} EGP`;
    if (onRequestRFQ) {
      onRequestRFQ(summary);
    } else {
      const el = document.getElementById("rfq");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const stepsMeta = [
    { num: 1, label: lang === "ar" ? "نوع المنشأة" : "Facility" },
    { num: 2, label: lang === "ar" ? "الحجم والورديات" : "Scale & Duty" },
    { num: 3, label: lang === "ar" ? "اختيار المعدات" : "Machinery" },
    { num: 4, label: lang === "ar" ? "الجهد الكهربائي" : "Power Spec" },
    { num: 5, label: lang === "ar" ? "الملخص والتسعير" : "Estimate" },
  ];

  return (
    <section id="customizer" className="py-16 scroll-mt-20 border-b border-border/40">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-surface px-4 py-1.5 text-xs font-bold text-primary shadow-glow">
            <Sliders className="size-3.5 text-gold" />
            <span>
              {lang === "ar" ? "مُصمم الباقات والخطوط الصناعية" : "Interactive Line Configurator"}
            </span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-foreground">
            {lang === "ar"
              ? "صمّم باقة مصنعك في 5 خطوات واحصل على تقدير فوري"
              : "Configure Your Custom Industrial Line in 5 Steps"}
          </h2>
        </div>

        <div className="glass rounded-3xl p-6 sm:p-8 border border-border/80 shadow-2xl text-start">
          {/* Step Progress Bar */}
          <div className="grid grid-cols-5 gap-2 mb-8">
            {stepsMeta.map((s) => (
              <button
                key={s.num}
                onClick={() => setStep(s.num)}
                className={`flex flex-col items-center gap-1.5 text-center transition-all ${
                  step === s.num
                    ? "text-primary"
                    : step > s.num
                    ? "text-emerald-400"
                    : "text-muted-foreground"
                }`}
              >
                <span
                  className={`flex size-8 items-center justify-center rounded-full text-xs font-black border transition-all ${
                    step === s.num
                      ? "bg-primary text-background border-primary shadow-glow"
                      : step > s.num
                      ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                      : "bg-surface border-border"
                  }`}
                >
                  {step > s.num ? <CheckCircle2 className="size-4" /> : s.num}
                </span>
                <span className="text-[10px] sm:text-xs font-bold hidden sm:block">
                  {s.label}
                </span>
              </button>
            ))}
          </div>

          {/* Step Body */}
          <div className="min-h-[240px]">
            {step === 1 && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-foreground">
                  {lang === "ar" ? "1. ما هو نوع المنشأة أو المشروع؟" : "1. Select Your Facility Type"}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {FACILITY_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = facility === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => setFacility(opt.id)}
                        className={`flex flex-col items-center justify-center gap-2 rounded-2xl p-4 border text-xs font-bold transition-all ${
                          active
                            ? "bg-primary/15 border-primary text-primary shadow-glow"
                            : "bg-surface/60 border-border text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <Icon className="size-6" />
                        <span>{lang === "ar" ? opt.labelAr : opt.labelEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <h3 className="text-base font-bold text-foreground">
                  {lang === "ar" ? "2. حجم الإنتاج وعدد الورديات" : "2. Production Scale & Shift Duty"}
                </h3>
                <div className="grid sm:grid-cols-2 gap-6">
                  <div className="rounded-2xl bg-surface/60 p-4 border border-border/60 space-y-3">
                    <span className="text-xs font-bold text-muted-foreground block">
                      {lang === "ar" ? "مستوى سعة المنشأة:" : "Facility Capacity Tier:"}
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { val: 1, label: lang === "ar" ? "صغير" : "Small" },
                        { val: 2, label: lang === "ar" ? "متوسط" : "Medium" },
                        { val: 3, label: lang === "ar" ? "كبير" : "Large" },
                      ].map((t) => (
                        <button
                          key={t.val}
                          onClick={() => setScaleMultiplier(t.val)}
                          className={`rounded-xl py-2.5 text-xs font-bold border transition-all ${
                            scaleMultiplier === t.val
                              ? "bg-primary text-background border-primary shadow-glow"
                              : "bg-surface border-border text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-surface/60 p-4 border border-border/60 space-y-3">
                    <span className="text-xs font-bold text-muted-foreground block">
                      {lang === "ar" ? "عدد ورديات العمل اليومية:" : "Operating Shifts / Day:"}
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {[1, 2, 3].map((s) => (
                        <button
                          key={s}
                          onClick={() => setShifts(s)}
                          className={`rounded-xl py-2.5 text-xs font-bold border transition-all ${
                            shifts === s
                              ? "bg-gold text-slate-950 border-gold shadow-gold"
                              : "bg-surface border-border text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {s === 3
                            ? lang === "ar"
                              ? "24/7 مستمر"
                              : "3 (24/7)"
                            : `${s} ${lang === "ar" ? "وردية" : "Shift"}`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-foreground">
                  {lang === "ar"
                    ? "3. اختر المعدات والأنظمة المطلوبة (اختر 3+ لخصم 15%)"
                    : "3. Select Equipment & Systems (Pick 3+ to Unlock 15% OFF)"}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {SYSTEM_OPTIONS.map((sys) => {
                    const Icon = sys.icon;
                    const active = selectedSystems.includes(sys.id);
                    return (
                      <button
                        key={sys.id}
                        onClick={() => toggleSystem(sys.id)}
                        className={`flex flex-col items-start gap-2 rounded-2xl p-3.5 border text-start transition-all ${
                          active
                            ? "bg-primary/15 border-primary text-foreground shadow-glow"
                            : "bg-surface/60 border-border text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <Icon className={`size-5 ${active ? "text-primary" : ""}`} />
                          {active && <CheckCircle2 className="size-4 text-primary" />}
                        </div>
                        <span className="text-xs font-bold leading-snug">
                          {lang === "ar" ? sys.labelAr : sys.labelEn}
                        </span>
                        <span className="text-[10px] font-mono text-primary">
                          ~{sys.unitEGP.toLocaleString()} EGP
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-foreground">
                  {lang === "ar"
                    ? "4. معيار الجهد الكهربائي المتوفر بالموقع"
                    : "4. Site Power & Voltage Standard"}
                </h3>
                <div className="grid sm:grid-cols-3 gap-4">
                  {[
                    {
                      id: "380V 3-Phase" as const,
                      title: "380V 3-Phase",
                      descEn: "Standard for factories, heavy motors & compressors",
                      descAr: "قياسي للمصانع والمحركات الثقيلة وضواغط الهواء",
                    },
                    {
                      id: "220V 1-Phase" as const,
                      title: "220V 1-Phase",
                      descEn: "Best for clinics, offices, small shops & light lines",
                      descAr: "مناسب للعيادات والمكاتب والورش الصغيرة",
                    },
                    {
                      id: "Hybrid" as const,
                      title: "Hybrid (Solar + Grid + Gen)",
                      descEn: "Integrated renewable energy with generator backup",
                      descAr: "دمج الطاقة الشمسية مع الشبكة والمولد الاحتياطي",
                    },
                  ].map((v) => {
                    const active = voltageStandard === v.id;
                    return (
                      <button
                        key={v.id}
                        onClick={() => setVoltageStandard(v.id)}
                        className={`rounded-2xl p-5 border text-start transition-all space-y-2 ${
                          active
                            ? "bg-primary/15 border-primary shadow-glow"
                            : "bg-surface/60 border-border hover:border-primary/40"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Zap className={`size-5 ${active ? "text-primary" : "text-muted-foreground"}`} />
                          {active && <CheckCircle2 className="size-4 text-primary" />}
                        </div>
                        <p className="text-sm font-black text-foreground">{v.title}</p>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {lang === "ar" ? v.descAr : v.descEn}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-foreground">
                    {lang === "ar"
                      ? "5. ملخص التقدير الهندسي والمالي"
                      : "5. Estimated Bill of Materials & Quote"}
                  </h3>
                  <span className="rounded-full bg-gold px-3 py-1 text-xs font-black text-slate-950 shadow-gold">
                    {Math.round(estimate.discountRate * 100)}%{" "}
                    {lang === "ar" ? "خصم باقة مخصصة" : "Bundle Discount"}
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-surface/60 p-4 border border-border/50 space-y-2 text-xs">
                    <span className="font-bold text-primary uppercase tracking-wider text-[11px] block">
                      {lang === "ar" ? "الأنظمة المختارة:" : "Selected Systems:"}
                    </span>
                    {estimate.chosen.length === 0 ? (
                      <p className="text-muted-foreground">
                        {lang === "ar" ? "لم يتم اختيار أي معدات بعد." : "No equipment selected yet."}
                      </p>
                    ) : (
                      estimate.chosen.map((item) => (
                        <div key={item.id} className="flex items-center justify-between py-1 border-b border-border/30 last:border-0">
                          <span className="text-foreground font-medium">
                            {lang === "ar" ? item.labelAr : item.labelEn}
                          </span>
                          <span className="font-mono text-muted-foreground">
                            ~{item.unitEGP.toLocaleString()} EGP
                          </span>
                        </div>
                      ))
                    )}
                    <div className="pt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>{lang === "ar" ? "القدرة المقترحة:" : "Estimated Capacity:"}</span>
                      <span className="font-bold text-foreground">
                        ~{estimate.estKva} kVA ({voltageStandard})
                      </span>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-surface/80 p-5 border border-primary/40 space-y-3 text-xs">
                    <div className="flex justify-between text-muted-foreground">
                      <span>{lang === "ar" ? "قيمة المعدات قبل الخصم:" : "Equipment List Price:"}</span>
                      <span className="line-through">
                        {estimate.scaledEquipment.toLocaleString()} EGP
                      </span>
                    </div>
                    <div className="flex justify-between text-gold font-bold">
                      <span>{lang === "ar" ? "خصم الباقة المخصصة:" : "Bundle Savings:"}</span>
                      <span>-{estimate.discountAmount.toLocaleString()} EGP</span>
                    </div>
                    <div className="flex justify-between text-foreground font-semibold">
                      <span>{lang === "ar" ? "المعدات بعد الخصم:" : "Discounted Equipment:"}</span>
                      <span>{estimate.finalEquipment.toLocaleString()} EGP</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>{lang === "ar" ? "تقدير التركيب والتشغيل:" : "Est. Commissioning:"}</span>
                      <span>+{estimate.commissioning.toLocaleString()} EGP</span>
                    </div>
                    <div className="pt-3 border-t border-border/60 flex items-baseline justify-between">
                      <span className="text-sm font-black text-foreground">
                        {lang === "ar" ? "الإجمالي التقديري:" : "Est. Turnkey Total:"}
                      </span>
                      <span className="text-xl font-black text-primary">
                        {estimate.total.toLocaleString()} {lang === "ar" ? "ج.م" : "EGP"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                      <Button
                        onClick={handleAddCustomToCart}
                        disabled={selectedSystems.length === 0}
                        variant="hero"
                        size="sm"
                        className="rounded-xl text-xs font-bold shadow-glow"
                      >
                        <ShoppingCart className="size-3.5 me-1.5" />
                        <span>{lang === "ar" ? "أضف الباقة للسلة" : "Add to Cart"}</span>
                      </Button>
                      <Button
                        onClick={handleSendToRFQ}
                        variant="gold"
                        size="sm"
                        className="rounded-xl text-xs font-bold shadow-gold"
                      >
                        <FileText className="size-3.5 me-1.5" />
                        <span>{lang === "ar" ? "طلب عرض رسمي" : "Official RFQ"}</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Navigation Controls */}
          <div className="mt-8 pt-4 border-t border-border/40 flex items-center justify-between">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="rounded-xl text-xs font-bold"
            >
              <ChevronLeft className="size-4 me-1 rtl:rotate-180" />
              <span>{lang === "ar" ? "السابق" : "Previous"}</span>
            </Button>

            <span className="text-xs text-muted-foreground font-semibold">
              {lang === "ar" ? `خطوة ${step} من 5` : `Step ${step} of 5`}
            </span>

            <Button
              type="button"
              variant="hero"
              size="sm"
              disabled={step === 5}
              onClick={() => setStep((s) => Math.min(5, s + 1))}
              className="rounded-xl text-xs font-bold shadow-glow"
            >
              <span>{lang === "ar" ? "التالي" : "Next Step"}</span>
              <ChevronRight className="size-4 ms-1 rtl:rotate-180" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
