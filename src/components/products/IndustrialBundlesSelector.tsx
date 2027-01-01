import { useState } from "react";
import {
  Package,
  Sparkles,
  Sliders,
  CheckCircle2,
  ShoppingCart,
  Wrench,
  Factory,
  ShieldCheck,
} from "lucide-react";
import type { IndustrialBundle } from "@/data/industrialProductsData";
import { useIndustrialBundles } from "@/hooks/useIndustrialBundles";
import { IndustrialBundleCard } from "./IndustrialBundleCard";
import { useI18n } from "@/lib/i18n";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useIndustrialCart } from "@/hooks/useIndustrialCart";

interface IndustrialBundlesSelectorProps {
  onCustomizeBundle: (bundle: IndustrialBundle) => void;
  onRequestQuoteBundle: (bundle: IndustrialBundle) => void;
}

export function IndustrialBundlesSelector({
  onCustomizeBundle,
  onRequestQuoteBundle,
}: IndustrialBundlesSelectorProps) {
  const { lang, tl } = useI18n();
  const { addToCart } = useIndustrialCart();
  const { bundles: industrialBundles } = useIndustrialBundles();

  const [activeSegment, setActiveSegment] = useState<"all" | "workshop" | "factory" | "energy">(
    "all"
  );
  const [selectedBundle, setSelectedBundle] = useState<IndustrialBundle | null>(null);

  const filtered = industrialBundles.filter(
    (b) => activeSegment === "all" || b.segment === activeSegment
  );

  if (industrialBundles.length === 0) return null;

  return (
    <section id="bundles" className="py-16 scroll-mt-20 border-b border-border/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-1.5 text-xs font-bold text-gold shadow-gold">
            <Package className="size-3.5" />
            <span>
              {lang === "ar"
                ? "باقات التجهيز الصناعي الجاهزة"
                : "Turnkey Industrial Bundles"}
            </span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            {lang === "ar"
              ? "اختر الباقة الصناعية الجاهزة لمنشأتك أو مصنعك"
              : "Choose a Pre-Engineered Bundle for Your Facility"}
          </h2>

          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {lang === "ar"
              ? "باقات متكاملة ومتوافقة هندسياً لتجهيز الورش والمصانع والمعامل والمزارع بخصومات حصرية على المعدات والتركيب."
              : "Engineered equipment kits sized for workshops, factories, packaging lines, clinics, and agricultural stations — priced with built-in bundle savings."}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-4">
            {[
              { id: "all", label: lang === "ar" ? `الكل (${industrialBundles.length})` : `All Bundles (${industrialBundles.length})` },
              { id: "workshop", label: lang === "ar" ? "الورش والعيادات" : "Workshops & Clinics" },
              { id: "factory", label: lang === "ar" ? "المصانع وخطوط الإنتاج" : "Factories & Lines" },
              { id: "energy", label: lang === "ar" ? "الطاقة الشمسية والزراعة" : "Solar & Farms" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setActiveSegment(f.id as any)}
                className={`rounded-full px-4 py-2 text-xs font-bold border transition-all ${
                  activeSegment === f.id
                    ? "bg-primary text-background border-primary shadow-glow scale-105"
                    : "bg-surface border-border text-muted-foreground hover:text-foreground hover:border-primary/50"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="glass rounded-3xl p-10 text-center border border-border/80 max-w-lg mx-auto space-y-3">
            <Package className="size-10 mx-auto text-muted-foreground/50" />
            <h3 className="text-base font-bold text-foreground">
              {lang === "ar"
                ? "لا توجد باقات متاحة لهذا القطاع حالياً"
                : "No bundles available for this segment"}
            </h3>
            <p className="text-xs text-muted-foreground">
              {lang === "ar"
                ? "جرّب عرض جميع الباقات الصناعية أو اطلب عرض سعر مخصص لمنشأتك."
                : "Try viewing all industrial bundles or request a tailored quote for your facility."}
            </p>
            <Button
              type="button"
              variant="hero"
              size="sm"
              onClick={() => setActiveSegment("all")}
              className="rounded-xl mt-2"
            >
              {lang === "ar" ? "عرض جميع الباقات" : "Show All Bundles"}
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((bundle) => (
              <IndustrialBundleCard
                key={bundle.id}
                bundle={bundle}
                onCustomize={onCustomizeBundle}
                onViewDetails={(b) => setSelectedBundle(b)}
                onRequestQuote={onRequestQuoteBundle}
              />
            ))}
          </div>
        )}
      </div>

      {/* Bundle Details Modal */}
      <Dialog
        open={!!selectedBundle}
        onOpenChange={(open) => !open && setSelectedBundle(null)}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto glass glow-border rounded-3xl border-border/80 p-6 sm:p-8 text-start">
          {selectedBundle && (
            <div className="space-y-6">
              <DialogHeader>
                <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase">
                  <Factory className="size-4" />
                  <span>{tl(selectedBundle.facilityType)}</span>
                </div>
                <DialogTitle className="text-xl sm:text-2xl font-black text-foreground mt-1">
                  {tl(selectedBundle.name)}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  {tl(selectedBundle.description)}
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-wrap items-baseline justify-between rounded-2xl bg-surface/80 p-4 border border-border/60 gap-4">
                <div>
                  <span className="text-xs text-muted-foreground block">
                    {lang === "ar" ? "سعر باقة المعدات بعد الخصم:" : "Discounted Equipment Price:"}
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-black text-foreground">
                      {selectedBundle.equipmentPriceEGP.toLocaleString()}
                    </span>
                    <span className="text-sm font-bold text-primary">
                      {lang === "ar" ? "ج.م" : "EGP"}
                    </span>
                    {selectedBundle.discountPercentage && (
                      <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-black text-slate-950 ms-2">
                        {selectedBundle.discountPercentage}% {lang === "ar" ? "خصم" : "OFF"}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-end">
                  <span className="text-xs text-muted-foreground block">
                    {lang === "ar" ? "التشغيل والتركيب الميداني:" : "On-Site Commissioning:"}
                  </span>
                  <span className="text-sm font-bold text-foreground">
                    +{selectedBundle.commissioningPriceEGP.toLocaleString()}{" "}
                    {lang === "ar" ? "ج.م" : "EGP"}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
                  {lang === "ar" ? "قائمة المعدات المشمولة:" : "Included Equipment Breakdown:"}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {selectedBundle.includedItems.map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-xl bg-surface/50 p-3 border border-border/40"
                    >
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                        <span className="font-medium text-foreground">{tl(item.name)}</span>
                      </span>
                      <span className="font-mono font-bold text-xs text-primary bg-surface px-2 py-0.5 rounded-md border border-border">
                        ×{item.quantity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-border/40">
                <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
                  {lang === "ar" ? "أبرز المزايا التشغيلية:" : "Operational Advantages:"}
                </h4>
                <div className="space-y-1.5">
                  {selectedBundle.mainFeatures.map((feat, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <Sparkles className="size-3.5 text-gold shrink-0 mt-0.5" />
                      <span>{tl(feat)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl bg-primary/10 border border-primary/20 p-3.5 text-xs">
                <ShieldCheck className="size-5 text-primary shrink-0" />
                <span className="text-foreground">
                  {lang === "ar"
                    ? "تشمل جميع الباقات ضماناً رسمياً ومخططات توصيل وقطع غيار أصلية من YSMED."
                    : "All bundles include official YSMED warranty, wiring diagrams, and spare-parts backing."}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-border/40">
                <Button
                  onClick={() => {
                    const b = selectedBundle;
                    setSelectedBundle(null);
                    onCustomizeBundle(b);
                  }}
                  variant="outline"
                  size="sm"
                  className="rounded-xl w-full sm:w-auto text-xs font-bold"
                >
                  <Sliders className="size-3.5 me-1.5 text-primary" />
                  <span>{lang === "ar" ? "تعديل وتخصيص الباقة" : "Customize Bundle"}</span>
                </Button>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Button
                    onClick={() => {
                      addToCart(
                        {
                          id: `bnd-${selectedBundle.id}`,
                          productId: selectedBundle.id,
                          titleEn: `${selectedBundle.name.en} Bundle`,
                          titleAr: selectedBundle.name.ar,
                          priceEGP: selectedBundle.equipmentPriceEGP,
                          image: selectedBundle.image,
                        },
                        lang
                      );
                      setSelectedBundle(null);
                    }}
                    variant="hero"
                    size="sm"
                    className="rounded-xl flex-1 sm:flex-initial text-xs font-bold shadow-glow"
                  >
                    <ShoppingCart className="size-3.5 me-1.5" />
                    <span>{lang === "ar" ? "أضف للسلة" : "Add to Cart"}</span>
                  </Button>

                  <Button
                    onClick={() => {
                      const b = selectedBundle;
                      setSelectedBundle(null);
                      onRequestQuoteBundle(b);
                    }}
                    variant="gold"
                    size="sm"
                    className="rounded-xl flex-1 sm:flex-initial text-xs font-bold shadow-gold"
                  >
                    <Wrench className="size-3.5 me-1.5" />
                    <span>{lang === "ar" ? "طلب عرض سعر" : "Request RFQ"}</span>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
