import { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import {
  Package,
  Factory,
  Home,
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Star,
  ArrowUp,
  ArrowDown,
  ArrowUpToLine,
  GripVertical,
  Database,
  HardDrive,
  RotateCcw,
  Tag,
  X,
  CheckCircle2,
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
  smartPackages as initialSmartPackages,
  type SmartPackage,
  type Protocol,
} from "@/data/smartHomesData";
import {
  industrialBundles as initialIndustrialBundles,
  type IndustrialBundle,
  type VoltagePhase,
} from "@/data/industrialProductsData";
import {
  mapDbRowToSmartPackage,
  saveLocalSmartPackages,
  sortSmartPackages,
} from "@/hooks/useSmartPackages";
import {
  mapDbRowToIndustrialBundle,
  saveLocalIndustrialBundles,
  sortIndustrialBundles,
} from "@/hooks/useIndustrialBundles";
import { MultiImageManager } from "./MultiImageManager";
import { SmartPackageCard } from "@/components/smart-homes/SmartPackageCard";
import { IndustrialBundleCard } from "@/components/products/IndustrialBundleCard";
import buildingsImg from "@/assets/buildings.jpg";
import industryImg from "@/assets/industry.jpg";

interface BundlesPackagesTabProps {
  smartPackages: SmartPackage[];
  setSmartPackages: React.Dispatch<React.SetStateAction<SmartPackage[]>>;
  smartPackagesDbConnected: boolean;
  industrialBundles: IndustrialBundle[];
  setIndustrialBundles: React.Dispatch<React.SetStateAction<IndustrialBundle[]>>;
  industrialBundlesDbConnected: boolean;
  createModalOpen: boolean;
  setCreateModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

interface IncludedRow {
  name_en: string;
  name_ar: string;
  quantity: number;
  icon: string;
}

interface FeatureRow {
  en: string;
  ar: string;
}

interface BundleFormState {
  slug: string;
  name_en: string;
  name_ar: string;
  type_en: string;
  type_ar: string;
  segment: "workshop" | "factory" | "energy";
  count: number; // roomsCount or zonesCount
  tagline_en: string;
  tagline_ar: string;
  description_en: string;
  description_ar: string;
  system_type: Protocol;
  voltage_standard: VoltagePhase;
  equipment_price_egp: number;
  service_price_egp: number; // installation or commissioning
  discount_percentage: number;
  is_popular: boolean;
  is_recommended: boolean;
  is_hidden: boolean;
  ideal_for_en: string;
  ideal_for_ar: string;
  images: string[];
  included: IncludedRow[];
  features: FeatureRow[];
}

const DEFAULT_SMART_FORM: BundleFormState = {
  slug: "",
  name_en: "",
  name_ar: "",
  type_en: "Family Apartment",
  type_ar: "شقة عائلية",
  segment: "workshop",
  count: 3,
  tagline_en: "",
  tagline_ar: "",
  description_en: "",
  description_ar: "",
  system_type: "Zigbee",
  voltage_standard: "380V 3-Phase",
  equipment_price_egp: 25000,
  service_price_egp: 4500,
  discount_percentage: 10,
  is_popular: false,
  is_recommended: false,
  is_hidden: false,
  ideal_for_en: "",
  ideal_for_ar: "",
  images: [],
  included: [{ name_en: "Smart Touch Switch (3-Gang)", name_ar: "مفتاح لمس ذكي (3 خطوط)", quantity: 4, icon: "Zap" }],
  features: [{ en: "Full mobile app & voice control", ar: "تحكم كامل عبر الهاتف والأوامر الصوتية" }],
};

const DEFAULT_IND_FORM: BundleFormState = {
  slug: "",
  name_en: "",
  name_ar: "",
  type_en: "Industrial Workshop",
  type_ar: "ورشة صناعية",
  segment: "workshop",
  count: 2,
  tagline_en: "",
  tagline_ar: "",
  description_en: "",
  description_ar: "",
  system_type: "Zigbee",
  voltage_standard: "380V 3-Phase",
  equipment_price_egp: 85000,
  service_price_egp: 12000,
  discount_percentage: 12,
  is_popular: false,
  is_recommended: false,
  is_hidden: false,
  ideal_for_en: "",
  ideal_for_ar: "",
  images: [],
  included: [{ name_en: "Industrial Air Compressor", name_ar: "ضاغط هواء صناعي", quantity: 1, icon: "Factory" }],
  features: [{ en: "CE certified heavy-duty machinery", ar: "معدات للخدمة الشاقة معتمدة CE" }],
};

const DISCOUNT_PRESETS = [0, 5, 10, 15, 20, 25, 30];

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `bundle-${Date.now()}`
  );
}

const isUuid = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

