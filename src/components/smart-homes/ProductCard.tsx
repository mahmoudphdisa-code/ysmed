import { useState, useMemo } from "react";
import {
  Heart,
  ShoppingCart,
  Eye,
  Check,
  Zap,
  Radio,
  Star,
  Layers,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import type { SmartProduct, SwitchColor, GangCount, Protocol } from "@/data/smartHomesData";
import { useSmartCart } from "@/hooks/useSmartCart";
import { useSmartWishlist } from "@/hooks/useSmartWishlist";
import { toast } from "sonner";
import { FormattedDescription } from "@/components/ui/FormattedDescription";

interface ProductCardProps {
  product: SmartProduct;
  onQuickView: (product: SmartProduct, selectedVariant?: any) => void;
}

export function ProductCard({ product, onQuickView }: ProductCardProps) {
  const { lang, tl } = useI18n();
  const { addToCart } = useSmartCart();
  const { isWishlisted, toggleWishlist } = useSmartWishlist();

  // Active variant state
  const [selectedGang, setSelectedGang] = useState<GangCount>(
    product.availableGangs?.[0] || 2
  );
  const [selectedProtocol, setSelectedProtocol] = useState<Protocol>(
    product.protocol || "Wi-Fi"
  );
  const [selectedColor, setSelectedColor] = useState<SwitchColor>(
    product.availableColors?.[0] || "Black"
  );

  // Compute active price and discount (honors admin product-level discount too)
  const activePriceInfo = useMemo(() => {
    const productDiscountPct =
      product.originalPriceEGP && product.originalPriceEGP > product.basePriceEGP
        ? Math.round(
            ((product.originalPriceEGP - product.basePriceEGP) / product.originalPriceEGP) * 100
          )
        : null;

    if (product.variants && product.variants.length > 0) {
      const match =
        product.variants.find(
          (v) =>
            (!v.gangCount || v.gangCount === selectedGang) &&
            v.color === selectedColor &&
            v.protocol === selectedProtocol
        ) ||
        product.variants.find((v) => !v.gangCount || v.gangCount === selectedGang) ||
        product.variants[0];

      if (match) {
        const variantHasDiscount = Boolean(
          match.originalPriceEGP && match.originalPriceEGP > match.priceEGP
        );
        if (variantHasDiscount && match.originalPriceEGP) {
          const discountPct = Math.round(
            ((match.originalPriceEGP - match.priceEGP) / match.originalPriceEGP) * 100
          );
          return {
            priceEGP: match.priceEGP,
            originalPriceEGP: match.originalPriceEGP,
            discountPct: discountPct > 0 ? discountPct : null,
            variant: match,
          };
        }

        // If admin applied a product-level discount in Dashboard, reflect it on the card
        if (productDiscountPct && productDiscountPct > 0 && product.originalPriceEGP) {
          return {
            priceEGP: product.basePriceEGP,
            originalPriceEGP: product.originalPriceEGP,
            discountPct: productDiscountPct,
            variant: match,
          };
        }

        return {
          priceEGP: match.priceEGP,
          originalPriceEGP: match.originalPriceEGP,
          discountPct: null,
          variant: match,
        };
      }
    }

    return {
      priceEGP: product.basePriceEGP,
      originalPriceEGP: product.originalPriceEGP,
      discountPct: productDiscountPct && productDiscountPct > 0 ? productDiscountPct : null,
      variant: undefined,
    };
  }, [product, selectedGang, selectedColor, selectedProtocol]);

  const isFav = isWishlisted(product.id);

  const isOutOfStock = !product.inStock || (product.stockQuantity !== undefined && product.stockQuantity <= 0);
  const isLowStock = !isOutOfStock && product.stockQuantity !== undefined && product.stockQuantity > 0 && product.stockQuantity <= 5;

  const handleAddToCart = () => {
    if (isOutOfStock) {
      toast.error(lang === "ar" ? "عذراً، هذا المنتج غير متوفر حالياً بالمخزن" : "Sorry, this item is currently out of stock");
      return;
    }

    const variantDescEn = [
      product.availableGangs ? `${selectedGang}-Gang` : null,
      selectedProtocol,
      selectedColor,
    ]
      .filter(Boolean)
      .join(" • ");

    const variantDescAr = [
      product.availableGangs ? `${selectedGang} خط` : null,
      selectedProtocol,
      selectedColor === "Black" ? "أسود" : selectedColor === "White" ? "أبيض" : selectedColor === "Gold" ? "ذهبي" : "رمادي",
    ]
      .filter(Boolean)
      .join(" • ");

    addToCart(
      {
        id: `${product.id}-${selectedGang}-${selectedProtocol}-${selectedColor}`,
        productId: product.id,
        titleEn: product.title.en,
        titleAr: product.title.ar,
        variantLabelEn: variantDescEn,
        variantLabelAr: variantDescAr,
        gangCount: selectedGang,
        protocol: selectedProtocol,
        color: selectedColor,
        priceEGP: activePriceInfo.priceEGP,
        originalPriceEGP: activePriceInfo.originalPriceEGP,
        image: product.images[0] || "",
      },
      lang
    );
  };

  const colorHex: Record<SwitchColor, string> = {
    Black: "#0f172a",
    White: "#f8fafc",
    Gold: "#FFD000",
    Gray: "#64748b",
  };

  return (
    <div className={`glass group relative flex flex-col justify-between rounded-3xl border transition-all duration-300 hover:shadow-glow hover:-translate-y-1 ${
      isOutOfStock ? "border-border/50 opacity-80" : "border-border/80 bg-surface/40 hover:border-primary/50"
    } p-4`}>
      {/* ─── Top Media & Badges ────────────────────────────────────────────── */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-surface/80 border border-border/50">
        <img
          src={product.images[0]}
          alt={tl(product.title)}
          className={`h-full w-full object-cover transition-transform duration-500 ${isOutOfStock ? "grayscale-[60%]" : "group-hover:scale-105"}`}
          loading="lazy"
        />

        {/* Out of Stock Overlay */}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-background/80 backdrop-blur-[2px] flex items-center justify-center">
            <span className="rounded-xl bg-destructive/90 text-white text-xs font-bold px-3 py-1 shadow-lg tracking-wide">
              {lang === "ar" ? "نفدت الكمية" : "Out of Stock"}
            </span>
          </div>
        )}

        {/* Stacked Top-Start Badges: Discount % + Low Stock */}
        {!isOutOfStock &&
          ((activePriceInfo.discountPct && activePriceInfo.discountPct > 0) || isLowStock) && (
            <div className="absolute top-2.5 start-2.5 z-10 flex flex-col items-start gap-1.5">
              {activePriceInfo.discountPct && activePriceInfo.discountPct > 0 && (
                <span className="rounded-full bg-gold px-2.5 py-0.5 text-[11px] font-black text-slate-950 shadow-gold">
                  -{activePriceInfo.discountPct}% {lang === "ar" ? "خصم" : "OFF"}
                </span>
              )}
              {isLowStock && (
                <span className="rounded-full bg-amber-500 text-slate-950 px-2.5 py-0.5 text-[10px] font-extrabold shadow-sm flex items-center gap-1.5 animate-pulse">
                  <span className="size-1.5 rounded-full bg-slate-950" />
                  {lang === "ar" ? `متبقي ${product.stockQuantity} فقط!` : `Only ${product.stockQuantity} left!`}
                </span>
              )}
            </div>
          )}

        {/* Protocol Badge */}
        <span className="absolute bottom-2.5 start-2.5 flex items-center gap-1 rounded-full bg-card/90 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-bold text-primary border border-primary/30">
          {product.protocol === "Zigbee" ? <Radio className="size-3" /> : <Zap className="size-3" />}
          <span>{product.protocol}</span>
        </span>

        {/* Favorite Heart Button */}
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

        {/* Quick View Button on Image Hover */}
        <button
          onClick={() => onQuickView(product, activePriceInfo.variant)}
          className="absolute inset-x-4 bottom-3 hidden group-hover:flex items-center justify-center gap-1.5 rounded-xl bg-card/95 backdrop-blur-md py-2 text-xs font-semibold text-foreground border border-border/60 shadow-lg hover:border-primary transition-all animate-rise"
        >
          <Eye className="size-3.5 text-primary" />
          <span>{lang === "ar" ? "نظرة سريعة" : "Quick View"}</span>
        </button>
      </div>

      {/* ─── Details Section ──────────────────────────────────────────────── */}
      <div className="mt-4 flex flex-1 flex-col justify-between">
        <div>
          {/* Category & Star Rating */}
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="font-medium text-primary/90">{tl(product.categoryName)}</span>
            <div className="flex items-center gap-1 text-gold font-semibold">
              <Star className="size-3 fill-gold text-gold" />
              <span>{product.rating}</span>
              <span className="text-muted-foreground/60 text-[10px]">({product.reviewsCount})</span>
            </div>
          </div>

          {/* Product Title */}
          <h3
            onClick={() => onQuickView(product, activePriceInfo.variant)}
            className="mt-1.5 font-bold text-sm text-foreground line-clamp-1 cursor-pointer hover:text-primary transition-colors"
          >
            {tl(product.title)}
          </h3>

          {/* Short Description */}
          <FormattedDescription
            content={tl(product.description)}
            compact
            className="mt-1 text-xs text-muted-foreground line-clamp-2"
          />

          {/* ─── Variant Switchers (For Switches / Configurable items) ──────── */}
          {product.availableGangs && product.availableGangs.length > 0 && (
            <div className="mt-3 pt-2.5 border-t border-border/40">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="text-muted-foreground">{lang === "ar" ? "عدد الخطوط:" : "Gangs:"}</span>
                <span className="font-bold text-foreground">{selectedGang} {lang === "ar" ? "خط" : "Gang"}</span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {product.availableGangs.map((g) => (
                  <button
                    key={g}
                    onClick={() => setSelectedGang(g)}
                    className={`rounded-lg py-1 text-[11px] font-bold border transition-all ${
                      selectedGang === g
                        ? "bg-primary text-background border-primary"
                        : "bg-surface/80 border-border/60 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {g}G
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Color Swatches */}
          {product.availableColors && product.availableColors.length > 0 && (
            <div className="mt-2.5 flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">
                {lang === "ar" ? "اللون:" : "Color:"}
              </span>
              <div className="flex items-center gap-1.5">
                {product.availableColors.map((col) => (
                  <button
                    key={col}
                    onClick={() => setSelectedColor(col)}
                    title={col}
                    className={`size-4.5 rounded-full border transition-all ${
                      selectedColor === col ? "ring-2 ring-primary ring-offset-1 ring-offset-surface scale-110" : "opacity-75 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: colorHex[col] }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ─── Bottom Pricing & Add to Cart ─────────────────────────────────── */}
        <div className="mt-4 pt-3 border-t border-border/40">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-baseline gap-1.5">
              <span className="text-base sm:text-lg font-black text-foreground">
                {activePriceInfo.priceEGP.toLocaleString()}
              </span>
              <span className="text-xs font-semibold text-primary">
                {lang === "ar" ? "ج.م" : "EGP"}
              </span>
            </div>

            {activePriceInfo.originalPriceEGP && activePriceInfo.originalPriceEGP > activePriceInfo.priceEGP && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground line-through">
                  {activePriceInfo.originalPriceEGP.toLocaleString()} {lang === "ar" ? "ج.م" : "EGP"}
                </span>
                {activePriceInfo.discountPct && activePriceInfo.discountPct > 0 && (
                  <span className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-400">
                    -{activePriceInfo.discountPct}%
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              onClick={() => onQuickView(product, activePriceInfo.variant)}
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
