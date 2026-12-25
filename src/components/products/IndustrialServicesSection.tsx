import {
  Factory,
  Sun,
  Sprout,
  HeartPulse,
  Wrench,
  PackageCheck,
  CheckCircle2,
  ClipboardList,
  Compass,
  FileCheck,
  ShieldCheck,
  Truck,
  Settings,
  Users,
  Headphones,
} from "lucide-react";
import { industrialServices } from "@/data/industrialProductsData";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

const iconMap: Record<string, React.ElementType> = {
  Factory,
  Sun,
  Sprout,
  HeartPulse,
  Wrench,
  PackageCheck,
};

export function IndustrialServicesSection() {
  const { lang, tl } = useI18n();

  const lifecycleSteps = [
    { num: 1, titleEn: "Load Assessment", titleAr: "دراسة الأحمال", descEn: "Review power specs, motors & site goals", descAr: "فحص الأحمال والمحركات ومتطلبات المصنع", icon: ClipboardList },
    { num: 2, titleEn: "Site Survey", titleAr: "المعاينة الميدانية", descEn: "Inspect 3-phase supply, space & cabling", descAr: "معاينة التغذية والمساحات ومسارات الكابلات", icon: Compass },
    { num: 3, titleEn: "Technical Proposal", titleAr: "العرض الفني والمالي", descEn: "Stamped quotation, BOM & delivery plan", descAr: "عرض سعر رسمي ومخططات وموعد توريد", icon: FileCheck },
    { num: 4, titleEn: "Certified Supply", titleAr: "التوريد المعتمد", descEn: "Genuine machines backed by factory QA", descAr: "معدات أصلية مختبرة ومطابقة للمواصفات", icon: ShieldCheck },
    { num: 5, titleEn: "Nationwide Delivery", titleAr: "الشحن والتسليم", descEn: "Safe transport to any industrial zone", descAr: "شحن آمن لكافة المناطق الصناعية بمصر", icon: Truck },
    { num: 6, titleEn: "Commissioning", titleAr: "التركيب والتشغيل", descEn: "Electrical hookup, calibration & FAT/SAT", descAr: "توصيل كهربائي ومعايرة واختبار تحت الحمل", icon: Settings },
    { num: 7, titleEn: "Operator Training", titleAr: "تدريب الفريق", descEn: "Safety rules, SOPs & troubleshooting", descAr: "تدريب المشغلين على التشغيل والصيانة الآمنة", icon: Users },
    { num: 8, titleEn: "Warranty & Parts", titleAr: "الضمان وقطع الغيار", descEn: "Local spare parts & preventive SLA", descAr: "قطع غيار محلية وعقود صيانة دورية", icon: Headphones },
  ];

  return (
    <section id="industrial-services" className="py-16 scroll-mt-20 border-b border-border/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-surface px-4 py-1.5 text-xs font-bold text-primary shadow-glow">
            <Wrench className="size-3.5 text-gold" />
            <span>
              {lang === "ar"
                ? "التوريد والهندسة والتشغيل الميداني"
                : "Industrial Supply & Engineering Integration"}
            </span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            {lang === "ar"
              ? "لا نورّد ماكينات فقط — نضمن استمرارية تشغيل منشأتك"
              : "More Than Equipment Supply. Complete Industrial Readiness."}
          </h2>

          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {lang === "ar"
              ? "فريق YSMED (إحدى شركات مجدي جروب) يجمع بين توريد المعدات الصناعية المعتمدة والخبرة الهندسية في التركيب والبرمجة والصيانة لمختلف القطاعات."
              : "YSMED, a Magdy Group company, combines certified machinery supply with hands-on electrical, automation, and commissioning expertise across Egypt's vital sectors."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
          {industrialServices.map((srv) => {
            const Icon = iconMap[srv.icon] || Factory;
            return (
              <div
                key={srv.id}
                className="glass rounded-3xl p-6 border border-border/80 bg-surface/30 hover:border-primary/50 hover:shadow-glow transition-all duration-300 text-start flex flex-col justify-between"
              >
                <div>
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/15 text-primary border border-primary/20 mb-4 shadow-glow">
                    <Icon className="size-6" />
                  </div>
                  <h3 className="text-base font-black text-foreground mb-1.5">
                    {tl(srv.title)}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed mb-4">
                    {tl(srv.description)}
                  </p>
                  <div className="space-y-1.5">
                    {srv.highlights.map((h, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-foreground/90 font-medium">
                        <CheckCircle2 className="size-3.5 text-primary shrink-0" />
                        <span>{tl(h)}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-6 pt-3 border-t border-border/40">
                  <a
                    href="#rfq"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
                  >
                    <span>
                      {lang === "ar"
                        ? "اطلب عرض سعر لهذا القطاع"
                        : "Request quotation for this sector"}
                    </span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        <div className="glass rounded-3xl p-6 sm:p-10 border border-border/80 backdrop-blur-xl">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <h3 className="text-lg sm:text-xl font-black text-foreground">
              {lang === "ar"
                ? "منهجية التوريد والتشغيل في YSMED (8 خطوات)"
                : "Our 8-Step Supply & Commissioning Methodology"}
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              {lang === "ar"
                ? "من دراسة الأحمال وتقديم عرض السعر الرسمي حتى التسليم والتدريب والضمان."
                : "From technical sizing and official RFQ to safe delivery, testing, and spare-parts support."}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-start">
            {lifecycleSteps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="rounded-2xl bg-surface/50 p-4 border border-border/40 hover:border-primary/40 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-primary/20 text-primary font-black text-xs">
                      {step.num}
                    </div>
                    <Icon className="size-4 text-muted-foreground" />
                  </div>
                  <h4 className="text-xs font-bold text-foreground">
                    {lang === "ar" ? step.titleAr : step.titleEn}
                  </h4>
                  <p className="text-[11px] text-muted-foreground mt-1 leading-snug">
                    {lang === "ar" ? step.descAr : step.descEn}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-8 text-center">
            <Button
              asChild
              variant="hero"
              size="lg"
              className="rounded-full px-8 font-bold shadow-glow text-sm"
            >
              <a href="#rfq">
                <span>
                  {lang === "ar"
                    ? "ابدأ طلب التوريد — اطلب عرض سعر رسمي"
                    : "Start Your Order — Request Official RFQ"}
                </span>
              </a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