export function BundlesPackagesTab({
  smartPackages,
  setSmartPackages,
  smartPackagesDbConnected,
  industrialBundles,
  setIndustrialBundles,
  industrialBundlesDbConnected,
  createModalOpen,
  setCreateModalOpen,
}: BundlesPackagesTabProps) {
  const { lang, tl } = useI18n();

  const [mode, setMode] = useState<"smart" | "industrial">("smart");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "visible" | "hidden">("all");
  const [subFilter, setSubFilter] = useState<string>("all");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<BundleFormState>(DEFAULT_SMART_FORM);
  const [saving, setSaving] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  // Live View/Preview modal
  const [previewSmart, setPreviewSmart] = useState<SmartPackage | null>(null);
  const [previewInd, setPreviewInd] = useState<IndustrialBundle | null>(null);

  const dbConnected = mode === "smart" ? smartPackagesDbConnected : industrialBundlesDbConnected;

  // Reset form when opened fresh from parent "+ Add Bundle" button
  useEffect(() => {
    if (createModalOpen && !editingId) {
      setForm(mode === "smart" ? DEFAULT_SMART_FORM : DEFAULT_IND_FORM);
    }
  }, [createModalOpen, editingId, mode]);

  const orderedSmart = useMemo(() => sortSmartPackages(smartPackages), [smartPackages]);
  const orderedInd = useMemo(() => sortIndustrialBundles(industrialBundles), [industrialBundles]);

  const filteredSmart = useMemo(() => {
    return orderedSmart.filter((p) => {
      if (statusFilter === "visible" && p.isHidden) return false;
      if (statusFilter === "hidden" && !p.isHidden) return false;
      if (subFilter === "small" && p.roomsCount > 2) return false;
      if (subFilter === "medium" && (p.roomsCount < 3 || p.roomsCount > 4)) return false;
      if (subFilter === "large" && p.roomsCount < 5) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.en.toLowerCase().includes(q) ||
          p.name.ar.toLowerCase().includes(q) ||
          p.propertyType.en.toLowerCase().includes(q) ||
          p.propertyType.ar.toLowerCase().includes(q) ||
          p.systemType.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orderedSmart, statusFilter, subFilter, search]);

  const filteredInd = useMemo(() => {
    return orderedInd.filter((b) => {
      if (statusFilter === "visible" && b.isHidden) return false;
      if (statusFilter === "hidden" && !b.isHidden) return false;
      if (subFilter !== "all" && b.segment !== subFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          b.name.en.toLowerCase().includes(q) ||
          b.name.ar.toLowerCase().includes(q) ||
          b.facilityType.en.toLowerCase().includes(q) ||
          b.facilityType.ar.toLowerCase().includes(q) ||
          b.voltageStandard.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orderedInd, statusFilter, subFilter, search]);

  const stats = useMemo(() => {
    const list = mode === "smart" ? orderedSmart : orderedInd;
    const total = list.length;
    const visible = list.filter((x) => !x.isHidden).length;
    const hidden = total - visible;
    const discounted = list.filter((x) => (x.discountPercentage ?? 0) > 0).length;
    return { total, visible, hidden, discounted };
  }, [mode, orderedSmart, orderedInd]);

  const openCreate = (targetMode: "smart" | "industrial" = mode) => {
    setMode(targetMode);
    setEditingId(null);
    setForm(targetMode === "smart" ? DEFAULT_SMART_FORM : DEFAULT_IND_FORM);
    setCreateModalOpen(true);
  };

  const openEditSmart = (pkg: SmartPackage) => {
    setMode("smart");
    setEditingId(pkg.id);
    setForm({
      slug: pkg.slug,
      name_en: pkg.name.en,
      name_ar: pkg.name.ar,
      type_en: pkg.propertyType.en,
      type_ar: pkg.propertyType.ar,
      segment: "workshop",
      count: pkg.roomsCount,
      tagline_en: pkg.tagline.en,
      tagline_ar: pkg.tagline.ar,
      description_en: pkg.description.en,
      description_ar: pkg.description.ar,
      system_type: pkg.systemType,
      voltage_standard: "380V 3-Phase",
      equipment_price_egp: pkg.equipmentPriceEGP,
      service_price_egp: pkg.installationPriceEGP,
      discount_percentage: pkg.discountPercentage ?? 0,
      is_popular: Boolean(pkg.isPopular),
      is_recommended: Boolean(pkg.isRecommended),
      is_hidden: Boolean(pkg.isHidden),
      ideal_for_en: pkg.idealFor.en,
      ideal_for_ar: pkg.idealFor.ar,
      images: pkg.image ? [pkg.image] : [],
      included:
        pkg.includedDevices.length > 0
          ? pkg.includedDevices.map((d) => ({
              name_en: d.name.en,
              name_ar: d.name.ar,
              quantity: d.quantity,
              icon: d.icon || "Zap",
            }))
          : [{ name_en: "", name_ar: "", quantity: 1, icon: "Zap" }],
      features:
        pkg.mainFeatures.length > 0
          ? pkg.mainFeatures.map((f) => ({ en: f.en, ar: f.ar }))
          : [{ en: "", ar: "" }],
    });
    setCreateModalOpen(true);
  };

  const openEditInd = (bundle: IndustrialBundle) => {
    setMode("industrial");
    setEditingId(bundle.id);
    setForm({
      slug: bundle.slug,
      name_en: bundle.name.en,
      name_ar: bundle.name.ar,
      type_en: bundle.facilityType.en,
      type_ar: bundle.facilityType.ar,
      segment: bundle.segment,
      count: bundle.zonesCount,
      tagline_en: bundle.tagline.en,
      tagline_ar: bundle.tagline.ar,
      description_en: bundle.description.en,
      description_ar: bundle.description.ar,
      system_type: "Zigbee",
      voltage_standard: bundle.voltageStandard,
      equipment_price_egp: bundle.equipmentPriceEGP,
      service_price_egp: bundle.commissioningPriceEGP,
      discount_percentage: bundle.discountPercentage ?? 0,
      is_popular: false,
      is_recommended: Boolean(bundle.isRecommended),
      is_hidden: Boolean(bundle.isHidden),
      ideal_for_en: bundle.idealFor.en,
      ideal_for_ar: bundle.idealFor.ar,
      images: bundle.image ? [bundle.image] : [],
      included:
        bundle.includedItems.length > 0
          ? bundle.includedItems.map((d) => ({
              name_en: d.name.en,
              name_ar: d.name.ar,
              quantity: d.quantity,
              icon: "Factory",
            }))
          : [{ name_en: "", name_ar: "", quantity: 1, icon: "Factory" }],
      features:
        bundle.mainFeatures.length > 0
          ? bundle.mainFeatures.map((f) => ({ en: f.en, ar: f.ar }))
          : [{ en: "", ar: "" }],
    });
    setCreateModalOpen(true);
  };

  const closeModal = () => {
    setCreateModalOpen(false);
    setEditingId(null);
    setForm(mode === "smart" ? DEFAULT_SMART_FORM : DEFAULT_IND_FORM);
  };

  const persistSmart = (next: SmartPackage[]) => {
    setSmartPackages(next);
    saveLocalSmartPackages(next);
  };

  const persistInd = (next: IndustrialBundle[]) => {
    setIndustrialBundles(next);
    saveLocalIndustrialBundles(next);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name_en.trim() || !form.name_ar.trim()) {
      toast.error(
        lang === "ar"
          ? "يرجى إدخال اسم الباقة باللغتين الإنجليزية والعربية"
          : "Please enter the bundle/package name in both English and Arabic"
      );
      return;
    }

    setSaving(true);
    const slug = form.slug.trim() ? slugify(form.slug) : slugify(form.name_en);
    const cleanedIncluded = form.included.filter(
      (r) => r.name_en.trim() || r.name_ar.trim()
    );
    const cleanedFeatures = form.features.filter(
      (f) => f.en.trim() || f.ar.trim()
    );
    const discountPct =
      form.discount_percentage > 0
        ? Math.min(90, Math.round(form.discount_percentage))
        : null;
    const eqPrice = Math.max(0, Math.round(Number(form.equipment_price_egp) || 0));
    const svcPrice = Math.max(0, Math.round(Number(form.service_price_egp) || 0));
    const coverImage =
      form.images[0]?.trim() || (mode === "smart" ? buildingsImg : industryImg);

    try {
      if (mode === "smart") {
        const currentIdx = editingId
          ? orderedSmart.findIndex((p) => p.id === editingId)
          : orderedSmart.length;
        const payload = {
          slug,
          name_en: form.name_en.trim(),
          name_ar: form.name_ar.trim(),
          property_type_en: form.type_en.trim() || "Apartment",
          property_type_ar: form.type_ar.trim() || "شقة سكنية",
          rooms_count: Math.max(1, Math.round(Number(form.count) || 1)),
          tagline_en: form.tagline_en.trim(),
          tagline_ar: form.tagline_ar.trim(),
          description_en: form.description_en.trim(),
          description_ar: form.description_ar.trim(),
          included_devices: cleanedIncluded.map((r) => ({
            name: { en: r.name_en.trim() || r.name_ar.trim(), ar: r.name_ar.trim() || r.name_en.trim() },
            quantity: Math.max(1, Number(r.quantity) || 1),
            icon: r.icon || "Zap",
          })),
          system_type: form.system_type,
          main_features: cleanedFeatures.map((f) => ({
            en: f.en.trim() || f.ar.trim(),
            ar: f.ar.trim() || f.en.trim(),
          })),
          equipment_price_egp: eqPrice,
          installation_price_egp: svcPrice,
          discount_percentage: discountPct,
          is_popular: form.is_popular,
          is_recommended: form.is_recommended,
          is_hidden: form.is_hidden,
          ideal_for_en: form.ideal_for_en.trim(),
          ideal_for_ar: form.ideal_for_ar.trim(),
          image: coverImage,
          order_index: currentIdx >= 0 ? currentIdx : orderedSmart.length,
        };

        if (smartPackagesDbConnected) {
          if (editingId && isUuid(editingId)) {
            const { data, error } = await supabase
              .from("smart_packages" as any)
              .update({ ...payload, updated_at: new Date().toISOString() })
              .eq("id", editingId)
              .select()
              .single();
            if (error) throw error;
            const upd = mapDbRowToSmartPackage(data, payload.order_index);
            persistSmart(orderedSmart.map((p) => (p.id === editingId ? upd : p)));
          } else {
            const { data, error } = await supabase
              .from("smart_packages" as any)
              .insert([payload])
              .select()
              .single();
            if (error) throw error;
            const created = mapDbRowToSmartPackage(data, orderedSmart.length);
            const next = editingId
              ? orderedSmart.map((p) => (p.id === editingId ? created : p))
              : [...orderedSmart, created];
            persistSmart(next);
          }
          toast.success(
            lang === "ar"
              ? "تم حفظ باقة المنزل الذكي ومزامنتها!"
              : "Smart Home package saved & synced!"
          );
        } else {
          const pkgObj: SmartPackage = {
            id: editingId ?? `pkg-${Date.now()}`,
            slug: payload.slug,
            name: { en: payload.name_en, ar: payload.name_ar },
            propertyType: { en: payload.property_type_en, ar: payload.property_type_ar },
            roomsCount: payload.rooms_count,
            tagline: { en: payload.tagline_en, ar: payload.tagline_ar },
            description: { en: payload.description_en, ar: payload.description_ar },
            includedDevices: payload.included_devices,
            systemType: payload.system_type,
            mainFeatures: payload.main_features,
            equipmentPriceEGP: payload.equipment_price_egp,
            installationPriceEGP: payload.installation_price_egp,
            discountPercentage: discountPct ?? undefined,
            isPopular: payload.is_popular,
            isRecommended: payload.is_recommended,
            isHidden: payload.is_hidden,
            orderIndex: payload.order_index,
            idealFor: { en: payload.ideal_for_en, ar: payload.ideal_for_ar },
            image: payload.image,
          };
          const next = editingId
            ? orderedSmart.map((p) => (p.id === editingId ? pkgObj : p))
            : [...orderedSmart, pkgObj];
          persistSmart(next);
          toast.success(
            lang === "ar"
              ? "تم الحفظ محلياً (شغّل migration 0011 للمزامنة السحابية)"
              : "Saved locally (run migration 0011 for cloud sync)"
          );
        }
      } else {
        const currentIdx = editingId
          ? orderedInd.findIndex((b) => b.id === editingId)
          : orderedInd.length;
        const payload = {
          slug,
          name_en: form.name_en.trim(),
          name_ar: form.name_ar.trim(),
          facility_type_en: form.type_en.trim() || "Workshop",
          facility_type_ar: form.type_ar.trim() || "ورشة صناعية",
          segment: form.segment,
          zones_count: Math.max(1, Math.round(Number(form.count) || 1)),
          tagline_en: form.tagline_en.trim(),
          tagline_ar: form.tagline_ar.trim(),
          description_en: form.description_en.trim(),
          description_ar: form.description_ar.trim(),
          included_items: cleanedIncluded.map((r) => ({
            name: { en: r.name_en.trim() || r.name_ar.trim(), ar: r.name_ar.trim() || r.name_en.trim() },
            quantity: Math.max(1, Number(r.quantity) || 1),
          })),
          voltage_standard: form.voltage_standard,
          main_features: cleanedFeatures.map((f) => ({
            en: f.en.trim() || f.ar.trim(),
            ar: f.ar.trim() || f.en.trim(),
          })),
          equipment_price_egp: eqPrice,
          commissioning_price_egp: svcPrice,
          discount_percentage: discountPct,
          is_recommended: form.is_recommended,
          is_hidden: form.is_hidden,
          ideal_for_en: form.ideal_for_en.trim(),
          ideal_for_ar: form.ideal_for_ar.trim(),
          image: coverImage,
          order_index: currentIdx >= 0 ? currentIdx : orderedInd.length,
        };

        if (industrialBundlesDbConnected) {
          if (editingId && isUuid(editingId)) {
            const { data, error } = await supabase
              .from("industrial_bundles" as any)
              .update({ ...payload, updated_at: new Date().toISOString() })
              .eq("id", editingId)
              .select()
              .single();
            if (error) throw error;
            const upd = mapDbRowToIndustrialBundle(data, payload.order_index);
            persistInd(orderedInd.map((b) => (b.id === editingId ? upd : b)));
          } else {
            const { data, error } = await supabase
              .from("industrial_bundles" as any)
              .insert([payload])
              .select()
              .single();
            if (error) throw error;
            const created = mapDbRowToIndustrialBundle(data, orderedInd.length);
            const next = editingId
              ? orderedInd.map((b) => (b.id === editingId ? created : b))
              : [...orderedInd, created];
            persistInd(next);
          }
          toast.success(
            lang === "ar"
              ? "تم حفظ الباقة الصناعية ومزامنتها!"
              : "Industrial bundle saved & synced!"
          );
        } else {
          const bndObj: IndustrialBundle = {
            id: editingId ?? `bnd-${Date.now()}`,
            slug: payload.slug,
            name: { en: payload.name_en, ar: payload.name_ar },
            facilityType: { en: payload.facility_type_en, ar: payload.facility_type_ar },
            segment: payload.segment,
            zonesCount: payload.zones_count,
            tagline: { en: payload.tagline_en, ar: payload.tagline_ar },
            description: { en: payload.description_en, ar: payload.description_ar },
            includedItems: payload.included_items,
            voltageStandard: payload.voltage_standard,
            mainFeatures: payload.main_features,
            equipmentPriceEGP: payload.equipment_price_egp,
            commissioningPriceEGP: payload.commissioning_price_egp,
            discountPercentage: discountPct ?? undefined,
            isRecommended: payload.is_recommended,
            isHidden: payload.is_hidden,
            orderIndex: payload.order_index,
            idealFor: { en: payload.ideal_for_en, ar: payload.ideal_for_ar },
            image: payload.image,
          };
          const next = editingId
            ? orderedInd.map((b) => (b.id === editingId ? bndObj : b))
            : [...orderedInd, bndObj];
          persistInd(next);
          toast.success(
            lang === "ar"
              ? "تم الحفظ محلياً (شغّل migration 0011 للمزامنة السحابية)"
              : "Saved locally (run migration 0011 for cloud sync)"
          );
        }
      }

      closeModal();
    } catch (err) {
      console.error("Save bundle/package error:", err);
      toast.error(err instanceof Error ? err.message : "Failed to save item");
    } finally {
      setSaving(false);
    }
  };

  const toggleHidden = async (id: string) => {
    if (mode === "smart") {
      const target = orderedSmart.find((p) => p.id === id);
      if (!target) return;
      const nextHidden = !target.isHidden;
      persistSmart(orderedSmart.map((p) => (p.id === id ? { ...p, isHidden: nextHidden } : p)));
      if (smartPackagesDbConnected && isUuid(id)) {
        const { error } = await supabase
          .from("smart_packages" as any)
          .update({ is_hidden: nextHidden, updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) {
          toast.error(error.message);
          persistSmart(orderedSmart);
          return;
        }
      }
      toast.success(
        nextHidden
          ? lang === "ar" ? "تم إخفاء الباقة من الموقع" : "Package hidden from website"
          : lang === "ar" ? "تم إظهار الباقة على الموقع" : "Package visible on website"
      );
    } else {
      const target = orderedInd.find((b) => b.id === id);
      if (!target) return;
      const nextHidden = !target.isHidden;
      persistInd(orderedInd.map((b) => (b.id === id ? { ...b, isHidden: nextHidden } : b)));
      if (industrialBundlesDbConnected && isUuid(id)) {
        const { error } = await supabase
          .from("industrial_bundles" as any)
          .update({ is_hidden: nextHidden, updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) {
          toast.error(error.message);
          persistInd(orderedInd);
          return;
        }
      }
      toast.success(
        nextHidden
          ? lang === "ar" ? "تم إخفاء الباقة من الموقع" : "Bundle hidden from website"
          : lang === "ar" ? "تم إظهار الباقة على الموقع" : "Bundle visible on website"
      );
    }
  };

  const toggleRecommended = async (id: string) => {
    if (mode === "smart") {
      const target = orderedSmart.find((p) => p.id === id);
      if (!target) return;
      const nextRec = !target.isRecommended;
      persistSmart(orderedSmart.map((p) => (p.id === id ? { ...p, isRecommended: nextRec } : p)));
      if (smartPackagesDbConnected && isUuid(id)) {
        await supabase
          .from("smart_packages" as any)
          .update({ is_recommended: nextRec, updated_at: new Date().toISOString() })
          .eq("id", id);
      }
    } else {
      const target = orderedInd.find((b) => b.id === id);
      if (!target) return;
      const nextRec = !target.isRecommended;
      persistInd(orderedInd.map((b) => (b.id === id ? { ...b, isRecommended: nextRec } : b)));
      if (industrialBundlesDbConnected && isUuid(id)) {
        await supabase
          .from("industrial_bundles" as any)
          .update({ is_recommended: nextRec, updated_at: new Date().toISOString() })
          .eq("id", id);
      }
    }
    toast.success(lang === "ar" ? "تم تحديث شارة التوصية" : "Recommended badge updated");
  };

  const handleDelete = async (id: string, name: string) => {
    if (
      !confirm(
        lang === "ar"
          ? `هل أنت متأكد من حذف "${name}" نهائياً؟`
          : `Permanently delete "${name}"?`
      )
    ) {
      return;
    }

    if (mode === "smart") {
      const next = orderedSmart.filter((p) => p.id !== id).map((p, i) => ({ ...p, orderIndex: i }));
      persistSmart(next);
      if (smartPackagesDbConnected && isUuid(id)) {
        const { error } = await supabase.from("smart_packages" as any).delete().eq("id", id);
        if (error) {
          toast.error(error.message);
          persistSmart(orderedSmart);
          return;
        }
      }
    } else {
      const next = orderedInd.filter((b) => b.id !== id).map((b, i) => ({ ...b, orderIndex: i }));
      persistInd(next);
      if (industrialBundlesDbConnected && isUuid(id)) {
        const { error } = await supabase.from("industrial_bundles" as any).delete().eq("id", id);
        if (error) {
          toast.error(error.message);
          persistInd(orderedInd);
          return;
        }
      }
    }
    toast.success(lang === "ar" ? "تم الحذف بنجاح" : "Deleted successfully");
  };

  const persistOrder = async (reorderedIds: string[]) => {
    if (mode === "smart") {
      const map = new Map(orderedSmart.map((p) => [p.id, p]));
      const next: SmartPackage[] = [];
      for (const id of reorderedIds) {
        const item = map.get(id);
        if (item) next.push({ ...item, orderIndex: next.length });
      }
      persistSmart(next);
      if (smartPackagesDbConnected) {
        await Promise.all(
          next
            .filter((x) => isUuid(x.id))
            .map((x) =>
              supabase
                .from("smart_packages" as any)
                .update({ order_index: x.orderIndex })
                .eq("id", x.id)
            )
        );
      }
    } else {
      const map = new Map(orderedInd.map((b) => [b.id, b]));
      const next: IndustrialBundle[] = [];
      for (const id of reorderedIds) {
        const item = map.get(id);
        if (item) next.push({ ...item, orderIndex: next.length });
      }
      persistInd(next);
      if (industrialBundlesDbConnected) {
        await Promise.all(
          next
            .filter((x) => isUuid(x.id))
            .map((x) =>
              supabase
                .from("industrial_bundles" as any)
                .update({ order_index: x.orderIndex })
                .eq("id", x.id)
            )
        );
      }
    }
    toast.success(lang === "ar" ? "تم تحديث الترتيب" : "Display order updated");
  };

  const moveItem = (id: string, dir: "up" | "down" | "top") => {
    const ids = (mode === "smart" ? orderedSmart : orderedInd).map((x) => x.id);
    const idx = ids.indexOf(id);
    if (idx === -1) return;
    const [item] = ids.splice(idx, 1);
    if (!item) return;
    if (dir === "top") ids.unshift(item);
    else if (dir === "up" && idx > 0) ids.splice(idx - 1, 0, item);
    else if (dir === "down" && idx < ids.length) ids.splice(idx + 1, 0, item);
    else return;
    persistOrder(ids);
  };

  const handleDrop = (targetId: string) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }
    const ids = (mode === "smart" ? orderedSmart : orderedInd).map((x) => x.id);
    const from = ids.indexOf(draggedId);
    const to = ids.indexOf(targetId);
    if (from === -1 || to === -1) {
      setDraggedId(null);
      return;
    }
    const [moved] = ids.splice(from, 1);
    if (!moved) {
      setDraggedId(null);
      return;
    }
    ids.splice(to, 0, moved);
    setDraggedId(null);
    persistOrder(ids);
  };

  const handleResetDefaults = () => {
    if (
      !confirm(
        lang === "ar"
          ? "هل تريد استعادة الباقات الافتراضية؟"
          : "Restore the default starter bundles/packages?"
      )
    ) {
      return;
    }
    if (mode === "smart") {
      persistSmart(initialSmartPackages.map((p, i) => ({ ...p, orderIndex: i })));
    } else {
      persistInd(initialIndustrialBundles.map((b, i) => ({ ...b, orderIndex: i })));
    }
    toast.success(lang === "ar" ? "تم استعادة البيانات الافتراضية" : "Defaults restored");
  };

  // Price preview calculation inside modal
  const originalBeforeDiscount =
    form.discount_percentage > 0 && form.discount_percentage < 100
      ? Math.round(form.equipment_price_egp / (1 - form.discount_percentage / 100))
      : 0;
  const turnkeyTotal =
    (Number(form.equipment_price_egp) || 0) + (Number(form.service_price_egp) || 0);

  return (
    <div className="space-y-6">
      {/* Mode Switcher: Smart Home Packages vs Industrial Bundles */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-border/80 bg-surface/60 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("smart");
              setSubFilter("all");
              setSearch("");
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              mode === "smart"
                ? "bg-primary text-primary-foreground shadow-glow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Home className="size-3.5" />
            <span>
              {lang === "ar"
                ? `باقات المنازل الذكية (${smartPackages.length})`
                : `Smart Home Packages (${smartPackages.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode("industrial");
              setSubFilter("all");
              setSearch("");
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              mode === "industrial"
                ? "bg-gold text-slate-950 shadow-gold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Factory className="size-3.5" />
            <span>
              {lang === "ar"
                ? `الباقات الصناعية (${industrialBundles.length})`
                : `Industrial Bundles (${industrialBundles.length})`}
            </span>
          </button>
        </div>

        <Button
          type="button"
          variant="gold"
          size="sm"
          onClick={() => openCreate(mode)}
          className="rounded-xl shadow-glow"
        >
          <Plus className="size-4 me-1.5" />
          {mode === "smart"
            ? lang === "ar"
              ? "إضافة باقة منزل ذكي"
              : "Add Smart Package"
            : lang === "ar"
            ? "إضافة باقة صناعية"
            : "Add Industrial Bundle"}
        </Button>
      </div>

      {/* Sync Status Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
          dbConnected
            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
            : "border-gold/30 bg-gold/10 text-gold"
        }`}
      >
        <div className="flex items-center gap-2">
          {dbConnected ? (
            <Database className="size-4 shrink-0" />
          ) : (
            <HardDrive className="size-4 shrink-0" />
          )}
          <span>
            {dbConnected
              ? lang === "ar"
                ? `متصل بـ Supabase (${mode === "smart" ? "smart_packages" : "industrial_bundles"}) — جميع التعديلات تظهر فوراً.`
                : `Connected to Supabase (${mode === "smart" ? "smart_packages" : "industrial_bundles"}) — all edits sync live.`
              : lang === "ar"
              ? "وضع المعاينة المحلية — شغّل ملف drizzle/migrations/0011_bundles_and_packages.sql في Supabase للمزامنة السحابية."
              : "Local preview mode — run drizzle/migrations/0011_bundles_and_packages.sql in Supabase SQL Editor for cloud sync."}
          </span>
        </div>
        {!dbConnected && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetDefaults}
            className="h-7 rounded-lg text-[11px] border-gold/40 text-gold hover:bg-gold/10"
          >
            <RotateCcw className="size-3 me-1" />
            {lang === "ar" ? "استعادة الافتراضي" : "Reset Defaults"}
          </Button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="glass rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-muted-foreground">
            {lang === "ar" ? "الإجمالي" : "Total"}
          </p>
          <p className="mt-1 text-2xl font-black text-foreground">{stats.total}</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-emerald-400">
            {lang === "ar" ? "ظاهرة بالموقع" : "Visible on Site"}
          </p>
          <p className="mt-1 text-2xl font-black text-emerald-400">{stats.visible}</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-muted-foreground">
            {lang === "ar" ? "مخفية" : "Hidden"}
          </p>
          <p className="mt-1 text-2xl font-black text-foreground">{stats.hidden}</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-gold">
            {lang === "ar" ? "بخصم نشط" : "With Discount"}
          </p>
          <p className="mt-1 text-2xl font-black text-gold">{stats.discounted}</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              lang === "ar" ? "بحث بالاسم، النوع، الجهد..." : "Search name, type, protocol..."
            }
            className="w-full rounded-xl border border-input bg-surface/80 ps-10 pe-4 py-2 text-xs text-foreground outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={subFilter}
            onChange={(e) => setSubFilter(e.target.value)}
            className="rounded-xl border border-input bg-surface/80 px-3 py-1.5 text-xs font-semibold text-foreground outline-none focus:border-primary"
          >
            <option value="all">{lang === "ar" ? "كل الأحجام/القطاعات" : "All Sizes / Segments"}</option>
            {mode === "smart" ? (
              <>
                <option value="small">{lang === "ar" ? "1-2 غرفة" : "1–2 Rooms"}</option>
                <option value="medium">{lang === "ar" ? "3-4 غرف" : "3–4 Rooms"}</option>
                <option value="large">{lang === "ar" ? "5+ غرف" : "5+ Rooms"}</option>
              </>
            ) : (
              <>
                <option value="workshop">{lang === "ar" ? "الورش والعيادات" : "Workshops & Clinics"}</option>
                <option value="factory">{lang === "ar" ? "المصانع" : "Factories"}</option>
                <option value="energy">{lang === "ar" ? "الطاقة والزراعة" : "Solar & Farms"}</option>
              </>
            )}
          </select>

          {(["all", "visible", "hidden"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                statusFilter === st
                  ? "border-primary bg-primary text-primary-foreground shadow-glow"
                  : "border-border/70 bg-surface/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              {st === "all"
                ? lang === "ar" ? "الكل" : "All"
                : st === "visible"
                ? lang === "ar" ? "ظاهر" : "Visible"
                : lang === "ar" ? "مخفي" : "Hidden"}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {(mode === "smart" ? filteredSmart : filteredInd).length === 0 ? (
        <div className="glass rounded-3xl p-12 text-center">
          <Package className="mx-auto size-10 text-muted-foreground/60 mb-3" />
          <p className="text-sm font-bold text-foreground">
            {lang === "ar" ? "لا توجد باقات مطابقة" : "No matching bundles or packages"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {mode === "smart"
            ? filteredSmart.map((pkg) => {
                const globalIdx = orderedSmart.findIndex((p) => p.id === pkg.id);
                return (
                  <div
                    key={pkg.id}
                    draggable
                    onDragStart={() => setDraggedId(pkg.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDrop(pkg.id)}
                    className={`glass flex flex-col gap-4 rounded-2xl border p-4 transition-all lg:flex-row lg:items-center ${
                      draggedId === pkg.id
                        ? "opacity-50 border-primary border-dashed"
                        : pkg.isHidden
                        ? "border-border/50 opacity-75"
                        : "border-border/80 hover:border-primary/40"
                    }`}
                  >
                    {/* Reorder */}
                    <div className="flex items-center gap-2 shrink-0">
                      <GripVertical className="size-4 text-muted-foreground cursor-grab" />
                      <span className="flex size-7 items-center justify-center rounded-lg bg-surface border border-border/70 font-mono text-xs font-black">
                        #{globalIdx + 1}
                      </span>
                      <div className="flex flex-col gap-0.5">
                        <button type="button" onClick={() => moveItem(pkg.id, "up")} disabled={globalIdx <= 0} className="rounded p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer">
                          <ArrowUp className="size-3" />
                        </button>
                        <button type="button" onClick={() => moveItem(pkg.id, "down")} disabled={globalIdx >= orderedSmart.length - 1} className="rounded p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer">
                          <ArrowDown className="size-3" />
                        </button>
                      </div>
                      {globalIdx > 0 && (
                        <button type="button" onClick={() => moveItem(pkg.id, "top")} title="Move to #1" className="rounded-lg border border-border/60 bg-surface/70 p-1 text-muted-foreground hover:text-gold cursor-pointer">
                          <ArrowUpToLine className="size-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Thumb */}
                    <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-xl border border-border/70 bg-surface">
                      <img src={pkg.image} alt={tl(pkg.name)} className="h-full w-full object-cover" />
                      {pkg.discountPercentage && pkg.discountPercentage > 0 && (
                        <span className="absolute top-1 start-1 rounded-md bg-gold px-1.5 py-0.5 text-[10px] font-black text-slate-950">
                          -{pkg.discountPercentage}%
                        </span>
                      )}
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                          {pkg.systemType}
                        </span>
                        <span className="rounded-full border border-border/70 bg-surface/80 px-2 py-0.5 text-[10px] font-bold">
                          {tl(pkg.propertyType)} • {pkg.roomsCount} {lang === "ar" ? "غرف" : "Rooms"}
                        </span>
                        {pkg.isRecommended && (
                          <span className="rounded-full bg-gold/15 border border-gold/40 px-2 py-0.5 text-[10px] font-bold text-gold">
                            ★ {lang === "ar" ? "موصى بها" : "Recommended"}
                          </span>
                        )}
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${pkg.isHidden ? "bg-muted text-muted-foreground" : "bg-emerald-500/15 text-emerald-400"}`}>
                          {pkg.isHidden ? (lang === "ar" ? "مخفية" : "Hidden") : (lang === "ar" ? "ظاهرة" : "Visible")}
                        </span>
                      </div>
                      <h4 className="text-sm font-extrabold text-foreground truncate">{tl(pkg.name)}</h4>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span className="font-mono font-black text-foreground">
                          {pkg.equipmentPriceEGP.toLocaleString()} {lang === "ar" ? "ج.م" : "EGP"}
                        </span>
                        <span>+ {pkg.installationPriceEGP.toLocaleString()} {lang === "ar" ? "تركيب" : "install"}</span>
                        <span>• {pkg.includedDevices.length} {lang === "ar" ? "بنود" : "items"}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <Button type="button" variant="outline" size="sm" onClick={() => setPreviewSmart(pkg)} className="h-8 rounded-xl text-xs" title={lang === "ar" ? "معاينة" : "Preview"}>
                        <Eye className="size-3.5" />
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => toggleRecommended(pkg.id)} className={`h-8 rounded-xl text-xs ${pkg.isRecommended ? "border-gold text-gold bg-gold/10" : ""}`} title={lang === "ar" ? "موصى بها" : "Recommended"}>
                        <Star className={`size-3.5 ${pkg.isRecommended ? "fill-gold" : ""}`} />
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => toggleHidden(pkg.id)} className={`h-8 rounded-xl text-xs ${pkg.isHidden ? "border-emerald-500/40 text-emerald-400" : ""}`}>
                        {pkg.isHidden ? <Eye className="size-3.5 me-1" /> : <EyeOff className="size-3.5 me-1" />}
                        {pkg.isHidden ? (lang === "ar" ? "إظهار" : "Show") : (lang === "ar" ? "إخفاء" : "Hide")}
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => openEditSmart(pkg)} className="h-8 rounded-xl text-xs border-primary/40 text-primary">
                        <Edit className="size-3.5 me-1" />
                        {lang === "ar" ? "تعديل" : "Edit"}
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => handleDelete(pkg.id, tl(pkg.name))} className="h-8 rounded-xl text-xs border-destructive/40 text-destructive">
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })
            : filteredInd.map((bnd) => {
                const globalIdx = orderedInd.findIndex((b) => b.id === bnd.id);
                return (
                  <div
                    key={bnd.id}
                    draggable
                    onDragStart={() => setDraggedId(bnd.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDrop(bnd.id)}
                    className={`glass flex flex-col gap-4 rounded-2xl border p-4 transition-all lg:flex-row lg:items-center ${
                      draggedId === bnd.id
                        ? "opacity-50 border-primary border-dashed"
                        : bnd.isHidden
                        ? "border-border/50 opacity-75"
                        : "border-border/80 hover:border-primary/40"
                    }`}
                  >
                    {/* Reorder */}
                    <div className="flex items-center gap-2 shrink-0">
                      <GripVertical className="size-4 text-muted-foreground cursor-grab" />
                      <span className="flex size-7 items-center justify-center rounded-lg bg-surface border border-border/70 font-mono text-xs font-black">
                        #{globalIdx + 1}
                      </span>
                      <div className="flex flex-col gap-0.5">
                        <button type="button" onClick={() => moveItem(bnd.id, "up")} disabled={globalIdx <= 0} className="rounded p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer">
                          <ArrowUp className="size-3" />
                        </button>
                        <button type="button" onClick={() => moveItem(bnd.id, "down")} disabled={globalIdx >= orderedInd.length - 1} className="rounded p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer">
                          <ArrowDown className="size-3" />
                        </button>
                      </div>
                      {globalIdx > 0 && (
                        <button type="button" onClick={() => moveItem(bnd.id, "top")} title="Move to #1" className="rounded-lg border border-border/60 bg-surface/70 p-1 text-muted-foreground hover:text-gold cursor-pointer">
                          <ArrowUpToLine className="size-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Thumb */}
                    <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-xl border border-border/70 bg-surface">
                      <img src={bnd.image} alt={tl(bnd.name)} className="h-full w-full object-cover" />
                      {bnd.discountPercentage && bnd.discountPercentage > 0 && (
                        <span className="absolute top-1 start-1 rounded-md bg-gold px-1.5 py-0.5 text-[10px] font-black text-slate-950">
                          -{bnd.discountPercentage}%
                        </span>
                      )}
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                          {bnd.voltageStandard}
                        </span>
                        <span className="rounded-full border border-border/70 bg-surface/80 px-2 py-0.5 text-[10px] font-bold">
                          {tl(bnd.facilityType)} • {bnd.segment}
                        </span>
                        {bnd.isRecommended && (
                          <span className="rounded-full bg-gold/15 border border-gold/40 px-2 py-0.5 text-[10px] font-bold text-gold">
                            ★ {lang === "ar" ? "موصى بها" : "Recommended"}
                          </span>
                        )}
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${bnd.isHidden ? "bg-muted text-muted-foreground" : "bg-emerald-500/15 text-emerald-400"}`}>
                          {bnd.isHidden ? (lang === "ar" ? "مخفية" : "Hidden") : (lang === "ar" ? "ظاهرة" : "Visible")}
                        </span>
                      </div>
                      <h4 className="text-sm font-extrabold text-foreground truncate">{tl(bnd.name)}</h4>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span className="font-mono font-black text-foreground">
                          {bnd.equipmentPriceEGP.toLocaleString()} {lang === "ar" ? "ج.م" : "EGP"}
                        </span>
                        <span>+ {bnd.commissioningPriceEGP.toLocaleString()} {lang === "ar" ? "تشغيل" : "setup"}</span>
                        <span>• {bnd.includedItems.length} {lang === "ar" ? "بنود" : "items"}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <Button type="button" variant="outline" size="sm" onClick={() => setPreviewInd(bnd)} className="h-8 rounded-xl text-xs" title={lang === "ar" ? "معاينة" : "Preview"}>
                        <Eye className="size-3.5" />
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => toggleRecommended(bnd.id)} className={`h-8 rounded-xl text-xs ${bnd.isRecommended ? "border-gold text-gold bg-gold/10" : ""}`} title={lang === "ar" ? "موصى بها" : "Recommended"}>
                        <Star className={`size-3.5 ${bnd.isRecommended ? "fill-gold" : ""}`} />
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => toggleHidden(bnd.id)} className={`h-8 rounded-xl text-xs ${bnd.isHidden ? "border-emerald-500/40 text-emerald-400" : ""}`}>
                        {bnd.isHidden ? <Eye className="size-3.5 me-1" /> : <EyeOff className="size-3.5 me-1" />}
                        {bnd.isHidden ? (lang === "ar" ? "إظهار" : "Show") : (lang === "ar" ? "إخفاء" : "Hide")}
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => openEditInd(bnd)} className="h-8 rounded-xl text-xs border-primary/40 text-primary">
                        <Edit className="size-3.5 me-1" />
                        {lang === "ar" ? "تعديل" : "Edit"}
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => handleDelete(bnd.id, tl(bnd.name))} className="h-8 rounded-xl text-xs border-destructive/40 text-destructive">
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
        </div>
      )}

      {/* ─── LIVE CARD PREVIEW DIALOG ─────────────────────────────────────── */}
      <Dialog open={!!previewSmart || !!previewInd} onOpenChange={(open) => { if (!open) { setPreviewSmart(null); setPreviewInd(null); } }}>
        <DialogContent className="max-w-md glass glow-border rounded-3xl border-border/80 p-5">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {lang === "ar" ? "معاينة البطاقة على الموقع" : "Live Storefront Card Preview"}
            </DialogTitle>
          </DialogHeader>
          <div className="pt-2">
            {previewSmart && (
              <SmartPackageCard
                pkg={previewSmart}
                onCustomize={() => {}}
                onViewDetails={() => {}}
                onRequestQuote={() => {}}
              />
            )}
            {previewInd && (
              <IndustrialBundleCard
                bundle={previewInd}
                onCustomize={() => {}}
                onViewDetails={() => {}}
                onRequestQuote={() => {}}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ─── CREATE / EDIT MODAL ──────────────────────────────────────────── */}
      <Dialog open={createModalOpen} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto glass glow-border rounded-3xl border-border/80 p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
              <Package className="size-5 text-gold" />
              {editingId
                ? mode === "smart"
                  ? lang === "ar" ? "تعديل باقة المنزل الذكي" : "Edit Smart Home Package"
                  : lang === "ar" ? "تعديل الباقة الصناعية" : "Edit Industrial Bundle"
                : mode === "smart"
                ? lang === "ar" ? "إضافة باقة منزل ذكي جديدة" : "Add Smart Home Package"
                : lang === "ar" ? "إضافة باقة صناعية جديدة" : "Add Industrial Bundle"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {lang === "ar"
                ? "تحكم كامل في الأسعار، الخصومات، البنود المضمنة، المميزات، الصورة، والظهور على الموقع."
                : "Full control over pricing, discounts, included items, features, image, and website visibility."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-5 pt-2">
            {/* Names */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "اسم الباقة (EN) *" : "Name (English) *"}
                </label>
                <input
                  required
                  value={form.name_en}
                  onChange={(e) => setForm((f) => ({ ...f, name_en: e.target.value }))}
                  placeholder={mode === "smart" ? "Royal Villa Smart Suite" : "Complete CNC Workshop Kit"}
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "اسم الباقة (AR) *" : "Name (Arabic) *"}
                </label>
                <input
                  required
                  value={form.name_ar}
                  onChange={(e) => setForm((f) => ({ ...f, name_ar: e.target.value }))}
                  placeholder={mode === "smart" ? "باقة الفيلا الذكية المتكاملة" : "باقة تجهيز ورشة CNC متكاملة"}
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  dir="rtl"
                />
              </div>
            </div>

            {/* Type, Segment/Protocol, Count, Slug */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                  {mode === "smart"
                    ? lang === "ar" ? "نوع العقار (EN)" : "Property Type (EN)"
                    : lang === "ar" ? "نوع المنشأة (EN)" : "Facility Type (EN)"}
                </label>
                <input
                  value={form.type_en}
                  onChange={(e) => setForm((f) => ({ ...f, type_en: e.target.value }))}
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                  {mode === "smart"
                    ? lang === "ar" ? "نوع العقار (AR)" : "Property Type (AR)"
                    : lang === "ar" ? "نوع المنشأة (AR)" : "Facility Type (AR)"}
                </label>
                <input
                  value={form.type_ar}
                  onChange={(e) => setForm((f) => ({ ...f, type_ar: e.target.value }))}
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                  {mode === "smart"
                    ? lang === "ar" ? "عدد الغرف" : "Rooms Count"
                    : lang === "ar" ? "عدد الخطوط/المناطق" : "Zones Count"}
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.count}
                  onChange={(e) => setForm((f) => ({ ...f, count: Math.max(1, Number(e.target.value) || 1) }))}
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs font-mono text-foreground outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                  {mode === "smart"
                    ? lang === "ar" ? "بروتوكول النظام" : "System Protocol"
                    : lang === "ar" ? "القطاع" : "Segment"}
                </label>
                {mode === "smart" ? (
                  <select
                    value={form.system_type}
                    onChange={(e) => setForm((f) => ({ ...f, system_type: e.target.value as Protocol }))}
                    className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  >
                    <option value="Wi-Fi">Wi-Fi</option>
                    <option value="Zigbee">Zigbee</option>
                    <option value="KNX">KNX</option>
                    <option value="Hybrid (Wi-Fi + Zigbee)">Hybrid (Wi-Fi + Zigbee)</option>
                  </select>
                ) : (
                  <select
                    value={form.segment}
                    onChange={(e) => setForm((f) => ({ ...f, segment: e.target.value as BundleFormState["segment"] }))}
                    className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  >
                    <option value="workshop">{lang === "ar" ? "الورش والعيادات" : "Workshops & Clinics"}</option>
                    <option value="factory">{lang === "ar" ? "المصانع" : "Factories & Lines"}</option>
                    <option value="energy">{lang === "ar" ? "الطاقة والزراعة" : "Solar & Farms"}</option>
                  </select>
                )}
              </div>
            </div>

            {/* Industrial Voltage Standard + Slug */}
            <div className="grid gap-3 sm:grid-cols-2">
              {mode === "industrial" && (
                <div>
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                    {lang === "ar" ? "معيار الجهد الكهربائي" : "Voltage Standard"}
                  </label>
                  <select
                    value={form.voltage_standard}
                    onChange={(e) => setForm((f) => ({ ...f, voltage_standard: e.target.value as VoltagePhase }))}
                    className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  >
                    <option value="220V Single-Phase">220V Single-Phase</option>
                    <option value="380V 3-Phase">380V 3-Phase</option>
                    <option value="24V DC">24V DC</option>
                    <option value="Dual 220/380V">Dual 220/380V</option>
                  </select>
                </div>
              )}
              <div className={mode === "smart" ? "sm:col-span-2" : ""}>
                <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                  {lang === "ar" ? "المعرف الفريد (Slug - اختياري)" : "Slug (optional, auto-generated)"}
                </label>
                <input
                  value={form.slug}
                  onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                  placeholder="auto-generated-from-title"
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs font-mono text-foreground outline-none focus:border-primary"
                  dir="ltr"
                />
              </div>
            </div>

            {/* Tagline & Description */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                  {lang === "ar" ? "شعار مختصر (EN)" : "Tagline (EN)"}
                </label>
                <input
                  value={form.tagline_en}
                  onChange={(e) => setForm((f) => ({ ...f, tagline_en: e.target.value }))}
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                  {lang === "ar" ? "شعار مختصر (AR)" : "Tagline (AR)"}
                </label>
                <input
                  value={form.tagline_ar}
                  onChange={(e) => setForm((f) => ({ ...f, tagline_ar: e.target.value }))}
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                  {lang === "ar" ? "الوصف الكامل (EN)" : "Description (EN)"}
                </label>
                <textarea
                  rows={2}
                  value={form.description_en}
                  onChange={(e) => setForm((f) => ({ ...f, description_en: e.target.value }))}
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary resize-none"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                  {lang === "ar" ? "الوصف الكامل (AR)" : "Description (AR)"}
                </label>
                <textarea
                  rows={2}
                  value={form.description_ar}
                  onChange={(e) => setForm((f) => ({ ...f, description_ar: e.target.value }))}
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs text-foreground outline-none focus:border-primary resize-none"
                  dir="rtl"
                />
              </div>
            </div>

            {/* Pricing & Discount Calculator */}
            <div className="rounded-2xl border border-border/70 bg-surface/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Tag className="size-3.5 text-gold" />
                  {lang === "ar" ? "التسعير والخصم للباقة" : "Bundle Pricing & Discount"}
                </span>
                <div className="flex flex-wrap gap-1">
                  {DISCOUNT_PRESETS.map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, discount_percentage: pct }))}
                      className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                        form.discount_percentage === pct
                          ? "bg-gold text-slate-950 border-gold"
                          : "bg-surface border-border/70 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {pct === 0 ? (lang === "ar" ? "بلا خصم" : "0%") : `-${pct}%`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-[11px] font-semibold text-primary mb-1 block">
                    {lang === "ar" ? "سعر المعدات بعد الخصم (ج.م) *" : "Equipment Price (EGP) *"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.equipment_price_egp}
                    onChange={(e) => setForm((f) => ({ ...f, equipment_price_egp: Math.max(0, Number(e.target.value) || 0) }))}
                    className="w-full rounded-xl border border-primary/40 bg-surface/90 px-3 py-2 text-xs font-mono font-bold text-foreground outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                    {mode === "smart"
                      ? lang === "ar" ? "سعر التركيب والبرمجة (ج.م)" : "Installation Price (EGP)"
                      : lang === "ar" ? "سعر التركيب والتشغيل (ج.م)" : "Commissioning Price (EGP)"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.service_price_egp}
                    onChange={(e) => setForm((f) => ({ ...f, service_price_egp: Math.max(0, Number(e.target.value) || 0) }))}
                    className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs font-mono text-foreground outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-gold mb-1 block">
                    {lang === "ar" ? "نسبة الخصم (%)" : "Discount (%)"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={form.discount_percentage}
                    onChange={(e) => setForm((f) => ({ ...f, discount_percentage: Math.max(0, Math.min(90, Number(e.target.value) || 0)) }))}
                    className="w-full rounded-xl border border-gold/40 bg-surface/90 px-3 py-2 text-xs font-mono font-bold text-foreground outline-none focus:border-gold"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
                <span className="font-semibold text-foreground">
                  {lang === "ar" ? "الإجمالي شامل التركيب:" : "Turnkey Total:"}{" "}
                  <strong className="font-mono">{turnkeyTotal.toLocaleString()} {lang === "ar" ? "ج.م" : "EGP"}</strong>
                </span>
                {originalBeforeDiscount > 0 && (
                  <span className="font-mono text-emerald-400 font-bold">
                    {lang === "ar" ? "قبل الخصم:" : "Was:"} {originalBeforeDiscount.toLocaleString()} • -{form.discount_percentage}%
                  </span>
                )}
              </div>
            </div>

            {/* Included Items / Devices Dynamic Editor */}
            <div className="rounded-2xl border border-border/70 bg-surface/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground">
                  {mode === "smart"
                    ? lang === "ar" ? "الأجهزة المضمنة في الباقة" : "Included Devices"
                    : lang === "ar" ? "المعدات المضمنة في الباقة" : "Included Equipment"}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      included: [...f.included, { name_en: "", name_ar: "", quantity: 1, icon: mode === "smart" ? "Zap" : "Factory" }],
                    }))
                  }
                  className="h-7 rounded-lg text-[11px]"
                >
                  <Plus className="size-3 me-1" />
                  {lang === "ar" ? "إضافة بند" : "Add Item"}
                </Button>
              </div>
              <div className="space-y-2">
                {form.included.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      value={row.name_en}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          included: f.included.map((it, i) => (i === idx ? { ...it, name_en: e.target.value } : it)),
                        }))
                      }
                      placeholder="Item name (EN)"
                      className="col-span-5 rounded-lg border border-input bg-surface/90 px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                      dir="ltr"
                    />
                    <input
                      value={row.name_ar}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          included: f.included.map((it, i) => (i === idx ? { ...it, name_ar: e.target.value } : it)),
                        }))
                      }
                      placeholder="اسم البند (AR)"
                      className="col-span-4 rounded-lg border border-input bg-surface/90 px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                      dir="rtl"
                    />
                    <input
                      type="number"
                      min={1}
                      value={row.quantity}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          included: f.included.map((it, i) => (i === idx ? { ...it, quantity: Math.max(1, Number(e.target.value) || 1) } : it)),
                        }))
                      }
                      className="col-span-2 rounded-lg border border-input bg-surface/90 px-2 py-1.5 text-xs font-mono text-center outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, included: f.included.filter((_, i) => i !== idx) }))}
                      className="col-span-1 flex justify-center text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Main Features Dynamic Editor */}
            <div className="rounded-2xl border border-border/70 bg-surface/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5 text-emerald-400" />
                  {lang === "ar" ? "المميزات الرئيسية للباقة" : "Main Features"}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setForm((f) => ({ ...f, features: [...f.features, { en: "", ar: "" }] }))}
                  className="h-7 rounded-lg text-[11px]"
                >
                  <Plus className="size-3 me-1" />
                  {lang === "ar" ? "إضافة ميزة" : "Add Feature"}
                </Button>
              </div>
              <div className="space-y-2">
                {form.features.map((feat, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      value={feat.en}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          features: f.features.map((it, i) => (i === idx ? { ...it, en: e.target.value } : it)),
                        }))
                      }
                      placeholder="Feature (EN)"
                      className="col-span-6 rounded-lg border border-input bg-surface/90 px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                      dir="ltr"
                    />
                    <input
                      value={feat.ar}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          features: f.features.map((it, i) => (i === idx ? { ...it, ar: e.target.value } : it)),
                        }))
                      }
                      placeholder="ميزة (AR)"
                      className="col-span-5 rounded-lg border border-input bg-surface/90 px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                      dir="rtl"
                    />
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, features: f.features.filter((_, i) => i !== idx) }))}
                      className="col-span-1 flex justify-center text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Ideal For */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                  {lang === "ar" ? "مثالية لـ (EN)" : "Ideal For (EN)"}
                </label>
                <input
                  value={form.ideal_for_en}
                  onChange={(e) => setForm((f) => ({ ...f, ideal_for_en: e.target.value }))}
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs outline-none focus:border-primary"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                  {lang === "ar" ? "مثالية لـ (AR)" : "Ideal For (AR)"}
                </label>
                <input
                  value={form.ideal_for_ar}
                  onChange={(e) => setForm((f) => ({ ...f, ideal_for_ar: e.target.value }))}
                  className="w-full rounded-xl border border-input bg-surface/90 px-3 py-2 text-xs outline-none focus:border-primary"
                  dir="rtl"
                />
              </div>
            </div>

            {/* Image Uploader */}
            <MultiImageManager
              images={form.images}
              onChange={(images) => setForm((f) => ({ ...f, images }))}
              storageFolder={mode === "smart" ? "smart-packages" : "industrial-bundles"}
              label={
                lang === "ar"
                  ? "صورة الباقة الرئيسية (تُستخدم الصورة الأولى)"
                  : "Bundle / Package Image (first image is used as cover)"
              }
            />

            {/* Flags */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="flex items-center justify-between rounded-xl border border-border/70 bg-surface/50 px-3.5 py-2.5 cursor-pointer text-xs font-bold">
                <span>{lang === "ar" ? "شارة موصى بها" : "Recommended Badge"}</span>
                <input
                  type="checkbox"
                  checked={form.is_recommended}
                  onChange={(e) => setForm((f) => ({ ...f, is_recommended: e.target.checked }))}
                  className="size-4 accent-gold cursor-pointer"
                />
              </label>
              {mode === "smart" && (
                <label className="flex items-center justify-between rounded-xl border border-border/70 bg-surface/50 px-3.5 py-2.5 cursor-pointer text-xs font-bold">
                  <span>{lang === "ar" ? "الأكثر شيوعاً" : "Popular Tag"}</span>
                  <input
                    type="checkbox"
                    checked={form.is_popular}
                    onChange={(e) => setForm((f) => ({ ...f, is_popular: e.target.checked }))}
                    className="size-4 accent-primary cursor-pointer"
                  />
                </label>
              )}
              <label className="flex items-center justify-between rounded-xl border border-border/70 bg-surface/50 px-3.5 py-2.5 cursor-pointer text-xs font-bold">
                <span>{lang === "ar" ? "إظهار بالموقع" : "Show on Website"}</span>
                <input
                  type="checkbox"
                  checked={!form.is_hidden}
                  onChange={(e) => setForm((f) => ({ ...f, is_hidden: !e.target.checked }))}
                  className="size-4 accent-emerald-500 cursor-pointer"
                />
              </label>
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={closeModal} className="rounded-xl">
                {lang === "ar" ? "إلغاء" : "Cancel"}
              </Button>
              <Button type="submit" variant="gold" disabled={saving} className="rounded-xl shadow-glow">
                {saving
                  ? lang === "ar" ? "جاري الحفظ..." : "Saving..."
                  : editingId
                  ? lang === "ar" ? "حفظ التعديلات" : "Save Changes"
                  : lang === "ar" ? "إنشاء الباقة" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
