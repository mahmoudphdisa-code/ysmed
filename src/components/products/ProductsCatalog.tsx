import { useState, useMemo } from "react";
import {
  Search,
  SlidersHorizontal,
  X,
  Boxes,
  Tag,
} from "lucide-react";
import { type IndustrialProduct } from "@/data/industrialProductsData";
import { useIndustrialProducts } from "@/hooks/useIndustrialProducts";
import { ProductCard } from "./ProductCard";
import { ProductsCategoryNav } from "./ProductsCategoryNav";
import { ProductDetailsModal } from "./ProductDetailsModal";
import { useI18n } from "@/lib/i18n";

interface ProductsCatalogProps {
  onRequestQuote?: (product: IndustrialProduct) => void;
}

export function ProductsCatalog({ onRequestQuote }: ProductsCatalogProps) {
  const { lang } = useI18n();
  const { products: industrialProducts } = useIndustrialProducts();

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedVoltage, setSelectedVoltage] = useState<string>("all");
  const [selectedGrade, setSelectedGrade] = useState<string>("all");
  const [dealsOnly, setDealsOnly] = useState(false);
  const [sortBy, setSortBy] = useState<
    "featured" | "price-asc" | "price-desc" | "discount" | "rating"
  >("featured");
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<IndustrialProduct | null>(null);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: industrialProducts.length };
    industrialProducts.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return counts;
  }, [industrialProducts]);

  const filteredProducts = useMemo(() => {
    return industrialProducts
      .filter((p) => {
        if (selectedCategory !== "all" && p.category !== selectedCategory) return false;
        if (selectedVoltage !== "all" && p.voltage !== selectedVoltage) return false;
        if (selectedGrade !== "all") {
          const hasGrade =
            p.grade === selectedGrade ||
            (p.availableGrades && p.availableGrades.includes(selectedGrade as any));
          if (!hasGrade) return false;
        }
        if (dealsOnly && (!p.originalPriceEGP || p.originalPriceEGP <= p.basePriceEGP))
          return false;

        if (search.trim()) {
          const q = search.toLowerCase();
          const matchTitle =
            p.title.en.toLowerCase().includes(q) || p.title.ar.toLowerCase().includes(q);
          const matchDesc =
            p.description.en.toLowerCase().includes(q) ||
            p.description.ar.toLowerCase().includes(q);
          const matchCat =
            p.categoryName.en.toLowerCase().includes(q) ||
            p.categoryName.ar.toLowerCase().includes(q);
          const matchSku = p.sku.toLowerCase().includes(q);
          const matchVolt = p.voltage.toLowerCase().includes(q);
          if (!matchTitle && !matchDesc && !matchCat && !matchSku && !matchVolt) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price-asc") return a.basePriceEGP - b.basePriceEGP;
        if (sortBy === "price-desc") return b.basePriceEGP - a.basePriceEGP;
        if (sortBy === "rating") return b.rating - a.rating;
        if (sortBy === "discount") {
          const dA = a.originalPriceEGP ? a.originalPriceEGP - a.basePriceEGP : 0;
          const dB = b.originalPriceEGP ? b.originalPriceEGP - b.basePriceEGP : 0;
          return dB - dA;
        }
        // Default "featured" order respects admin-defined display order (orderIndex)
        const orderA = a.orderIndex ?? Number.MAX_SAFE_INTEGER;
        const orderB = b.orderIndex ?? Number.MAX_SAFE_INTEGER;
        if (orderA !== orderB) return orderA - orderB;
        return (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0);
      });
  }, [industrialProducts, selectedCategory, selectedVoltage, selectedGrade, dealsOnly, search, sortBy]);

  const hasActiveFilters =
    selectedCategory !== "all" ||
    selectedVoltage !== "all" ||
    selectedGrade !== "all" ||
    dealsOnly ||
    search.trim() !== "";

  const clearAllFilters = () => {
    setSelectedCategory("all");
    setSelectedVoltage("all");
    setSelectedGrade("all");
    setDealsOnly(false);
    setSearch("");
  };

  return (
    <section id="catalog" className="py-16 scroll-mt-20 border-b border-border/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-surface px-4 py-1.5 text-xs font-bold text-primary shadow-glow">
            <Boxes className="size-3.5 text-gold" />
            <span>
              {lang === "ar"
                ? "كتالوج المعدات والماكينات الصناعية"
                : "Industrial Machinery & Hardware Catalog"}
            </span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            {lang === "ar"
              ? "استكشف منتجاتنا وماكيناتنا الصناعية المعتمدة"
              : "Explore Certified Industrial Products & Machines"}
          </h2>

          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {lang === "ar"
              ? "تصفح منظمات الجهد ثلاثية الطور، أنظمة UPS، لوحات الأتمتة PLC، مغيرات السرعة VFD، ضواغط الهواء، المضخات، ماكينات اللحام، وخطوط التعبئة بضمان رسمي داخل مصر."
              : "Browse 3-phase servo stabilizers, online UPS units, PLC automation panels, VFD drives, rotary screw compressors, pumps, welding rigs, and packaging conveyors with certified Egyptian warranty."}
          </p>
        </div>

        {/* Category Navigation */}
        <div className="mb-6">
          <ProductsCategoryNav
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            categoryCounts={categoryCounts}
          />
        </div>

        {/* Search, Sort & Filter Toolbar */}
        <div className="glass rounded-3xl p-4 sm:p-5 border border-border/80 mb-8 space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute start-3.5 top-3.5 size-4 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  lang === "ar"
                    ? "ابحث باسم الماكينة، الفئة، كود SKU، أو الجهد (مثال: 380V أو PLC أو UPS)..."
                    : "Search by machine name, SKU, category, or voltage (e.g. VFD, 380V, UPS)..."
                }
                className="w-full rounded-2xl border border-input bg-surface/80 ps-10 pe-9 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:shadow-glow transition-all"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute end-3 top-3 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="flex-1 sm:flex-initial rounded-2xl border border-input bg-surface/90 px-3.5 py-2.5 text-xs font-bold text-foreground outline-none focus:border-primary cursor-pointer"
              >
                <option value="featured">
                  {lang === "ar" ? "الأكثر تميزاً" : "Featured & Popular"}
                </option>
                <option value="price-asc">
                  {lang === "ar" ? "السعر: من الأقل للأعلى" : "Price: Low to High"}
                </option>
                <option value="price-desc">
                  {lang === "ar" ? "السعر: من الأعلى للأقل" : "Price: High to Low"}
                </option>
                <option value="discount">
                  {lang === "ar" ? "أكبر نسبة خصم" : "Largest Discount"}
                </option>
                <option value="rating">
                  {lang === "ar" ? "الأعلى تقييماً" : "Highest Rated"}
                </option>
              </select>

              <button
                onClick={() => setShowFiltersMobile(!showFiltersMobile)}
                className={`flex sm:hidden items-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-xs font-bold border transition-colors ${
                  showFiltersMobile
                    ? "bg-primary text-background border-primary"
                    : "bg-surface border-border text-foreground"
                }`}
              >
                <SlidersHorizontal className="size-4" />
                <span>{lang === "ar" ? "تصفية" : "Filter"}</span>
              </button>
            </div>
          </div>

          {/* Secondary Filters */}
          <div
            className={`grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 pt-2 border-t border-border/40 ${
              showFiltersMobile ? "block" : "hidden sm:flex"
            }`}
          >
            {/* Voltage Phase */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold text-muted-foreground me-1 hidden lg:inline">
                {lang === "ar" ? "الجهد:" : "Voltage:"}
              </span>
              <select
                value={selectedVoltage}
                onChange={(e) => setSelectedVoltage(e.target.value)}
                className="rounded-xl border border-input bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground outline-none focus:border-primary cursor-pointer w-full sm:w-auto"
              >
                <option value="all">{lang === "ar" ? "كل الجهود" : "All Voltages"}</option>
                <option value="380V 3-Phase">380V 3-Phase</option>
                <option value="220V 1-Phase">220V 1-Phase</option>
                <option value="Hybrid">Hybrid (Solar/AC/DC)</option>
              </select>
            </div>

            {/* Duty Grade */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold text-muted-foreground me-1 hidden lg:inline">
                {lang === "ar" ? "الفئة:" : "Grade:"}
              </span>
              <select
                value={selectedGrade}
                onChange={(e) => setSelectedGrade(e.target.value)}
                className="rounded-xl border border-input bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground outline-none focus:border-primary cursor-pointer w-full sm:w-auto"
              >
                <option value="all">{lang === "ar" ? "جميع الفئات" : "All Grades"}</option>
                <option value="Standard">{lang === "ar" ? "قياسي" : "Standard"}</option>
                <option value="Heavy Duty">{lang === "ar" ? "خدمة شاقة" : "Heavy Duty"}</option>
                <option value="Industrial Pro">
                  {lang === "ar" ? "صناعي محترف" : "Industrial Pro"}
                </option>
              </select>
            </div>

            {/* Deals Toggle */}
            <button
              onClick={() => setDealsOnly(!dealsOnly)}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border transition-all col-span-2 sm:col-span-1 justify-center sm:justify-start ${
                dealsOnly
                  ? "bg-gold text-slate-950 border-gold shadow-gold"
                  : "bg-surface border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              <Tag className="size-3.5" />
              <span>{lang === "ar" ? "العروض والخصومات فقط" : "Deals & Offers Only"}</span>
            </button>

            {hasActiveFilters && (
              <button
                onClick={clearAllFilters}
                className="text-xs text-primary hover:underline font-semibold ms-auto flex items-center gap-1 col-span-2 sm:col-span-1 justify-center"
              >
                <X className="size-3" />
                <span>{lang === "ar" ? "إعادة تعيين الفلاتر" : "Reset Filters"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Results Counter */}
        <div className="flex items-center justify-between mb-6 text-xs text-muted-foreground px-1">
          <span>
            {lang === "ar"
              ? `عرض ${filteredProducts.length} من أصل ${industrialProducts.length} منتج ومعدة صناعية`
              : `Showing ${filteredProducts.length} of ${industrialProducts.length} industrial products`}
          </span>
          <span className="hidden sm:inline text-primary">
            {lang === "ar"
              ? "الأسعار بالجنيه المصري (EGP) • تتوفر فواتير ضريبية للشركات"
              : "Prices in EGP • B2B Tax Invoices Available"}
          </span>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="glass rounded-3xl p-12 text-center border border-border/80 max-w-lg mx-auto">
            <Search className="size-10 text-muted-foreground mx-auto mb-3 opacity-40" />
            <h3 className="text-base font-bold text-foreground">
              {lang === "ar"
                ? "لا توجد منتجات مطابقة لبحثك"
                : "No products match your search"}
            </h3>
            <p className="text-xs text-muted-foreground mt-1 mb-4 leading-relaxed">
              {lang === "ar"
                ? "جرّب إزالة الفلاتر أو البحث بكلمات مثل 'UPS' أو 'PLC' أو '380V' أو 'ضاغط'."
                : "Try clearing filters or searching for 'UPS', 'PLC', 'VFD', or 'Compressor'."}
            </p>
            <button
              onClick={clearAllFilters}
              className="rounded-full bg-primary px-5 py-2 text-xs font-bold text-background shadow-glow"
            >
              {lang === "ar" ? "عرض جميع المنتجات" : "View All Products"}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((prod) => (
              <ProductCard
                key={prod.id}
                product={prod}
                onQuickView={(p) => setQuickViewProduct(p)}
              />
            ))}
          </div>
        )}
      </div>

      <ProductDetailsModal
        product={quickViewProduct}
        isOpen={!!quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onRequestQuote={onRequestQuote}
      />
    </section>
  );
}
