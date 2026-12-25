import {
  Shield,
  Factory,
  Layers,
  CheckCircle2,
  XCircle,
  Sparkles,
  Wrench,
} from "lucide-react";
import { industrialTiers } from "@/data/industrialProductsData";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

export function IndustrialTierComparison() {
  const { lang, tl } = useI18n();

  return (
    <section className="py-16 border-b border-border/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-surface px-4 py-1.5 text-xs font-bold text-primary shadow-glow">
            <Layers className="size-3.5" />
            <span>
              {lang === "ar" ? "دليل اختيار الفئة الصناعية" : "Equipment Grade Comparison"}
            </span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            {lang === "ar"
              ? "الفئة القياسية مقابل الصناعية الشاقة مقابل الخط المتكامل"
              : "Standard vs Heavy-Duty vs Turnkey Line — Which Fits You?"}
          </h2>

          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {lang === "ar"
              ? "اختر درجة التحمل والتجهيز الهندسي المناسبة لساعات تشغيل مصنعك وميزانية المشروع."
              : "Match your duty cycle, operating environment, and integration requirements with the right YSMED supply tier."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {industrialTiers.map((tier) => {
            const isHeavy = tier.id === "heavy";
            const Icon =
              tier.id === "standard" ? Shield : tier.id === "heavy" ? Factory : Layers;

            return (
              <div
                key={tier.id}
                className={`glass relative flex flex-col justify-between rounded-3xl p-6 border transition-all duration-300 text-start ${
                  isHeavy
                    ? "border-primary bg-surface/60 shadow-glow ring-1 ring-primary/40 -translate-y-1"
                    : "border-border/80 bg-surface/30 hover:border-primary/50"
                }`}
              >
                {isHeavy && (
                  <span className="absolute -top-3 start-6 rounded-full bg-primary px-3.5 py-0.5 text-[10px] font-black text-background uppercase tracking-wider shadow-glow">
                    {lang === "ar" ? "الأكثر اختياراً للمصانع" : "Most Recommended Grade"}
                  </span>
                )}

                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/15 text-primary border border-primary/20">
                      <Icon className="size-5" />
                    </div>
                    <div>
                      <h3 className="font-black text-base text-foreground">{tl(tier.name)}</h3>
                      <span className="text-[11px] font-bold text-primary">{tl(tier.badge)}</span>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed mb-4">
                    {tl(tier.tagline)}
                  </p>

                  <div className="rounded-2xl bg-surface/60 p-3.5 border border-border/40 space-y-2 text-xs mb-5">
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">
                        {lang === "ar" ? "دورة التشغيل:" : "Duty Cycle:"}
                      </span>
                      <span className="font-bold text-foreground">{tl(tier.dutyCycle)}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">
                        {lang === "ar" ? "مدة التوريد:" : "Lead Time:"}
                      </span>
                      <span className="font-bold text-primary">{tl(tier.leadTime)}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">
                        {lang === "ar" ? "الضمان:" : "Warranty:"}
                      </span>
                      <span className="font-medium text-foreground">{tl(tier.warranty)}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">
                        {lang === "ar" ? "الدعم الفني:" : "Support:"}
                      </span>
                      <span className="font-medium text-foreground text-end">
                        {tl(tier.supportLevel)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 mb-4">
                    <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block mb-1">
                      {lang === "ar" ? "المزايا:" : "Advantages:"}
                    </span>
                    {tier.pros.map((p, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-foreground/90">
                        <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{tl(p)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5 mb-5">
                    <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block mb-1">
                      {lang === "ar" ? "ملاحظات:" : "Considerations:"}
                    </span>
                    {tier.cons.map((c, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                        <XCircle className="size-3.5 text-amber-400/80 shrink-0 mt-0.5" />
                        <span>{tl(c)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-border/40">
                  <span className="text-[10px] text-muted-foreground block mb-1">
                    {lang === "ar" ? "الاستخدام الأنسب:" : "Best For:"}
                  </span>
                  <p className="text-xs font-bold text-primary">{tl(tier.idealFor)}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-10 glass rounded-3xl p-6 border border-border/80 flex flex-col sm:flex-row items-center justify-between gap-4 max-w-4xl mx-auto">
          <div className="flex items-center gap-3.5 text-start">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-gold/15 text-gold border border-gold/30 shrink-0">
              <Sparkles className="size-6" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-foreground">
                {lang === "ar"
                  ? "هل تحتاج مساعدة في تحديد السعة أو المواصفة؟"
                  : "Need Help Sizing Your Industrial Equipment?"}
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                {lang === "ar"
                  ? "أرسل لنا جدول الأحمال أو اسم الماكينة وسيرشح لك مهندسونا الحل الأمثل مجاناً."
                  : "Share your load schedule or machine specs and our engineers will prepare the right BOM."}
              </p>
            </div>
          </div>

          <Button
            asChild
            variant="hero"
            size="sm"
            className="rounded-xl px-5 text-xs font-bold shadow-glow shrink-0 w-full sm:w-auto"
          >
            <a href="#rfq" className="flex items-center gap-1.5">
              <Wrench className="size-3.5" />
              <span>
                {lang === "ar" ? "استشر مهندسينا" : "Consult Our Engineers"}
              </span>
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
}
