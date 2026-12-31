import { useState, useMemo } from "react";
import {
  Heart,
  ShoppingCart,
  Eye,
  Zap,
  Star,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import type { IndustrialProduct, IndustrialGrade } from "@/data/industrialProductsData";
import { useIndustrialCart } from "@/hooks/useIndustrialCart";
import { useIndustrialWishlist } from "@/hooks/useIndustrialWishlist";
import { toast } from "sonner";
import { FormattedDescription } from "@/components/ui/FormattedDescription";

interface ProductCardProps {
  product: IndustrialProduct;
  onQuickView: (product: IndustrialProduct) => void;
}

export function ProductCard({ product, onQuickView }: ProductCardProps) {
  const { lang, tl } = useI18n();
  const { addToCart } = useIndustrialCart();
  const { isWishlisted, toggleWishlist } = useIndustrialWishlist();

  const [selectedCapacity, setSelectedCapacity] = useState<string>(
    product.availableCapacities?.[0] || product.specs.powerRating
  );
  const [selectedGrade, setSelectedGrade] = useState<IndustrialGrade>(
    product.availableGrades?.[0] || product.grade
  );

  const activeInfo = useMemo(() => {
    if (product.variants && product.variants.length > 0) {
      const match =
        product.variants.find(
          (v) => v.capacity === selectedCapacity && v.grade === selectedGrade
        ) ||
        product.variants.find((v) => v.capacity === selectedCapacity) ||
        product.variants[0];

      if (match) {
        const discountPct = match.originalPriceEGP
          ? Math.round(((match.originalPriceEGP - match.priceEGP) / match.originalPriceEGP) * 100)
          : null;
        return {
          sku: match.sku,
          voltage: match.voltage,
          priceEGP: match.priceEGP,
          originalPriceEGP: match.originalPriceEGP,
          discountPct,
        };
      }
    }

    const discountPct = product.originalPriceEGP
      ? Math.round(((product.originalPriceEGP - product.basePriceEGP) / product.originalPriceEGP) * 100)
      : null;

    return {
      sku: product.sku,
      voltage: product.voltage,
      priceEGP: product.basePriceEGP,
      originalPriceEGP: product.originalPriceEGP,
      discountPct,
    };
  }, [product, selectedCapacity, selectedGrade]);

  const isFav = isWishlisted(product.id);
  const isOutOfStock =
    !product.inStock || (product.stockQuantity !== undefined && product.stockQuantity <= 0);
  const isLowStock =
    !isOutOfStock &&
    product.stockQuantity !== undefined &&
    product.stockQuantity > 0 &&
    product.stockQuantity <= 4;

  const handleAddToCart = () => {
    if (isOutOfStock) {
      toast.error(
        lang === "ar"
          ? "عذراً، هذا المنتج غير متوفر حالياً بالمخزن"
          : "Sorry, this item is currently out of stock"
      );
      return;
    }

    const labelEn = [selectedCapacity, activeInfo.voltage, selectedGrade].filter(Boolean).join(" • ");
    const gradeAr =
      selectedGrade === "Industrial Pro"
        ? "صناعي محترف"
        : selectedGrade === "Heavy Duty"
        ? "خدمة شاقة"
        : "قياسي";
    const labelAr = [selectedCapacity, activeInfo.voltage, gradeAr].filter(Boolean).join(" • ");

    addToCart(
      {
        id: `${product.id}-${selectedCapacity}-${selectedGrade}`,
        productId: product.id,
        sku: activeInfo.sku,
        titleEn: product.title.en,
        titleAr: product.title.ar,
        variantLabelEn: labelEn,
        variantLabelAr: labelAr,
        capacity: selectedCapacity,
        voltage: activeInfo.voltage,
        grade: selectedGrade,
        priceEGP: activeInfo.priceEGP,
        originalPriceEGP: activeInfo.originalPriceEGP,
        image: product.images[0] || "",
      },
      lang
    );
  };

  return (
    <div
      className={`glass group relative flex flex-col justify-between rounded-3xl border transition-all duration-300 hover:shadow-glow hover:-translate-y-1 p-4 text-start ${
        isOutOfStock
          ? "border-border/50 opacity-80"
          : "border-border/80 bg-surface/40 hover:border-primary/50"
      }`}
    >
      {/* ─── Image & Badges ──────────────────────────────────────────────── */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-surface/80 border border-border/50">
        <img
          src={product.images[0]}
          alt={tl(product.title)}
          className={`h-full w-full object-cover transition-transform duration-500 ${
            isOutOfStock ? "grayscale-[60%]" : "group-hover:scale-105"
          }`}
          loading="lazy"
        />

        {isOutOfStock && (
          <div className="absolute inset-0 bg-background/80 backdrop-blur-[2px] flex items-center justify-center">
            <span className="rounded-xl bg-destructive/90 text-white text-xs font-bold px-3 py-1 shadow-lg">
              {lang === "ar" ? "نفدت الكمية" : "Out of Stock"}
            </span>
          </div>
        )}

        {!isOutOfStock && isLowStock && (
          <span className="absolute top-2.5 start-2.5 rounded-full bg-amber-500 text-slate-950 px-2.5 py-0.5 text-[10px] font-extrabold shadow-sm flex items-center gap-1.5 animate-pulse">
            <span className="size-1.5 rounded-full bg-slate-950" />
            {lang === "ar"
              ? `متبقي ${product.stockQuantity} فقط`
              : `Only ${product.stockQuantity} left`}
          </span>
        )}

        {!isLowStock && !isOutOfStock && activeInfo.discountPct && activeInfo.discountPct > 0 && (
          <span className="absolute top-2.5 start-2.5 rounded-full bg-gold px-2.5 py-0.5 text-[11px] font-extrabold text-slate-950 shadow-gold">
            {activeInfo.discountPct}% {lang === "ar" ? "خصم" : "OFF"}
          </span>
        )}

        {/* Voltage Badge */}
        <span className="absolute bottom-2.5 start-2.5 flex items-center gap-1 rounded-full bg-card/90 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-bold text-primary border border-primary/30">
          <Zap className="size-3" />
          <span>{activeInfo.voltage}</span>
        </span>

        {/* Cert Pill */}
        <span className="absolute bottom-2.5 end-2.5 hidden sm:flex items-center gap-1 rounded-full bg-card/90 backdrop-blur-md px-2 py-0.5 text-[9px] font-bold text-emerald-400 border border-emerald-500/30">
          <ShieldCheck className="size-2.5" />
          <span>{product.specs.protectionRating.split(" ")[0]}</span>
        </span>

        {/* Wishlist Heart */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id, product.title, lang);
          }}
          aria-label={isFav ? "Remove from wishlist" : "Add to wishlist"}
          className={`absolute top-2.5 end-2.5 flex size-8 items-center justify-center rounded-full backdrop-blur-md transition-all active:scale-90 ${
            isFav
              ? "bg-rose-500/20 text-rose-400 border border-rose-500/50"
              : "bg-card/85 text-muted-foreground hover:text-foreground border border-border/60 hover:bg-card"
          }`}
        >
          <Heart className={`size-4 ${isFav ? "fill-rose-500 text-rose-500" : ""}`} />
        </button>

        {/* Quick View Hover */}
        <button
          onClick={() => onQuickView(product)}
          className="absolute inset-x-4 bottom-3 hidden group-hover:flex items-center justify-center gap-1.5 rounded-xl bg-card/95 backdrop-blur-md py-2 text-xs font-semibold text-foreground border border-border/60 shadow-lg hover:border-primary transition-all animate-rise"
        >
          <Eye className="size-3.5 text-primary" />
          <span>{lang === "ar" ? "المواصفات السريعة" : "Quick View"}</span>
        </button>
      </div>

      {/* ─── Content ─────────────────────────────────────────────────────── */}
      <div className="mt-4 flex flex-1 flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="font-medium text-primary/90 truncate me-2">
              {tl(product.categoryName)}
            </span>
            <div className="flex items-center gap-1 text-gold font-semibold shrink-0">
              <Star className="size-3 fill-gold text-gold" />
              <span>{product.rating}</span>
              <span className="text-muted-foreground/60 text-[10px]">
                ({product.reviewsCount})
              </span>
            </div>
          </div>

          <h3
            onClick={() => onQuickView(product)}
            className="mt-1.5 font-bold text-sm text-foreground line-clamp-1 cursor-pointer hover:text-primary transition-colors"
          >
            {tl(product.title)}
          </h3>

          <FormattedDescription
            content={tl(product.description)}
            compact
            className="mt-1 text-xs text-muted-foreground line-clamp-2"
          />

          <p className="mt-1.5 text-[10px] font-mono text-muted-foreground/80">
            SKU: {activeInfo.sku}
          </p>

          {/* Capacity Selector */}
          {product.availableCapacities && product.availableCapacities.length > 0 && (
            <div className="mt-3 pt-2.5 border-t border-border/40">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="text-muted-foreground">
                  {lang === "ar" ? "القدرة / المقاس:" : "Capacity:"}
                </span>
                <span className="font-bold text-foreground">{selectedCapacity}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {product.availableCapacities.slice(0, 4).map((cap) => (
                  <button
                    key={cap}
                    onClick={() => setSelectedCapacity(cap)}
                    className={`rounded-lg px-2 py-1 text-[10px] font-bold border transition-all flex-1 min-w-[54px] text-center truncate ${
                      selectedCapacity === cap
                        ? "bg-primary text-background border-primary"
                        : "bg-surface/80 border-border/60 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {cap}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Grade Pills */}
          {product.availableGrades && product.availableGrades.length > 1 && (
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted-foreground shrink-0">
                {lang === "ar" ? "الفئة:" : "Grade:"}
              </span>
              <div className="flex items-center gap-1 overflow-x-auto">
                {product.availableGrades.map((g) => (
                  <button
                    key={g}
                    onClick={() => setSelectedGrade(g)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold border transition-all whitespace-nowrap ${
                      selectedGrade === g
                        ? "border-gold bg-gold/15 text-gold"
                        : "border-border/60 bg-surface text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {lang === "ar"
                      ? g === "Industrial Pro"
                        ? "محترف"
                        : g === "Heavy Duty"
                        ? "شاق"
                        : "قياسي"
                      : g.replace("Industrial ", "")}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ─── Pricing & Buttons ─────────────────────────────────────────── */}
        <div className="mt-4 pt-3 border-t border-border/40">
          <div className="flex items-baseline justify-between mb-3">
            <div>
              <span className="text-base sm:text-lg font-black text-foreground">
                {activeInfo.priceEGP.toLocaleString()}
              </span>{" "}
              <span className="text-xs font-semibold text-primary">
                {lang === "ar" ? "ج.م" : "EGP"}
              </span>
            </div>

            {activeInfo.originalPriceEGP && (
              <span className="text-xs text-muted-foreground line-through">
                {activeInfo.originalPriceEGP.toLocaleString()} {lang === "ar" ? "ج.م" : "EGP"}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              onClick={() => onQuickView(product)}
              variant="outline"
              size="sm"
              className="rounded-xl text-xs font-semibold bg-surface/70 border-border hover:border-primary"
            >
              {lang === "ar" ? "التفاصيل" : "Details"}
            </Button>

            {isOutOfStock ? (
              <Button
                disabled
                variant="outline"
                size="sm"
                className="rounded-xl text-xs font-semibold opacity-60 cursor-not-allowed bg-surface/30 border-border/60 text-muted-foreground"
              >
                <span>{lang === "ar" ? "نفدت الكمية" : "Sold Out"}</span>
              </Button>
            ) : (
              <Button
                onClick={handleAddToCart}
                variant="hero"
                size="sm"
                className="rounded-xl text-xs font-bold shadow-glow flex items-center justify-center gap-1.5"
              >
                <ShoppingCart className="size-3.5" />
                <span>{lang === "ar" ? "أضف للسلة" : "Add to Cart"}</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
