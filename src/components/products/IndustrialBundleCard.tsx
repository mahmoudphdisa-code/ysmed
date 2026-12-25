import {
  Wrench,
  ShoppingCart,
  CheckCircle2,
  Sliders,
  Eye,
  Factory,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import type { IndustrialBundle } from "@/data/industrialProductsData";
import { useIndustrialCart } from "@/hooks/useIndustrialCart";

interface IndustrialBundleCardProps {
  bundle: IndustrialBundle;
  onCustomize: (bundle: IndustrialBundle) => void;
  onViewDetails: (bundle: IndustrialBundle) => void;
  onRequestQuote: (bundle: IndustrialBundle) => void;
}

export function IndustrialBundleCard({
  bundle,
  onCustomize,
  onViewDetails,
  onRequestQuote,
}: IndustrialBundleCardProps) {
  const { lang, tl } = useI18n();
  const { addToCart } = useIndustrialCart();

  const handleAddBundleToCart = () => {
    addToCart(
      {
        id: `bnd-${bundle.id}`,
        productId: bundle.id,
        titleEn: `${bundle.name.en} Bundle`,
        titleAr: bundle.name.ar,
        variantLabelEn: `${bundle.facilityType.en} • ${bundle.voltageStandard}`,
        variantLabelAr: `${bundle.facilityType.ar} • ${bundle.voltageStandard}`,
        priceEGP: bundle.equipmentPriceEGP,
        originalPriceEGP: bundle.discountPercentage
          ? Math.round(bundle.equipmentPriceEGP / (1 - bundle.discountPercentage / 100))
          : undefined,
        image: bundle.image,
      },
      lang
    );
  };

  return (
    <div
      className={`glass group relative flex flex-col justify-between rounded-3xl border transition-all duration-300 hover:-translate-y-1 p-5 sm:p-6 ${
        bundle.isRecommended
          ? "border-primary/80 bg-surface/50 shadow-glow ring-1 ring-primary/40"
          : "border-border/80 bg-surface/30 hover:border-primary/50 hover:shadow-lg"
      }`}
    >
      {bundle.isRecommended && (
        <span className="absolute -top-3 start-6 rounded-full bg-primary px-3.5 py-0.5 text-[11px] font-black text-background uppercase tracking-wider shadow-glow">
          {lang === "ar" ? "الأكثر طلباً للمصانع" : "Most Popular Choice"}
        </span>
      )}

      <div>
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-surface/80 border border-border/50 mb-4">
          <img
            src={bundle.image}
            alt={tl(bundle.name)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />

          <span className="absolute top-2.5 start-2.5 flex items-center gap-1.5 rounded-full bg-card/90 backdrop-blur-md px-3 py-1 text-[11px] font-bold text-foreground border border-border/60">
            <Factory className="size-3 text-primary" />
            <span>{tl(bundle.facilityType)}</span>
          </span>

          <span className="absolute bottom-2.5 start-2.5 rounded-full bg-card/90 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-bold text-primary border border-primary/30">
            {bundle.voltageStandard}
          </span>

          {bundle.discountPercentage && (
            <span className="absolute top-2.5 end-2.5 rounded-full bg-gold px-2.5 py-0.5 text-[11px] font-black text-slate-950 shadow-gold">
              {bundle.discountPercentage}% {lang === "ar" ? "وفر" : "SAVE"}
            </span>
          )}
        </div>

        <div className="text-start">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-black text-foreground">{tl(bundle.name)}</h3>
            <span className="text-[11px] font-semibold text-muted-foreground shrink-0">
              {bundle.zonesCount} {lang === "ar" ? "مراحل" : "Units"}
            </span>
          </div>
          <p className="mt-1 text-xs text-primary font-medium">{tl(bundle.tagline)}</p>
          <p className="mt-2 text-xs text-muted-foreground leading-relaxed line-clamp-2">
            {tl(bundle.description)}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-border/40 text-start">
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block mb-2">
            {lang === "ar" ? "محتويات الباقة:" : "Bundle Hardware Included:"}
          </span>
          <div className="space-y-1.5">
            {bundle.includedItems.slice(0, 4).map((item, i) => (
              <div key={i} className="flex items-center justify-between text-xs text-foreground/90">
                <span className="flex items-center gap-2 truncate">
                  <CheckCircle2 className="size-3.5 text-primary shrink-0" />
                  <span className="truncate">{tl(item.name)}</span>
                </span>
                <span className="ms-2 font-mono font-bold text-xs text-primary shrink-0">
                  ×{item.quantity}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-border/40 text-start space-y-3">
        <div className="flex items-baseline justify-between">
          <div>
            <span className="text-xs text-muted-foreground block">
              {lang === "ar" ? "سعر المعدات:" : "Equipment Price:"}
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-black text-foreground">
                {bundle.equipmentPriceEGP.toLocaleString()}
              </span>
              <span className="text-xs font-bold text-primary">
                {lang === "ar" ? "ج.م" : "EGP"}
              </span>
            </div>
          </div>

          <div className="text-end">
            <span className="text-xs text-muted-foreground block">
              {lang === "ar" ? "التركيب والتشغيل:" : "Commissioning:"}
            </span>
            <span className="text-xs font-semibold text-foreground">
              +{bundle.commissioningPriceEGP.toLocaleString()} {lang === "ar" ? "ج.م" : "EGP"}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button
            onClick={() => onCustomize(bundle)}
            variant="outline"
            size="sm"
            className="rounded-xl text-xs font-bold bg-surface border-border hover:border-primary flex items-center justify-center gap-1.5"
          >
            <Sliders className="size-3.5 text-primary" />
            <span>{lang === "ar" ? "تخصيص الباقة" : "Customize"}</span>
          </Button>

          <Button
            onClick={handleAddBundleToCart}
            variant="hero"
            size="sm"
            className="rounded-xl text-xs font-bold shadow-glow flex items-center justify-center gap-1.5"
          >
            <ShoppingCart className="size-3.5" />
            <span>{lang === "ar" ? "أضف للسلة" : "Add to Cart"}</span>
          </Button>

          <Button
            onClick={() => onViewDetails(bundle)}
            variant="ghost"
            size="sm"
            className="rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            <Eye className="size-3.5 me-1" />
            <span>{lang === "ar" ? "التفاصيل" : "View Bundle"}</span>
          </Button>

          <Button
            onClick={() => onRequestQuote(bundle)}
            variant="gold"
            size="sm"
            className="rounded-xl text-xs font-bold shadow-gold flex items-center justify-center gap-1"
          >
            <Wrench className="size-3.5" />
            <span>{lang === "ar" ? "عرض سعر" : "Get RFQ"}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
