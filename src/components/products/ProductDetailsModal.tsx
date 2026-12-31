import { useState, useEffect } from "react";
import {
  X,
  ShoppingCart,
  Heart,
  CheckCircle2,
  Zap,
  Star,
  ShieldCheck,
  FileText,
  AlertTriangle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import type { IndustrialProduct, IndustrialGrade } from "@/data/industrialProductsData";
import { useIndustrialCart } from "@/hooks/useIndustrialCart";
import { useIndustrialWishlist } from "@/hooks/useIndustrialWishlist";
import { FormattedDescription } from "@/components/ui/FormattedDescription";

interface ProductDetailsModalProps {
  product: IndustrialProduct | null;
  isOpen: boolean;
  onClose: () => void;
  onRequestQuote?: ((product: IndustrialProduct) => void) | undefined;
}

export function ProductDetailsModal({
  product,
  isOpen,
  onClose,
  onRequestQuote,
}: ProductDetailsModalProps) {
  const { lang, tl } = useI18n();
  const { addToCart } = useIndustrialCart();
  const { isWishlisted, toggleWishlist } = useIndustrialWishlist();

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedCapacity, setSelectedCapacity] = useState<string>("");
  const [selectedGrade, setSelectedGrade] = useState<IndustrialGrade>("Heavy Duty");
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) {
      setActiveImageIndex(0);
      setSelectedCapacity(product.availableCapacities?.[0] || product.specs.powerRating);
      setSelectedGrade(product.availableGrades?.[0] || product.grade);
      setQuantity(1);
    }
  }, [product]);

  if (!product) return null;

  const activeInfo = (() => {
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
  })();

  const isFav = isWishlisted(product.id);
  const isOutOfStock =
    !product.inStock || (product.stockQuantity !== undefined && product.stockQuantity <= 0);
  const isLowStock =
    !isOutOfStock &&
    product.stockQuantity !== undefined &&
    product.stockQuantity > 0 &&
    product.stockQuantity <= 4;
  const maxQty = isOutOfStock ? 0 : Math.min(product.stockQuantity ?? 30, 50);

  const handleAddToCart = () => {
    if (isOutOfStock) return;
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
        image: product.images[activeImageIndex] || product.images[0] || "",
        quantity,
      },
      lang
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto glass glow-border rounded-3xl border-border/80 p-6 sm:p-8">
        <DialogHeader className="sr-only">
          <DialogTitle>{tl(product.title)}</DialogTitle>
        </DialogHeader>

        <div className="grid gap-8 md:grid-cols-12 items-start text-start">
          {/* ─── LEFT: GALLERY (5 COLS) ────────────────────────────────────── */}
          <div className="md:col-span-5 space-y-3">
            <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-border/60 bg-surface/80">
              <img
                src={product.images[activeImageIndex] || product.images[0]}
                alt={tl(product.title)}
                className="h-full w-full object-cover"
              />

              {activeInfo.discountPct && activeInfo.discountPct > 0 && (
                <span className="absolute top-3 start-3 rounded-full bg-gold px-3 py-0.5 text-xs font-black text-slate-950 shadow-gold">
                  {activeInfo.discountPct}% {lang === "ar" ? "خصم خاص" : "OFF"}
                </span>
              )}

              <button
                onClick={() => toggleWishlist(product.id, product.title, lang)}
                className={`absolute top-3 end-3 flex size-9 items-center justify-center rounded-full backdrop-blur-md transition-all active:scale-90 ${
                  isFav
                    ? "bg-rose-500/20 text-rose-400 border border-rose-500/50"
                    : "bg-card/85 text-muted-foreground hover:text-foreground border border-border/60 hover:bg-card"
                }`}
              >
                <Heart className={`size-4.5 ${isFav ? "fill-rose-500 text-rose-500" : ""}`} />
              </button>
            </div>

            {product.images.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`size-16 shrink-0 overflow-hidden rounded-xl border transition-all ${
                      activeImageIndex === idx
                        ? "border-primary ring-2 ring-primary/40 scale-105"
                        : "border-border/60 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt="Thumbnail" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="rounded-2xl bg-surface/60 p-3.5 border border-border/50 space-y-2.5 text-xs">
              {isOutOfStock ? (
                <div className="flex items-center gap-2 text-rose-400 font-bold bg-rose-500/10 p-2 rounded-xl border border-rose-500/30">
                  <X className="size-4 shrink-0" />
                  <span>{lang === "ar" ? "نفدت الكمية حالياً" : "Currently Out of Stock"}</span>
                </div>
              ) : isLowStock ? (
                <div className="flex items-center gap-2 text-amber-400 font-bold bg-amber-500/10 p-2 rounded-xl border border-amber-500/30">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>
                    {lang === "ar"
                      ? `متبقي ${product.stockQuantity} وحدات فقط بالمخزن`
                      : `Low Stock: Only ${product.stockQuantity} units available`}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span>
                    {lang === "ar"
                      ? `متوفر بالمخزون (${product.stockQuantity ?? 12} وحدة) للشحن السريع`
                      : `In Stock (${product.stockQuantity ?? 12} units) for Fast Dispatch`}
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2 text-muted-foreground">
                <ShieldCheck className="size-4 shrink-0 text-primary" />
                <span>{tl(product.specs.warranty)}</span>
              </div>

              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-border/40 text-muted-foreground">
                <span className="font-mono">SKU: {activeInfo.sku}</span>
                <span className="font-semibold text-emerald-400">
                  {product.specs.certification}
                </span>
              </div>
            </div>
          </div>

          {/* ─── RIGHT: SPECS & CONFIG (7 COLS) ────────────────────────────── */}
          <div className="md:col-span-7 space-y-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  {tl(product.categoryName)}
                </span>
                <div className="flex items-center gap-1 text-gold text-xs font-bold">
                  <Star className="size-3.5 fill-gold text-gold" />
                  <span>{product.rating}</span>
                  <span className="text-muted-foreground">({product.reviewsCount})</span>
                </div>
              </div>

              <h2 className="mt-1 text-xl sm:text-2xl font-black text-foreground">
                {tl(product.title)}
              </h2>
            </div>

            <div className="flex flex-wrap items-baseline gap-3 rounded-2xl bg-surface/80 p-4 border border-border/60">
              <span className="text-2xl sm:text-3xl font-black text-foreground">
                {activeInfo.priceEGP.toLocaleString()}
              </span>
              <span className="text-sm font-bold text-primary">
                {lang === "ar" ? "جنيه مصري" : "EGP"}
              </span>
              {activeInfo.originalPriceEGP && (
                <span className="text-sm text-muted-foreground line-through ms-2">
                  {activeInfo.originalPriceEGP.toLocaleString()} EGP
                </span>
              )}
              <span className="ms-auto text-[11px] text-muted-foreground">
                {lang === "ar" ? "غير شامل ض.ق.م" : "Excl. VAT / Tax Invoice Ready"}
              </span>
            </div>

            <FormattedDescription
              content={tl(product.description)}
              className="text-xs sm:text-sm text-muted-foreground"
            />

            {/* Variant Selectors */}
            <div className="space-y-3 pt-2 border-t border-border/40">
              {product.availableCapacities && product.availableCapacities.length > 0 && (
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1.5">
                    {lang === "ar" ? "القدرة / المقاس المطلوب:" : "Capacity / Configuration:"}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {product.availableCapacities.map((cap) => (
                      <button
                        key={cap}
                        onClick={() => setSelectedCapacity(cap)}
                        className={`rounded-xl py-2 px-2 text-xs font-bold border transition-all ${
                          selectedCapacity === cap
                            ? "bg-primary text-background border-primary shadow-glow"
                            : "bg-surface border-border text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {cap}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.availableGrades && product.availableGrades.length > 0 && (
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1.5">
                    {lang === "ar" ? "فئة التشغيل الصناعي:" : "Industrial Duty Grade:"}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {product.availableGrades.map((g) => (
                      <button
                        key={g}
                        onClick={() => setSelectedGrade(g)}
                        className={`rounded-xl py-2 px-2 text-xs font-bold border transition-all ${
                          selectedGrade === g
                            ? "bg-gold/15 text-gold border-gold"
                            : "bg-surface border-border text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {lang === "ar"
                          ? g === "Industrial Pro"
                            ? "صناعي محترف"
                            : g === "Heavy Duty"
                            ? "خدمة شاقة"
                            : "قياسي"
                          : g}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Key Features */}
            <div className="space-y-1.5 pt-2 border-t border-border/40">
              <span className="text-xs font-bold text-foreground block mb-1">
                {lang === "ar" ? "أهم المميزات الهندسية:" : "Key Engineering Highlights:"}
              </span>
              {product.features.map((feat, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-muted-foreground">
                  <CheckCircle2 className="size-3.5 text-primary shrink-0 mt-0.5" />
                  <span>{tl(feat)}</span>
                </div>
              ))}
            </div>

            {/* Technical Spec Table */}
            <div className="space-y-2 pt-2 border-t border-border/40">
              <span className="text-xs font-bold text-foreground block">
                {lang === "ar" ? "المواصفات الفنية:" : "Technical Datasheet:"}
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-surface/50 p-2.5 border border-border/40">
                  <span className="text-muted-foreground block text-[10px]">
                    {lang === "ar" ? "القدرة المقننة" : "Power Rating"}
                  </span>
                  <span className="font-semibold text-foreground">{product.specs.powerRating}</span>
                </div>
                <div className="rounded-xl bg-surface/50 p-2.5 border border-border/40">
                  <span className="text-muted-foreground block text-[10px]">
                    {lang === "ar" ? "جهد التشغيل" : "Voltage Standard"}
                  </span>
                  <span className="font-semibold text-foreground flex items-center gap-1">
                    <Zap className="size-3 text-primary" />
                    {activeInfo.voltage}
                  </span>
                </div>
                <div className="rounded-xl bg-surface/50 p-2.5 border border-border/40">
                  <span className="text-muted-foreground block text-[10px]">
                    {lang === "ar" ? "درجة الحماية (IP)" : "Protection Class"}
                  </span>
                  <span className="font-semibold text-foreground">
                    {product.specs.protectionRating}
                  </span>
                </div>
                <div className="rounded-xl bg-surface/50 p-2.5 border border-border/40">
                  <span className="text-muted-foreground block text-[10px]">
                    {lang === "ar" ? "المنشأ والتجميع" : "Assembly / Origin"}
                  </span>
                  <span className="font-semibold text-foreground">{tl(product.specs.origin)}</span>
                </div>
                {product.specs.dimensions && (
                  <div className="rounded-xl bg-surface/50 p-2.5 border border-border/40">
                    <span className="text-muted-foreground block text-[10px]">
                      {lang === "ar" ? "الأبعاد" : "Dimensions"}
                    </span>
                    <span className="font-semibold text-foreground">{product.specs.dimensions}</span>
                  </div>
                )}
                {product.specs.weight && (
                  <div className="rounded-xl bg-surface/50 p-2.5 border border-border/40">
                    <span className="text-muted-foreground block text-[10px]">
                      {lang === "ar" ? "الوزن التقريبي" : "Approx. Weight"}
                    </span>
                    <span className="font-semibold text-foreground">{product.specs.weight}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-border/40 flex flex-col sm:flex-row items-center gap-3">
              <div className="flex items-center rounded-xl border border-border bg-surface px-2 py-1 w-full sm:w-auto justify-between">
                <button
                  disabled={isOutOfStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="size-7 rounded-lg text-muted-foreground hover:text-foreground font-bold disabled:opacity-40"
                >
                  -
                </button>
                <span className="px-3 font-bold text-sm text-foreground">{quantity}</span>
                <button
                  disabled={isOutOfStock || quantity >= maxQty}
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  className="size-7 rounded-lg text-muted-foreground hover:text-foreground font-bold disabled:opacity-40"
                >
                  +
                </button>
              </div>

              {isOutOfStock ? (
                <Button
                  disabled
                  variant="outline"
                  size="lg"
                  className="rounded-xl w-full sm:flex-1 font-bold opacity-60 cursor-not-allowed"
                >
                  <span>{lang === "ar" ? "غير متوفر حالياً" : "Sold Out / Backorder"}</span>
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    handleAddToCart();
                    onClose();
                  }}
                  variant="hero"
                  size="lg"
                  className="rounded-xl w-full sm:flex-1 font-bold shadow-glow flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="size-4" />
                  <span>
                    {lang === "ar"
                      ? `أضف للطلب (${(activeInfo.priceEGP * quantity).toLocaleString()} ج.م)`
                      : `Add to Cart (${(activeInfo.priceEGP * quantity).toLocaleString()} EGP)`}
                  </span>
                </Button>
              )}

              <Button
                onClick={() => {
                  onClose();
                  if (onRequestQuote) {
                    onRequestQuote(product);
                  } else {
                    const el = document.getElementById("rfq");
                    if (el) el.scrollIntoView({ behavior: "smooth" });
                  }
                }}
                variant="gold"
                size="lg"
                className="rounded-xl w-full sm:w-auto font-bold shadow-gold flex items-center justify-center gap-2"
              >
                <FileText className="size-4" />
                <span>{lang === "ar" ? "عرض سعر" : "RFQ"}</span>
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
