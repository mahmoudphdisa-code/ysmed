import { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import {
  Factory,
  CheckCircle2,
  X,
  Tag,
  Search,
  Plus,
  Edit,
  Trash2,
  Check,
  Eye,
  EyeOff,
  Star,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  ArrowUpToLine,
  GripVertical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import {
  industrialCategories,
  type VoltagePhase,
  type IndustrialGrade,
} from "@/data/industrialProductsData";
import {
  mapDbRowToIndustrialProduct,
  saveLocalIndustrialProducts,
  type ManagedIndustrialProduct,
} from "@/hooks/useIndustrialProducts";
import { MultiImageManager } from "./MultiImageManager";
import industryImg from "@/assets/industry.jpg";

interface IndustrialStoreTabProps {
  products: ManagedIndustrialProduct[];
  setProducts: React.Dispatch<React.SetStateAction<ManagedIndustrialProduct[]>>;
  dbConnected: boolean;
  createModalOpen: boolean;
  setCreateModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

interface ProductFormState {
  slug: string;
  sku: string;
  title_en: string;
  title_ar: string;
  category: string;
  category_name_en: string;
  category_name_ar: string;
  description_en: string;
  description_ar: string;
  power_rating: string;
  protection_rating: string;
  certification: string;
  base_price_egp: number;
  original_price_egp: number | undefined;
  stock_quantity: number;
  voltage: VoltagePhase;
  grade: IndustrialGrade;
  images: string[];
  in_stock: boolean;
  is_popular: boolean;
  is_deal: boolean;
  is_hidden: boolean;
}

const DEFAULT_FORM: ProductFormState = {
  slug: "",
  sku: "",
  title_en: "",
  title_ar: "",
  category: "stabilizers",
  category_name_en: "Voltage Stabilizers",
  category_name_ar: "منظمات الجهد",
  description_en: "",
  description_ar: "",
  power_rating: "15 – 50 kVA",
  protection_rating: "IP54",
  certification: "CE • ISO 9001",
  base_price_egp: 15000,
  original_price_egp: undefined,
  stock_quantity: 10,
  voltage: "380V 3-Phase",
  grade: "Heavy Duty",
  images: [],
  in_stock: true,
  is_popular: false,
  is_deal: false,
  is_hidden: false,
};

export function IndustrialStoreTab({
  products,
  setProducts,
  dbConnected,
  createModalOpen,
  setCreateModalOpen,
}: IndustrialStoreTabProps) {
  const { t, tl, lang } = useI18n();

  // Filters
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [voltageFilter, setVoltageFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "in_stock" | "out_of_stock" | "deals" | "hidden"
  >("all");

  // Inline quick price editor
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editingPriceVal, setEditingPriceVal] = useState<number>(0);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  // Add/Edit Modal state
  const [editingProduct, setEditingProduct] = useState<ManagedIndustrialProduct | null>(null);
  const [form, setForm] = useState<ProductFormState>(DEFAULT_FORM);

  // Reset form when opened fresh via the top dashboard button
  useEffect(() => {
    if (createModalOpen && !editingProduct) {
      setForm({
        ...DEFAULT_FORM,
        slug: `ysmed-ind-${Date.now().toString(36)}`,
        sku: `YSM-IND-${Date.now().toString().slice(-4)}`,
        images: [],
      });
    }
  }, [createModalOpen, editingProduct]);

  const updateList = (updater: (prev: ManagedIndustrialProduct[]) => ManagedIndustrialProduct[]) => {
    setProducts((prev) => {
      const next = updater(prev);
      saveLocalIndustrialProducts(next);
      return next;
    });
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (voltageFilter !== "all" && p.voltage !== voltageFilter) return false;
      if (statusFilter === "in_stock" && !p.inStock) return false;
      if (statusFilter === "out_of_stock" && p.inStock) return false;
      if (
        statusFilter === "deals" &&
        !(p.isDeal || (p.originalPriceEGP && p.originalPriceEGP > p.basePriceEGP))
      ) {
        return false;
      }
      if (statusFilter === "hidden" && !p.isHidden) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          p.title.en.toLowerCase().includes(q) ||
          p.title.ar.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          p.categoryName.en.toLowerCase().includes(q) ||
          p.categoryName.ar.toLowerCase().includes(q) ||
          p.voltage.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [products, categoryFilter, voltageFilter, statusFilter, search]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm({
      ...DEFAULT_FORM,
      slug: `ysmed-ind-${Date.now().toString(36)}`,
      sku: `YSM-IND-${Date.now().toString().slice(-4)}`,
      images: [],
    });
    setCreateModalOpen(true);
  };

  const openEditModal = (prod: ManagedIndustrialProduct) => {
    setEditingProduct(prod);
    setForm({
      slug: prod.slug,
      sku: prod.sku,
      title_en: prod.title.en,
      title_ar: prod.title.ar,
      category: prod.category,
      category_name_en: prod.categoryName.en,
      category_name_ar: prod.categoryName.ar,
      description_en: prod.description.en,
      description_ar: prod.description.ar,
      power_rating: prod.specs.powerRating,
      protection_rating: prod.specs.protectionRating,
      certification: prod.specs.certification,
      base_price_egp: prod.basePriceEGP,
      original_price_egp: prod.originalPriceEGP,
      stock_quantity: prod.stockQuantity ?? (prod.inStock ? 10 : 0),
      voltage: prod.voltage,
      grade: prod.grade,
      images: Array.isArray(prod.images) ? [...prod.images] : [],
      in_stock: prod.inStock,
      is_popular: Boolean(prod.isPopular),
      is_deal: Boolean(prod.isDeal),
      is_hidden: Boolean(prod.isHidden),
    });
    setCreateModalOpen(true);
  };

  const closeModal = () => {
    setCreateModalOpen(false);
    setEditingProduct(null);
  };

  const handleSaveProduct = async () => {
    if (!form.title_en.trim() || !form.title_ar.trim()) {
      toast.error(
        lang === "ar"
          ? "يرجى كتابة اسم المنتج بالعربية والإنجليزية"
          : "Please enter product title in both Arabic and English"
      );
      return;
    }
    if (!form.base_price_egp || form.base_price_egp <= 0) {
      toast.error(
        lang === "ar" ? "يرجى إدخال سعر بيع صحيح بالجنيه" : "Please enter a valid price in EGP"
      );
      return;
    }

    const stockQty = Math.max(0, Number(form.stock_quantity) || 0);
    const isPositiveStock = stockQty > 0 && form.in_stock;
    const slugVal = form.slug.trim() || `ysmed-ind-${Date.now().toString(36)}`;
    const skuVal = form.sku.trim() || `YSM-IND-${Date.now().toString().slice(-4)}`;
    const origPrice =
      form.original_price_egp && form.original_price_egp > 0
        ? Math.round(Number(form.original_price_egp))
        : null;
    const basePrice = Math.round(Number(form.base_price_egp));
    const imageArr = form.images.length > 0 ? form.images : [industryImg];

    const payload = {
      slug: slugVal,
      sku: skuVal,
      title_en: form.title_en.trim(),
      title_ar: form.title_ar.trim(),
      category: form.category,
      category_name_en: form.category_name_en,
      category_name_ar: form.category_name_ar,
      description_en: form.description_en.trim(),
      description_ar: form.description_ar.trim(),
      specs: {
        powerRating: form.power_rating.trim() || "—",
        protectionRating: form.protection_rating.trim() || "IP54",
        certification: form.certification.trim() || "CE • ISO 9001",
      },
      base_price_egp: basePrice,
      original_price_egp: origPrice,
      stock_quantity: stockQty,
      voltage: form.voltage,
      grade: form.grade,
      images: imageArr,
      in_stock: isPositiveStock,
      is_popular: form.is_popular,
      is_deal: form.is_deal,
      is_hidden: form.is_hidden,
      updated_at: new Date().toISOString(),
    };

    try {
      if (editingProduct) {
        const { error } = await supabase
          .from("industrial_products" as any)
          .update(payload)
          .eq("id", editingProduct.id);

        if (error) {
          console.warn("Industrial DB update fallback to local:", error.message);
        }

        updateList((prev) =>
          prev.map((p) =>
            p.id === editingProduct.id
              ? {
                  ...p,
                  slug: payload.slug,
                  sku: payload.sku,
                  title: { en: payload.title_en, ar: payload.title_ar },
                  category: payload.category,
                  categoryName: { en: payload.category_name_en, ar: payload.category_name_ar },
                  description: { en: payload.description_en, ar: payload.description_ar },
                  specs: {
                    ...p.specs,
                    powerRating: payload.specs.powerRating,
                    protectionRating: payload.specs.protectionRating,
                    certification: payload.specs.certification,
                    voltage: payload.voltage,
                  },
                  basePriceEGP: payload.base_price_egp,
                  originalPriceEGP: payload.original_price_egp ?? undefined,
                  voltage: payload.voltage,
                  grade: payload.grade,
                  images: payload.images,
                  inStock: isPositiveStock,
                  stockQuantity: stockQty,
                  isPopular: payload.is_popular,
                  isDeal: payload.is_deal,
                  isHidden: payload.is_hidden,
                }
              : p
          )
        );
        toast.success(
          lang === "ar"
            ? "تم تحديث المنتج والعروض بنجاح!"
            : "Industrial product & offer updated!"
        );
      } else {
        const { data, error } = await supabase
          .from("industrial_products" as any)
          .insert({ ...payload, order_index: products.length + 1 })
          .select()
          .maybeSingle();

        if (error || !data) {
          const newProd: ManagedIndustrialProduct = {
            id: `ind-${Date.now()}`,
            slug: payload.slug,
            sku: payload.sku,
            title: { en: payload.title_en, ar: payload.title_ar },
            category: payload.category,
            categoryName: { en: payload.category_name_en, ar: payload.category_name_ar },
            description: { en: payload.description_en, ar: payload.description_ar },
            features: [
              {
                en: "Certified heavy-duty industrial equipment",
                ar: "معدات صناعية معتمدة للخدمة الشاقة",
              },
            ],
            specs: {
              powerRating: payload.specs.powerRating,
              voltage: payload.voltage,
              protectionRating: payload.specs.protectionRating,
              certification: payload.specs.certification,
              warranty: { en: "1–2 Years Official Warranty", ar: "ضمان رسمي من سنة إلى سنتين" },
              origin: { en: "YSMED Industrial Supply", ar: "توريد YSMED الصناعي" },
            },
            basePriceEGP: payload.base_price_egp,
            originalPriceEGP: payload.original_price_egp ?? undefined,
            images: payload.images,
            voltage: payload.voltage,
            grade: payload.grade,
            inStock: isPositiveStock,
            stockQuantity: stockQty,
            isPopular: payload.is_popular,
            isDeal: payload.is_deal,
            isHidden: payload.is_hidden,
            rating: 5.0,
            reviewsCount: 1,
          };
          updateList((prev) => [newProd, ...prev]);
        } else {
          updateList((prev) => [mapDbRowToIndustrialProduct(data), ...prev]);
        }
        toast.success(
          lang === "ar"
            ? "تمت إضافة المنتج الصناعي الجديد بنجاح!"
            : "New industrial product added!"
        );
      }
      closeModal();
    } catch (err) {
      console.error("Save industrial product error:", err);
      toast.error(err instanceof Error ? err.message : "Error saving product");
    }
  };

  const persistOrder = async (ordered: ManagedIndustrialProduct[], msg?: string) => {
    const normalized = ordered.map((p, idx) => ({ ...p, orderIndex: idx + 1 }));
    updateList(() => normalized);

    try {
      const results = await Promise.all(
        normalized.map((p, idx) =>
          supabase
            .from("industrial_products" as any)
            .update({ order_index: idx + 1, updated_at: new Date().toISOString() })
            .eq("id", p.id)
        )
      );
      const firstErr = results.find((r) => r.error)?.error;
      if (firstErr) console.warn("Industrial order DB warning:", firstErr.message);

      toast.success(
        msg ||
          (lang === "ar"
            ? "تم تحديث ترتيب المنتجات على الموقع!"
            : "Product display order updated!")
      );
    } catch (e) {
      console.error("Industrial reorder error:", e);
    }
  };

  const handleMoveProduct = (id: string, target: "up" | "down" | "top") => {
    const idx = products.findIndex((p) => p.id === id);
    if (idx === -1) return;
    const next = [...products];
    const [item] = next.splice(idx, 1);
    if (!item) return;

    if (target === "top") {
      if (idx === 0) return;
      next.unshift(item);
    } else if (target === "up") {
      if (idx === 0) return;
      next.splice(idx - 1, 0, item);
    } else {
      if (idx >= products.length - 1) return;
      next.splice(idx + 1, 0, item);
    }

    void persistOrder(
      next,
      target === "top"
        ? lang === "ar"
          ? `تم نقل "${item.title.ar}" إلى أول القائمة (#1)`
          : `Moved "${item.title.en}" to first position (#1)`
        : undefined
    );
  };

  const handleDropProduct = (targetId: string) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }
    const fromIdx = products.findIndex((p) => p.id === draggedId);
    const toIdx = products.findIndex((p) => p.id === targetId);
    setDraggedId(null);
    if (fromIdx === -1 || toIdx === -1) return;

    const next = [...products];
    const [moved] = next.splice(fromIdx, 1);
    if (!moved) return;
    next.splice(toIdx, 0, moved);
    void persistOrder(next);
  };

  const handleToggleStock = async (prod: ManagedIndustrialProduct) => {
    const nextInStock = !prod.inStock;
    const newQty = nextInStock ? (prod.stockQuantity && prod.stockQuantity > 0 ? prod.stockQuantity : 10) : 0;

    updateList((prev) =>
      prev.map((p) => (p.id === prod.id ? { ...p, inStock: nextInStock, stockQuantity: newQty } : p))
    );

    const { error } = await supabase
      .from("industrial_products" as any)
      .update({ in_stock: nextInStock, stock_quantity: newQty, updated_at: new Date().toISOString() })
      .eq("id", prod.id);

    if (error) console.warn("Industrial toggle stock DB warning:", error.message);

    toast.success(
      nextInStock
        ? lang === "ar"
          ? `تم تعديل "${prod.title.ar}" إلى متوفر (${newQty})`
          : `"${prod.title.en}" marked In Stock (${newQty})`
        : lang === "ar"
        ? `تم تعديل "${prod.title.ar}" إلى غير متوفر`
        : `"${prod.title.en}" marked Out of Stock`
    );
  };

  const handleQuickStockAdjust = async (prod: ManagedIndustrialProduct, delta: number) => {
    const current = prod.stockQuantity ?? (prod.inStock ? 10 : 0);
    const newQty = Math.max(0, current + delta);
    const nextInStock = newQty > 0;

    updateList((prev) =>
      prev.map((p) => (p.id === prod.id ? { ...p, stockQuantity: newQty, inStock: nextInStock } : p))
    );

    const { error } = await supabase
      .from("industrial_products" as any)
      .update({ stock_quantity: newQty, in_stock: nextInStock, updated_at: new Date().toISOString() })
      .eq("id", prod.id);
    if (error) console.warn("Industrial stock adjust warning:", error.message);
  };

  const handleInlinePriceSave = async (id: string, newPrice: number) => {
    if (newPrice <= 0) return;
    updateList((prev) =>
      prev.map((p) => (p.id === id ? { ...p, basePriceEGP: Math.round(newPrice) } : p))
    );
    setEditingPriceId(null);

    const { error } = await supabase
      .from("industrial_products" as any)
      .update({ base_price_egp: Math.round(newPrice), updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) console.warn("Industrial price save warning:", error.message);

    toast.success(lang === "ar" ? "تم تحديث السعر فورياً!" : "Price updated instantly!");
  };

  const handleToggleDeal = async (prod: ManagedIndustrialProduct) => {
    const nextDeal = !prod.isDeal;
    updateList((prev) => prev.map((p) => (p.id === prod.id ? { ...p, isDeal: nextDeal } : p)));

    const { error } = await supabase
      .from("industrial_products" as any)
      .update({ is_deal: nextDeal, updated_at: new Date().toISOString() })
      .eq("id", prod.id);
    if (error) console.warn("Industrial deal toggle warning:", error.message);

    toast.success(
      nextDeal
        ? lang === "ar"
          ? "تم تفعيل العرض الخاص لهذا المنتج"
          : "Special offer enabled for product"
        : lang === "ar"
        ? "تم إيقاف العرض الخاص"
        : "Special offer removed"
    );
  };

  const handleTogglePopular = async (prod: ManagedIndustrialProduct) => {
    const nextPop = !prod.isPopular;
    updateList((prev) => prev.map((p) => (p.id === prod.id ? { ...p, isPopular: nextPop } : p)));

    const { error } = await supabase
      .from("industrial_products" as any)
      .update({ is_popular: nextPop, updated_at: new Date().toISOString() })
      .eq("id", prod.id);
    if (error) console.warn("Industrial popular toggle warning:", error.message);
  };

  const handleToggleVisibility = async (prod: ManagedIndustrialProduct) => {
    const nextHidden = !prod.isHidden;
    updateList((prev) =>
      prev.map((p) => (p.id === prod.id ? { ...p, isHidden: nextHidden } : p))
    );

    const { error } = await supabase
      .from("industrial_products" as any)
      .update({ is_hidden: nextHidden, updated_at: new Date().toISOString() })
      .eq("id", prod.id);
    if (error) console.warn("Industrial visibility toggle warning:", error.message);

    toast.success(
      nextHidden
        ? lang === "ar"
          ? "تم إخفاء المنتج من صفحة المنتجات"
          : "Product hidden from storefront"
        : lang === "ar"
        ? "تم إظهار المنتج في صفحة المنتجات"
        : "Product is now visible on storefront"
    );
  };

  const handleDeleteProduct = async (prod: ManagedIndustrialProduct) => {
    const confirmed = window.confirm(
      lang === "ar"
        ? `هل أنت متأكد من حذف "${prod.title.ar}" نهائياً؟`
        : `Are you sure you want to delete "${prod.title.en}"?`
    );
    if (!confirmed) return;

    updateList((prev) => prev.filter((p) => p.id !== prod.id));

    const { error } = await supabase
      .from("industrial_products" as any)
      .delete()
      .eq("id", prod.id);
    if (error) console.warn("Industrial delete warning:", error.message);

    toast.success(lang === "ar" ? "تم حذف المنتج بنجاح" : "Product deleted successfully");
  };

  const activeDealsCount = products.filter(
    (p) => p.isDeal || (p.originalPriceEGP && p.originalPriceEGP > p.basePriceEGP)
  ).length;

  return (
    <div className="mt-6 space-y-6">
      {/* Optional notice if Supabase table isn't migrated yet */}
      {!dbConnected && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-300">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <p>
            {lang === "ar"
              ? "جدول industrial_products غير مفعّل بعد في قاعدة البيانات — يتم حفظ التعديلات محلياً وتحديث صفحة المنتجات فوراً في هذا المتصفح. طبّق ملف drizzle/migrations/0009_industrial_products.sql للمزامنة السحابية الكاملة."
              : "Table public.industrial_products is not migrated in Supabase yet — edits save locally and update /products instantly in this browser. Run drizzle/migrations/0009_industrial_products.sql to enable full cloud sync."}
          </p>
        </div>
      )}

      {/* Quick Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass rounded-2xl p-4 border border-border/80 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">
              {lang === "ar" ? "إجمالي المنتجات الصناعية" : "Total Products"}
            </p>
            <p className="text-2xl font-black text-foreground mt-1">{products.length}</p>
          </div>
          <Factory className="size-8 text-primary opacity-60" />
        </div>

        <div className="glass rounded-2xl p-4 border border-border/80 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">
              {lang === "ar" ? "متوفر بالمخزن" : "In Stock"}
            </p>
            <p className="text-2xl font-black text-emerald-400 mt-1">
              {products.filter((p) => p.inStock).length}
            </p>
          </div>
          <CheckCircle2 className="size-8 text-emerald-400 opacity-60" />
        </div>

        <div className="glass rounded-2xl p-4 border border-border/80 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">
              {lang === "ar" ? "غير متوفر" : "Out of Stock"}
            </p>
            <p className="text-2xl font-black text-rose-400 mt-1">
              {products.filter((p) => !p.inStock).length}
            </p>
          </div>
          <X className="size-8 text-rose-400 opacity-60" />
        </div>

        <div className="glass rounded-2xl p-4 border border-border/80 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">
              {lang === "ar" ? "العروض والخصومات النشطة" : "Active Deals & Offers"}
            </p>
            <p className="text-2xl font-black text-gold mt-1">{activeDealsCount}</p>
          </div>
          <Tag className="size-8 text-gold opacity-60" />
        </div>
      </div>

      {/* Filters & Actions */}
      <div className="glass rounded-3xl p-5 border border-border/80 space-y-4">
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-5">
            <Search className="absolute start-3.5 top-3.5 size-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                lang === "ar"
                  ? "بحث باسم الماكينة، كود SKU، التصنيف، أو الجهد..."
                  : "Search by product name, SKU, category, voltage..."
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

          <div className="sm:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-2xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary cursor-pointer"
            >
              <option value="all">{lang === "ar" ? "جميع التصنيفات" : "All Categories"}</option>
              {industrialCategories
                .filter((c) => c.id !== "all")
                .map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {tl(cat.name)}
                  </option>
                ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <select
              value={voltageFilter}
              onChange={(e) => setVoltageFilter(e.target.value)}
              className="w-full rounded-2xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary cursor-pointer"
            >
              <option value="all">{lang === "ar" ? "كل الجهود" : "All Voltages"}</option>
              <option value="380V 3-Phase">380V 3-Phase</option>
              <option value="220V 1-Phase">220V 1-Phase</option>
              <option value="Hybrid">Hybrid</option>
              <option value="24V DC">24V DC</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="w-full rounded-2xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary cursor-pointer"
            >
              <option value="all">{lang === "ar" ? "كل الحالات" : "All Status"}</option>
              <option value="in_stock">{lang === "ar" ? "متوفر بالمخزن" : "In Stock"}</option>
              <option value="out_of_stock">{lang === "ar" ? "غير متوفر" : "Out of Stock"}</option>
              <option value="deals">{lang === "ar" ? "العروض فقط" : "Deals & Offers"}</option>
              <option value="hidden">{lang === "ar" ? "مخفي" : "Hidden"}</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/40">
          <p className="text-xs text-muted-foreground">
            {lang === "ar"
              ? `عرض ${filteredProducts.length} منتج (${products.filter((p) => p.inStock).length} متوفر • ${activeDealsCount} عرض خاص)`
              : `Showing ${filteredProducts.length} products (${products.filter((p) => p.inStock).length} in stock • ${activeDealsCount} active offers) • Drag rows or use arrows to sort`}
          </p>

          <Button
            variant="gold"
            size="sm"
            onClick={openCreateModal}
            className="rounded-xl flex items-center gap-2 shadow-glow text-xs"
          >
            <Plus className="size-4" />
            <span>{t("addIndustrialProduct")}</span>
          </Button>
        </div>
      </div>

      {/* Products & Offers Table */}
      <div className="glass overflow-hidden rounded-3xl border border-border/80">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-border/80 bg-surface/80 text-muted-foreground">
              <tr>
                <th className="p-4 text-start font-semibold whitespace-nowrap">
                  {lang === "ar" ? "الترتيب" : "Order"}
                </th>
                <th className="p-4 text-start font-semibold">
                  {lang === "ar" ? "المنتج والتصنيف" : "Product & Category"}
                </th>
                <th className="p-4 text-start font-semibold">
                  {lang === "ar" ? "الجهد / الفئة" : "Voltage / Grade"}
                </th>
                <th className="p-4 text-start font-semibold">
                  {lang === "ar" ? "سعر البيع (ج.م)" : "Price (EGP)"}
                </th>
                <th className="p-4 text-start font-semibold">
                  {lang === "ar" ? "الخصم" : "Discount"}
                </th>
                <th className="p-4 text-start font-semibold">
                  {lang === "ar" ? "المخزن" : "Stock"}
                </th>
                <th className="p-4 text-start font-semibold">
                  {lang === "ar" ? "العروض والشارات" : "Offers & Badges"}
                </th>
                <th className="p-4 text-end font-semibold">
                  {lang === "ar" ? "الإجراءات" : "Actions"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-muted-foreground">
                    <Factory className="size-10 mx-auto mb-3 opacity-30 text-primary" />
                    <p className="text-sm font-semibold text-foreground">
                      {lang === "ar"
                        ? "لم يتم العثور على منتجات صناعية مطابقة."
                        : "No industrial products match your filters."}
                    </p>
                    <Button
                      variant="hero"
                      size="sm"
                      onClick={openCreateModal}
                      className="mt-4 rounded-xl text-xs"
                    >
                      <Plus className="size-3.5 me-1" />
                      {t("addIndustrialProduct")}
                    </Button>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((prod) => {
                  const isEditingPrice = editingPriceId === prod.id;
                  const hasDiscount = Boolean(
                    prod.originalPriceEGP && prod.originalPriceEGP > prod.basePriceEGP
                  );
                  const discountPct =
                    hasDiscount && prod.originalPriceEGP
                      ? Math.round(
                          ((prod.originalPriceEGP - prod.basePriceEGP) / prod.originalPriceEGP) *
                            100
                        )
                      : 0;

                  const fullIdx = products.findIndex((p) => p.id === prod.id);
                  return (
                    <tr
                      key={prod.id}
                      draggable
                      onDragStart={() => setDraggedId(prod.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleDropProduct(prod.id)}
                      onDragEnd={() => setDraggedId(null)}
                      className={`transition-colors hover:bg-surface/40 ${
                        prod.isHidden ? "opacity-60" : ""
                      } ${draggedId === prod.id ? "bg-primary/10 ring-1 ring-inset ring-primary/40" : ""}`}
                    >
                      {/* Display Order Controls */}
                      <td className="p-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span
                            title={lang === "ar" ? "اسحب لإعادة الترتيب" : "Drag to reorder"}
                            className="cursor-grab active:cursor-grabbing text-muted-foreground/60 hover:text-primary"
                          >
                            <GripVertical className="size-4" />
                          </span>
                          <span className="inline-flex min-w-[26px] items-center justify-center rounded-md bg-surface border border-border px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary">
                            #{fullIdx + 1}
                          </span>
                          <div className="flex flex-col gap-0.5">
                            <button
                              type="button"
                              disabled={fullIdx <= 0}
                              onClick={() => handleMoveProduct(prod.id, "up")}
                              title={lang === "ar" ? "تحريك لأعلى" : "Move up"}
                              className="rounded p-0.5 text-muted-foreground hover:bg-surface hover:text-primary disabled:opacity-25"
                            >
                              <ArrowUp className="size-3" />
                            </button>
                            <button
                              type="button"
                              disabled={fullIdx >= products.length - 1}
                              onClick={() => handleMoveProduct(prod.id, "down")}
                              title={lang === "ar" ? "تحريك لأسفل" : "Move down"}
                              className="rounded p-0.5 text-muted-foreground hover:bg-surface hover:text-primary disabled:opacity-25"
                            >
                              <ArrowDown className="size-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            disabled={fullIdx <= 0}
                            onClick={() => handleMoveProduct(prod.id, "top")}
                            title={lang === "ar" ? "تثبيت كأول منتج (#1)" : "Move to top (#1)"}
                            className="rounded-md p-1 text-muted-foreground hover:bg-gold/15 hover:text-gold disabled:opacity-25"
                          >
                            <ArrowUpToLine className="size-3.5" />
                          </button>
                        </div>
                      </td>

                      {/* Product info */}
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={prod.images[0] || industryImg}
                            alt={tl(prod.title)}
                            className="size-12 rounded-xl object-cover border border-border/80 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate max-w-xs">
                              {tl(prod.title)}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-0.5">
                              <span className="text-[11px] text-primary">
                                {tl(prod.categoryName)}
                              </span>
                              <span className="text-[10px] text-muted-foreground font-mono">
                                {prod.sku}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Voltage & Grade */}
                      <td className="p-4">
                        <div className="space-y-1">
                          <span className="inline-block rounded-lg bg-surface px-2.5 py-0.5 text-[11px] font-bold text-foreground border border-border whitespace-nowrap">
                            {prod.voltage}
                          </span>
                          <span className="block text-[10px] text-muted-foreground">
                            {prod.grade}
                          </span>
                        </div>
                      </td>

                      {/* Price inline editor */}
                      <td className="p-4">
                        {isEditingPrice ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              value={editingPriceVal}
                              onChange={(e) => setEditingPriceVal(Number(e.target.value))}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleInlinePriceSave(prod.id, editingPriceVal);
                                if (e.key === "Escape") setEditingPriceId(null);
                              }}
                              className="w-24 rounded-lg border border-primary bg-surface px-2 py-1 text-xs font-bold text-foreground outline-none"
                              autoFocus
                            />
                            <button
                              onClick={() => handleInlinePriceSave(prod.id, editingPriceVal)}
                              className="size-7 rounded-lg bg-primary text-background flex items-center justify-center hover:opacity-90"
                              title="Save Price"
                            >
                              <Check className="size-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingPriceId(null)}
                              className="size-7 rounded-lg bg-surface text-muted-foreground flex items-center justify-center hover:text-foreground"
                              title="Cancel"
                            >
                              <X className="size-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 whitespace-nowrap">
                            <span className="font-black text-sm text-foreground">
                              {prod.basePriceEGP.toLocaleString()} {lang === "ar" ? "ج.م" : "EGP"}
                            </span>
                            <button
                              onClick={() => {
                                setEditingPriceId(prod.id);
                                setEditingPriceVal(prod.basePriceEGP);
                              }}
                              className="size-6 rounded-md hover:bg-surface flex items-center justify-center text-muted-foreground hover:text-primary transition-colors"
                              title={lang === "ar" ? "تعديل السعر فورياً" : "Edit Price"}
                            >
                              <Edit className="size-3" />
                            </button>
                          </div>
                        )}
                      </td>

                      {/* Original Price / Discount */}
                      <td className="p-4 whitespace-nowrap">
                        {hasDiscount ? (
                          <div className="space-y-0.5">
                            <span className="text-xs text-muted-foreground line-through block">
                              {prod.originalPriceEGP?.toLocaleString()}{" "}
                              {lang === "ar" ? "ج.م" : "EGP"}
                            </span>
                            <span className="inline-block rounded-md bg-emerald-500/15 text-emerald-400 font-bold px-1.5 py-0.5 text-[10px] border border-emerald-500/30">
                              -{discountPct}%
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground/60">—</span>
                        )}
                      </td>

                      {/* Stock & Stepper */}
                      <td className="p-4">
                        <div className="space-y-1.5">
                          <button
                            onClick={() => handleToggleStock(prod)}
                            className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-bold border transition-all whitespace-nowrap ${
                              prod.inStock && (prod.stockQuantity === undefined || prod.stockQuantity > 0)
                                ? prod.stockQuantity !== undefined && prod.stockQuantity <= 4
                                  ? "bg-amber-500/15 text-amber-400 border-amber-500/30 hover:bg-amber-500/25"
                                  : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25"
                                : "bg-rose-500/15 text-rose-400 border-rose-500/30 hover:bg-rose-500/25"
                            }`}
                          >
                            <span
                              className={`size-1.5 rounded-full ${
                                prod.inStock && (prod.stockQuantity === undefined || prod.stockQuantity > 0)
                                  ? prod.stockQuantity !== undefined && prod.stockQuantity <= 4
                                    ? "bg-amber-400 animate-pulse"
                                    : "bg-emerald-400"
                                  : "bg-rose-400"
                              }`}
                            />
                            <span>
                              {!prod.inStock || prod.stockQuantity === 0
                                ? lang === "ar"
                                  ? "نفدت الكمية"
                                  : "Out of Stock"
                                : prod.stockQuantity !== undefined && prod.stockQuantity <= 4
                                ? lang === "ar"
                                  ? `منخفض (${prod.stockQuantity})`
                                  : `Low (${prod.stockQuantity})`
                                : lang === "ar"
                                ? `متوفر (${prod.stockQuantity ?? 10})`
                                : `In Stock (${prod.stockQuantity ?? 10})`}
                            </span>
                          </button>

                          <div className="inline-flex items-center rounded-lg border border-border/60 bg-surface/80 px-1 py-0.5 gap-1 text-[11px]">
                            <button
                              onClick={() => handleQuickStockAdjust(prod, -1)}
                              className="size-5 rounded hover:bg-surface text-muted-foreground hover:text-foreground font-mono flex items-center justify-center font-bold"
                              title="-1"
                            >
                              -
                            </button>
                            <span className="font-mono font-bold text-foreground min-w-[20px] text-center">
                              {prod.stockQuantity ?? (prod.inStock ? 10 : 0)}
                            </span>
                            <button
                              onClick={() => handleQuickStockAdjust(prod, 1)}
                              className="size-5 rounded hover:bg-surface text-muted-foreground hover:text-foreground font-mono flex items-center justify-center font-bold"
                              title="+1"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* Quick Offer / Popular Toggles */}
                      <td className="p-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            onClick={() => handleToggleDeal(prod)}
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold border transition-all ${
                              prod.isDeal
                                ? "bg-gold/20 text-gold border-gold/40"
                                : "bg-surface/50 text-muted-foreground border-border/60 hover:text-foreground"
                            }`}
                            title={lang === "ar" ? "تبديل حالة العرض" : "Toggle Deal / Offer"}
                          >
                            <Tag className="size-2.5" />
                            <span>{lang === "ar" ? "عرض" : "Deal"}</span>
                          </button>

                          <button
                            onClick={() => handleTogglePopular(prod)}
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold border transition-all ${
                              prod.isPopular
                                ? "bg-primary/20 text-primary border-primary/40"
                                : "bg-surface/50 text-muted-foreground border-border/60 hover:text-foreground"
                            }`}
                            title={lang === "ar" ? "تبديل الأكثر طلباً" : "Toggle Popular"}
                          >
                            <Star className="size-2.5" />
                            <span>{lang === "ar" ? "مميز" : "Popular"}</span>
                          </button>

                          {prod.isHidden && (
                            <span className="rounded-md bg-rose-500/15 text-rose-400 border border-rose-500/30 px-1.5 py-0.5 text-[10px] font-bold">
                              {t("hidden")}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="p-4 text-end">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleToggleVisibility(prod)}
                            title={
                              prod.isHidden
                                ? lang === "ar"
                                  ? "إظهار بالموقع"
                                  : "Show on website"
                                : lang === "ar"
                                ? "إخفاء من الموقع"
                                : "Hide from website"
                            }
                            className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-surface hover:text-amber-400"
                          >
                            {prod.isHidden ? (
                              <Eye className="size-4" />
                            ) : (
                              <EyeOff className="size-4" />
                            )}
                          </button>
                          <button
                            onClick={() => openEditModal(prod)}
                            title={lang === "ar" ? "تعديل المنتج" : "Edit product"}
                            className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-surface hover:text-primary"
                          >
                            <Edit className="size-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(prod)}
                            title={lang === "ar" ? "حذف المنتج" : "Delete product"}
                            className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Industrial Product Modal */}
      <Dialog open={createModalOpen} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto glass glow-border rounded-3xl border-border/80 p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
              <Factory className="size-5 text-primary" />
              {editingProduct ? t("editIndustrialProduct") : t("addIndustrialProduct")}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {lang === "ar"
                ? "إدارة تفاصيل الماكينة أو المنتج الصناعي، الأسعار، العروض والخصومات، وحالة المخزون."
                : "Manage industrial equipment details, SKU, EGP pricing, special offers, and inventory."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Titles */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "اسم المنتج بالعربية *" : "Title (Arabic) *"}
                </label>
                <input
                  value={form.title_ar}
                  onChange={(e) => setForm((p) => ({ ...p, title_ar: e.target.value }))}
                  placeholder="مثال: منظم جهد صناعي ثلاثي الطور"
                  className="w-full rounded-xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "اسم المنتج بالإنجليزية *" : "Title (English) *"}
                </label>
                <input
                  value={form.title_en}
                  onChange={(e) => setForm((p) => ({ ...p, title_en: e.target.value }))}
                  placeholder="e.g. 3-Phase Servo Voltage Stabilizer"
                  className="w-full rounded-xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary"
                  dir="ltr"
                />
              </div>
            </div>

            {/* SKU & Slug */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "كود الصنف (SKU)" : "SKU Code"}
                </label>
                <input
                  value={form.sku}
                  onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                  placeholder="YSM-STAB-3P-30"
                  className="w-full rounded-xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary font-mono"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "المعرف (Slug)" : "URL Slug"}
                </label>
                <input
                  value={form.slug}
                  onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                  placeholder="servo-voltage-stabilizer-3ph"
                  className="w-full rounded-xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary font-mono"
                  dir="ltr"
                />
              </div>
            </div>

            {/* Category, Voltage & Grade */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "التصنيف" : "Category"}
                </label>
                <select
                  value={form.category}
                  onChange={(e) => {
                    const catId = e.target.value;
                    const matched = industrialCategories.find((c) => c.id === catId);
                    setForm((p) => ({
                      ...p,
                      category: catId,
                      category_name_en: matched?.name.en || catId,
                      category_name_ar: matched?.name.ar || catId,
                    }));
                  }}
                  className="w-full rounded-xl border border-input bg-surface/80 px-3 py-2.5 text-xs text-foreground outline-none focus:border-primary cursor-pointer"
                >
                  {industrialCategories
                    .filter((c) => c.id !== "all")
                    .map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {tl(cat.name)}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "الجهد الكهربائي" : "Voltage Phase"}
                </label>
                <select
                  value={form.voltage}
                  onChange={(e) => setForm((p) => ({ ...p, voltage: e.target.value as VoltagePhase }))}
                  className="w-full rounded-xl border border-input bg-surface/80 px-3 py-2.5 text-xs text-foreground outline-none focus:border-primary cursor-pointer"
                >
                  <option value="380V 3-Phase">380V 3-Phase</option>
                  <option value="220V 1-Phase">220V 1-Phase</option>
                  <option value="Hybrid">Hybrid (Solar/AC/DC)</option>
                  <option value="24V DC">24V DC</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "فئة التشغيل" : "Duty Grade"}
                </label>
                <select
                  value={form.grade}
                  onChange={(e) => setForm((p) => ({ ...p, grade: e.target.value as IndustrialGrade }))}
                  className="w-full rounded-xl border border-input bg-surface/80 px-3 py-2.5 text-xs text-foreground outline-none focus:border-primary cursor-pointer"
                >
                  <option value="Standard">Standard</option>
                  <option value="Heavy Duty">Heavy Duty</option>
                  <option value="Industrial Pro">Industrial Pro</option>
                </select>
              </div>
            </div>

            {/* Pricing & Stock */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {t("priceEgp")} *
                </label>
                <input
                  type="number"
                  value={form.base_price_egp}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, base_price_egp: Number(e.target.value) }))
                  }
                  className="w-full rounded-xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary font-mono font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {t("originalPriceEgp")} ({lang === "ar" ? "للخصم" : "Offer"})
                </label>
                <input
                  type="number"
                  value={form.original_price_egp || ""}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      original_price_egp: e.target.value ? Number(e.target.value) : undefined,
                    }))
                  }
                  placeholder="33500"
                  className="w-full rounded-xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "الكمية بالمخزن *" : "Stock (Units) *"}
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.stock_quantity}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      stock_quantity: Math.max(0, Number(e.target.value)),
                    }))
                  }
                  className="w-full rounded-xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary font-mono font-bold"
                />
              </div>
            </div>

            {/* Key Specs */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "القدرة المقننة" : "Power Rating"}
                </label>
                <input
                  value={form.power_rating}
                  onChange={(e) => setForm((p) => ({ ...p, power_rating: e.target.value }))}
                  placeholder="15 – 100 kVA"
                  className="w-full rounded-xl border border-input bg-surface/80 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "درجة الحماية" : "IP Rating"}
                </label>
                <input
                  value={form.protection_rating}
                  onChange={(e) => setForm((p) => ({ ...p, protection_rating: e.target.value }))}
                  placeholder="IP54"
                  className="w-full rounded-xl border border-input bg-surface/80 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "الشهادات" : "Certification"}
                </label>
                <input
                  value={form.certification}
                  onChange={(e) => setForm((p) => ({ ...p, certification: e.target.value }))}
                  placeholder="CE • ISO 9001"
                  className="w-full rounded-xl border border-input bg-surface/80 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  dir="ltr"
                />
              </div>
            </div>

            {/* Multiple Images Upload / URL Manager (Optional) */}
            <MultiImageManager
              images={form.images}
              onChange={(imgs) => setForm((p) => ({ ...p, images: imgs }))}
              storageFolder="industrial-products"
              label={
                lang === "ar"
                  ? "صور المنتج (اختياري — يمكنك رفع عدة صور)"
                  : "Product Images (Optional — upload multiple)"
              }
            />

            {/* Status & Offer Flags */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex items-center gap-2 rounded-2xl bg-surface/60 p-3 border border-border/50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.in_stock}
                  onChange={(e) => setForm((p) => ({ ...p, in_stock: e.target.checked }))}
                  className="rounded text-primary focus:ring-primary size-4"
                />
                <span className="text-xs font-semibold text-foreground">{t("inStock")}</span>
              </label>

              <label className="flex items-center gap-2 rounded-2xl bg-surface/60 p-3 border border-border/50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_popular}
                  onChange={(e) => setForm((p) => ({ ...p, is_popular: e.target.checked }))}
                  className="rounded text-primary focus:ring-primary size-4"
                />
                <span className="text-xs font-semibold text-foreground">
                  {lang === "ar" ? "الأكثر طلباً" : "Popular"}
                </span>
              </label>

              <label className="flex items-center gap-2 rounded-2xl bg-surface/60 p-3 border border-border/50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_deal}
                  onChange={(e) => setForm((p) => ({ ...p, is_deal: e.target.checked }))}
                  className="rounded text-primary focus:ring-primary size-4"
                />
                <span className="text-xs font-semibold text-foreground">
                  {lang === "ar" ? "عرض خاص" : "Special Offer"}
                </span>
              </label>

              <label className="flex items-center gap-2 rounded-2xl bg-surface/60 p-3 border border-border/50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_hidden}
                  onChange={(e) => setForm((p) => ({ ...p, is_hidden: e.target.checked }))}
                  className="rounded text-primary focus:ring-primary size-4"
                />
                <span className="text-xs font-semibold text-foreground">
                  {lang === "ar" ? "إخفاء بالموقع" : "Hidden"}
                </span>
              </label>
            </div>

            {/* Descriptions */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "الوصف بالعربية" : "Description (Arabic)"}
                </label>
                <textarea
                  rows={3}
                  value={form.description_ar}
                  onChange={(e) => setForm((p) => ({ ...p, description_ar: e.target.value }))}
                  placeholder="وصف المواصفات والاستخدامات الصناعية..."
                  className="w-full rounded-xl border border-input bg-surface/80 p-3 text-xs text-foreground outline-none focus:border-primary leading-relaxed"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "الوصف بالإنجليزية" : "Description (English)"}
                </label>
                <textarea
                  rows={3}
                  value={form.description_en}
                  onChange={(e) => setForm((p) => ({ ...p, description_en: e.target.value }))}
                  placeholder="Industrial specifications and application highlights..."
                  className="w-full rounded-xl border border-input bg-surface/80 p-3 text-xs text-foreground outline-none focus:border-primary leading-relaxed"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border/40">
            <Button
              variant="outline"
              size="sm"
              onClick={closeModal}
              className="rounded-xl text-xs"
            >
              {t("close")}
            </Button>

            <Button
              variant="hero"
              size="sm"
              onClick={handleSaveProduct}
              className="rounded-xl text-xs shadow-glow flex items-center gap-1.5"
            >
              <Check className="size-4" />
              <span>{lang === "ar" ? "حفظ المنتج والعروض" : "Save Product & Offer"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
