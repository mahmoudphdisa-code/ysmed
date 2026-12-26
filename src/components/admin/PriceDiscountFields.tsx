import { Tag, ArrowRight, RotateCcw } from "lucide-react";
import { useI18n } from "@/lib/i18n";

interface PriceDiscountFieldsProps {
  basePriceEGP: number;
  originalPriceEGP: number | undefined;
  stockQuantity: number;
  onChange: (next: {
    base_price_egp: number;
    original_price_egp: number | undefined;
    stock_quantity?: number;
    is_deal?: boolean;
  }) => void;
}

const QUICK_DISCOUNTS = [5, 10, 15, 20, 25, 30];

export function PriceDiscountFields({
  basePriceEGP,
  originalPriceEGP,
  stockQuantity,
  onChange,
}: PriceDiscountFieldsProps) {
  const { lang } = useI18n();

  const hasActiveDiscount = Boolean(
    originalPriceEGP && originalPriceEGP > 0 && originalPriceEGP > basePriceEGP && basePriceEGP >= 0
  );

  const computedDiscountPct = hasActiveDiscount && originalPriceEGP
    ? Math.round(((originalPriceEGP - basePriceEGP) / originalPriceEGP) * 100)
    : 0;

  const savingsEGP =
    hasActiveDiscount && originalPriceEGP ? Math.max(0, originalPriceEGP - basePriceEGP) : 0;

  const applyDiscountPercent = (rawPct: number) => {
    const pct = Math.max(0, Math.min(99, rawPct));
    if (pct === 0) {
      // Clear discount and restore original price if it was set
      onChange({
        base_price_egp: originalPriceEGP && originalPriceEGP > 0 ? originalPriceEGP : basePriceEGP,
        original_price_egp: undefined,
        is_deal: false,
      });
      return;
    }

    // Use existing original price as base, otherwise snapshot current selling price
    const referencePrice =
      originalPriceEGP && originalPriceEGP > 0 ? originalPriceEGP : basePriceEGP;
    if (!referencePrice || referencePrice <= 0) {
      onChange({
        base_price_egp: 0,
        original_price_egp: undefined,
        is_deal: true,
      });
      return;
    }

    const discountedPrice = Math.max(1, Math.round(referencePrice * (1 - pct / 100)));
    onChange({
      base_price_egp: discountedPrice,
      original_price_egp: referencePrice,
      is_deal: true,
    });
  };

  const handleOriginalPriceChange = (valStr: string) => {
    if (!valStr) {
      onChange({
        base_price_egp: basePriceEGP,
        original_price_egp: undefined,
        is_deal: false,
      });
      return;
    }

    const orig = Math.max(0, Number(valStr));
    if (orig <= 0) {
      onChange({
        base_price_egp: basePriceEGP,
        original_price_egp: undefined,
        is_deal: false,
      });
      return;
    }

    if (computedDiscountPct > 0) {
      const nextFinal = Math.max(1, Math.round(orig * (1 - computedDiscountPct / 100)));
      onChange({
        base_price_egp: nextFinal,
        original_price_egp: orig,
        is_deal: true,
      });
    } else {
      onChange({
        base_price_egp: basePriceEGP,
        original_price_egp: orig > basePriceEGP ? orig : undefined,
        is_deal: orig > basePriceEGP,
      });
    }
  };

  const handleFinalPriceChange = (valStr: string) => {
    const finalVal = Math.max(0, Number(valStr) || 0);
    if (originalPriceEGP && originalPriceEGP > finalVal && finalVal > 0) {
      onChange({
        base_price_egp: finalVal,
        original_price_egp: originalPriceEGP,
        is_deal: true,
      });
    } else {
      onChange({
        base_price_egp: finalVal,
        original_price_egp: undefined,
      });
    }
  };

  return (
    <div className="rounded-2xl border border-border/70 bg-surface/40 p-4 space-y-3.5">
      {/* Header + Quick Discount Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
          <Tag className="size-3.5 text-gold" />
          <span>
            {lang === "ar"
              ? "التسعير والخصم (قبل وبعد الخصم)"
              : "Pricing & Discount Calculator"}
          </span>
        </span>

        <div className="flex flex-wrap items-center gap-1">
          {QUICK_DISCOUNTS.map((pct) => {
            const active = computedDiscountPct === pct;
            return (
              <button
                key={pct}
                type="button"
                onClick={() => applyDiscountPercent(pct)}
                className={`rounded-lg px-2 py-0.5 text-[10px] font-bold border transition-all ${
                  active
                    ? "bg-gold text-slate-950 border-gold shadow-gold"
                    : "bg-surface border-border/70 text-muted-foreground hover:text-foreground hover:border-gold/50"
                }`}
              >
                -{pct}%
              </button>
            );
          })}
          {hasActiveDiscount && (
            <button
              type="button"
              onClick={() => applyDiscountPercent(0)}
              title={lang === "ar" ? "إلغاء الخصم" : "Clear discount"}
              className="inline-flex items-center gap-0.5 rounded-lg px-2 py-0.5 text-[10px] font-bold border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20"
            >
              <RotateCcw className="size-2.5" />
              <span>{lang === "ar" ? "إلغاء" : "Clear"}</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 Synchronized Inputs */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* Price Before Discount */}
        <div>
          <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
            {lang === "ar" ? "السعر قبل الخصم (ج.م)" : "Price Before (EGP)"}
          </label>
          <input
            type="number"
            min={0}
            value={originalPriceEGP ?? ""}
            onChange={(e) => handleOriginalPriceChange(e.target.value)}
            placeholder={basePriceEGP > 0 ? String(basePriceEGP) : "1200"}
            className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary font-mono"
            dir="ltr"
          />
        </div>

        {/* Discount % */}
        <div>
          <label className="text-[11px] font-semibold text-gold mb-1 block">
            {lang === "ar" ? "نسبة الخصم (%)" : "Discount (%)"}
          </label>
          <div className="relative">
            <input
              type="number"
              min={0}
              max={99}
              value={computedDiscountPct > 0 ? computedDiscountPct : ""}
              onChange={(e) => {
                const raw = e.target.value;
                applyDiscountPercent(raw === "" ? 0 : Number(raw));
              }}
              placeholder="0"
              className="w-full rounded-xl border border-gold/40 bg-surface/90 ps-3 pe-7 py-2 text-xs text-foreground outline-none focus:border-gold font-mono font-bold"
              dir="ltr"
            />
            <span className="pointer-events-none absolute end-2.5 top-2 text-xs font-bold text-gold">
              %
            </span>
          </div>
        </div>

        {/* Final Selling Price (After Discount) */}
        <div>
          <label className="text-[11px] font-semibold text-primary mb-1 block">
            {lang === "ar" ? "السعر بعد الخصم (ج.م) *" : "Final Price (EGP) *"}
          </label>
          <input
            type="number"
            min={0}
            value={basePriceEGP}
            onChange={(e) => handleFinalPriceChange(e.target.value)}
            placeholder="890"
            className="w-full rounded-xl border border-primary/50 bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary font-mono font-black"
            dir="ltr"
          />
        </div>

        {/* Stock Quantity */}
        <div>
          <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
            {lang === "ar" ? "الكمية بالمخزن *" : "Stock (Units) *"}
          </label>
          <input
            type="number"
            min={0}
            value={stockQuantity}
            onChange={(e) =>
              onChange({
                base_price_egp: basePriceEGP,
                original_price_egp: originalPriceEGP,
                stock_quantity: Math.max(0, Number(e.target.value) || 0),
              })
            }
            placeholder="25"
            className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary font-mono font-bold"
            dir="ltr"
          />
        </div>
      </div>

      {/* Live Before → After Summary Banner */}
      {hasActiveDiscount && originalPriceEGP && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted-foreground line-through font-mono">
              {originalPriceEGP.toLocaleString()} {lang === "ar" ? "ج.م" : "EGP"}
            </span>
            <ArrowRight className="size-3.5 text-emerald-400 rtl:rotate-180" />
            <span className="font-black text-foreground font-mono">
              {basePriceEGP.toLocaleString()} {lang === "ar" ? "ج.م" : "EGP"}
            </span>
          </div>

          <div className="flex items-center gap-2 font-bold">
            <span className="rounded-md bg-gold px-2 py-0.5 text-[10px] font-black text-slate-950">
              -{computedDiscountPct}%
            </span>
            <span className="text-emerald-400 text-[11px]">
              {lang === "ar"
                ? `توفير ${savingsEGP.toLocaleString()} ج.م`
                : `Save ${savingsEGP.toLocaleString()} EGP`}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
