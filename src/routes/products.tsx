import { createFileRoute } from "@tanstack/react-router";
import { useState, useCallback, useEffect } from "react";
import { ShoppingCart, Heart } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useIndustrialCart } from "@/hooks/useIndustrialCart";
import { useIndustrialWishlist } from "@/hooks/useIndustrialWishlist";
import { ProductsHero } from "@/components/products/ProductsHero";
import { ProductsDealsBanner } from "@/components/products/ProductsDealsBanner";
import { ProductsCatalog } from "@/components/products/ProductsCatalog";
import { IndustrialBundlesSelector } from "@/components/products/IndustrialBundlesSelector";
import { IndustrialBundleCustomizer } from "@/components/products/IndustrialBundleCustomizer";
import { IndustrialServicesSection } from "@/components/products/IndustrialServicesSection";
import { IndustrialTierComparison } from "@/components/products/IndustrialTierComparison";
import { IndustrialRFQForm } from "@/components/products/IndustrialRFQForm";
import { ProductsFAQ } from "@/components/products/ProductsFAQ";
import { ProductsCartDrawer } from "@/components/products/ProductsCartDrawer";
import { ProductsWishlistModal } from "@/components/products/ProductsWishlistModal";
import type {
  IndustrialProduct,
  IndustrialBundle,
} from "@/data/industrialProductsData";

export const Route = createFileRoute("/products")({
  head: () => ({
    meta: [
      { title: "YSMED Products — Industrial Machinery, Power & Automation Equipment" },
      {
        name: "description",
        content:
          "Shop certified industrial voltage stabilizers, online UPS units, PLC automation panels, VFD drives, air compressors, welding machines, pumps, and packaging conveyors from YSMED.",
      },
      { property: "og:title", content: "YSMED Products — Industrial Equipment Store (منتجاتنا)" },
      {
        property: "og:description",
        content:
          "Heavy-duty industrial products, turnkey factory bundles, live load sizing, and official B2B RFQ quotations across Egypt.",
      },
    ],
  }),
  component: ProductsPage,
});

function ProductsPage() {
  const { lang } = useI18n();
  const { totalItems } = useIndustrialCart();
  const { wishlistCount } = useIndustrialWishlist();

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [customizerBundle, setCustomizerBundle] = useState<IndustrialBundle | null>(null);
  const [rfqPrefill, setRfqPrefill] = useState<string>("");

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      (window.location.hash === "#rfq" || window.location.hash === "#quote")
    ) {
      setTimeout(() => {
        const el = document.getElementById("rfq");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 150);
    }
  }, []);

  const scrollToRFQ = useCallback((note?: string) => {
    if (note) setRfqPrefill(note);
    const el = document.getElementById("rfq");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }, []);

  const handleCustomizeBundle = useCallback((bundle: IndustrialBundle) => {
    setCustomizerBundle(bundle);
    const el = document.getElementById("customizer");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }, []);

  const handleRequestQuoteBundle = useCallback(
    (bundle: IndustrialBundle) => {
      scrollToRFQ(
        `Interested in bundle: ${bundle.name.en} (${bundle.voltageStandard}, ${bundle.equipmentPriceEGP.toLocaleString()} EGP).`
      );
    },
    [scrollToRFQ]
  );

  const handleRequestQuoteProduct = useCallback(
    (product: IndustrialProduct) => {
      scrollToRFQ(
        `Interested in product: ${product.title.en} [SKU: ${product.sku}] (${product.specs.powerRating}, ${product.voltage}).`
      );
    },
    [scrollToRFQ]
  );

  return (
    <div className="relative min-h-screen bg-background text-foreground pb-20">
      {/* 1. Industrial Hero with Live Load Sizer */}
      <ProductsHero />

      {/* 2. B2B Bulk & Bundle Deals Banner */}
      <ProductsDealsBanner />

      {/* 3. Full Industrial Machinery & Equipment Catalog */}
      <ProductsCatalog onRequestQuote={handleRequestQuoteProduct} />

      {/* 4. Pre-Engineered Turnkey Bundles */}
      <IndustrialBundlesSelector
        onCustomizeBundle={handleCustomizeBundle}
        onRequestQuoteBundle={handleRequestQuoteBundle}
      />

      {/* 5. 5-Step Interactive Line & Bundle Configurator */}
      <IndustrialBundleCustomizer
        initialBundle={customizerBundle}
        onRequestRFQ={(summary) => scrollToRFQ(summary)}
      />

      {/* 6. Industrial Sectors & 8-Step Supply Methodology */}
      <IndustrialServicesSection />

      {/* 7. Supply Grade Comparison (Standard vs Heavy Duty vs Turnkey) */}
      <IndustrialTierComparison />

      {/* 8. Official B2B RFQ Form */}
      <IndustrialRFQForm prefilledNote={rfqPrefill} />

      {/* 9. Procurement & Technical FAQ */}
      <ProductsFAQ />

      {/* Floating Cart & Wishlist Quick-Access Pills */}
      <div className="fixed bottom-20 md:bottom-6 end-4 md:end-6 z-40 flex items-center gap-2">
        <button
          onClick={() => setIsWishlistOpen(true)}
          className="flex size-12 items-center justify-center rounded-full bg-card/95 backdrop-blur-xl border border-border/80 text-foreground shadow-2xl hover:border-rose-500/50 hover:text-rose-400 transition-all active:scale-95 relative"
          aria-label="Open Wishlist"
        >
          <Heart className="size-5" />
          {wishlistCount > 0 && (
            <span className="absolute -top-1 -end-1 flex size-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-black text-white shadow-md">
              {wishlistCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setIsCartOpen(true)}
          className="flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-background font-black text-xs shadow-glow transition-all hover:scale-105 active:scale-95"
          aria-label="Open Order Cart"
        >
          <ShoppingCart className="size-5" />
          <span className="hidden sm:inline">
            {lang === "ar" ? "سلة الطلبات" : "Order Cart"}
          </span>
          <span className="flex size-5 items-center justify-center rounded-full bg-background text-[11px] font-black text-primary">
            {totalItems}
          </span>
        </button>
      </div>

      {/* Slide-out Order Cart Drawer & Saved Products Modal */}
      <ProductsCartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
      <ProductsWishlistModal
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
      />
    </div>
  );
}
