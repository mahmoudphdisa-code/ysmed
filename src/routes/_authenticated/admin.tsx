import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, useCallback } from "react";
import { toast } from "sonner";
import {
  Trash2,
  FileText,
  Download,
  Search,
  User,
  Users,
  MessageSquare,
  Shield,
  ShieldCheck,
  CheckCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  UserCheck,
  Building,
  Building2,
  Phone,
  Mail,
  Calendar,
  RefreshCw,
  Activity,
  TrendingUp,
  BarChart3,
  Eye,
  EyeOff,
  Copy,
  Check,
  X,
  Send,
  Filter,
  Sparkles,
  Layers,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ArrowUpToLine,
  GripVertical,
  Plus,
  FolderOpen,
  Edit,
  ImageIcon,
  MapPin,
  Upload,
  ShoppingBag,
  Tag,
  Package,
  ToggleLeft,
  GraduationCap,
  Cpu,
  Receipt,
  FileCheck,
  Factory,
  MoonStar,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader, Section } from "@/components/site/Layout";
import { useI18n } from "@/lib/i18n";
import { solutions } from "@/data/solutions";
import { initialProjects, type PortfolioProject } from "@/data/portfolio";
import { smartProducts as initialSmartProducts, type SmartProduct, type Protocol, smartCategories } from "@/data/smartHomesData";
import { industrialProducts as initialIndustrialProducts } from "@/data/industrialProductsData";
import {
  mapDbRowToIndustrialProduct,
  loadLocalIndustrialProducts,
  type ManagedIndustrialProduct,
} from "@/hooks/useIndustrialProducts";
import { IndustrialStoreTab } from "@/components/admin/IndustrialStoreTab";
import { HeroAdsTab } from "@/components/admin/HeroAdsTab";
import { BundlesPackagesTab } from "@/components/admin/BundlesPackagesTab";
import { InteractiveWidgetsControl } from "@/components/admin/InteractiveWidgetsControl";
import { AdhkarTab } from "@/components/admin/AdhkarTab";
import { initialHeroAds, type HeroAdSlide } from "@/data/heroAdsData";
import { loadLocalHeroAds, mapDbRowToHeroAd, sortHeroAds } from "@/hooks/useHeroAds";
import { smartPackages as initialSmartPackages, type SmartPackage } from "@/data/smartHomesData";
import { industrialBundles as initialIndustrialBundles, type IndustrialBundle } from "@/data/industrialProductsData";
import {
  loadLocalSmartPackages,
  mapDbRowToSmartPackage,
  sortSmartPackages,
} from "@/hooks/useSmartPackages";
import {
  loadLocalIndustrialBundles,
  mapDbRowToIndustrialBundle,
  sortIndustrialBundles,
} from "@/hooks/useIndustrialBundles";
import { MultiImageManager } from "@/components/admin/MultiImageManager";
import { PriceDiscountFields } from "@/components/admin/PriceDiscountFields";
import { RichDescriptionEditor } from "@/components/admin/RichDescriptionEditor";
import {
  fetchAllAdminRequests,
  adminUpdateRequestStatus,
  type StoredProjectRequest,
} from "@/services/engineeringService";
import { requestStatuses } from "@/data/engineeringData";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard — YSMED" },
      { name: "description", content: "Manage YSMED messages, project requests, portfolio and customers." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Page,
});

type Inquiry = {
  id: string;
  user_id?: string | null;
  kind: string;
  sector: string | null;
  name: string;
  company?: string | null;
  email: string;
  phone: string | null;
  message: string;
  status: string;
  created_at: string;
  photo_url?: string | null;
  file_url?: string | null;
  file_name?: string | null;
};

type Profile = {
  id: string;
  full_name: string;
  email?: string;
  phone: string;
  company: string;
  created_at: string;
};

const statuses = ["new", "in_progress", "done"] as const;

// Helper to export data to CSV (Excel compatible with UTF-8 BOM for Arabic & English)
function exportToCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const bom = "\uFEFF";
  const escapeCell = (val: string | number | null | undefined) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const csvContent = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => row.map(escapeCell).join(",")),
  ].join("\r\n");

  const blob = new Blob([bom + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function mapDbRowToSmartProduct(row: any): SmartProduct {
  const specsRaw = (typeof row.specs === "object" && row.specs !== null ? row.specs : {}) as Record<string, unknown>;
  const featuresEn = Array.isArray(row.features_en) ? (row.features_en as string[]) : [];
  const featuresAr = Array.isArray(row.features_ar) ? (row.features_ar as string[]) : [];
  const imagesArr = Array.isArray(row.images) ? (row.images as string[]) : [];
  const colorsArr = Array.isArray(row.available_colors) ? (row.available_colors as any[]) : undefined;
  const gangsArr = Array.isArray(row.available_gangs) ? (row.available_gangs as any[]) : undefined;
  const variantsArr = Array.isArray(row.variants) && row.variants.length > 0 ? (row.variants as any[]) : undefined;

  const maxFeatLen = Math.max(featuresEn.length, featuresAr.length);
  const features = Array.from({ length: maxFeatLen }).map((_, idx) => ({
    en: featuresEn[idx] || featuresAr[idx] || "",
    ar: featuresAr[idx] || featuresEn[idx] || "",
  }));

  return {
    id: row.id,
    slug: row.slug,
    title: { en: row.title_en, ar: row.title_ar },
    category: row.category,
    categoryName: { en: row.category_name_en, ar: row.category_name_ar },
    description: { en: row.description_en, ar: row.description_ar },
    features: features.length > 0 ? features : [{ en: "Standard certified smart device", ar: "جهاز ذكي معتمد" }],
    specs: {
      protocol: (row.protocol as Protocol) || "Wi-Fi",
      voltage: (specsRaw["voltage"] as string) || "100V–240V AC",
      neutralWireRequired: specsRaw["neutralWireRequired"] !== undefined ? (specsRaw["neutralWireRequired"] as boolean | string) : "Flexible",
      voiceCompatibility: Array.isArray(specsRaw["voiceCompatibility"]) ? (specsRaw["voiceCompatibility"] as string[]) : ["Alexa", "Google Assistant"],
      appControl: (specsRaw["appControl"] as string) || "Smart Life / Tuya",
      dimensions: specsRaw["dimensions"] as string | undefined,
      maxLoad: specsRaw["maxLoad"] as string | undefined,
    },
    basePriceEGP: row.base_price_egp,
    originalPriceEGP: row.original_price_egp || undefined,
    images: imagesArr.length > 0 ? imagesArr : ["https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=800&q=80"],
    protocol: (row.protocol as Protocol) || "Wi-Fi",
    inStock: row.in_stock && (row.stock_quantity === undefined || row.stock_quantity > 0),
    stockQuantity: typeof row.stock_quantity === "number" ? row.stock_quantity : (row.in_stock ? 25 : 0),
    isPopular: row.is_popular,
    isDeal: row.is_deal,
    isHidden: Boolean(row.is_hidden),
    orderIndex: typeof row.order_index === "number" ? row.order_index : 0,
    rating: Number(row.rating) || 4.9,
    reviewsCount: row.reviews_count || 15,
    availableColors: colorsArr,
    availableGangs: gangsArr,
    variants: variantsArr,
  };
}

function Page() {
  const { t, tl, lang } = useI18n();
  const isAr = lang === "ar";
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [rows, setRows] = useState<Inquiry[]>([]);
  const [customers, setCustomers] = useState<Profile[]>([]);
  const [rolesMap, setRolesMap] = useState<Record<string, string>>({});
  
  // Navigation & Tabs: overview | inquiries | customers | portfolio | smart-store | industrial-store | bundles | hero-ads | adhkar
  const [tab, setTabState] = useState<"overview" | "inquiries" | "customers" | "portfolio" | "smart-store" | "industrial-store" | "bundles" | "hero-ads" | "adhkar">(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("tab");
      if (p === "inquiries" || p === "customers" || p === "portfolio" || p === "smart-store" || p === "industrial-store" || p === "bundles" || p === "hero-ads" || p === "adhkar") {
        return p;
      }
    }
    return "overview";
  });
  
  // Service filter for Inquiries & Requests tab: all | graduation | smart-homes | solutions
  const [requestServiceFilter, setRequestServiceFilterState] = useState<"all" | "graduation" | "smart-homes" | "solutions">(() => {
    if (typeof window !== "undefined") {
      const s = new URLSearchParams(window.location.search).get("service");
      if (s === "graduation" || s === "smart-homes" || s === "solutions") {
        return s;
      }
    }
    return "all";
  });

  const setTab = useCallback((newTab: "overview" | "inquiries" | "customers" | "portfolio" | "smart-store" | "industrial-store" | "bundles" | "hero-ads" | "adhkar") => {
    setTabState(newTab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (newTab === "overview") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", newTab);
      }
      window.history.replaceState({}, "", url.toString());
    }
  }, []);

  const setRequestServiceFilter = useCallback((newService: "all" | "graduation" | "smart-homes" | "solutions") => {
    setRequestServiceFilterState(newService);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (newService === "all") {
        url.searchParams.delete("service");
      } else {
        url.searchParams.set("service", newService);
      }
      window.history.replaceState({}, "", url.toString());
    }
  }, []);
  const [engineeringRequests, setEngineeringRequests] = useState<StoredProjectRequest[]>([]);
  const [selectedProjectRequest, setSelectedProjectRequest] = useState<StoredProjectRequest | null>(null);

  // Inquiries Filters
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [kindFilter, setKindFilter] = useState<string>("all");
  const [sectorFilter, setSectorFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "7days" | "30days">("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest">("newest");
  const [search, setSearch] = useState<string>("");

  // Customers Filters
  const [customerRoleFilter, setCustomerRoleFilter] = useState<"all" | "admin" | "user">("all");

  // Portfolio Management State
  const [portfolioProjects, setPortfolioProjects] = useState<PortfolioProject[]>(initialProjects);
  const [portfolioSearch, setPortfolioSearch] = useState<string>("");
  const [portfolioSectorFilter, setPortfolioSectorFilter] = useState<string>("all");
  const [portfolioVisibilityFilter, setPortfolioVisibilityFilter] = useState<"all" | "visible" | "hidden">("all");
  const [editingProject, setEditingProject] = useState<PortfolioProject | null>(null);
  const [isCreatingProject, setIsCreatingProject] = useState<boolean>(false);
  const [uploadingImage, setUploadingImage] = useState<boolean>(false);

  // Form State for Project Add / Edit
  const [projectForm, setProjectForm] = useState<{
    title_en: string;
    title_ar: string;
    description_en: string;
    description_ar: string;
    client_name: string;
    sector: string;
    image_url: string;
    location: string;
    year: string;
    is_hidden: boolean;
  }>({
    title_en: "",
    title_ar: "",
    description_en: "",
    description_ar: "",
    client_name: "",
    sector: "smart-agriculture",
    image_url: "",
    location: "",
    year: new Date().getFullYear().toString(),
    is_hidden: false,
  });

  // Smart Store & Products State
  const [smartProductsList, setSmartProductsList] = useState<SmartProduct[]>(initialSmartProducts);
  const [smartSearch, setSmartSearch] = useState<string>("");
  const [smartCategoryFilter, setSmartCategoryFilter] = useState<string>("all");
  const [smartProtocolFilter, setSmartProtocolFilter] = useState<string>("all");
  const [smartStockFilter, setSmartStockFilter] = useState<"all" | "in_stock" | "out_of_stock" | "visible" | "hidden">("all");
  const [editingSmartProduct, setEditingSmartProduct] = useState<SmartProduct | null>(null);
  const [isCreatingSmartProduct, setIsCreatingSmartProduct] = useState<boolean>(false);
  const [quickPriceEditingId, setQuickPriceEditingId] = useState<string | null>(null);
  const [quickPriceValue, setQuickPriceValue] = useState<number>(0);
  const [draggedSmartId, setDraggedSmartId] = useState<string | null>(null);

  // Form State for Product Add / Edit
  const [smartProductForm, setSmartProductForm] = useState<{
    slug: string;
    title_en: string;
    title_ar: string;
    category: string;
    category_name_en: string;
    category_name_ar: string;
    description_en: string;
    description_ar: string;
    base_price_egp: number;
    original_price_egp: number | undefined;
    stock_quantity: number;
    protocol: Protocol;
    images: string[];
    in_stock: boolean;
    is_popular: boolean;
    is_deal: boolean;
    is_hidden: boolean;
  }>({
    slug: "",
    title_en: "",
    title_ar: "",
    category: "switches",
    category_name_en: "Smart Wall Switches",
    category_name_ar: "مفاتيح الحائط الذكية",
    description_en: "",
    description_ar: "",
    base_price_egp: 990,
    original_price_egp: undefined,
    stock_quantity: 25,
    protocol: "Wi-Fi",
    images: [],
    in_stock: true,
    is_popular: false,
    is_deal: false,
    is_hidden: false,
  });

  // Industrial Products & Offers State
  const [industrialProductsList, setIndustrialProductsList] = useState<ManagedIndustrialProduct[]>(
    () => loadLocalIndustrialProducts() ?? initialIndustrialProducts
  );
  const [industrialDbConnected, setIndustrialDbConnected] = useState<boolean>(false);
  const [isCreatingIndustrialProduct, setIsCreatingIndustrialProduct] = useState<boolean>(false);

  // Homepage Hero Advertising Studio State
  const [heroAdsList, setHeroAdsList] = useState<HeroAdSlide[]>(
    () => sortHeroAds(loadLocalHeroAds() ?? initialHeroAds)
  );
  const [heroAdsDbConnected, setHeroAdsDbConnected] = useState<boolean>(false);
  const [isCreatingHeroAd, setIsCreatingHeroAd] = useState<boolean>(false);

  // Bundles & Packages State (Smart Homes + Industrial)
  const [smartPackagesList, setSmartPackagesList] = useState<SmartPackage[]>(
    () => sortSmartPackages(loadLocalSmartPackages() ?? initialSmartPackages.map((p, i) => ({ ...p, orderIndex: p.orderIndex ?? i })))
  );
  const [smartPackagesDbConnected, setSmartPackagesDbConnected] = useState<boolean>(false);
  const [industrialBundlesList, setIndustrialBundlesList] = useState<IndustrialBundle[]>(
    () => sortIndustrialBundles(loadLocalIndustrialBundles() ?? initialIndustrialBundles.map((b, i) => ({ ...b, orderIndex: b.orderIndex ?? i })))
  );
  const [industrialBundlesDbConnected, setIndustrialBundlesDbConnected] = useState<boolean>(false);
  const [isCreatingBundle, setIsCreatingBundle] = useState<boolean>(false);

  // Loading & Sync state
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());

  // Modals state
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Profile | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);

  // Fetch all admin data
  const fetchData = useCallback(async (isSilent = false) => {
    if (!isSilent) setRefreshing(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        setIsAdmin(false);
        setLoading(false);
        setRefreshing(false);
        return;
      }
      setCurrentUserId(u.user.id);

      const { data: role } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", u.user.id)
        .eq("role", "admin")
        .maybeSingle();

      if (!role) {
        setIsAdmin(false);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      setIsAdmin(true);

      const [inqRes, profRes, rolesRes, projRes, smartRes, indRes, heroAdsRes, smartPkgRes, indBndRes, engRequests] = await Promise.all([
        supabase.from("inquiries").select("*").order("created_at", { ascending: false }),
        supabase.from("profiles").select("id, full_name, email, phone, company, created_at").order("created_at", { ascending: false }),
        supabase.from("user_roles").select("user_id, role"),
        supabase.from("portfolio_projects").select("*").order("order_index", { ascending: true }),
        supabase.from("smart_products").select("*").order("order_index", { ascending: true }),
        supabase.from("industrial_products" as any).select("*").order("order_index", { ascending: true }),
        supabase.from("hero_ads" as any).select("*").order("order_index", { ascending: true }),
        supabase.from("smart_packages" as any).select("*").order("order_index", { ascending: true }),
        supabase.from("industrial_bundles" as any).select("*").order("order_index", { ascending: true }),
        fetchAllAdminRequests(),
      ]);

      setEngineeringRequests(engRequests || []);

      if (inqRes.error) console.error("Inquiries fetch error:", inqRes.error);
      if (rolesRes.error) console.warn("User roles fetch error:", rolesRes.error);
      if (projRes.error) console.warn("Portfolio projects fetch error:", projRes.error);
      if (smartRes?.error) console.warn("Smart products fetch error:", smartRes.error);

      // Handle profiles fetch with fallback if 'email' column does not exist yet in public.profiles table
      let loadedProfiles: Profile[] = [];
      if (profRes.error) {
        console.warn("Profiles query with 'email' failed (PGRST204). Retrying without 'email' column...", profRes.error.message);
        const fallbackRes = await supabase
          .from("profiles")
          .select("id, full_name, phone, company, created_at")
          .order("created_at", { ascending: false });

        if (fallbackRes.data) {
          loadedProfiles = (fallbackRes.data as unknown) as Profile[];
        } else if (fallbackRes.error) {
          console.error("Profiles fallback fetch error:", fallbackRes.error);
        }
      } else if (profRes.data) {
        loadedProfiles = profRes.data as Profile[];
      }

      const rawInquiries = (inqRes.data as Inquiry[]) ?? [];
      setRows(rawInquiries);

      // Build inquiry contact map by user_id to enrich any profiles that might lack email/phone/company
      const inqUserMap = new Map<
        string,
        { email?: string | undefined; phone?: string | undefined; company?: string | undefined; name?: string | undefined }
      >();
      rawInquiries.forEach((item) => {
        if (item.user_id) {
          const existing = inqUserMap.get(item.user_id);
          if (!existing) {
            inqUserMap.set(item.user_id, {
              email: item.email,
              phone: item.phone ?? undefined,
              company: item.company ?? undefined,
              name: item.name,
            });
          }
        }
      });

      // Enrich loaded profiles with emails and phone numbers from inquiries
      const existingUserIds = new Set(loadedProfiles.map((p) => p.id));
      const enrichedProfiles: Profile[] = loadedProfiles.map((p) => {
        const matched = inqUserMap.get(p.id);
        return {
          ...p,
          email: p.email || matched?.email || "",
          phone: p.phone || matched?.phone || "",
          company: p.company || matched?.company || "",
          full_name: p.full_name || matched?.name || "",
        };
      });

      // Also include distinct inquiry client accounts that have a user_id not yet in profiles table
      rawInquiries.forEach((item) => {
        if (item.user_id && !existingUserIds.has(item.user_id)) {
          existingUserIds.add(item.user_id);
          enrichedProfiles.push({
            id: item.user_id,
            full_name: item.name || "Client",
            email: item.email || "",
            phone: item.phone || "",
            company: item.company || "",
            created_at: item.created_at,
          });
        }
      });

      setCustomers(enrichedProfiles);

      if (projRes.data && projRes.data.length > 0) {
        setPortfolioProjects(projRes.data as PortfolioProject[]);
      } else {
        // Fallback to sample portfolio if table empty
        setPortfolioProjects(initialProjects);
      }

      if (smartRes?.data && smartRes.data.length > 0) {
        const mappedSmart = smartRes.data.map(mapDbRowToSmartProduct);
        mappedSmart.sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
        setSmartProductsList(mappedSmart);
      } else {
        setSmartProductsList(initialSmartProducts);
      }

      if (indRes?.error) {
        setIndustrialDbConnected(false);
        const localInd = loadLocalIndustrialProducts() ?? initialIndustrialProducts;
        setIndustrialProductsList([...localInd].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)));
      } else {
        setIndustrialDbConnected(true);
        if (indRes?.data && indRes.data.length > 0) {
          const mappedInd = indRes.data.map(mapDbRowToIndustrialProduct);
          mappedInd.sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
          setIndustrialProductsList(mappedInd);
        } else {
          const localInd = loadLocalIndustrialProducts() ?? initialIndustrialProducts;
          setIndustrialProductsList([...localInd].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)));
        }
      }

      if (heroAdsRes?.error) {
        setHeroAdsDbConnected(false);
        setHeroAdsList(sortHeroAds(loadLocalHeroAds() ?? initialHeroAds));
      } else {
        setHeroAdsDbConnected(true);
        if (heroAdsRes?.data && heroAdsRes.data.length > 0) {
          const mappedAds = heroAdsRes.data.map((row: any, idx: number) => mapDbRowToHeroAd(row, idx));
          setHeroAdsList(sortHeroAds(mappedAds));
        } else {
          setHeroAdsList(sortHeroAds(loadLocalHeroAds() ?? initialHeroAds));
        }
      }

      if (smartPkgRes?.error) {
        setSmartPackagesDbConnected(false);
        const localPkg = loadLocalSmartPackages();
        if (localPkg) setSmartPackagesList(sortSmartPackages(localPkg));
      } else {
        setSmartPackagesDbConnected(true);
        if (smartPkgRes?.data && smartPkgRes.data.length > 0) {
          setSmartPackagesList(sortSmartPackages(smartPkgRes.data.map((r: any, i: number) => mapDbRowToSmartPackage(r, i))));
        } else {
          const localPkg = loadLocalSmartPackages();
          if (localPkg) setSmartPackagesList(sortSmartPackages(localPkg));
        }
      }

      if (indBndRes?.error) {
        setIndustrialBundlesDbConnected(false);
        const localBnd = loadLocalIndustrialBundles();
        if (localBnd) setIndustrialBundlesList(sortIndustrialBundles(localBnd));
      } else {
        setIndustrialBundlesDbConnected(true);
        if (indBndRes?.data && indBndRes.data.length > 0) {
          setIndustrialBundlesList(sortIndustrialBundles(indBndRes.data.map((r: any, i: number) => mapDbRowToIndustrialBundle(r, i))));
        } else {
          const localBnd = loadLocalIndustrialBundles();
          if (localBnd) setIndustrialBundlesList(sortIndustrialBundles(localBnd));
        }
      }

      if (rolesRes.data) {
        const rMap: Record<string, string> = {};
        rolesRes.data.forEach((r) => {
          rMap[r.user_id] = r.role;
        });
        setRolesMap(rMap);
      }
      setLastRefreshed(new Date());
    } catch (err) {
      console.error("Admin data load error:", err);
      toast.error(lang === "ar" ? "تعذر تحميل البيانات" : "Failed to load data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [lang]);

  // Initial Load & Realtime Subscriptions
  useEffect(() => {
    fetchData();

    // Setup Supabase Realtime Channels for live synchronization
    const inqChannel = supabase
      .channel("admin-inquiries-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "inquiries" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newInq = payload.new as Inquiry;
            setRows((prev) => [newInq, ...prev.filter((x) => x.id !== newInq.id)]);
            toast.info(lang === "ar" ? "طلب جديد وصل للتو!" : "New inquiry received!");
          } else if (payload.eventType === "UPDATE") {
            const updated = payload.new as Inquiry;
            setRows((prev) => prev.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
            setSelectedInquiry((cur) => (cur?.id === updated.id ? { ...cur, ...updated } : cur));
          } else if (payload.eventType === "DELETE") {
            const oldId = (payload.old as Record<string, unknown>)["id"] as string | undefined;
            if (oldId) {
              setRows((prev) => prev.filter((x) => x.id !== oldId));
              setSelectedInquiry((cur) => (cur?.id === oldId ? null : cur));
            }
          }
        }
      )
      .subscribe();

    const profChannel = supabase
      .channel("admin-profiles-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newProf = payload.new as Profile;
            setCustomers((prev) => [newProf, ...prev.filter((x) => x.id !== newProf.id)]);
          } else if (payload.eventType === "UPDATE") {
            const updated = payload.new as Profile;
            setCustomers((prev) => prev.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
            setSelectedCustomer((cur) => (cur?.id === updated.id ? { ...cur, ...updated } : cur));
          } else if (payload.eventType === "DELETE") {
            const oldId = (payload.old as Record<string, unknown>)["id"] as string | undefined;
            if (oldId) {
              setCustomers((prev) => prev.filter((x) => x.id !== oldId));
              setSelectedCustomer((cur) => (cur?.id === oldId ? null : cur));
            }
          }
        }
      )
      .subscribe();

    const projChannel = supabase
      .channel("admin-portfolio-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "portfolio_projects" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newP = payload.new as PortfolioProject;
            setPortfolioProjects((prev) => [newP, ...prev.filter((p) => p.id !== newP.id)]);
          } else if (payload.eventType === "UPDATE") {
            const updP = payload.new as PortfolioProject;
            setPortfolioProjects((prev) => prev.map((p) => (p.id === updP.id ? { ...p, ...updP } : p)));
          } else if (payload.eventType === "DELETE") {
            const oldId = (payload.old as Record<string, unknown>)["id"] as string | undefined;
            if (oldId) {
              setPortfolioProjects((prev) => prev.filter((p) => p.id !== oldId));
            }
          }
        }
      )
      .subscribe();

    const smartChannel = supabase
      .channel("admin-smart-products-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "smart_products" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newP = mapDbRowToSmartProduct(payload.new);
            setSmartProductsList((prev) =>
              [newP, ...prev.filter((p) => p.id !== newP.id)].sort(
                (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)
              )
            );
          } else if (payload.eventType === "UPDATE") {
            const updP = mapDbRowToSmartProduct(payload.new);
            setSmartProductsList((prev) =>
              prev
                .map((p) => (p.id === updP.id ? { ...p, ...updP } : p))
                .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
            );
          } else if (payload.eventType === "DELETE") {
            const oldId = (payload.old as Record<string, unknown>)["id"] as string | undefined;
            if (oldId) {
              setSmartProductsList((prev) => prev.filter((p) => p.id !== oldId));
            }
          }
        }
      )
      .subscribe();

    let indChannel: ReturnType<typeof supabase.channel> | null = null;
    try {
      indChannel = supabase
        .channel(`admin-industrial-products-live-${Date.now()}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "industrial_products" },
          (payload) => {
            if (payload.eventType === "INSERT") {
              const newP = mapDbRowToIndustrialProduct(payload.new);
              setIndustrialProductsList((prev) =>
                [newP, ...prev.filter((p) => p.id !== newP.id)].sort(
                  (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)
                )
              );
            } else if (payload.eventType === "UPDATE") {
              const updP = mapDbRowToIndustrialProduct(payload.new);
              setIndustrialProductsList((prev) =>
                prev
                  .map((p) => (p.id === updP.id ? { ...p, ...updP } : p))
                  .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
              );
            } else if (payload.eventType === "DELETE") {
              const oldId = (payload.old as Record<string, unknown>)["id"] as string | undefined;
              if (oldId) {
                setIndustrialProductsList((prev) => prev.filter((p) => p.id !== oldId));
              }
            }
          }
        )
        .subscribe();
    } catch (e) {
      console.warn("Admin industrial realtime subscribe warning:", e);
    }

    let heroAdsChannel: ReturnType<typeof supabase.channel> | null = null;
    try {
      heroAdsChannel = supabase
        .channel(`admin-hero-ads-live-${Date.now()}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "hero_ads" },
          (payload) => {
            if (payload.eventType === "INSERT") {
              const created = mapDbRowToHeroAd(payload.new);
              setHeroAdsList((prev) => sortHeroAds([created, ...prev.filter((s) => s.id !== created.id)]));
            } else if (payload.eventType === "UPDATE") {
              const updated = mapDbRowToHeroAd(payload.new);
              setHeroAdsList((prev) => sortHeroAds(prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s))));
            } else if (payload.eventType === "DELETE") {
              const oldId = (payload.old as Record<string, unknown>)["id"] as string | undefined;
              if (oldId) {
                setHeroAdsList((prev) => prev.filter((s) => s.id !== oldId));
              }
            }
          }
        )
        .subscribe();
    } catch (e) {
      console.warn("Admin hero ads realtime subscribe warning:", e);
    }

    let smartPkgChannel: ReturnType<typeof supabase.channel> | null = null;
    try {
      smartPkgChannel = supabase
        .channel(`admin-smart-packages-live-${Date.now()}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "smart_packages" }, (payload) => {
          if (payload.eventType === "INSERT") {
            const created = mapDbRowToSmartPackage(payload.new);
            setSmartPackagesList((prev) => sortSmartPackages([created, ...prev.filter((p) => p.id !== created.id)]));
          } else if (payload.eventType === "UPDATE") {
            const updated = mapDbRowToSmartPackage(payload.new);
            setSmartPackagesList((prev) => sortSmartPackages(prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p))));
          } else if (payload.eventType === "DELETE") {
            const oldId = (payload.old as Record<string, unknown>)["id"] as string | undefined;
            if (oldId) setSmartPackagesList((prev) => prev.filter((p) => p.id !== oldId));
          }
        })
        .subscribe();
    } catch (e) {
      console.warn("Admin smart packages realtime subscribe warning:", e);
    }

    let indBndChannel: ReturnType<typeof supabase.channel> | null = null;
    try {
      indBndChannel = supabase
        .channel(`admin-industrial-bundles-live-${Date.now()}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "industrial_bundles" }, (payload) => {
          if (payload.eventType === "INSERT") {
            const created = mapDbRowToIndustrialBundle(payload.new);
            setIndustrialBundlesList((prev) => sortIndustrialBundles([created, ...prev.filter((b) => b.id !== created.id)]));
          } else if (payload.eventType === "UPDATE") {
            const updated = mapDbRowToIndustrialBundle(payload.new);
            setIndustrialBundlesList((prev) => sortIndustrialBundles(prev.map((b) => (b.id === updated.id ? { ...b, ...updated } : b))));
          } else if (payload.eventType === "DELETE") {
            const oldId = (payload.old as Record<string, unknown>)["id"] as string | undefined;
            if (oldId) setIndustrialBundlesList((prev) => prev.filter((b) => b.id !== oldId));
          }
        })
        .subscribe();
    } catch (e) {
      console.warn("Admin industrial bundles realtime subscribe warning:", e);
    }

    const engChannel = supabase
      .channel("admin-project-requests-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "project_requests" },
        async () => {
          const updated = await fetchAllAdminRequests();
          setEngineeringRequests(updated || []);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(inqChannel);
      supabase.removeChannel(profChannel);
      supabase.removeChannel(projChannel);
      supabase.removeChannel(smartChannel);
      if (indChannel) supabase.removeChannel(indChannel);
      if (heroAdsChannel) supabase.removeChannel(heroAdsChannel);
      if (smartPkgChannel) supabase.removeChannel(smartPkgChannel);
      if (indBndChannel) supabase.removeChannel(indBndChannel);
      supabase.removeChannel(engChannel);
    };
  }, [fetchData, lang]);

  // Status counts
  const counts = useMemo(
    () => Object.fromEntries(statuses.map((s) => [s, rows.filter((r) => r.status === s).length])),
    [rows]
  );

  // Sector helper
  const getSector = useCallback((slug: string | null | undefined) => {
    if (!slug) return null;
    return solutions.find((x) => x.slug === slug);
  }, []);

  const sectorName = useCallback((slug: string | null | undefined) => {
    const s = getSector(slug);
    return s ? tl(s.title) : null;
  }, [getSector, tl]);

  // Filtered inquiries
  const filteredRows = useMemo(() => {
    const now = Date.now();
    return rows
      .filter((r) => {
        if (statusFilter !== "all" && r.status !== statusFilter) return false;
        if (kindFilter !== "all" && r.kind !== kindFilter) return false;
        if (sectorFilter !== "all" && r.sector !== sectorFilter) return false;

        if (dateFilter !== "all") {
          const itemTime = new Date(r.created_at).getTime();
          const diffHours = (now - itemTime) / (1000 * 60 * 60);
          if (dateFilter === "today" && diffHours > 24) return false;
          if (dateFilter === "7days" && diffHours > 24 * 7) return false;
          if (dateFilter === "30days" && diffHours > 24 * 30) return false;
        }

        if (search.trim()) {
          const q = search.toLowerCase();
          const match =
            r.name.toLowerCase().includes(q) ||
            r.email.toLowerCase().includes(q) ||
            (r.phone && r.phone.toLowerCase().includes(q)) ||
            (r.company && r.company.toLowerCase().includes(q)) ||
            r.message.toLowerCase().includes(q) ||
            (r.sector && r.sector.toLowerCase().includes(q));
          if (!match) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const timeA = new Date(a.created_at).getTime();
        const timeB = new Date(b.created_at).getTime();
        return sortBy === "newest" ? timeB - timeA : timeA - timeB;
      });
  }, [rows, statusFilter, kindFilter, sectorFilter, dateFilter, search, sortBy]);

  // ─── THREE CORE SERVICES SEGREGATION ────────────────────────────────────
  const smartHomeInquiries = useMemo(
    () =>
      rows.filter(
        (r) =>
          r.kind === "smart_home_installation" ||
          r.kind === "smart_home_order" ||
          r.sector === "smart-buildings"
      ),
    [rows]
  );

  const solutionsInquiries = useMemo(
    () =>
      rows.filter(
        (r) =>
          r.kind !== "smart_home_installation" &&
          r.kind !== "smart_home_order" &&
          r.sector !== "smart-buildings"
      ),
    [rows]
  );

  const filteredEngineeringRequests = useMemo(() => {
    return engineeringRequests
      .filter((p) => {
        if (statusFilter !== "all" && p.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          const match =
            (p.reference_number || "").toLowerCase().includes(q) ||
            (p.project_title || "").toLowerCase().includes(q) ||
            (p.full_name || "").toLowerCase().includes(q) ||
            (p.email || "").toLowerCase().includes(q) ||
            (p.phone ? String(p.phone).toLowerCase().includes(q) : false) ||
            (p.university ? String(p.university).toLowerCase().includes(q) : false) ||
            (p.project_description ? String(p.project_description).toLowerCase().includes(q) : false);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const timeA = new Date(a.created_at).getTime();
        const timeB = new Date(b.created_at).getTime();
        return sortBy === "newest" ? timeB - timeA : timeA - timeB;
      });
  }, [engineeringRequests, statusFilter, search, sortBy]);

  const filteredSmartHomeInquiries = useMemo(() => {
    return filteredRows.filter(
      (r) =>
        r.kind === "smart_home_installation" ||
        r.kind === "smart_home_order" ||
        r.sector === "smart-buildings"
    );
  }, [filteredRows]);

  const filteredSolutionsInquiries = useMemo(() => {
    return filteredRows.filter(
      (r) =>
        r.kind !== "smart_home_installation" &&
        r.kind !== "smart_home_order" &&
        r.sector !== "smart-buildings"
    );
  }, [filteredRows]);

  const totalAllRequestsCount = engineeringRequests.length + rows.length;

  // Filtered customers
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      if (customerRoleFilter !== "all") {
        const isAdm = rolesMap[c.id] === "admin";
        if (customerRoleFilter === "admin" && !isAdm) return false;
        if (customerRoleFilter === "user" && isAdm) return false;
      }

      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        (c.full_name && c.full_name.toLowerCase().includes(q)) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.phone && c.phone.toLowerCase().includes(q)) ||
        (c.company && c.company.toLowerCase().includes(q))
      );
    });
  }, [customers, customerRoleFilter, search, rolesMap]);

  // Filtered portfolio projects for admin
  const filteredPortfolio = useMemo(() => {
    return portfolioProjects.filter((p) => {
      if (portfolioSectorFilter !== "all" && p.sector !== portfolioSectorFilter) return false;
      if (portfolioVisibilityFilter === "visible" && p.is_hidden) return false;
      if (portfolioVisibilityFilter === "hidden" && !p.is_hidden) return false;

      if (portfolioSearch.trim()) {
        const q = portfolioSearch.toLowerCase();
        const match =
          p.title_en.toLowerCase().includes(q) ||
          p.title_ar.toLowerCase().includes(q) ||
          p.description_en.toLowerCase().includes(q) ||
          p.description_ar.toLowerCase().includes(q) ||
          (p.client_name && p.client_name.toLowerCase().includes(q)) ||
          (p.location && p.location.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [portfolioProjects, portfolioSectorFilter, portfolioVisibilityFilter, portfolioSearch]);

  // Filtered smart products for admin
  const filteredSmartProducts = useMemo(() => {
    return smartProductsList.filter((p) => {
      if (smartCategoryFilter !== "all" && p.category !== smartCategoryFilter) return false;
      if (smartProtocolFilter !== "all" && p.protocol !== smartProtocolFilter) return false;
      if (smartStockFilter === "in_stock" && !p.inStock) return false;
      if (smartStockFilter === "out_of_stock" && p.inStock) return false;
      if (smartStockFilter === "visible" && p.isHidden) return false;
      if (smartStockFilter === "hidden" && !p.isHidden) return false;

      if (smartSearch.trim()) {
        const q = smartSearch.toLowerCase();
        const matchTitle = p.title.en.toLowerCase().includes(q) || p.title.ar.toLowerCase().includes(q);
        const matchCategory = p.categoryName.en.toLowerCase().includes(q) || p.categoryName.ar.toLowerCase().includes(q);
        const matchSlug = p.slug.toLowerCase().includes(q);
        if (!matchTitle && !matchCategory && !matchSlug) return false;
      }
      return true;
    });
  }, [smartProductsList, smartCategoryFilter, smartProtocolFilter, smartStockFilter, smartSearch]);

  // Sector demand counts for analytics
  const sectorDemand = useMemo(() => {
    const map: Record<string, number> = {};
    rows.forEach((r) => {
      if (r.sector) {
        map[r.sector] = (map[r.sector] || 0) + 1;
      }
    });
    return Object.entries(map)
      .map(([slug, count]) => ({
        slug,
        count,
        sector: solutions.find((s) => s.slug === slug),
      }))
      .sort((a, b) => b.count - a.count);
  }, [rows]);

  // Formatting helpers
  const formatDate = (d: string) => {
    try {
      return new Date(d).toLocaleString(lang === "ar" ? "ar-EG" : "en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
      });
    } catch {
      return d;
    }
  };

  const timeAgo = (dateStr: string) => {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return lang === "ar" ? "الآن" : "Just now";
    if (diffMins < 60) return lang === "ar" ? `منذ ${diffMins} دقيقة` : `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return lang === "ar" ? `منذ ${diffHours} ساعة` : `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return lang === "ar" ? `منذ ${diffDays} يوم` : `${diffDays}d ago`;
  };

  // Actions for Inquiries
  const setStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("inquiries").update({ status }).eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setRows((r) => r.map((x) => (x.id === id ? { ...x, status } : x)));
    if (selectedInquiry?.id === id) {
      setSelectedInquiry((prev) => (prev ? { ...prev, status } : null));
    }
    toast.success(lang === "ar" ? "تم حفظ الحالة في Supabase بنجاح" : "Status updated in Supabase successfully");
  };

  const setEngineeringStatus = async (projectId: string, newStatus: string) => {
    try {
      const ok = await adminUpdateRequestStatus(projectId, newStatus);
      if (ok) {
        setEngineeringRequests((prev) =>
          prev.map((item) => (item.id === projectId ? { ...item, status: newStatus } : item))
        );
        if (selectedProjectRequest?.id === projectId) {
          setSelectedProjectRequest((prev) => (prev ? { ...prev, status: newStatus } : null));
        }
        toast.success(
          lang === "ar"
            ? "تم حفظ حالة مشروع التخرج في Supabase بنجاح"
            : "Graduation project status saved in Supabase"
        );
      }
    } catch (err) {
      console.error(err);
      toast.error(lang === "ar" ? "فشل تحديث الحالة في Supabase" : "Failed to update status in Supabase");
    }
  };

  const removeProjectRequest = async (id: string) => {
    if (!confirm(lang === "ar" ? "هل أنت متأكد من حذف طلب مشروع التخرج هذا نهائياً من قاعدة البيانات؟" : "Are you sure you want to permanently delete this project request?")) return;
    try {
      const { error } = await supabase.from("project_requests" as any).delete().eq("id", id);
      if (error) throw error;
      setEngineeringRequests((prev) => prev.filter((p) => p.id !== id));
      if (selectedProjectRequest?.id === id) {
        setSelectedProjectRequest(null);
      }
      toast.success(lang === "ar" ? "تم حذف الطلب بنجاح من قاعدة البيانات" : "Project request deleted from Supabase");
    } catch (err) {
      console.error(err);
      toast.error(lang === "ar" ? "تعذر حذف الطلب" : "Failed to delete request");
    }
  };

  const removeInquiry = async (id: string) => {
    if (!confirm(lang === "ar" ? "هل أنت متأكد من حذف هذه الرسالة نهائياً؟" : "Are you sure you want to delete this message?")) return;
    const { error } = await supabase.from("inquiries").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setRows((r) => r.filter((x) => x.id !== id));
    if (selectedInquiry?.id === id) {
      setSelectedInquiry(null);
    }
    toast.success(lang === "ar" ? "تم حذف الرسالة بنجاح" : "Message deleted");
  };

  const deleteUser = async (id: string, name: string) => {
    if (id === currentUserId) {
      toast.error(t("cannotDemoteSelf"));
      return;
    }

    if (
      !confirm(
        lang === "ar"
          ? `هل أنت متأكد من رغبتك في حذف المستخدم "${name || id}"؟ سيتم حذف جميع بياناته.`
          : `Are you sure you want to delete user "${name || id}"? All their data will be deleted.`
      )
    ) {
      return;
    }

    try {
      const { error: rpcError } = await supabase.rpc("delete_user_by_admin" as never, {
        target_user_id: id,
      } as never);

      if (rpcError) {
        const { error: profileError } = await supabase.from("profiles").delete().eq("id", id);
        if (profileError) throw profileError;
      }

      setCustomers((prev) => prev.filter((c) => c.id !== id));
      setRows((prev) => prev.filter((r) => r.user_id !== id));
      if (selectedCustomer?.id === id) {
        setSelectedCustomer(null);
      }
      toast.success(t("userDeleted"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete user");
    }
  };

  // Toggle user role between admin and user
  const updateUserRole = async (targetUserId: string, newRole: "admin" | "user") => {
    if (targetUserId === currentUserId && newRole !== "admin") {
      toast.error(t("cannotDemoteSelf"));
      return;
    }

    try {
      if (newRole === "admin") {
        const { error } = await supabase.from("user_roles").upsert(
          { user_id: targetUserId, role: "admin" },
          { onConflict: "user_id,role" }
        );
        if (error) throw error;
        setRolesMap((prev) => ({ ...prev, [targetUserId]: "admin" }));
      } else {
        const { error } = await supabase
          .from("user_roles")
          .delete()
          .eq("user_id", targetUserId)
          .eq("role", "admin");
        if (error) throw error;
        setRolesMap((prev) => {
          const next = { ...prev };
          delete next[targetUserId];
          return next;
        });
      }
      toast.success(t("roleUpdated"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update role");
    }
  };

  // Copy contact info to clipboard
  const copyContactInfo = (inq: Inquiry) => {
    const lines = [
      `Name: ${inq.name}`,
      inq.company ? `Company: ${inq.company}` : null,
      `Email: ${inq.email}`,
      inq.phone ? `Phone: ${inq.phone}` : null,
      inq.sector ? `Sector: ${inq.sector}` : null,
      `Type: ${inq.kind === "request" ? "Project Request" : "Contact Inquiry"}`,
      `Message: ${inq.message}`,
    ]
      .filter(Boolean)
      .join("\n");

    navigator.clipboard.writeText(lines);
    toast.success(t("infoCopied"));
  };

  // Quick communication helpers
  const getMailtoUrl = (inq: Inquiry) => {
    const subject = encodeURIComponent(
      inq.kind === "request"
        ? `Regarding your YSMED Project Request: ${sectorName(inq.sector) || "Engineering Solutions"}`
        : "Regarding your inquiry on YSMED"
    );
    const body = encodeURIComponent(
      `Dear ${inq.name},\n\nThank you for reaching out to YSMED regarding your inquiry:\n"${inq.message}"\n\nBest regards,\nYSMED Engineering Solutions`
    );
    return `mailto:${inq.email}?subject=${subject}&body=${body}`;
  };

  const getWhatsAppUrl = (phone: string | null, name: string) => {
    if (!phone) return null;
    const cleanPhone = phone.replace(/[^0-9]/g, "");
    const text = encodeURIComponent(
      lang === "ar"
        ? `مرحباً ${name}، نتواصل معك من فريق YSMED للحلول الهندسية والتقنية بخصوص طلبك.`
        : `Hello ${name}, this is YSMED Engineering Solutions following up on your inquiry.`
    );
    return `https://wa.me/${cleanPhone}?text=${text}`;
  };

  // ══════════════════════════════════════════════════════════════════════════
  // PORTFOLIO MANAGEMENT ACTIONS (Add, Edit, View, Hide, Delete)
  // ══════════════════════════════════════════════════════════════════════════

  // Open modal to create a new project
  const openCreateProjectModal = () => {
    setEditingProject(null);
    setProjectForm({
      title_en: "",
      title_ar: "",
      description_en: "",
      description_ar: "",
      client_name: "",
      sector: "smart-agriculture",
      image_url: "",
      location: "",
      year: new Date().getFullYear().toString(),
      is_hidden: false,
    });
    setIsCreatingProject(true);
  };

  // Open modal to edit an existing project
  const openEditProjectModal = (proj: PortfolioProject) => {
    setEditingProject(proj);
    setProjectForm({
      title_en: proj.title_en,
      title_ar: proj.title_ar,
      description_en: proj.description_en,
      description_ar: proj.description_ar,
      client_name: proj.client_name || "",
      sector: proj.sector || "smart-agriculture",
      image_url: proj.image_url,
      location: proj.location || "",
      year: proj.year || new Date().getFullYear().toString(),
      is_hidden: proj.is_hidden,
    });
    setIsCreatingProject(true);
  };

  // Handle uploading project cover image to Supabase storage
  const handleUploadProjectImage = async (file: File) => {
    setUploadingImage(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const cleanName = `portfolio_${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
      const filePath = `portfolio/${cleanName}`;

      const { error: uploadError } = await supabase.storage
        .from("inquiry-attachments")
        .upload(filePath, file, { cacheControl: "3600", upsert: true });

      if (uploadError) {
        throw uploadError;
      }

      const { data: urlData } = supabase.storage
        .from("inquiry-attachments")
        .getPublicUrl(filePath);

      setProjectForm((prev) => ({ ...prev, image_url: urlData.publicUrl }));
      toast.success(lang === "ar" ? "تم رفع صورة المشروع بنجاح!" : "Project image uploaded successfully!");
    } catch (err) {
      console.error("Upload image error:", err);
      toast.error(err instanceof Error ? err.message : "Error uploading image");
    } finally {
      setUploadingImage(false);
    }
  };

  // Save Project (Create or Update)
  const handleSaveProject = async () => {
    if (!projectForm.title_en.trim() || !projectForm.title_ar.trim()) {
      toast.error(lang === "ar" ? "يرجى كتابة عنوان المشروع بالعربية والإنجليزية" : "Please enter project title in both languages");
      return;
    }
    if (!projectForm.image_url.trim()) {
      toast.error(lang === "ar" ? "يرجى توفير صورة للمشروع" : "Please provide an image for the project");
      return;
    }

    try {
      if (editingProject) {
        // Update existing project
        const { error } = await supabase
          .from("portfolio_projects")
          .update({
            title_en: projectForm.title_en,
            title_ar: projectForm.title_ar,
            description_en: projectForm.description_en,
            description_ar: projectForm.description_ar,
            client_name: projectForm.client_name || null,
            sector: projectForm.sector || null,
            image_url: projectForm.image_url,
            location: projectForm.location || null,
            year: projectForm.year || null,
            is_hidden: projectForm.is_hidden,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingProject.id);

        if (error) {
          // If update failed (e.g. initial memory-only demo), update local state
          console.warn("DB update failed, updating local state:", error.message);
        }

        setPortfolioProjects((prev) =>
          prev.map((p) =>
            p.id === editingProject.id
              ? {
                  ...p,
                  ...projectForm,
                }
              : p
          )
        );
        toast.success(t("projectSaved"));
      } else {
        // Insert new project
        const newProjPayload = {
          title_en: projectForm.title_en,
          title_ar: projectForm.title_ar,
          description_en: projectForm.description_en,
          description_ar: projectForm.description_ar,
          client_name: projectForm.client_name || null,
          sector: projectForm.sector || null,
          image_url: projectForm.image_url,
          location: projectForm.location || null,
          year: projectForm.year || null,
          is_hidden: projectForm.is_hidden,
          order_index: portfolioProjects.length + 1,
        };

        const { data, error } = await supabase
          .from("portfolio_projects")
          .insert(newProjPayload)
          .select()
          .maybeSingle();

        if (error || !data) {
          // Fallback to local state if table isn't migrated yet
          const tempId = `proj-${Date.now()}`;
          setPortfolioProjects((prev) => [{ ...newProjPayload, id: tempId }, ...prev]);
        } else {
          setPortfolioProjects((prev) => [data as PortfolioProject, ...prev]);
        }
        toast.success(t("projectSaved"));
      }

      setIsCreatingProject(false);
      setEditingProject(null);
    } catch (err) {
      console.error("Save project error:", err);
      toast.error(err instanceof Error ? err.message : "Error saving project");
    }
  };

  // Toggle Project Visibility (Hide / Show on website)
  const toggleProjectVisibility = async (proj: PortfolioProject) => {
    const nextHidden = !proj.is_hidden;
    try {
      await supabase
        .from("portfolio_projects")
        .update({ is_hidden: nextHidden })
        .eq("id", proj.id);

      // Optimistically update
      setPortfolioProjects((prev) =>
        prev.map((p) => (p.id === proj.id ? { ...p, is_hidden: nextHidden } : p))
      );

      if (nextHidden) {
        toast.info(lang === "ar" ? "تم إخفاء المشروع من الموقع بنجاح" : "Project hidden from website");
      } else {
        toast.success(lang === "ar" ? "المشروع ظاهر الآن في سابقة الأعمال بالموقع" : "Project is now visible on website");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to toggle visibility");
    }
  };

  // Delete Project from Portfolio
  const handleDeleteProject = async (proj: PortfolioProject) => {
    if (!confirm(t("confirmDeleteProject"))) return;
    try {
      await supabase.from("portfolio_projects").delete().eq("id", proj.id);
      setPortfolioProjects((prev) => prev.filter((p) => p.id !== proj.id));
      toast.success(t("projectDeleted"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete project");
    }
  };

  // Seed initial sample projects to Supabase table
  const handleSeedSampleProjects = async () => {
    try {
      for (const p of initialProjects) {
        await supabase.from("portfolio_projects").upsert({
          title_en: p.title_en,
          title_ar: p.title_ar,
          description_en: p.description_en,
          description_ar: p.description_ar,
          client_name: p.client_name ?? null,
          sector: p.sector ?? null,
          image_url: p.image_url,
          location: p.location ?? null,
          year: p.year ?? null,
          is_hidden: false,
          order_index: p.order_index ?? 0,
        });
      }
      toast.success(lang === "ar" ? "تم استيراد المشاريع النموذجية إلى قاعدة البيانات" : "Sample projects seeded to Supabase!");
      fetchData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Seed error");
    }
  };

  // ─── SMART STORE & PRODUCTS HANDLERS ───────────────────────────────────────

  const openCreateSmartProductModal = () => {
    setEditingSmartProduct(null);
    setSmartProductForm({
      slug: `ysmed-device-${Date.now().toString(36)}`,
      title_en: "",
      title_ar: "",
      category: "switches",
      category_name_en: "Smart Wall Switches",
      category_name_ar: "مفاتيح الحائط الذكية",
      description_en: "",
      description_ar: "",
      base_price_egp: 990,
      original_price_egp: undefined,
      stock_quantity: 25,
      protocol: "Wi-Fi",
      images: [],
      in_stock: true,
      is_popular: false,
      is_deal: false,
      is_hidden: false,
    });
    setIsCreatingSmartProduct(true);
  };

  const openEditSmartProductModal = (prod: SmartProduct) => {
    setEditingSmartProduct(prod);
    setSmartProductForm({
      slug: prod.slug,
      title_en: prod.title.en,
      title_ar: prod.title.ar,
      category: prod.category,
      category_name_en: prod.categoryName.en,
      category_name_ar: prod.categoryName.ar,
      description_en: prod.description.en,
      description_ar: prod.description.ar,
      base_price_egp: prod.basePriceEGP,
      original_price_egp: prod.originalPriceEGP,
      stock_quantity: prod.stockQuantity ?? (prod.inStock ? 25 : 0),
      protocol: prod.protocol,
      images: Array.isArray(prod.images) ? [...prod.images] : [],
      in_stock: prod.inStock,
      is_popular: Boolean(prod.isPopular),
      is_deal: Boolean(prod.isDeal),
      is_hidden: Boolean(prod.isHidden),
    });
    setIsCreatingSmartProduct(true);
  };

  const handleSaveSmartProduct = async () => {
    if (!smartProductForm.title_en.trim() || !smartProductForm.title_ar.trim()) {
      toast.error(lang === "ar" ? "يرجى كتابة اسم الجهاز بالعربية والإنجليزية" : "Please enter product title in both languages");
      return;
    }
    if (!smartProductForm.base_price_egp || smartProductForm.base_price_egp <= 0) {
      toast.error(lang === "ar" ? "يرجى تحديد سعر بيع صحيح بالجنيه المصري" : "Please enter a valid price in EGP");
      return;
    }

    try {
      const stockQty = Math.max(0, Number(smartProductForm.stock_quantity) || 0);
      const isPositiveStock = stockQty > 0 && smartProductForm.in_stock;

      const payload = {
        slug: smartProductForm.slug || `ysmed-device-${Date.now().toString(36)}`,
        title_en: smartProductForm.title_en,
        title_ar: smartProductForm.title_ar,
        category: smartProductForm.category,
        category_name_en: smartProductForm.category_name_en,
        category_name_ar: smartProductForm.category_name_ar,
        description_en: smartProductForm.description_en,
        description_ar: smartProductForm.description_ar,
        base_price_egp: Math.round(Number(smartProductForm.base_price_egp)),
        original_price_egp: smartProductForm.original_price_egp ? Math.round(Number(smartProductForm.original_price_egp)) : null,
        stock_quantity: stockQty,
        protocol: smartProductForm.protocol,
        images:
          smartProductForm.images.length > 0
            ? smartProductForm.images
            : ["https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=800&q=80"],
        in_stock: isPositiveStock,
        is_popular: smartProductForm.is_popular,
        is_deal: smartProductForm.is_deal,
        is_hidden: smartProductForm.is_hidden,
        updated_at: new Date().toISOString(),
      };

      if (editingSmartProduct) {
        const { error } = await supabase
          .from("smart_products")
          .update(payload)
          .eq("id", editingSmartProduct.id);

        if (error) {
          console.warn("DB update failed, updating local state:", error.message);
        }

        setSmartProductsList((prev) =>
          prev.map((p) =>
            p.id === editingSmartProduct.id
              ? {
                  ...p,
                  slug: payload.slug,
                  title: { en: payload.title_en, ar: payload.title_ar },
                  category: payload.category,
                  categoryName: { en: payload.category_name_en, ar: payload.category_name_ar },
                  description: { en: payload.description_en, ar: payload.description_ar },
                  basePriceEGP: payload.base_price_egp,
                  originalPriceEGP: payload.original_price_egp ?? undefined,
                  protocol: payload.protocol,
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
        toast.success(lang === "ar" ? "تم تحديث الجهاز وسعره بنجاح!" : "Product & price updated successfully!");
      } else {
        const newInsert = {
          ...payload,
          order_index: smartProductsList.length + 1,
        };

        const { data, error } = await supabase
          .from("smart_products")
          .insert(newInsert)
          .select()
          .maybeSingle();

        if (error || !data) {
          const tempId = `prod-${Date.now()}`;
          const newProd: SmartProduct = {
            id: tempId,
            slug: payload.slug,
            title: { en: payload.title_en, ar: payload.title_ar },
            category: payload.category,
            categoryName: { en: payload.category_name_en, ar: payload.category_name_ar },
            description: { en: payload.description_en, ar: payload.description_ar },
            features: [{ en: "Certified Smart Living Hardware", ar: "جهاز معتمد لحلول المنازل الذكية" }],
            specs: {
              protocol: payload.protocol,
              voltage: "100V–240V AC",
              neutralWireRequired: "Flexible",
              voiceCompatibility: ["Alexa", "Google Assistant"],
              appControl: "Smart Life / Tuya",
            },
            basePriceEGP: payload.base_price_egp,
            originalPriceEGP: payload.original_price_egp ?? undefined,
            images: payload.images,
            protocol: payload.protocol,
            inStock: isPositiveStock,
            stockQuantity: stockQty,
            isPopular: payload.is_popular,
            isDeal: payload.is_deal,
            isHidden: payload.is_hidden,
            rating: 5.0,
            reviewsCount: 1,
          };
          setSmartProductsList((prev) => [newProd, ...prev]);
        } else {
          setSmartProductsList((prev) => [mapDbRowToSmartProduct(data), ...prev]);
        }
        toast.success(lang === "ar" ? "تمت إضافة الجهاز الجديد للمتجر بنجاح!" : "New product added to store successfully!");
      }

      setIsCreatingSmartProduct(false);
    } catch (err) {
      console.error("Save product error:", err);
      toast.error(err instanceof Error ? err.message : "Error saving product");
    }
  };

  const handleToggleStock = async (prod: SmartProduct) => {
    const nextStatus = !prod.inStock;
    const newQty = nextStatus ? (prod.stockQuantity && prod.stockQuantity > 0 ? prod.stockQuantity : 25) : 0;
    setSmartProductsList((prev) =>
      prev.map((p) => (p.id === prod.id ? { ...p, inStock: nextStatus, stockQuantity: newQty } : p))
    );
    try {
      const { error } = await supabase
        .from("smart_products")
        .update({ in_stock: nextStatus, stock_quantity: newQty, updated_at: new Date().toISOString() })
        .eq("id", prod.id);

      if (error) console.warn("Toggle stock DB error:", error.message);
      toast.success(
        nextStatus
          ? lang === "ar" ? `تم تعديل "${prod.title.ar}" إلى: متوفر بالمخزن (${newQty} قطعة)` : `"${prod.title.en}" marked In Stock (${newQty} units)`
          : lang === "ar" ? `تم تعديل "${prod.title.ar}" إلى: غير متوفر` : `"${prod.title.en}" marked Out of Stock`
      );
    } catch (e) {
      console.error(e);
    }
  };

  const handleQuickStockAdjust = async (prod: SmartProduct, delta: number) => {
    const currentQty = prod.stockQuantity ?? (prod.inStock ? 25 : 0);
    const newQty = Math.max(0, currentQty + delta);
    const newInStock = newQty > 0;

    setSmartProductsList((prev) =>
      prev.map((p) =>
        p.id === prod.id ? { ...p, stockQuantity: newQty, inStock: newInStock } : p
      )
    );

    try {
      const { error } = await supabase
        .from("smart_products")
        .update({ stock_quantity: newQty, in_stock: newInStock, updated_at: new Date().toISOString() })
        .eq("id", prod.id);

      if (error) console.warn("Stock update DB error:", error.message);
    } catch (e) {
      console.error(e);
    }
  };

  const handleInlinePriceSave = async (id: string, newPrice: number) => {
    if (newPrice <= 0) return;
    setSmartProductsList((prev) =>
      prev.map((p) => (p.id === id ? { ...p, basePriceEGP: newPrice } : p))
    );
    setQuickPriceEditingId(null);
    try {
      const { error } = await supabase
        .from("smart_products")
        .update({ base_price_egp: newPrice })
        .eq("id", id);
      if (error) console.warn("Price update DB error:", error.message);
      toast.success(lang === "ar" ? "تم تحديث السعر فورياً!" : "Price updated instantly!");
    } catch (e) {
      console.error(e);
    }
  };

  const persistSmartOrder = async (ordered: SmartProduct[], msg?: string) => {
    const normalized = ordered.map((p, idx) => ({ ...p, orderIndex: idx + 1 }));
    setSmartProductsList(normalized);
    try {
      const results = await Promise.all(
        normalized.map((p, idx) =>
          supabase
            .from("smart_products")
            .update({ order_index: idx + 1, updated_at: new Date().toISOString() })
            .eq("id", p.id)
        )
      );
      const firstErr = results.find((r) => r.error)?.error;
      if (firstErr) {
        console.warn("Smart order DB warning:", firstErr.message);
      }
      toast.success(
        msg ||
          (lang === "ar"
            ? "تم تحديث ترتيب المنتجات على الموقع!"
            : "Product display order updated!")
      );
    } catch (e) {
      console.error("Smart reorder error:", e);
    }
  };

  const handleMoveSmartProduct = (id: string, target: "up" | "down" | "top") => {
    const idx = smartProductsList.findIndex((p) => p.id === id);
    if (idx === -1) return;
    const next = [...smartProductsList];
    const [item] = next.splice(idx, 1);
    if (!item) return;

    if (target === "top") {
      if (idx === 0) return;
      next.unshift(item);
    } else if (target === "up") {
      if (idx === 0) return;
      next.splice(idx - 1, 0, item);
    } else {
      if (idx >= smartProductsList.length - 1) return;
      next.splice(idx + 1, 0, item);
    }

    void persistSmartOrder(
      next,
      target === "top"
        ? lang === "ar"
          ? `تم نقل "${item.title.ar}" إلى أول القائمة (#1)`
          : `Moved "${item.title.en}" to first position (#1)`
        : undefined
    );
  };

  const handleDropSmartProduct = (targetId: string) => {
    if (!draggedSmartId || draggedSmartId === targetId) {
      setDraggedSmartId(null);
      return;
    }
    const fromIdx = smartProductsList.findIndex((p) => p.id === draggedSmartId);
    const toIdx = smartProductsList.findIndex((p) => p.id === targetId);
    setDraggedSmartId(null);
    if (fromIdx === -1 || toIdx === -1) return;

    const next = [...smartProductsList];
    const [moved] = next.splice(fromIdx, 1);
    if (!moved) return;
    next.splice(toIdx, 0, moved);
    void persistSmartOrder(next);
  };

  const handleToggleSmartVisibility = async (prod: SmartProduct) => {
    const nextHidden = !prod.isHidden;
    setSmartProductsList((prev) =>
      prev.map((p) => (p.id === prod.id ? { ...p, isHidden: nextHidden } : p))
    );
    try {
      const { error } = await supabase
        .from("smart_products")
        .update({ is_hidden: nextHidden, updated_at: new Date().toISOString() })
        .eq("id", prod.id);

      if (error) console.warn("Toggle visibility DB error:", error.message);
      toast.success(
        nextHidden
          ? lang === "ar"
            ? `تم إخفاء "${prod.title.ar}" من الموقع`
            : `"${prod.title.en}" is now hidden from the website`
          : lang === "ar"
          ? `تم إظهار "${prod.title.ar}" على الموقع`
          : `"${prod.title.en}" is now visible on the website`
      );
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteSmartProduct = async (prod: SmartProduct) => {
    const confirmed = window.confirm(
      lang === "ar"
        ? `هل أنت متأكد من حذف جهاز "${prod.title.ar}" نهائياً من المتجر؟`
        : `Are you sure you want to delete "${prod.title.en}" from store?`
    );
    if (!confirmed) return;

    setSmartProductsList((prev) => prev.filter((p) => p.id !== prod.id));
    try {
      const { error } = await supabase.from("smart_products").delete().eq("id", prod.id);
      if (error) console.warn("Delete DB error:", error.message);
      toast.success(lang === "ar" ? "تم حذف الجهاز بنجاح" : "Product deleted successfully");
    } catch (e) {
      console.error(e);
    }
  };

  // Export Users to Excel / CSV
  const exportUsersToExcel = () => {
    const headers = [
      lang === "ar" ? "المعرف" : "User ID",
      lang === "ar" ? "الاسم الكامل" : "Full Name",
      lang === "ar" ? "البريد الإلكتروني" : "Email",
      lang === "ar" ? "الهاتف" : "Phone",
      lang === "ar" ? "الشركة" : "Company",
      lang === "ar" ? "الصلاحية" : "Role",
      lang === "ar" ? "عدد الطلبات والرسائل" : "Inquiries Count",
      lang === "ar" ? "تاريخ التسجيل" : "Registration Date",
    ];

    const data = filteredCustomers.map((c) => {
      const userInquiries = rows.filter(
        (r) => r.user_id === c.id || (c.email && r.email && r.email.toLowerCase() === c.email.toLowerCase())
      );
      return [
        c.id,
        c.full_name || "",
        c.email || "",
        c.phone || "",
        c.company || "",
        rolesMap[c.id] === "admin"
          ? lang === "ar"
            ? "مسؤول"
            : "Admin"
          : lang === "ar"
          ? "عميل"
          : "Client",
        userInquiries.length,
        new Date(c.created_at).toLocaleString(lang === "ar" ? "ar-EG" : "en-US"),
      ];
    });

    exportToCsv(`ysmed_customers_${new Date().toISOString().slice(0, 10)}.csv`, headers, data);
    toast.success(lang === "ar" ? "تم تصدير قائمة العملاء إلى ملف Excel بنجاح" : "Customers exported to Excel successfully");
  };

  // Export Inquiries to Excel / CSV (Service Aware)
  const exportInquiriesToExcel = () => {
    if (requestServiceFilter === "graduation") {
      const headers = [
        lang === "ar" ? "رقم المرجع" : "Reference Number",
        lang === "ar" ? "عنوان المشروع" : "Project Title",
        lang === "ar" ? "التصنيف" : "Category",
        lang === "ar" ? "الحالة" : "Status",
        lang === "ar" ? "اسم الطالب / العميل" : "Client Name",
        lang === "ar" ? "نوع المستخدم" : "User Type",
        lang === "ar" ? "الجامعة" : "University",
        lang === "ar" ? "القسم" : "Department",
        lang === "ar" ? "البريد الإلكتروني" : "Email",
        lang === "ar" ? "الهاتف" : "Phone",
        lang === "ar" ? "الأولوية" : "Urgency",
        lang === "ar" ? "المرحلة" : "Stage",
        lang === "ar" ? "الميزانية المتوقعة" : "Budget Range",
        lang === "ar" ? "تاريخ الطلب" : "Created At",
      ];

      const data = filteredEngineeringRequests.map((p) => [
        p.reference_number,
        p.project_title,
        p.project_category,
        p.status,
        p.full_name,
        p.user_type,
        p.university || "",
        p.department || "",
        p.email,
        p.phone,
        p.urgency,
        p.current_stage,
        `${p.budget_min || 0} - ${p.budget_max || 0} ${p.budget_currency || "EGP"}`,
        new Date(p.created_at).toLocaleString(lang === "ar" ? "ar-EG" : "en-US"),
      ]);

      exportToCsv(`ysmed_graduation_requests_${new Date().toISOString().slice(0, 10)}.csv`, headers, data);
      toast.success(lang === "ar" ? "تم تصدير طلبات مشاريع التخرج بنجاح" : "Graduation requests exported");
      return;
    }

    const headers = [
      lang === "ar" ? "المعرف" : "Inquiry ID",
      lang === "ar" ? "الخدمة / النوع" : "Service / Type",
      lang === "ar" ? "القطاع" : "Sector",
      lang === "ar" ? "الحالة" : "Status",
      lang === "ar" ? "الاسم" : "Name",
      lang === "ar" ? "الشركة / العنوان" : "Company / Address",
      lang === "ar" ? "البريد الإلكتروني" : "Email",
      lang === "ar" ? "الهاتف" : "Phone",
      lang === "ar" ? "الرسالة والتفاصيل" : "Message",
      lang === "ar" ? "رابط الصورة" : "Photo URL",
      lang === "ar" ? "رابط الملف" : "File URL",
      lang === "ar" ? "اسم الملف" : "File Name",
      lang === "ar" ? "تاريخ الإرسال" : "Submission Date",
    ];

    const sourceRows =
      requestServiceFilter === "smart-homes"
        ? filteredSmartHomeInquiries
        : requestServiceFilter === "solutions"
        ? filteredSolutionsInquiries
        : filteredRows;

    const data = sourceRows.map((r) => [
      r.id,
      r.kind === "smart_home_installation"
        ? lang === "ar" ? "مقايسة منزل ذكي" : "Smart Home Quote"
        : r.kind === "smart_home_order"
        ? lang === "ar" ? "طلب متجر ذكي" : "Smart Store Order"
        : r.kind === "request"
        ? lang === "ar" ? "طلب حل هندسي" : "Solution Request"
        : lang === "ar" ? "تواصل عام" : "General Contact",
      sectorName(r.sector) || r.sector || "",
      t(`st_${r.status}` as "st_new") || r.status,
      r.name,
      r.company || "",
      r.email,
      r.phone || "",
      r.message,
      r.photo_url || "",
      r.file_url || "",
      r.file_name || "",
      new Date(r.created_at).toLocaleString(lang === "ar" ? "ar-EG" : "en-US"),
    ]);

    exportToCsv(`ysmed_inquiries_${new Date().toISOString().slice(0, 10)}.csv`, headers, data);
    toast.success(lang === "ar" ? "تم تصدير ملف Excel بنجاح" : "Excel file exported successfully");
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <div className="size-9 animate-spin rounded-full border-2 border-primary border-t-transparent shadow-glow" />
        <p className="text-xs text-muted-foreground animate-pulse">
          {lang === "ar" ? "جاري التحقق من الصلاحيات وتحميل لوحة الإدارة..." : "Checking permissions & loading admin dashboard..."}
        </p>
      </div>
    );
  }

  if (isAdmin === null || !isAdmin) {
    return (
      <>
        <PageHeader title={t("admin")} subtitle={t("notAdmin")} />
        <Section className="pt-0 max-w-lg mx-auto text-center">
          <div className="glass glow-border rounded-3xl p-8 border border-destructive/30">
            <Shield className="size-14 text-destructive mx-auto mb-4 animate-bounce" />
            <h3 className="text-xl font-bold text-foreground">{t("notAdmin")}</h3>
            <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
              {lang === "ar"
                ? "يجب تعيين حسابك كمسؤول (admin) في جدول user_roles في Supabase للوصول إلى لوحة التحكم هذه."
                : "Your account must be granted the 'admin' role in the Supabase user_roles table to access this dashboard."}
            </p>
          </div>
        </Section>
      </>
    );
  }

  // Calculate resolution rate
  const completionRate = rows.length > 0 ? Math.round(((counts["done"] || 0) / rows.length) * 100) : 0;
  const projectRequestsCount = rows.filter((r) => r.kind === "request").length;
  const contactMessagesCount = rows.filter((r) => r.kind !== "request").length;
  const visibleProjectsCount = portfolioProjects.filter((p) => !p.is_hidden).length;
  const hiddenProjectsCount = portfolioProjects.filter((p) => p.is_hidden).length;

  return (
    <>
      {/* ─── Top Header with Live Realtime Status & Manual Refresh ─────────────── */}
      <div className="border-b border-border/40 bg-surface/30 backdrop-blur-md pt-16 sm:pt-20">
        <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-6">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex size-2 rounded-full bg-emerald-500 animate-ping" />
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                {t("liveSync")}
              </span>
              <span className="text-xs text-muted-foreground">
                • {t("lastUpdated")}: {lastRefreshed.toLocaleTimeString(lang === "ar" ? "ar-EG" : "en-GB")}
              </span>
            </div>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              {t("admin")}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              {lang === "ar"
                ? "التحكم الشامل بطلبات المشاريع الهندسية، سابقة الأعمال، والعملاء"
                : "Full control over engineering requests, company portfolio, and clients"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="hero" size="sm" className="rounded-xl shadow-glow gap-1.5 font-bold">
              <Link to="/admin/engineering-requests">
                <Sparkles className="size-3.5" />
                <span>{lang === "ar" ? "طلبات النماذج والمشاريع الهندسية" : "Engineering Prototyping Requests"}</span>
              </Link>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchData()}
              disabled={refreshing}
              className="rounded-xl flex items-center gap-2 bg-surface/80 border-border hover:border-primary"
            >
              <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin text-primary" : ""}`} />
              {t("refresh")}
            </Button>
          </div>
        </div>
      </div>

      <Section className="pt-6 !max-w-[1680px]">
        {/* ─── 5 Top Metric Cards ─────────────────────────────────────────────────── */}
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-5">
          {/* 1. All Inquiries across 3 Services */}
          <div
            onClick={() => {
              setTab("inquiries");
              setRequestServiceFilter("all");
              setStatusFilter("all");
            }}
            className="glass rounded-2xl p-4 sm:p-5 border-l-4 border-l-primary cursor-pointer transition-all hover:scale-[1.02] hover:shadow-glow"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">{t("allInquiries")}</p>
              <MessageSquare className="size-4 text-primary" />
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">{totalAllRequestsCount}</p>
            <p className="mt-1 text-[11px] text-muted-foreground truncate">
              {engineeringRequests.length} {t("engineeringServices")} • {smartHomeInquiries.length} {t("smartHomes")} • {solutionsInquiries.length} {t("solutions")}
            </p>
          </div>

          {/* 2. New (Attention needed) */}
          <div
            onClick={() => {
              setTab("inquiries");
              setStatusFilter("new");
            }}
            className="glass rounded-2xl p-4 sm:p-5 border-l-4 border-l-blue-500 cursor-pointer transition-all hover:scale-[1.02]"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">{t("st_new")}</p>
              <span className="relative flex size-2">
                {(counts["new"] || 0) > 0 && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75" />
                )}
                <span className="relative inline-flex size-2 rounded-full bg-blue-500" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-blue-400">{counts["new"] || 0}</p>
            <p className="mt-1 text-[11px] text-blue-400/80">
              {lang === "ar" ? "بانتظار الرد والمراجعة" : "Awaiting initial review"}
            </p>
          </div>

          {/* 3. In Progress */}
          <div
            onClick={() => {
              setTab("inquiries");
              setStatusFilter("in_progress");
            }}
            className="glass rounded-2xl p-4 sm:p-5 border-l-4 border-l-gold cursor-pointer transition-all hover:scale-[1.02]"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">{t("st_in_progress")}</p>
              <Clock className="size-4 text-gold" />
            </div>
            <p className="mt-2 text-2xl font-bold text-gold">{counts["in_progress"] || 0}</p>
            <p className="mt-1 text-[11px] text-gold/80">
              {lang === "ar" ? "قيد الدراسة والتواصل" : "In engineering evaluation"}
            </p>
          </div>

          {/* 4. Company Profile / Portfolio Projects */}
          <div
            onClick={() => setTab("portfolio")}
            className="glass rounded-2xl p-4 sm:p-5 border-l-4 border-l-emerald-500 cursor-pointer transition-all hover:scale-[1.02]"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">{t("companyProfile")}</p>
              <FolderOpen className="size-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-400">{portfolioProjects.length}</p>
            <p className="mt-1 text-[11px] text-emerald-400/80">
              {visibleProjectsCount} {t("visible")} • {hiddenProjectsCount} {t("hidden")}
            </p>
          </div>

          {/* 5. Registered Customers */}
          <div
            onClick={() => setTab("customers")}
            className="glass rounded-2xl p-4 sm:p-5 border-l-4 border-l-purple-500 cursor-pointer transition-all hover:scale-[1.02]"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">{t("totalUsers")}</p>
              <Users className="size-4 text-purple-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-purple-400">{customers.length}</p>
            <p className="mt-1 text-[11px] text-purple-400/80">
              {Object.values(rolesMap).filter((r) => r === "admin").length} {t("administrator")}
            </p>
          </div>
        </div>

        {/* ─── Navigation Tabs Bar ────────────────────────────────────────── */}
        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-4">
          {/* Main Tab Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={tab === "overview" ? "hero" : "outline"}
              size="sm"
              onClick={() => setTab("overview")}
              className="rounded-xl flex items-center gap-1.5"
            >
              <BarChart3 className="size-4" />
              {t("overview")}
            </Button>

            <Button
              variant={tab === "inquiries" ? "hero" : "outline"}
              size="sm"
              onClick={() => {
                setTab("inquiries");
                setSearch("");
              }}
              className="rounded-xl flex items-center gap-1.5"
            >
              <MessageSquare className="size-4" />
              {t("inquiriesTab")} ({totalAllRequestsCount})
            </Button>

            {/* TAB 4: COMPANY PROFILE / PORTFOLIO */}
            <Button
              variant={tab === "portfolio" ? "hero" : "outline"}
              size="sm"
              onClick={() => {
                setTab("portfolio");
                setPortfolioSearch("");
              }}
              className="rounded-xl flex items-center gap-1.5"
            >
              <FolderOpen className="size-4" />
              {t("portfolioTab")} ({portfolioProjects.length})
            </Button>

            <Button
              variant={tab === "customers" ? "hero" : "outline"}
              size="sm"
              onClick={() => {
                setTab("customers");
                setSearch("");
              }}
              className="rounded-xl flex items-center gap-1.5"
            >
              <Users className="size-4" />
              {t("customers")} ({customers.length})
            </Button>

            {/* TAB 5: SMART STORE & HARDWARE */}
            <Button
              variant={tab === "smart-store" ? "hero" : "outline"}
              size="sm"
              onClick={() => {
                setTab("smart-store");
                setSmartSearch("");
              }}
              className="rounded-xl flex items-center gap-1.5"
            >
              <ShoppingBag className="size-4" />
              {t("smartStoreTab")} ({smartProductsList.length})
            </Button>

            {/* TAB 6: INDUSTRIAL PRODUCTS & OFFERS */}
            <Button
              variant={tab === "industrial-store" ? "hero" : "outline"}
              size="sm"
              onClick={() => setTab("industrial-store")}
              className="rounded-xl flex items-center gap-1.5"
            >
              <Factory className="size-4" />
              {t("industrialStoreTab")} ({industrialProductsList.length})
            </Button>

            {/* TAB 7: BUNDLES & PACKAGES */}
            <Button
              variant={tab === "bundles" ? "hero" : "outline"}
              size="sm"
              onClick={() => setTab("bundles")}
              className="rounded-xl flex items-center gap-1.5"
            >
              <Package className="size-4" />
              {t("bundlesTab")} ({smartPackagesList.length + industrialBundlesList.length})
            </Button>

            {/* TAB 8: HERO AD STUDIO */}
            <Button
              variant={tab === "hero-ads" ? "hero" : "outline"}
              size="sm"
              onClick={() => setTab("hero-ads")}
              className="rounded-xl flex items-center gap-1.5"
            >
              <Sparkles className="size-4" />
              {t("heroAdsTab")} ({heroAdsList.length})
            </Button>

            {/* TAB 9: ISLAMIC ADHKAR */}
            <Button
              variant={tab === "adhkar" ? "hero" : "outline"}
              size="sm"
              onClick={() => setTab("adhkar")}
              className="rounded-xl flex items-center gap-1.5"
            >
              <MoonStar className="size-4" />
              {t("adhkarTab")}
            </Button>
          </div>

          {/* Right Action: CSV/Excel Exports or Add Project */}
          <div className="flex items-center gap-2">
            {tab === "bundles" && (
              <Button
                variant="gold"
                size="sm"
                onClick={() => setIsCreatingBundle(true)}
                className="rounded-xl flex items-center gap-2 shadow-glow w-full sm:w-auto"
              >
                <Plus className="size-4" />
                {t("addBundle")}
              </Button>
            )}
            {tab === "hero-ads" && (
              <Button
                variant="gold"
                size="sm"
                onClick={() => setIsCreatingHeroAd(true)}
                className="rounded-xl flex items-center gap-2 shadow-glow w-full sm:w-auto"
              >
                <Plus className="size-4" />
                {t("addHeroAd")}
              </Button>
            )}
            {tab === "industrial-store" && (
              <Button
                variant="gold"
                size="sm"
                onClick={() => setIsCreatingIndustrialProduct(true)}
                className="rounded-xl flex items-center gap-2 shadow-glow w-full sm:w-auto"
              >
                <Plus className="size-4" />
                {t("addIndustrialProduct")}
              </Button>
            )}

            {tab === "smart-store" && (
              <Button
                variant="gold"
                size="sm"
                onClick={openCreateSmartProductModal}
                className="rounded-xl flex items-center gap-2 shadow-glow w-full sm:w-auto"
              >
                <Plus className="size-4" />
                {t("addProduct")}
              </Button>
            )}

            {tab === "portfolio" && (
              <Button
                variant="gold"
                size="sm"
                onClick={openCreateProjectModal}
                className="rounded-xl flex items-center gap-2 shadow-glow w-full sm:w-auto"
              >
                <Plus className="size-4" />
                {t("addProject")}
              </Button>
            )}

            {tab === "inquiries" && (
              <Button
                variant="gold"
                size="sm"
                onClick={exportInquiriesToExcel}
                className="rounded-xl flex items-center gap-2 shadow-glow w-full sm:w-auto"
              >
                <Download className="size-4" />
                {t("exportInquiries")}
              </Button>
            )}

            {tab === "customers" && (
              <Button
                variant="gold"
                size="sm"
                onClick={exportUsersToExcel}
                className="rounded-xl flex items-center gap-2 shadow-glow w-full sm:w-auto"
              >
                <Download className="size-4" />
                {t("exportUsers")}
              </Button>
            )}
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════
            TAB 1: OVERVIEW & ANALYTICS
        ═══════════════════════════════════════════════════════════════════ */}
        {tab === "overview" && (
          <div className="mt-6 space-y-6">
            <InteractiveWidgetsControl />
            <div className="grid gap-6 md:grid-cols-3">
              {/* Card 1: 3 Core Services Distribution */}
              <div className="glass rounded-3xl p-6 border border-border/80">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-foreground text-base flex items-center gap-2">
                    <TrendingUp className="size-4 text-primary" />
                    <span>{lang === "ar" ? "توزيع الطلبات حسب الخدمات" : "Services Distribution"}</span>
                  </h3>
                  <span className="text-xs text-muted-foreground font-mono">{totalAllRequestsCount} total</span>
                </div>

                <div className="mt-5 space-y-3.5">
                  {/* Graduation Projects */}
                  <div
                    onClick={() => {
                      setTab("inquiries");
                      setRequestServiceFilter("graduation");
                      setStatusFilter("all");
                    }}
                    className="cursor-pointer group"
                  >
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-primary flex items-center gap-1.5 group-hover:underline">
                        <GraduationCap className="size-3.5" />
                        {t("engineeringServices")}
                      </span>
                      <span className="font-mono">
                        {engineeringRequests.length} (
                        {totalAllRequestsCount > 0
                          ? Math.round((engineeringRequests.length / totalAllRequestsCount) * 100)
                          : 0}
                        %)
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full bg-primary transition-all duration-500 rounded-full"
                        style={{
                          width: `${totalAllRequestsCount > 0 ? (engineeringRequests.length / totalAllRequestsCount) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Smart Homes */}
                  <div
                    onClick={() => {
                      setTab("inquiries");
                      setRequestServiceFilter("smart-homes");
                      setStatusFilter("all");
                    }}
                    className="cursor-pointer group"
                  >
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-gold flex items-center gap-1.5 group-hover:underline">
                        <Sparkles className="size-3.5" />
                        {t("smartHomes")}
                      </span>
                      <span className="font-mono">
                        {smartHomeInquiries.length} (
                        {totalAllRequestsCount > 0
                          ? Math.round((smartHomeInquiries.length / totalAllRequestsCount) * 100)
                          : 0}
                        %)
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full bg-gold transition-all duration-500 rounded-full"
                        style={{
                          width: `${totalAllRequestsCount > 0 ? (smartHomeInquiries.length / totalAllRequestsCount) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Innovative Solutions */}
                  <div
                    onClick={() => {
                      setTab("inquiries");
                      setRequestServiceFilter("solutions");
                      setStatusFilter("all");
                    }}
                    className="cursor-pointer group"
                  >
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-cyan-400 flex items-center gap-1.5 group-hover:underline">
                        <Cpu className="size-3.5" />
                        {t("solutions")}
                      </span>
                      <span className="font-mono">
                        {solutionsInquiries.length} (
                        {totalAllRequestsCount > 0
                          ? Math.round((solutionsInquiries.length / totalAllRequestsCount) * 100)
                          : 0}
                        %)
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full bg-cyan-400 transition-all duration-500 rounded-full"
                        style={{
                          width: `${totalAllRequestsCount > 0 ? (solutionsInquiries.length / totalAllRequestsCount) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 border-t border-border/40 pt-3 text-xs text-muted-foreground leading-relaxed">
                  {lang === "ar"
                    ? "انقر على أي خدمة للانتقال المباشر لطلباتها وإدارتها في قاعدة البيانات."
                    : "Click any service to filter and manage its individual requests."}
                </div>
              </div>

              {/* Card 2: Status Pipeline Breakdown */}
              <div className="glass rounded-3xl p-6 border border-border/80">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-foreground text-base flex items-center gap-2">
                    <Activity className="size-4 text-gold" />
                    {lang === "ar" ? "مسار معالجة الطلبات" : "Inquiry Pipeline"}
                  </h3>
                  <span className="text-xs font-bold text-emerald-400">{completionRate}% Done</span>
                </div>

                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-foreground font-medium">
                      <span className="size-2.5 rounded-full bg-blue-500" />
                      {t("st_new")}
                    </span>
                    <span className="font-bold text-blue-400">{counts["new"] || 0}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-foreground font-medium">
                      <span className="size-2.5 rounded-full bg-gold" />
                      {t("st_in_progress")}
                    </span>
                    <span className="font-bold text-gold">{counts["in_progress"] || 0}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-foreground font-medium">
                      <span className="size-2.5 rounded-full bg-emerald-500" />
                      {t("st_done")}
                    </span>
                    <span className="font-bold text-emerald-400">{counts["done"] || 0}</span>
                  </div>

                  <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-surface gap-0.5">
                    <div
                      title="New"
                      className="bg-blue-500 transition-all duration-500"
                      style={{
                        width: `${rows.length > 0 ? ((counts["new"] || 0) / rows.length) * 100 : 0}%`,
                      }}
                    />
                    <div
                      title="In Progress"
                      className="bg-gold transition-all duration-500"
                      style={{
                        width: `${rows.length > 0 ? ((counts["in_progress"] || 0) / rows.length) * 100 : 0}%`,
                      }}
                    />
                    <div
                      title="Done"
                      className="bg-emerald-500 transition-all duration-500"
                      style={{
                        width: `${rows.length > 0 ? ((counts["done"] || 0) / rows.length) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="mt-6 border-t border-border/40 pt-4 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{lang === "ar" ? "سرعة الاستجابة" : "Avg response priority"}</span>
                  <span className="font-semibold text-primary">
                    {(counts["new"] || 0) > 0 ? `${counts["new"]} pending review` : "All reviewed ✓"}
                  </span>
                </div>
              </div>

              {/* Card 3: Company Profile / Portfolio Quick Stats */}
              <div className="glass rounded-3xl p-6 border border-border/80">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-foreground text-base flex items-center gap-2">
                    <FolderOpen className="size-4 text-emerald-400" />
                    {t("companyProfile")}
                  </h3>
                  <span className="text-xs font-semibold text-primary">{portfolioProjects.length} projects</span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 text-center">
                  <div className="rounded-2xl border border-border/60 bg-surface/50 p-3">
                    <p className="text-xl font-extrabold text-emerald-400">
                      {visibleProjectsCount}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {t("visible")}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border/60 bg-surface/50 p-3">
                    <p className="text-xl font-extrabold text-gold">
                      {hiddenProjectsCount}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {t("hidden")}
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t border-border/40 pt-3 text-center">
                  <button
                    onClick={() => setTab("portfolio")}
                    className="text-xs text-primary font-semibold hover:underline inline-flex items-center gap-1"
                  >
                    {t("managePortfolio")}
                    <ChevronRight className="size-3 rtl:rotate-180" />
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Row: Sector Demand Breakdown & Recent Activity Stream */}
            <div className="grid gap-6 md:grid-cols-2">
              {/* Sector Demand Breakdown */}
              <div className="glass rounded-3xl p-6 border border-border/80">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-foreground text-base flex items-center gap-2">
                    <Layers className="size-4 text-gold" />
                    {t("topSectors")}
                  </h3>
                  <span className="text-xs text-muted-foreground">{sectorDemand.length} {lang === "ar" ? "قطاعات مطلوبة" : "active sectors"}</span>
                </div>

                {sectorDemand.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-6 text-center">
                    {lang === "ar" ? "لا توجد طلبات مرتبطة بقطاعات محددة بعد." : "No sector-specific inquiries yet."}
                  </p>
                ) : (
                  <div className="space-y-3.5 max-h-[380px] overflow-y-auto pe-1">
                    {sectorDemand.map(({ slug, count, sector }) => {
                      const Icon = sector?.icon || Building;
                      const title = sector ? tl(sector.title) : slug;
                      const percentage = rows.length > 0 ? Math.round((count / rows.length) * 100) : 0;

                      return (
                        <div
                          key={slug}
                          onClick={() => {
                            setTab("inquiries");
                            setSectorFilter(slug);
                          }}
                          className="group rounded-2xl border border-border/50 bg-surface/40 p-3 transition-all hover:border-primary/50 hover:bg-surface/80 cursor-pointer"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2.5 font-semibold text-foreground">
                              <div className="flex size-7 items-center justify-center rounded-lg bg-primary/15 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                                <Icon className="size-3.5" />
                              </div>
                              <span className="truncate max-w-[200px]">{title}</span>
                            </div>
                            <span className="font-bold text-primary">
                              {count} {lang === "ar" ? "طلب" : "req"} ({percentage}%)
                            </span>
                          </div>

                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface">
                            <div
                              className="h-full bg-gradient-to-r from-primary to-gold transition-all duration-500 rounded-full"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Recent Activity Stream */}
              <div className="glass rounded-3xl p-6 border border-border/80">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-foreground text-base flex items-center gap-2">
                    <Activity className="size-4 text-primary" />
                    {t("recentActivity")}
                  </h3>
                  <span className="text-xs text-muted-foreground font-mono">Live</span>
                </div>

                <div className="space-y-3 max-h-[380px] overflow-y-auto pe-1">
                  {rows.slice(0, 6).map((r) => (
                    <div
                      key={r.id}
                      onClick={() => setSelectedInquiry(r)}
                      className="group flex items-start gap-3 rounded-2xl border border-border/40 bg-surface/40 p-3 transition-all hover:border-primary/40 hover:bg-surface/70 cursor-pointer"
                    >
                      <div
                        className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                          r.kind === "request"
                            ? "bg-primary/20 text-primary"
                            : "bg-blue-500/20 text-blue-400"
                        }`}
                      >
                        {r.kind === "request" ? "REQ" : "MSG"}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-xs text-foreground truncate group-hover:text-primary">
                            {r.name}
                          </p>
                          <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                            {timeAgo(r.created_at)}
                          </span>
                        </div>

                        <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                          {r.message}
                        </p>

                        <div className="mt-1 flex items-center gap-2 text-[10px]">
                          {sectorName(r.sector) && (
                            <span className="text-gold truncate max-w-[140px]">
                              {sectorName(r.sector)}
                            </span>
                          )}
                          <span
                            className={`rounded-full px-1.5 py-0.2 font-medium ${
                              r.status === "done"
                                ? "text-emerald-400"
                                : r.status === "in_progress"
                                ? "text-gold"
                                : "text-blue-400"
                            }`}
                          >
                            • {t(`st_${r.status}` as "st_new")}
                          </span>
                        </div>
                      </div>

                      <ChevronRight className="size-4 text-muted-foreground opacity-50 group-hover:opacity-100 rtl:rotate-180 self-center" />
                    </div>
                  ))}

                  {rows.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-8">
                      {lang === "ar" ? "لا توجد أنشطة حديثة بعد." : "No recent activity yet."}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            TAB 2: INQUIRIES & REQUESTS MANAGEMENT (BY SERVICES INDIVIDUALLY)
        ═══════════════════════════════════════════════════════════════════ */}
        {tab === "inquiries" && (
          <div className="mt-6 space-y-6">
            {/* ─── 3 Services Category Selector Tabs ──────────────────────────────── */}
            <div className="glass rounded-3xl p-3 border border-border/80 flex flex-wrap items-center gap-2">
              {/* Service: All Services */}
              <button
                type="button"
                onClick={() => {
                  setRequestServiceFilter("all");
                  setStatusFilter("all");
                }}
                className={cn(
                  "flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition-all cursor-pointer",
                  requestServiceFilter === "all"
                    ? "bg-foreground text-background shadow-glow"
                    : "border border-border/60 bg-surface/60 text-muted-foreground hover:bg-surface hover:text-foreground"
                )}
              >
                <Layers className="size-4" />
                <span>{lang === "ar" ? "جميع الخدمات والطلبات" : "All Services & Requests"}</span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-bold",
                    requestServiceFilter === "all"
                      ? "bg-background/20 text-background"
                      : "bg-primary/20 text-primary"
                  )}
                >
                  {totalAllRequestsCount}
                </span>
              </button>

              {/* Service 1: Graduation Project Services */}
              <button
                type="button"
                onClick={() => {
                  setRequestServiceFilter("graduation");
                  setStatusFilter("all");
                }}
                className={cn(
                  "flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition-all cursor-pointer",
                  requestServiceFilter === "graduation"
                    ? "bg-primary text-primary-foreground shadow-glow"
                    : "border border-border/60 bg-surface/60 text-muted-foreground hover:bg-surface hover:text-foreground"
                )}
              >
                <GraduationCap className="size-4" />
                <span>{t("engineeringServices")}</span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-bold",
                    requestServiceFilter === "graduation"
                      ? "bg-white/20 text-white"
                      : "bg-primary/20 text-primary"
                  )}
                >
                  {engineeringRequests.length}
                </span>
              </button>

              {/* Service 2: Smart Homes */}
              <button
                type="button"
                onClick={() => {
                  setRequestServiceFilter("smart-homes");
                  setStatusFilter("all");
                }}
                className={cn(
                  "flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition-all cursor-pointer",
                  requestServiceFilter === "smart-homes"
                    ? "bg-gold text-slate-950 font-extrabold shadow-glow"
                    : "border border-border/60 bg-surface/60 text-muted-foreground hover:bg-surface hover:text-foreground"
                )}
              >
                <Sparkles className="size-4" />
                <span>{t("smartHomes")}</span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-bold",
                    requestServiceFilter === "smart-homes"
                      ? "bg-black/25 text-slate-950"
                      : "bg-gold/20 text-gold"
                  )}
                >
                  {smartHomeInquiries.length}
                </span>
              </button>

              {/* Service 3: Innovative Solutions */}
              <button
                type="button"
                onClick={() => {
                  setRequestServiceFilter("solutions");
                  setStatusFilter("all");
                }}
                className={cn(
                  "flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition-all cursor-pointer",
                  requestServiceFilter === "solutions"
                    ? "bg-primary text-primary-foreground shadow-glow"
                    : "border border-border/60 bg-surface/60 text-muted-foreground hover:bg-surface hover:text-foreground"
                )}
              >
                <Cpu className="size-4" />
                <span>{t("solutions")}</span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-bold",
                    requestServiceFilter === "solutions"
                      ? "bg-white/20 text-white"
                      : "bg-primary/20 text-primary"
                  )}
                >
                  {solutionsInquiries.length}
                </span>
              </button>
            </div>

            {/* ─── Search & Filters Panel ─────────────────────────────────────────── */}
            <div className="glass rounded-3xl p-5 border border-border/80 space-y-4">
              <div className="grid gap-3 sm:grid-cols-12">
                <div className="relative sm:col-span-5">
                  <Search className="absolute start-3.5 top-3.5 size-4 text-muted-foreground" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={
                      requestServiceFilter === "graduation"
                        ? lang === "ar"
                          ? "ابحث برقم المرجع، عنوان المشروع، اسم الطالب، الجامعة..."
                          : "Search by ref, project title, student name, university..."
                        : requestServiceFilter === "smart-homes"
                        ? lang === "ar"
                          ? "ابحث باسم العميل، الهاتف، المنطقة، تفاصيل الأجهزة..."
                          : "Search by client name, phone, area, smart devices..."
                        : requestServiceFilter === "solutions"
                        ? lang === "ar"
                          ? "ابحث بالقطاع، اسم الشركة، اسم العميل، الرسالة..."
                          : "Search by sector, company, client name, message..."
                        : t("searchPlaceholder")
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

                {(requestServiceFilter === "solutions" || requestServiceFilter === "all") && (
                  <div className="sm:col-span-3">
                    <select
                      value={sectorFilter}
                      onChange={(e) => setSectorFilter(e.target.value)}
                      className="w-full rounded-2xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary cursor-pointer"
                    >
                      <option value="all">{t("allSectors")}</option>
                      {solutions.map((s) => (
                        <option key={s.slug} value={s.slug}>
                          {tl(s.title)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className={requestServiceFilter === "solutions" || requestServiceFilter === "all" ? "sm:col-span-2" : "sm:col-span-4"}>
                  <select
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value as "all" | "today" | "7days" | "30days")}
                    className="w-full rounded-2xl border border-input bg-surface/80 px-3 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="all">{t("allTime")}</option>
                    <option value="today">{t("today")}</option>
                    <option value="7days">{t("last7Days")}</option>
                    <option value="30days">{t("last30Days")}</option>
                  </select>
                </div>

                <div className={requestServiceFilter === "solutions" || requestServiceFilter === "all" ? "sm:col-span-2" : "sm:col-span-3"}>
                  <button
                    onClick={() => setSortBy((prev) => (prev === "newest" ? "oldest" : "newest"))}
                    className="w-full rounded-2xl border border-input bg-surface/80 px-3 py-2.5 text-xs font-medium text-foreground outline-none hover:border-primary flex items-center justify-center gap-1.5"
                  >
                    <ArrowUpDown className="size-3.5" />
                    {sortBy === "newest" ? t("newestFirst") : t("oldestFirst")}
                  </button>
                </div>
              </div>

              {/* Status Filters bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/40">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-muted-foreground me-1 font-semibold">{t("status")}:</span>
                  {requestServiceFilter === "graduation"
                    ? [
                        { val: "all", label: t("all") },
                        ...requestStatuses.map((st) => ({
                          val: st.value,
                          label: isAr ? st.labelAr : st.labelEn,
                        })),
                      ].map((st) => (
                        <button
                          key={st.val}
                          onClick={() => setStatusFilter(st.val)}
                          className={`rounded-full border px-3 py-1 font-medium transition-all ${
                            statusFilter === st.val
                              ? "border-primary bg-primary/15 text-primary shadow-glow font-bold"
                              : "border-border text-muted-foreground hover:text-foreground hover:bg-surface"
                          }`}
                        >
                          {st.label}
                        </button>
                      ))
                    : ["all", ...statuses].map((st) => (
                        <button
                          key={st}
                          onClick={() => setStatusFilter(st)}
                          className={`rounded-full border px-3 py-1 font-medium transition-all ${
                            statusFilter === st
                              ? "border-primary bg-primary/15 text-primary shadow-glow font-bold"
                              : "border-border text-muted-foreground hover:text-foreground hover:bg-surface"
                          }`}
                        >
                          {st === "all" ? t("all") : t(`st_${st}` as "st_new")}{" "}
                          <span className="text-[10px] opacity-75">
                            ({st === "all" ? rows.length : counts[st] || 0})
                          </span>
                        </button>
                      ))}
                </div>

                {requestServiceFilter === "smart-homes" && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-muted-foreground me-1 font-semibold">
                      {lang === "ar" ? "نوع طلب المنزل الذكي:" : "Smart Home Type:"}
                    </span>
                    {[
                      { id: "all", label: t("all") },
                      { id: "smart_home_installation", label: lang === "ar" ? "مقايسة توريد وتركيب" : "Installation Quote" },
                      { id: "smart_home_order", label: lang === "ar" ? "طلب شراء أجهزة" : "Product Order" },
                    ].map((k) => (
                      <button
                        key={k.id}
                        onClick={() => setKindFilter(k.id)}
                        className={`rounded-full border px-3 py-1 font-medium transition-all ${
                          kindFilter === k.id
                            ? "border-gold bg-gold/15 text-gold shadow-gold font-bold"
                            : "border-border text-muted-foreground hover:text-foreground hover:bg-surface"
                        }`}
                      >
                        {k.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* ─── Service Specific Content Lists ─────────────────────────────────── */}
            <div className="space-y-4">
              {/* 1. GRADUATION PROJECT SERVICES LIST */}
              {(requestServiceFilter === "graduation" || requestServiceFilter === "all") && (
                <div className="space-y-4">
                  {requestServiceFilter === "all" && (
                    <div className="flex items-center gap-2 pt-2 border-b border-border/40 pb-2">
                      <GraduationCap className="size-4 text-primary" />
                      <h3 className="font-bold text-sm text-foreground">
                        {t("engineeringServices")} ({filteredEngineeringRequests.length})
                      </h3>
                    </div>
                  )}

                  {requestServiceFilter === "graduation" && filteredEngineeringRequests.length === 0 && (
                    <div className="glass rounded-3xl p-12 text-center text-muted-foreground border border-border/60">
                      <GraduationCap className="size-12 mx-auto mb-3 opacity-30 text-primary" />
                      <p className="text-base font-semibold">
                        {lang === "ar"
                          ? "لا توجد طلبات لمشاريع التخرج مطابقة للفلاتر الحالية"
                          : "No graduation project requests match current filters"}
                      </p>
                    </div>
                  )}

                  {filteredEngineeringRequests.map((p) => {
                    const statusObj = requestStatuses.find((s) => s.value === p.status);
                    const whatsappUrl = p.whatsapp || p.phone ? `https://wa.me/${String(p.whatsapp || p.phone).replace(/\D/g, "")}` : null;

                    return (
                      <div
                        key={p.id}
                        className="glass rounded-3xl p-5 sm:p-6 border border-primary/30 transition-all hover:border-primary hover:shadow-glow space-y-4"
                      >
                        {/* Header Row */}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono font-bold text-primary rounded-lg bg-primary/10 px-2.5 py-1 border border-primary/20 flex items-center gap-1.5">
                              <GraduationCap className="size-3.5" />
                              <span>{p.reference_number}</span>
                            </span>

                            <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold bg-primary/15 text-primary border border-primary/25">
                              {p.project_category}
                            </span>

                            <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs text-muted-foreground border border-border/50">
                              {p.urgency === "urgent"
                                ? isAr ? "عاجل جداً" : "Critical"
                                : p.urgency === "high"
                                ? isAr ? "أولوية هامة" : "High"
                                : isAr ? "أولوية عادية" : "Standard"}
                            </span>

                            <span className="text-muted-foreground flex items-center gap-1">
                              <Clock className="size-3" />
                              {formatDate(p.created_at)} ({timeAgo(p.created_at)})
                            </span>
                          </div>

                          {/* Status changer directly to Supabase */}
                          <div className="flex items-center gap-2">
                            <select
                              value={p.status}
                              onChange={(e) => setEngineeringStatus(p.id, e.target.value)}
                              className="rounded-xl border px-3 py-1 text-xs font-bold outline-none transition-colors cursor-pointer border-primary/40 bg-primary/15 text-primary hover:border-primary"
                            >
                              {requestStatuses.map((st) => (
                                <option key={st.value} value={st.value} className="bg-surface text-foreground font-medium">
                                  {isAr ? st.labelAr : st.labelEn}
                                </option>
                              ))}
                            </select>

                            <button
                              onClick={() => removeProjectRequest(p.id)}
                              aria-label="Delete"
                              title={lang === "ar" ? "حذف طلب المشروع" : "Delete project request"}
                              className="flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </div>

                        {/* Student / Client Row */}
                        <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-4 border-y border-border/40 py-2.5">
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-bold text-base text-foreground flex items-center gap-1.5">
                              <User className="size-4 text-primary" />
                              {p.full_name}
                            </span>
                            {(p.university || p.department) && (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-surface/80 px-2 py-0.5 text-xs text-muted-foreground border border-border/50 font-medium">
                                <Building className="size-3 text-primary" />
                                {[p.university, p.department].filter(Boolean).join(" — ")}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs">
                            <a href={`mailto:${p.email}`} className="text-primary hover:underline flex items-center gap-1 font-mono">
                              <Mail className="size-3" />
                              {p.email}
                            </a>
                            <a href={`tel:${p.phone}`} className="text-muted-foreground hover:text-foreground flex items-center gap-1 font-mono">
                              <Phone className="size-3" />
                              {p.phone}
                            </a>
                          </div>
                        </div>

                        {/* Project Details */}
                        <div>
                          <h4 className="font-bold text-sm text-foreground mb-1">{p.project_title}</h4>
                          <div className="rounded-2xl bg-surface/50 p-4 border border-border/40 text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed">
                            {p.project_description}
                          </div>
                        </div>

                        {/* Meta Tags: Budget, Stage, Deadline */}
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {p.current_stage && (
                            <span className="rounded-lg bg-surface/70 px-2.5 py-1 text-muted-foreground border border-border/40">
                              <strong>{isAr ? "المرحلة:" : "Stage:"}</strong> {p.current_stage}
                            </span>
                          )}
                          {(p.budget_min || p.budget_max) && (
                            <span className="rounded-lg bg-surface/70 px-2.5 py-1 text-gold border border-gold/30 font-mono">
                              <strong>{isAr ? "الميزانية المتوقعة:" : "Budget:"}</strong> {p.budget_min?.toLocaleString()} – {p.budget_max?.toLocaleString()} {p.budget_currency || "EGP"}
                            </span>
                          )}
                          {p.deadline && (
                            <span className="rounded-lg bg-surface/70 px-2.5 py-1 text-primary border border-primary/30">
                              <strong>{isAr ? "الموعد المستهدف:" : "Deadline:"}</strong> {p.deadline}
                            </span>
                          )}
                        </div>

                        {/* Attachments if any */}
                        {p.files && p.files.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/40">
                            <span className="text-xs text-muted-foreground font-semibold flex items-center gap-1">
                              <FileCheck className="size-3.5 text-primary" />
                              {isAr ? "المستندات الهندسية المرفقة:" : "Attached Files:"}
                            </span>
                            {p.files.map((f) => (
                              <a
                                key={f.id}
                                href={f.file_path}
                                target="_blank"
                                rel="noopener noreferrer"
                                download
                                className="inline-flex items-center gap-1.5 rounded-lg bg-primary/15 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/25 transition-colors border border-primary/25"
                              >
                                <Download className="size-3" />
                                <span className="truncate max-w-[180px]">{f.file_name}</span>
                              </a>
                            ))}
                          </div>
                        )}

                        {/* Action buttons */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/40">
                          <div className="flex flex-wrap items-center gap-2">
                            <a
                              href={`mailto:${p.email}?subject=${encodeURIComponent(`YSMED — Project ${p.reference_number}`)}`}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface/60 px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary hover:text-primary transition-colors"
                            >
                              <Send className="size-3.5 text-primary" />
                              {t("emailClient")}
                            </a>

                            {whatsappUrl && (
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                              >
                                <Phone className="size-3.5" />
                                {t("whatsapp")}
                              </a>
                            )}

                            <Button asChild variant="outline" size="sm" className="rounded-xl text-xs gap-1.5 border-primary/30 text-primary">
                              <Link to="/admin/engineering-requests">
                                <Sparkles className="size-3.5" />
                                <span>{isAr ? "فتح غرفة العمليات والمقايسات" : "Full Engineering Suite"}</span>
                                <ExternalLink className="size-3" />
                              </Link>
                            </Button>
                          </div>

                          <Button
                            variant="hero"
                            size="sm"
                            onClick={() => setSelectedProjectRequest(p)}
                            className="rounded-xl text-xs flex items-center gap-1.5 shadow-glow"
                          >
                            <Eye className="size-3.5" />
                            {t("viewDetails")}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 2. SMART HOMES INQUIRIES & ORDERS LIST */}
              {(requestServiceFilter === "smart-homes" || requestServiceFilter === "all") && (
                <div className="space-y-4">
                  {requestServiceFilter === "all" && (
                    <div className="flex items-center gap-2 pt-4 border-b border-border/40 pb-2">
                      <Sparkles className="size-4 text-gold" />
                      <h3 className="font-bold text-sm text-foreground">
                        {t("smartHomes")} ({filteredSmartHomeInquiries.length})
                      </h3>
                    </div>
                  )}

                  {requestServiceFilter === "smart-homes" && filteredSmartHomeInquiries.length === 0 && (
                    <div className="glass rounded-3xl p-12 text-center text-muted-foreground border border-border/60">
                      <Sparkles className="size-12 mx-auto mb-3 opacity-30 text-gold" />
                      <p className="text-base font-semibold">
                        {lang === "ar"
                          ? "لا توجد طلبات للمنازل الذكية مطابقة للفلاتر الحالية"
                          : "No smart home requests match current filters"}
                      </p>
                    </div>
                  )}

                  {filteredSmartHomeInquiries.map((r) => {
                    const isStoreOrder = r.kind === "smart_home_order";
                    const whatsappUrl = getWhatsAppUrl(r.phone, r.name);
                    const mailtoUrl = getMailtoUrl(r);

                    return (
                      <div
                        key={r.id}
                        className="glass rounded-3xl p-5 sm:p-6 border border-gold/30 transition-all hover:border-gold hover:shadow-gold space-y-4"
                      >
                        {/* Header */}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="rounded-full px-3 py-1 font-bold bg-gold/20 text-gold border border-gold/40 flex items-center gap-1.5">
                              <Sparkles className="size-3.5" />
                              <span>
                                {isStoreOrder
                                  ? isAr ? "طلب شراء أجهزة من المتجر الذكي" : "Smart Store Order"
                                  : isAr ? "طلب مقايسة توريد وتركيب منزل ذكي" : "Smart Home Installation Quote"}
                              </span>
                            </span>

                            <span className="text-muted-foreground flex items-center gap-1">
                              <Clock className="size-3" />
                              {formatDate(r.created_at)} ({timeAgo(r.created_at)})
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <select
                              value={r.status}
                              onChange={(e) => setStatus(r.id, e.target.value)}
                              className={`rounded-xl border px-3 py-1 text-xs font-semibold outline-none transition-colors cursor-pointer ${
                                r.status === "done"
                                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                                  : r.status === "in_progress"
                                  ? "border-gold/40 bg-gold/10 text-gold"
                                  : "border-blue-500/40 bg-blue-500/10 text-blue-400"
                              }`}
                            >
                              {statuses.map((s) => (
                                <option key={s} value={s} className="bg-surface text-foreground font-medium">
                                  {t(`st_${s}` as "st_new")}
                                </option>
                              ))}
                            </select>

                            <button
                              onClick={() => removeInquiry(r.id)}
                              aria-label="Delete"
                              title={lang === "ar" ? "حذف الطلب" : "Delete request"}
                              className="flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </div>

                        {/* Customer Row */}
                        <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-4 border-y border-border/40 py-2.5">
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-bold text-base text-foreground">{r.name}</span>
                            {r.company && (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-surface/80 px-2 py-0.5 text-xs text-muted-foreground border border-border/50">
                                <MapPin className="size-3 text-gold" />
                                {r.company}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs">
                            <a href={`mailto:${r.email}`} className="text-primary hover:underline flex items-center gap-1 font-mono">
                              <Mail className="size-3" />
                              {r.email}
                            </a>
                            {r.phone && (
                              <a href={`tel:${r.phone}`} className="text-muted-foreground hover:text-foreground flex items-center gap-1 font-mono">
                                <Phone className="size-3" />
                                {r.phone}
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Message / Order details */}
                        <div className="rounded-2xl bg-surface/50 p-4 border border-border/40 text-xs text-foreground/90 whitespace-pre-line leading-relaxed font-mono">
                          {r.message}
                        </div>

                        {/* Architectural floor plan or attachment */}
                        {(r.file_url || r.photo_url) && (
                          <div className="flex flex-wrap items-center gap-3 pt-1">
                            {r.file_url && (
                              <a
                                href={r.file_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                download
                                className="inline-flex items-center gap-2 rounded-xl bg-gold/15 px-3 py-1.5 text-xs font-semibold text-gold hover:bg-gold/25 transition-colors border border-gold/30"
                              >
                                <Download className="size-3.5" />
                                <span>{r.file_name || (isAr ? "تحميل المخطط المعماري المرفق" : "Download Attached Floor Plan")}</span>
                              </a>
                            )}
                            {r.photo_url && (
                              <div
                                onClick={() => setPreviewPhoto(r.photo_url || null)}
                                className="group inline-flex items-center gap-2 rounded-xl border border-border bg-surface/70 px-3 py-1.5 text-xs transition-all hover:border-gold cursor-pointer"
                              >
                                <Eye className="size-3.5 text-gold" />
                                <span className="font-semibold text-foreground group-hover:text-gold">{t("viewPhoto")}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/40">
                          <div className="flex flex-wrap items-center gap-2">
                            <a
                              href={mailtoUrl}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface/60 px-3 py-1.5 text-xs font-semibold text-foreground hover:border-gold hover:text-gold transition-colors"
                            >
                              <Send className="size-3.5 text-gold" />
                              {t("emailClient")}
                            </a>

                            {whatsappUrl && (
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                              >
                                <Phone className="size-3.5" />
                                {t("whatsapp")}
                              </a>
                            )}

                            <button
                              onClick={() => copyContactInfo(r)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface/60 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                            >
                              <Copy className="size-3.5" />
                              {t("copyInfo")}
                            </button>
                          </div>

                          <Button
                            variant="gold"
                            size="sm"
                            onClick={() => setSelectedInquiry(r)}
                            className="rounded-xl text-xs flex items-center gap-1.5 shadow-gold font-bold"
                          >
                            <Eye className="size-3.5" />
                            {t("viewDetails")}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 3. INNOVATIVE SOLUTIONS INQUIRIES LIST */}
              {(requestServiceFilter === "solutions" || requestServiceFilter === "all") && (
                <div className="space-y-4">
                  {requestServiceFilter === "all" && (
                    <div className="flex items-center gap-2 pt-4 border-b border-border/40 pb-2">
                      <Cpu className="size-4 text-primary" />
                      <h3 className="font-bold text-sm text-foreground">
                        {t("solutions")} ({filteredSolutionsInquiries.length})
                      </h3>
                    </div>
                  )}

                  {requestServiceFilter === "solutions" && filteredSolutionsInquiries.length === 0 && (
                    <div className="glass rounded-3xl p-12 text-center text-muted-foreground border border-border/60">
                      <Cpu className="size-12 mx-auto mb-3 opacity-30 text-primary" />
                      <p className="text-base font-semibold">
                        {lang === "ar"
                          ? "لا توجد طلبات للحلول المبتكرة مطابقة للفلاتر الحالية"
                          : "No innovative solutions inquiries match current filters"}
                      </p>
                    </div>
                  )}

                  {filteredSolutionsInquiries.map((r) => {
                    const sector = getSector(r.sector);
                    const SectorIcon = sector?.icon || Building;
                    const whatsappUrl = getWhatsAppUrl(r.phone, r.name);
                    const mailtoUrl = getMailtoUrl(r);

                    return (
                      <div
                        key={r.id}
                        className="glass rounded-3xl p-5 sm:p-6 border border-border/80 transition-all hover:border-primary/50 hover:shadow-glow space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span
                              className={`rounded-full px-3 py-1 font-bold ${
                                r.kind === "request"
                                  ? "bg-primary/20 text-primary border border-primary/30"
                                  : "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                              }`}
                            >
                              {r.kind === "request" ? t("request") : t("contact")}
                            </span>

                            {sector && (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-primary font-medium border border-primary/30">
                                <SectorIcon className="size-3.5" />
                                {tl(sector.title)}
                              </span>
                            )}

                            <span className="text-muted-foreground flex items-center gap-1">
                              <Clock className="size-3" />
                              {formatDate(r.created_at)} ({timeAgo(r.created_at)})
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <select
                              value={r.status}
                              onChange={(e) => setStatus(r.id, e.target.value)}
                              className={`rounded-xl border px-3 py-1 text-xs font-semibold outline-none transition-colors cursor-pointer ${
                                r.status === "done"
                                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                                  : r.status === "in_progress"
                                  ? "border-gold/40 bg-gold/10 text-gold"
                                  : "border-blue-500/40 bg-blue-500/10 text-blue-400"
                              }`}
                            >
                              {statuses.map((s) => (
                                <option key={s} value={s} className="bg-surface text-foreground font-medium">
                                  {t(`st_${s}` as "st_new")}
                                </option>
                              ))}
                            </select>

                            <button
                              onClick={() => removeInquiry(r.id)}
                              aria-label="Delete"
                              title={lang === "ar" ? "حذف الرسالة" : "Delete message"}
                              className="flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-4 border-y border-border/40 py-2.5">
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-bold text-base text-foreground">{r.name}</span>
                            {r.company && (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-surface/80 px-2 py-0.5 text-xs text-muted-foreground border border-border/50">
                                <Building className="size-3 text-primary" />
                                {r.company}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs">
                            <a href={`mailto:${r.email}`} className="text-primary hover:underline flex items-center gap-1 font-mono">
                              <Mail className="size-3" />
                              {r.email}
                            </a>
                            {r.phone && (
                              <a href={`tel:${r.phone}`} className="text-muted-foreground hover:text-foreground flex items-center gap-1 font-mono">
                                <Phone className="size-3" />
                                {r.phone}
                              </a>
                            )}
                          </div>
                        </div>

                        <div className="rounded-2xl bg-surface/50 p-4 border border-border/40 text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed">
                          {r.message}
                        </div>

                        {(r.photo_url || r.file_url) && (
                          <div className="flex flex-wrap items-center gap-3 pt-1">
                            {r.photo_url && (
                              <div
                                onClick={() => setPreviewPhoto(r.photo_url || null)}
                                className="group inline-flex items-center gap-3 rounded-2xl border border-border bg-surface/70 p-2 text-xs transition-all hover:border-primary cursor-pointer hover:bg-surface"
                              >
                                <img
                                  src={r.photo_url}
                                  alt="Attached photo thumbnail"
                                  className="size-12 rounded-xl object-cover border border-border"
                                />
                                <div className="pe-2">
                                  <p className="font-semibold text-foreground group-hover:text-primary flex items-center gap-1">
                                    <Eye className="size-3.5" />
                                    {t("viewPhoto")}
                                  </p>
                                </div>
                              </div>
                            )}

                            {r.file_url && (
                              <a
                                href={r.file_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                download
                                className="group inline-flex items-center gap-3 rounded-2xl border border-border bg-surface/70 p-2 text-xs text-foreground transition-all hover:border-primary hover:bg-surface"
                              >
                                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                                  <FileText className="size-6" />
                                </div>
                                <div className="min-w-0 pe-3">
                                  <p className="font-semibold text-foreground group-hover:text-primary truncate max-w-[200px]">
                                    {r.file_name || t("viewFile")}
                                  </p>
                                  <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                                    <Download className="size-3 text-primary" />
                                    {t("viewFile")}
                                  </p>
                                </div>
                              </a>
                            )}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/40">
                          <div className="flex flex-wrap items-center gap-2">
                            <a
                              href={mailtoUrl}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface/60 px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary hover:text-primary transition-colors"
                            >
                              <Send className="size-3.5 text-primary" />
                              {t("emailClient")}
                            </a>

                            {whatsappUrl && (
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                              >
                                <Phone className="size-3.5" />
                                {t("whatsapp")}
                              </a>
                            )}

                            <button
                              onClick={() => copyContactInfo(r)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface/60 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                            >
                              <Copy className="size-3.5" />
                              {t("copyInfo")}
                            </button>
                          </div>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedInquiry(r)}
                            className="rounded-xl text-xs flex items-center gap-1.5"
                          >
                            <Eye className="size-3.5" />
                            {t("viewDetails")}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            TAB 4: COMPANY PROFILE / PORTFOLIO PROJECTS MANAGEMENT
        ═══════════════════════════════════════════════════════════════════ */}
        {tab === "portfolio" && (
          <div className="mt-6 space-y-5">
            {/* Portfolio Filter & Action Header */}
            <div className="glass rounded-3xl p-5 border border-border/80 space-y-4">
              <div className="grid gap-3 sm:grid-cols-12">
                {/* Search */}
                <div className="relative sm:col-span-6">
                  <Search className="absolute start-3.5 top-3.5 size-4 text-muted-foreground" />
                  <input
                    value={portfolioSearch}
                    onChange={(e) => setPortfolioSearch(e.target.value)}
                    placeholder={lang === "ar" ? "بحث في سابقة الأعمال بالاسم، العميل، الوصف..." : "Search projects by title, client, sector..."}
                    className="w-full rounded-2xl border border-input bg-surface/80 ps-10 pe-9 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:shadow-glow transition-all"
                  />
                  {portfolioSearch && (
                    <button
                      onClick={() => setPortfolioSearch("")}
                      className="absolute end-3 top-3 text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </div>

                {/* Sector Filter */}
                <div className="sm:col-span-3">
                  <select
                    value={portfolioSectorFilter}
                    onChange={(e) => setPortfolioSectorFilter(e.target.value)}
                    className="w-full rounded-2xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="all">{t("allSectors")}</option>
                    {solutions.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {tl(s.title)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Visibility Filter */}
                <div className="sm:col-span-3">
                  <select
                    value={portfolioVisibilityFilter}
                    onChange={(e) => setPortfolioVisibilityFilter(e.target.value as "all" | "visible" | "hidden")}
                    className="w-full rounded-2xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="all">{t("all")} Status</option>
                    <option value="visible">{t("visible")} Only</option>
                    <option value="hidden">{t("hidden")} Only</option>
                  </select>
                </div>
              </div>

              {/* Action bar inside portfolio */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/40 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground">
                    {lang === "ar"
                      ? `إجمالي ${portfolioProjects.length} مشاريع (${visibleProjectsCount} ظاهر بالموقع، ${hiddenProjectsCount} مخفي)`
                      : `Total ${portfolioProjects.length} projects (${visibleProjectsCount} visible, ${hiddenProjectsCount} hidden)`}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSeedSampleProjects}
                    className="rounded-xl text-xs flex items-center gap-1.5 bg-surface/60"
                  >
                    <Sparkles className="size-3.5 text-gold" />
                    {lang === "ar" ? "استيراد المشاريع النموذجية" : "Seed Sample Data"}
                  </Button>

                  <Button
                    variant="hero"
                    size="sm"
                    onClick={openCreateProjectModal}
                    className="rounded-xl text-xs flex items-center gap-1.5 shadow-glow"
                  >
                    <Plus className="size-3.5" />
                    {t("addProject")}
                  </Button>
                </div>
              </div>
            </div>

            {/* Portfolio Table */}
            <div className="glass overflow-x-auto rounded-3xl border border-border/80 shadow-2xl">
              <table className="w-full text-start text-xs sm:text-sm">
                <thead className="border-b border-border bg-surface/90 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="p-4 text-start">{lang === "ar" ? "المشروع / الصورة" : "Project / Image"}</th>
                    <th className="p-4 text-start">{t("sector")}</th>
                    <th className="p-4 text-start">{t("client")} & {t("location")}</th>
                    <th className="p-4 text-start">{t("visibility")}</th>
                    <th className="p-4 text-end">{t("actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {filteredPortfolio.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-10 text-center text-muted-foreground">
                        <FolderOpen className="size-10 mx-auto mb-2 opacity-30 text-primary" />
                        <p className="text-sm font-semibold">
                          {lang === "ar" ? "لا توجد مشاريع مضافة في سابقة الأعمال." : "No projects found in company profile."}
                        </p>
                        <Button
                          variant="hero"
                          size="sm"
                          onClick={openCreateProjectModal}
                          className="mt-3 rounded-xl text-xs"
                        >
                          <Plus className="size-3.5" />
                          {t("addProject")}
                        </Button>
                      </td>
                    </tr>
                  ) : (
                    filteredPortfolio.map((p) => {
                      const sector = getSector(p.sector);
                      const SectorIcon = sector?.icon || Building2;
                      const title = lang === "ar" ? p.title_ar : p.title_en;
                      const desc = lang === "ar" ? p.description_ar : p.description_en;

                      return (
                        <tr key={p.id} className="transition-colors hover:bg-surface/50">
                          {/* Image & Title */}
                          <td className="p-4">
                            <div className="flex items-center gap-3.5">
                              <div
                                onClick={() => setPreviewPhoto(p.image_url)}
                                className="relative size-14 shrink-0 overflow-hidden rounded-2xl border border-border bg-surface cursor-pointer hover:border-primary transition-colors"
                              >
                                <img
                                  src={p.image_url}
                                  alt={title}
                                  className="h-full w-full object-cover"
                                />
                              </div>

                              <div className="min-w-0 max-w-xs sm:max-w-md">
                                <p className="font-bold text-foreground text-sm leading-snug truncate">
                                  {title}
                                </p>
                                <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                                  {desc}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Sector */}
                          <td className="p-4">
                            {sector ? (
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary border border-primary/20">
                                <SectorIcon className="size-3" />
                                {tl(sector.title)}
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </td>

                          {/* Client & Location */}
                          <td className="p-4 text-xs text-muted-foreground">
                            {p.client_name ? (
                              <p className="font-semibold text-foreground truncate max-w-[150px]">
                                {p.client_name}
                              </p>
                            ) : (
                              "—"
                            )}
                            <p className="text-[11px] text-muted-foreground">
                              {p.location || ""} {p.year ? `(${p.year})` : ""}
                            </p>
                          </td>

                          {/* Visibility status & Quick Toggle */}
                          <td className="p-4">
                            <button
                              onClick={() => toggleProjectVisibility(p)}
                              title={p.is_hidden ? t("showProject") : t("hideProject")}
                              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border transition-all cursor-pointer ${
                                !p.is_hidden
                                  ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25"
                                  : "bg-amber-500/15 text-amber-400 border-amber-500/30 hover:bg-amber-500/25"
                              }`}
                            >
                              {!p.is_hidden ? (
                                <>
                                  <Eye className="size-3.5" />
                                  <span>{t("visible")}</span>
                                </>
                              ) : (
                                <>
                                  <EyeOff className="size-3.5" />
                                  <span>{t("hidden")}</span>
                                </>
                              )}
                            </button>
                          </td>

                          {/* Actions: View, Edit, Hide, Delete */}
                          <td className="p-4 text-end">
                            <div className="inline-flex items-center gap-1.5">
                              {/* Quick Toggle View/Hide */}
                              <button
                                onClick={() => toggleProjectVisibility(p)}
                                title={p.is_hidden ? t("showProject") : t("hideProject")}
                                className="flex size-8 items-center justify-center rounded-xl text-muted-foreground hover:bg-surface hover:text-foreground transition-colors"
                              >
                                {!p.is_hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                              </button>

                              {/* Edit Project */}
                              <button
                                onClick={() => openEditProjectModal(p)}
                                title={t("editProject")}
                                className="flex size-8 items-center justify-center rounded-xl text-primary hover:bg-primary/10 transition-colors"
                              >
                                <Edit className="size-4" />
                              </button>

                              {/* Delete Project */}
                              <button
                                onClick={() => handleDeleteProject(p)}
                                title={t("deleteProject")}
                                className="flex size-8 items-center justify-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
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
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            TAB 3: CUSTOMERS & CRM
        ═══════════════════════════════════════════════════════════════════ */}
        {tab === "customers" && (
          <div className="mt-6 space-y-5">
            <div className="glass rounded-3xl p-5 border border-border/80 space-y-4">
              <div className="grid gap-3 sm:grid-cols-12">
                <div className="relative sm:col-span-8">
                  <Search className="absolute start-3.5 top-3.5 size-4 text-muted-foreground" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t("searchPlaceholder")}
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

                <div className="sm:col-span-4">
                  <select
                    value={customerRoleFilter}
                    onChange={(e) => setCustomerRoleFilter(e.target.value as "all" | "admin" | "user")}
                    className="w-full rounded-2xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="all">{t("all")} Roles</option>
                    <option value="admin">{t("administrator")}</option>
                    <option value="user">{t("client")}</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="glass overflow-x-auto rounded-3xl border border-border/80">
              <table className="w-full text-sm text-start">
                <thead className="border-b border-border bg-surface/80 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="p-4 text-start">{t("name")}</th>
                    <th className="p-4 text-start">{t("phone")}</th>
                    <th className="p-4 text-start">{t("company")}</th>
                    <th className="p-4 text-start">{lang === "ar" ? "الطلبات" : "Inquiries"}</th>
                    <th className="p-4 text-start">{t("role")}</th>
                    <th className="p-4 text-start">{t("registered")}</th>
                    <th className="p-4 text-end">{t("actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-muted-foreground">
                        <Users className="size-10 mx-auto mb-3 opacity-30 text-primary" />
                        <p className="text-sm font-semibold text-foreground">
                          {search.trim() || customerRoleFilter !== "all"
                            ? (lang === "ar" ? "لا توجد نتائج مطابقة لمعايير البحث." : "No accounts match your filter criteria.")
                            : t("noUsersFound")}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto leading-relaxed">
                          {lang === "ar"
                            ? "إذا كان هناك حسابات مسجلة في قاعدة البيانات ولم تظهر، يرجى تشغيل ملف الترحيل 0004_fix_customers_profiles.sql في Supabase SQL Editor لمزامنة البريد وتفعيل صلاحيات المسؤول."
                            : "If accounts exist in Supabase auth but aren't showing, please run migration 0004_fix_customers_profiles.sql in Supabase SQL Editor to sync emails and enable admin RLS policies."}
                        </p>
                        <div className="mt-4 flex items-center justify-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => fetchData()}
                            className="rounded-xl text-xs flex items-center gap-1.5"
                          >
                            <RefreshCw className="size-3.5" />
                            {t("refresh")}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((c) => {
                      const isUserAdmin = rolesMap[c.id] === "admin";
                      const isSelf = c.id === currentUserId;
                      const userInitial = (c.full_name?.charAt(0) || c.email?.charAt(0) || "U").toUpperCase();

                      const userInquiries = rows.filter(
                        (r) => r.user_id === c.id || (c.email && r.email && r.email.toLowerCase() === c.email.toLowerCase())
                      );

                      return (
                        <tr key={c.id} className="transition-colors hover:bg-surface/40">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div
                                className={`flex size-10 shrink-0 items-center justify-center rounded-full font-bold text-sm ${
                                  isUserAdmin
                                    ? "bg-gold/20 text-gold border border-gold/40 shadow-gold"
                                    : "bg-primary/20 text-primary border border-primary/30"
                                }`}
                              >
                                {userInitial}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-foreground flex items-center gap-1.5">
                                  {c.full_name || "—"}
                                  {isSelf && (
                                    <span className="rounded-md bg-primary/20 px-1.5 py-0.2 text-[10px] text-primary">
                                      {lang === "ar" ? "أنت" : "You"}
                                    </span>
                                  )}
                                </p>
                                {c.email ? (
                                  <a
                                    href={`mailto:${c.email}`}
                                    className="text-xs text-primary hover:underline truncate block max-w-xs"
                                  >
                                    {c.email}
                                  </a>
                                ) : (
                                  <span className="text-xs text-muted-foreground/60 italic block">
                                    {lang === "ar" ? "بدون بريد إلكتروني" : "No email linked"}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="p-4 text-muted-foreground">
                            {c.phone ? (
                              <a href={`tel:${c.phone}`} className="hover:text-primary font-mono text-xs">
                                {c.phone}
                              </a>
                            ) : (
                              "—"
                            )}
                          </td>

                          <td className="p-4 text-muted-foreground">
                            {c.company ? (
                              <span className="font-medium text-foreground">{c.company}</span>
                            ) : (
                              "—"
                            )}
                          </td>

                          <td className="p-4">
                            {userInquiries.length > 0 ? (
                              <button
                                onClick={() => setSelectedCustomer(c)}
                                className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary border border-primary/30 hover:bg-primary/20 transition-colors"
                              >
                                <MessageSquare className="size-3" />
                                {userInquiries.length} {lang === "ar" ? "طلب" : "req"}
                              </button>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </td>

                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              {isUserAdmin ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-semibold text-gold border border-gold/30">
                                  <Shield className="size-3" />
                                  {t("administrator")}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium text-muted-foreground border border-border">
                                  {t("client")}
                                </span>
                              )}

                              {!isSelf && (
                                <button
                                  onClick={() =>
                                    updateUserRole(c.id, isUserAdmin ? "user" : "admin")
                                  }
                                  title={isUserAdmin ? t("makeClient") : t("makeAdmin")}
                                  className="text-[11px] text-muted-foreground hover:text-primary underline px-1"
                                >
                                  {isUserAdmin ? t("makeClient") : t("makeAdmin")}
                                </button>
                              )}
                            </div>
                          </td>

                          <td className="p-4 text-xs text-muted-foreground">
                            {formatDate(c.created_at)}
                          </td>

                          <td className="p-4 text-end">
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={() => setSelectedCustomer(c)}
                                title={t("viewDetails")}
                                className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
                              >
                                <Eye className="size-4" />
                              </button>

                              {!isSelf && (
                                <button
                                  onClick={() => deleteUser(c.id, c.full_name || c.email || c.id)}
                                  title={t("deleteUser")}
                                  className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                                >
                                  <Trash2 className="size-4" />
                                </button>
                              )}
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
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            TAB 5: SMART STORE & HARDWARE PRODUCTS MANAGEMENT
        ═══════════════════════════════════════════════════════════════════ */}
        {tab === "smart-store" && (
          <div className="mt-6 space-y-6">
            {/* Quick Stats Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="glass rounded-2xl p-4 border border-border/80 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{lang === "ar" ? "إجمالي الأجهزة" : "Total Products"}</p>
                  <p className="text-2xl font-black text-foreground mt-1">{smartProductsList.length}</p>
                </div>
                <ShoppingBag className="size-8 text-primary opacity-60" />
              </div>

              <div className="glass rounded-2xl p-4 border border-border/80 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{lang === "ar" ? "متوفر بالمخزن" : "In Stock"}</p>
                  <p className="text-2xl font-black text-emerald-400 mt-1">
                    {smartProductsList.filter((p) => p.inStock).length}
                  </p>
                </div>
                <CheckCircle2 className="size-8 text-emerald-400 opacity-60" />
              </div>

              <div className="glass rounded-2xl p-4 border border-border/80 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{lang === "ar" ? "غير متوفر" : "Out of Stock"}</p>
                  <p className="text-2xl font-black text-rose-400 mt-1">
                    {smartProductsList.filter((p) => !p.inStock).length}
                  </p>
                </div>
                <X className="size-8 text-rose-400 opacity-60" />
              </div>

              <div className="glass rounded-2xl p-4 border border-border/80 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{lang === "ar" ? "العروض والخصومات" : "Active Deals"}</p>
                  <p className="text-2xl font-black text-gold mt-1">
                    {smartProductsList.filter((p) => p.isDeal || (p.originalPriceEGP && p.originalPriceEGP > p.basePriceEGP)).length}
                  </p>
                </div>
                <Tag className="size-8 text-gold opacity-60" />
              </div>
            </div>

            {/* Smart Products Filters & Actions */}
            <div className="glass rounded-3xl p-5 border border-border/80 space-y-4">
              <div className="grid gap-3 sm:grid-cols-12">
                {/* Search */}
                <div className="relative sm:col-span-5">
                  <Search className="absolute start-3.5 top-3.5 size-4 text-muted-foreground" />
                  <input
                    value={smartSearch}
                    onChange={(e) => setSmartSearch(e.target.value)}
                    placeholder={lang === "ar" ? "بحث عن جهاز ذكي بالاسم، التصنيف، المعرف..." : "Search products by title, category, slug..."}
                    className="w-full rounded-2xl border border-input bg-surface/80 ps-10 pe-9 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:shadow-glow transition-all"
                  />
                  {smartSearch && (
                    <button
                      onClick={() => setSmartSearch("")}
                      className="absolute end-3 top-3 text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </div>

                {/* Category Filter */}
                <div className="sm:col-span-3">
                  <select
                    value={smartCategoryFilter}
                    onChange={(e) => setSmartCategoryFilter(e.target.value)}
                    className="w-full rounded-2xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="all">{lang === "ar" ? "جميع التصنيفات" : "All Categories"}</option>
                    {smartCategories.filter(c => c.id !== "all").map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {tl(cat.name)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Protocol Filter */}
                <div className="sm:col-span-2">
                  <select
                    value={smartProtocolFilter}
                    onChange={(e) => setSmartProtocolFilter(e.target.value)}
                    className="w-full rounded-2xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="all">{lang === "ar" ? "كل البروتوكولات" : "All Protocols"}</option>
                    <option value="Wi-Fi">Wi-Fi</option>
                    <option value="Zigbee">Zigbee 3.0</option>
                    <option value="KNX">KNX Wired</option>
                    <option value="Hybrid (Wi-Fi + Zigbee)">Hybrid</option>
                  </select>
                </div>

                {/* Stock Status Filter */}
                <div className="sm:col-span-2">
                  <select
                    value={smartStockFilter}
                    onChange={(e) => setSmartStockFilter(e.target.value as "all" | "in_stock" | "out_of_stock" | "visible" | "hidden")}
                    className="w-full rounded-2xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="all">{lang === "ar" ? "كل الحالات" : "All Stock"}</option>
                    <option value="in_stock">{lang === "ar" ? "متوفر بالمخزن" : "In Stock"}</option>
                    <option value="out_of_stock">{lang === "ar" ? "غير متوفر" : "Out of Stock"}</option>
                    <option value="visible">{lang === "ar" ? "ظاهر بالموقع" : "Visible on Site"}</option>
                    <option value="hidden">{lang === "ar" ? "مخفي من الموقع" : "Hidden from Site"}</option>
                  </select>
                </div>
              </div>

              {/* Action bar inside Smart Store */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/40">
                <p className="text-xs text-muted-foreground">
                  {lang === "ar"
                    ? `إجمالي ${filteredSmartProducts.length} جهاز (${smartProductsList.filter(p => p.inStock).length} متوفر)`
                    : `Showing ${filteredSmartProducts.length} devices (${smartProductsList.filter(p => p.inStock).length} in stock) • Drag rows or use arrows to sort order`}
                </p>

                <Button
                  variant="gold"
                  size="sm"
                  onClick={openCreateSmartProductModal}
                  className="rounded-xl flex items-center gap-2 shadow-glow text-xs"
                >
                  <Plus className="size-4" />
                  <span>{t("addProduct")}</span>
                </Button>
              </div>
            </div>

            {/* Smart Products Modern Table */}
            <div className="glass overflow-hidden rounded-3xl border border-border/80">
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead className="border-b border-border/80 bg-surface/80 text-muted-foreground">
                    <tr>
                      <th className="px-2.5 py-3 text-start font-semibold whitespace-nowrap">{lang === "ar" ? "الترتيب" : "Order"}</th>
                      <th className="px-3 py-3 text-start font-semibold">{lang === "ar" ? "الجهاز والتصنيف" : "Product & Category"}</th>
                      <th className="px-2.5 py-3 text-start font-semibold whitespace-nowrap">{lang === "ar" ? "البروتوكول" : "Protocol"}</th>
                      <th className="px-2.5 py-3 text-start font-semibold whitespace-nowrap">{lang === "ar" ? "سعر البيع" : "Price (EGP)"}</th>
                      <th className="px-2.5 py-3 text-start font-semibold whitespace-nowrap">{lang === "ar" ? "الخصم" : "Discount"}</th>
                      <th className="px-2.5 py-3 text-start font-semibold whitespace-nowrap">{lang === "ar" ? "المخزن" : "Stock"}</th>
                      <th className="px-2.5 py-3 text-start font-semibold whitespace-nowrap">{lang === "ar" ? "الشارات" : "Badges"}</th>
                      <th className="px-2.5 py-3 text-end font-semibold whitespace-nowrap">{lang === "ar" ? "الإجراءات" : "Actions"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {filteredSmartProducts.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-10 text-center text-muted-foreground">
                          <ShoppingBag className="size-10 mx-auto mb-3 opacity-30 text-primary" />
                          <p className="text-sm font-semibold text-foreground">
                            {lang === "ar" ? "لم يتم العثور على أجهزة مطابقة للبحث." : "No smart devices found."}
                          </p>
                          <Button
                            variant="hero"
                            size="sm"
                            onClick={openCreateSmartProductModal}
                            className="mt-4 rounded-xl text-xs"
                          >
                            <Plus className="size-3.5 mr-1" />
                            {t("addProduct")}
                          </Button>
                        </td>
                      </tr>
                    ) : (
                      filteredSmartProducts.map((prod) => {
                        const isEditingPrice = quickPriceEditingId === prod.id;
                        const hasDiscount = Boolean(prod.originalPriceEGP && prod.originalPriceEGP > prod.basePriceEGP);
                        const discountPct = hasDiscount && prod.originalPriceEGP
                          ? Math.round(((prod.originalPriceEGP - prod.basePriceEGP) / prod.originalPriceEGP) * 100)
                          : 0;

                        const fullIdx = smartProductsList.findIndex((p) => p.id === prod.id);
                        return (
                          <tr
                            key={prod.id}
                            draggable
                            onDragStart={() => setDraggedSmartId(prod.id)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => handleDropSmartProduct(prod.id)}
                            onDragEnd={() => setDraggedSmartId(null)}
                            className={`transition-colors hover:bg-surface/40 ${prod.isHidden ? "opacity-60" : ""} ${draggedSmartId === prod.id ? "bg-primary/10 ring-1 ring-inset ring-primary/40" : ""}`}
                          >
                            {/* Display Order Controls */}
                            <td className="px-2.5 py-2.5 whitespace-nowrap">
                              <div className="flex items-center gap-1">
                                <span
                                  title={lang === "ar" ? "اسحب لإعادة الترتيب" : "Drag to reorder"}
                                  className="cursor-grab active:cursor-grabbing text-muted-foreground/60 hover:text-primary"
                                >
                                  <GripVertical className="size-3.5" />
                                </span>
                                <span className="inline-flex min-w-[24px] items-center justify-center rounded-md bg-surface border border-border px-1 py-0.5 font-mono text-[10px] font-bold text-primary">
                                  #{fullIdx + 1}
                                </span>
                                <div className="flex flex-col">
                                  <button
                                    type="button"
                                    disabled={fullIdx <= 0}
                                    onClick={() => handleMoveSmartProduct(prod.id, "up")}
                                    title={lang === "ar" ? "تحريك لأعلى" : "Move up"}
                                    className="rounded p-0.5 text-muted-foreground hover:bg-surface hover:text-primary disabled:opacity-25"
                                  >
                                    <ArrowUp className="size-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={fullIdx >= smartProductsList.length - 1}
                                    onClick={() => handleMoveSmartProduct(prod.id, "down")}
                                    title={lang === "ar" ? "تحريك لأسفل" : "Move down"}
                                    className="rounded p-0.5 text-muted-foreground hover:bg-surface hover:text-primary disabled:opacity-25"
                                  >
                                    <ArrowDown className="size-3" />
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  disabled={fullIdx <= 0}
                                  onClick={() => handleMoveSmartProduct(prod.id, "top")}
                                  title={lang === "ar" ? "تثبيت كأول منتج (#1)" : "Move to top (#1)"}
                                  className="rounded-md p-0.5 text-muted-foreground hover:bg-gold/15 hover:text-gold disabled:opacity-25"
                                >
                                  <ArrowUpToLine className="size-3.5" />
                                </button>
                              </div>
                            </td>

                            {/* Product Info */}
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-2.5">
                                <img
                                  src={prod.images[0] || "https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=800&q=80"}
                                  alt={tl(prod.title)}
                                  className="size-11 rounded-xl object-cover border border-border/80 shrink-0"
                                />
                                <div className="min-w-0 max-w-[240px] xl:max-w-[340px]">
                                  <p className="font-semibold text-foreground truncate" title={tl(prod.title)}>
                                    {tl(prod.title)}
                                  </p>
                                  <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                                    <span className="text-[11px] text-primary shrink-0">
                                      {tl(prod.categoryName)}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground font-mono truncate">
                                      ({prod.slug})
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Protocol */}
                            <td className="px-2.5 py-2.5 whitespace-nowrap">
                              <span className="inline-block rounded-lg bg-surface px-2 py-0.5 text-[11px] font-bold text-foreground border border-border">
                                {prod.protocol}
                              </span>
                            </td>

                            {/* Base Price & Quick Price Editor */}
                            <td className="px-2.5 py-2.5 whitespace-nowrap">
                              {isEditingPrice ? (
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    value={quickPriceValue}
                                    onChange={(e) => setQuickPriceValue(Number(e.target.value))}
                                    className="w-20 rounded-lg border border-primary bg-surface px-2 py-1 text-xs font-bold text-foreground outline-none"
                                    autoFocus
                                  />
                                  <button
                                    onClick={() => handleInlinePriceSave(prod.id, quickPriceValue)}
                                    className="size-6 rounded-lg bg-primary text-background flex items-center justify-center hover:opacity-90"
                                    title="Save Price"
                                  >
                                    <Check className="size-3.5" />
                                  </button>
                                  <button
                                    onClick={() => setQuickPriceEditingId(null)}
                                    className="size-6 rounded-lg bg-surface text-muted-foreground flex items-center justify-center hover:text-foreground"
                                    title="Cancel"
                                  >
                                    <X className="size-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5">
                                  <span className="font-black text-xs sm:text-sm text-foreground">
                                    {prod.basePriceEGP.toLocaleString()} {lang === "ar" ? "ج.م" : "EGP"}
                                  </span>
                                  <button
                                    onClick={() => {
                                      setQuickPriceEditingId(prod.id);
                                      setQuickPriceValue(prod.basePriceEGP);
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
                            <td className="px-2.5 py-2.5 whitespace-nowrap">
                              {hasDiscount ? (
                                <div className="space-y-0.5">
                                  <span className="text-[11px] text-muted-foreground line-through block">
                                    {prod.originalPriceEGP?.toLocaleString()} {lang === "ar" ? "ج.م" : "EGP"}
                                  </span>
                                  <span className="inline-block rounded-md bg-emerald-500/15 text-emerald-400 font-bold px-1.5 py-0.5 text-[10px] border border-emerald-500/30">
                                    -{discountPct}%
                                  </span>
                                </div>
                              ) : (
                                <span className="text-muted-foreground/60">—</span>
                              )}
                            </td>

                            {/* Stock & Units Stepper */}
                            <td className="px-2.5 py-2.5 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => handleToggleStock(prod)}
                                  className={`inline-flex items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-bold border transition-all whitespace-nowrap ${
                                    prod.inStock && (prod.stockQuantity === undefined || prod.stockQuantity > 0)
                                      ? prod.stockQuantity !== undefined && prod.stockQuantity <= 5
                                        ? "bg-amber-500/15 text-amber-400 border-amber-500/30 hover:bg-amber-500/25"
                                        : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25"
                                      : "bg-rose-500/15 text-rose-400 border-rose-500/30 hover:bg-rose-500/25"
                                  }`}
                                  title={lang === "ar" ? "انقر لتغيير حالة التوفر" : "Click to toggle stock"}
                                >
                                  <span className={`size-1.5 rounded-full shrink-0 ${
                                    prod.inStock && (prod.stockQuantity === undefined || prod.stockQuantity > 0)
                                      ? prod.stockQuantity !== undefined && prod.stockQuantity <= 5
                                        ? "bg-amber-400 animate-pulse"
                                        : "bg-emerald-400"
                                      : "bg-rose-400"
                                  }`} />
                                  <span>
                                    {!prod.inStock || prod.stockQuantity === 0
                                      ? lang === "ar" ? "نفدت" : "Out"
                                      : prod.stockQuantity !== undefined && prod.stockQuantity <= 5
                                      ? lang === "ar" ? `منخفض (${prod.stockQuantity})` : `Low (${prod.stockQuantity})`
                                      : lang === "ar" ? `متوفر (${prod.stockQuantity ?? 25})` : `In Stock (${prod.stockQuantity ?? 25})`}
                                  </span>
                                </button>

                                {/* Quick inline stepper for remaining inventory */}
                                <div className="inline-flex items-center rounded-lg border border-border/60 bg-surface/80 px-0.5 py-0.5 gap-0.5 text-[11px]">
                                  <button
                                    onClick={() => handleQuickStockAdjust(prod, -1)}
                                    title="-1 unit"
                                    className="size-5 rounded hover:bg-surface text-muted-foreground hover:text-foreground font-mono flex items-center justify-center font-bold"
                                  >
                                    -
                                  </button>
                                  <span className="font-mono font-bold text-foreground min-w-[18px] text-center">
                                    {prod.stockQuantity ?? (prod.inStock ? 25 : 0)}
                                  </span>
                                  <button
                                    onClick={() => handleQuickStockAdjust(prod, 1)}
                                    title="+1 unit"
                                    className="size-5 rounded hover:bg-surface text-muted-foreground hover:text-foreground font-mono flex items-center justify-center font-bold"
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                            </td>

                            {/* Badges */}
                            <td className="px-2.5 py-2.5 whitespace-nowrap">
                              <div className="flex flex-wrap items-center gap-1 max-w-[130px]">
                                {prod.isPopular && (
                                  <span className="rounded-md bg-primary/20 text-primary border border-primary/30 px-1.5 py-0.5 text-[10px] font-bold">
                                    Popular
                                  </span>
                                )}
                                {prod.isDeal && (
                                  <span className="rounded-md bg-gold/20 text-gold border border-gold/30 px-1.5 py-0.5 text-[10px] font-bold">
                                    Deal
                                  </span>
                                )}
                                {prod.isHidden && (
                                  <span className="rounded-md bg-rose-500/15 text-rose-400 border border-rose-500/30 px-1.5 py-0.5 text-[10px] font-bold">
                                    {t("hidden")}
                                  </span>
                                )}
                                {!prod.isPopular && !prod.isDeal && !prod.isHidden && (
                                  <span className="text-muted-foreground/50 text-[11px]">—</span>
                                )}
                              </div>
                            </td>

                            {/* Actions */}
                            <td className="px-2.5 py-2.5 text-end whitespace-nowrap">
                              <div className="inline-flex items-center gap-0.5">
                                <button
                                  onClick={() => handleToggleSmartVisibility(prod)}
                                  title={
                                    prod.isHidden
                                      ? lang === "ar"
                                        ? "إظهار على الموقع"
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
                                  onClick={() => openEditSmartProductModal(prod)}
                                  title={lang === "ar" ? "تعديل الجهاز" : "Edit product"}
                                  className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-surface hover:text-primary"
                                >
                                  <Edit className="size-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteSmartProduct(prod)}
                                  title={lang === "ar" ? "حذف الجهاز" : "Delete product"}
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
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            TAB 6: INDUSTRIAL PRODUCTS & OFFERS MANAGEMENT
        ═══════════════════════════════════════════════════════════════════ */}
        {tab === "industrial-store" && (
          <IndustrialStoreTab
            products={industrialProductsList}
            setProducts={setIndustrialProductsList}
            dbConnected={industrialDbConnected}
            createModalOpen={isCreatingIndustrialProduct}
            setCreateModalOpen={setIsCreatingIndustrialProduct}
          />
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            TAB 7: BUNDLES & PACKAGES (Smart Homes + Industrial)
        ═══════════════════════════════════════════════════════════════════ */}
        {tab === "bundles" && (
          <BundlesPackagesTab
            smartPackages={smartPackagesList}
            setSmartPackages={setSmartPackagesList}
            smartPackagesDbConnected={smartPackagesDbConnected}
            industrialBundles={industrialBundlesList}
            setIndustrialBundles={setIndustrialBundlesList}
            industrialBundlesDbConnected={industrialBundlesDbConnected}
            createModalOpen={isCreatingBundle}
            setCreateModalOpen={setIsCreatingBundle}
          />
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            TAB 8: HOMEPAGE HERO ADVERTISING STUDIO
        ═══════════════════════════════════════════════════════════════════ */}
        {tab === "hero-ads" && (
          <HeroAdsTab
            slides={heroAdsList}
            setSlides={setHeroAdsList}
            dbConnected={heroAdsDbConnected}
            createModalOpen={isCreatingHeroAd}
            setCreateModalOpen={setIsCreatingHeroAd}
          />
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            TAB 9: ISLAMIC ADHKAR POP-UP SYSTEM (40 ADHKAR + SUPABASE)
        ═══════════════════════════════════════════════════════════════════ */}
        {tab === "adhkar" && (
          <AdhkarTab currentUserId={currentUserId} />
        )}
      </Section>

      {/* ═══════════════════════════════════════════════════════════════════
          MODAL: ADD / EDIT PROJECT (Company Profile Management)
      ═══════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={isCreatingProject}
        onOpenChange={(open) => !open && setIsCreatingProject(false)}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto glass glow-border rounded-3xl border-border/80 p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
              <FolderOpen className="size-5 text-primary" />
              {editingProject ? t("editProject") : t("addProject")}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {lang === "ar"
                ? "أدخل بيانات المشروع المنفذ لإضافته أو تحديثه في سابقة أعمال الشركة على الصفحة الرئيسية."
                : "Enter details for the implemented project to display in Company Profile on the home page."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Title EN & AR */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {t("titleAr")} *
                </label>
                <input
                  value={projectForm.title_ar}
                  onChange={(e) => setProjectForm((p) => ({ ...p, title_ar: e.target.value }))}
                  placeholder="مثال: أتمتة مجمع الصوب الزراعية الذكية"
                  className="w-full rounded-xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary"
                  dir="rtl"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {t("titleEn")} *
                </label>
                <input
                  value={projectForm.title_en}
                  onChange={(e) => setProjectForm((p) => ({ ...p, title_en: e.target.value }))}
                  placeholder="e.g. Automated Smart Greenhouse Complex"
                  className="w-full rounded-xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary"
                  dir="ltr"
                />
              </div>
            </div>

            {/* Sector, Client Name, Location, Year */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {t("sector")}
                </label>
                <select
                  value={projectForm.sector}
                  onChange={(e) => setProjectForm((p) => ({ ...p, sector: e.target.value }))}
                  className="w-full rounded-xl border border-input bg-surface/80 px-3 py-2.5 text-xs text-foreground outline-none focus:border-primary cursor-pointer"
                >
                  {solutions.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {tl(s.title)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {t("client")}
                </label>
                <input
                  value={projectForm.client_name}
                  onChange={(e) => setProjectForm((p) => ({ ...p, client_name: e.target.value }))}
                  placeholder={lang === "ar" ? "اسم العميل / الشركة" : "Client / Company"}
                  className="w-full rounded-xl border border-input bg-surface/80 px-3 py-2.5 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {t("location")} & {t("year")}
                </label>
                <div className="flex gap-2">
                  <input
                    value={projectForm.location}
                    onChange={(e) => setProjectForm((p) => ({ ...p, location: e.target.value }))}
                    placeholder={lang === "ar" ? "الموقع (القاهرة...)" : "Location (Cairo...)"}
                    className="w-2/3 rounded-xl border border-input bg-surface/80 px-3 py-2.5 text-xs text-foreground outline-none focus:border-primary"
                  />
                  <input
                    value={projectForm.year}
                    onChange={(e) => setProjectForm((p) => ({ ...p, year: e.target.value }))}
                    placeholder="2024"
                    className="w-1/3 rounded-xl border border-input bg-surface/80 px-2 py-2.5 text-xs text-foreground outline-none focus:border-primary font-mono text-center"
                  />
                </div>
              </div>
            </div>

            {/* Image URL & Upload button */}
            <div className="rounded-2xl border border-border/60 bg-surface/50 p-4 space-y-3">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>{t("imageUrl")} *</span>
                {projectForm.image_url && (
                  <span className="text-[11px] text-emerald-400 font-normal">✓ Image set</span>
                )}
              </label>

              <div className="flex flex-col sm:flex-row gap-3 items-center">
                <input
                  value={projectForm.image_url}
                  onChange={(e) => setProjectForm((p) => ({ ...p, image_url: e.target.value }))}
                  placeholder="https://... or upload below"
                  className="w-full flex-1 rounded-xl border border-input bg-surface px-3 py-2 text-xs text-foreground outline-none focus:border-primary font-mono"
                  dir="ltr"
                />

                <label className="relative inline-flex items-center gap-1.5 rounded-xl border border-primary bg-primary/10 px-3.5 py-2 text-xs font-semibold text-primary hover:bg-primary/20 cursor-pointer transition-colors whitespace-nowrap">
                  <Upload className="size-3.5" />
                  <span>{uploadingImage ? (lang === "ar" ? "جاري الرفع..." : "Uploading...") : t("uploadImage")}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingImage}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleUploadProjectImage(file);
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Preview Thumbnail */}
              {projectForm.image_url && (
                <div className="flex items-center gap-3 pt-1">
                  <img
                    src={projectForm.image_url}
                    alt="Preview"
                    className="size-16 rounded-xl object-cover border border-border"
                  />
                  <p className="text-[11px] text-muted-foreground truncate max-w-sm">
                    {projectForm.image_url}
                  </p>
                </div>
              )}
            </div>

            {/* Description Arabic & English */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {t("descAr")}
                </label>
                <textarea
                  rows={4}
                  value={projectForm.description_ar}
                  onChange={(e) => setProjectForm((p) => ({ ...p, description_ar: e.target.value }))}
                  placeholder="وصف تفصيلي للحلول الهندسية والتقنيات المنفذة في هذا المشروع..."
                  className="w-full rounded-xl border border-input bg-surface/80 p-3 text-xs text-foreground outline-none focus:border-primary leading-relaxed"
                  dir="rtl"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {t("descEn")}
                </label>
                <textarea
                  rows={4}
                  value={projectForm.description_en}
                  onChange={(e) => setProjectForm((p) => ({ ...p, description_en: e.target.value }))}
                  placeholder="Detailed description of engineering solutions and deployed systems..."
                  className="w-full rounded-xl border border-input bg-surface/80 p-3 text-xs text-foreground outline-none focus:border-primary leading-relaxed"
                  dir="ltr"
                />
              </div>
            </div>

            {/* Visibility Toggle Switch */}
            <div className="flex items-center justify-between rounded-2xl bg-surface/60 p-4 border border-border/50">
              <div>
                <p className="text-xs font-semibold text-foreground">{t("visibility")}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {projectForm.is_hidden
                    ? (lang === "ar" ? "المشروع مخفي حالياً ولن يظهر للزوار" : "Project is hidden from public website")
                    : (lang === "ar" ? "المشروع ظاهر لجميع الزوار على الصفحة الرئيسية" : "Project is publicly visible on home page")}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setProjectForm((p) => ({ ...p, is_hidden: !p.is_hidden }))}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-bold border transition-all ${
                  !projectForm.is_hidden
                    ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                    : "bg-surface text-muted-foreground border-border"
                }`}
              >
                {!projectForm.is_hidden ? (
                  <>
                    <Eye className="size-3.5" />
                    <span>{t("visible")}</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="size-3.5" />
                    <span>{t("hidden")}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <DialogFooter className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border/40">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCreatingProject(false)}
              className="rounded-xl text-xs"
            >
              {t("close")}
            </Button>

            <Button
              variant="hero"
              size="sm"
              onClick={handleSaveProject}
              className="rounded-xl text-xs shadow-glow flex items-center gap-1.5"
            >
              <Check className="size-4" />
              <span>{t("projectSaved")}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ═══════════════════════════════════════════════════════════════════
          MODAL: ADD / EDIT SMART PRODUCT
      ═══════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={isCreatingSmartProduct}
        onOpenChange={(open) => !open && setIsCreatingSmartProduct(false)}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto glass glow-border rounded-3xl border-border/80 p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
              <ShoppingBag className="size-5 text-primary" />
              {editingSmartProduct ? t("editProduct") : t("addProduct")}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {lang === "ar"
                ? "إدارة بيانات الجهاز الذكي، الأسعار بالجنيه المصري، الخصومات وحالة التوفر بالمخزن."
                : "Manage smart hardware details, pricing in EGP, discounts, and inventory status."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Title EN & AR */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "اسم الجهاز بالعربية *" : "Title (Arabic) *"}
                </label>
                <input
                  value={smartProductForm.title_ar}
                  onChange={(e) => setSmartProductForm((p) => ({ ...p, title_ar: e.target.value }))}
                  placeholder="مثال: مفتاح لمس ذكي من الزجاج الكريستالي"
                  className="w-full rounded-xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary"
                  dir="rtl"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "اسم الجهاز بالإنجليزية *" : "Title (English) *"}
                </label>
                <input
                  value={smartProductForm.title_en}
                  onChange={(e) => setSmartProductForm((p) => ({ ...p, title_en: e.target.value }))}
                  placeholder="e.g. Luxury Crystal Glass Smart Switch"
                  className="w-full rounded-xl border border-input bg-surface/80 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary"
                  dir="ltr"
                />
              </div>
            </div>

            {/* Category & Protocol */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "التصنيف" : "Category"}
                </label>
                <select
                  value={smartProductForm.category}
                  onChange={(e) => {
                    const catId = e.target.value;
                    const matched = smartCategories.find((c) => c.id === catId);
                    setSmartProductForm((p) => ({
                      ...p,
                      category: catId,
                      category_name_en: matched?.name.en || catId,
                      category_name_ar: matched?.name.ar || catId,
                    }));
                  }}
                  className="w-full rounded-xl border border-input bg-surface/80 px-3 py-2.5 text-xs text-foreground outline-none focus:border-primary cursor-pointer"
                >
                  {smartCategories.filter(c => c.id !== "all").map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {tl(cat.name)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">
                  {lang === "ar" ? "البروتوكول اللاسلكي" : "Protocol"}
                </label>
                <select
                  value={smartProductForm.protocol}
                  onChange={(e) => setSmartProductForm((p) => ({ ...p, protocol: e.target.value as Protocol }))}
                  className="w-full rounded-xl border border-input bg-surface/80 px-3 py-2.5 text-xs text-foreground outline-none focus:border-primary cursor-pointer"
                >
                  <option value="Wi-Fi">Wi-Fi (Direct Connect)</option>
                  <option value="Zigbee">Zigbee 3.0 Mesh</option>
                  <option value="KNX">KNX Wired Bus</option>
                  <option value="Hybrid (Wi-Fi + Zigbee)">Hybrid (Wi-Fi + Zigbee)</option>
                </select>
              </div>
            </div>

            {/* Price Before Discount, Discount %, Final Price & Stock */}
            <PriceDiscountFields
              basePriceEGP={smartProductForm.base_price_egp}
              originalPriceEGP={smartProductForm.original_price_egp}
              stockQuantity={smartProductForm.stock_quantity}
              onChange={(next) =>
                setSmartProductForm((p) => ({
                  ...p,
                  base_price_egp: next.base_price_egp,
                  original_price_egp: next.original_price_egp,
                  ...(next.stock_quantity !== undefined ? { stock_quantity: next.stock_quantity } : {}),
                  ...(next.is_deal !== undefined ? { is_deal: next.is_deal } : {}),
                }))
              }
            />

            {/* Multiple Images Upload / URL Manager (Optional) */}
            <MultiImageManager
              images={smartProductForm.images}
              onChange={(imgs) => setSmartProductForm((p) => ({ ...p, images: imgs }))}
              storageFolder="products"
              label={
                lang === "ar"
                  ? "صور الجهاز (اختياري — يمكنك رفع عدة صور)"
                  : "Product Images (Optional — upload multiple)"
              }
            />

            {/* Flags: In Stock, Popular, Deal, Hidden */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex items-center gap-2.5 rounded-2xl bg-surface/60 p-3 border border-border/50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={smartProductForm.in_stock}
                  onChange={(e) => setSmartProductForm((p) => ({ ...p, in_stock: e.target.checked }))}
                  className="rounded text-primary focus:ring-primary size-4"
                />
                <span className="text-xs font-semibold text-foreground">{t("inStock")}</span>
              </label>

              <label className="flex items-center gap-2.5 rounded-2xl bg-surface/60 p-3 border border-border/50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={smartProductForm.is_popular}
                  onChange={(e) => setSmartProductForm((p) => ({ ...p, is_popular: e.target.checked }))}
                  className="rounded text-primary focus:ring-primary size-4"
                />
                <span className="text-xs font-semibold text-foreground">{lang === "ar" ? "الأكثر طلباً (Popular)" : "Popular Item"}</span>
              </label>

              <label className="flex items-center gap-2.5 rounded-2xl bg-surface/60 p-3 border border-border/50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={smartProductForm.is_deal}
                  onChange={(e) => setSmartProductForm((p) => ({ ...p, is_deal: e.target.checked }))}
                  className="rounded text-primary focus:ring-primary size-4"
                />
                <span className="text-xs font-semibold text-foreground">{lang === "ar" ? "عرض خاص (Deal)" : "Special Deal"}</span>
              </label>

              <label className="flex items-center gap-2.5 rounded-2xl bg-surface/60 p-3 border border-border/50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={smartProductForm.is_hidden}
                  onChange={(e) => setSmartProductForm((p) => ({ ...p, is_hidden: e.target.checked }))}
                  className="rounded text-primary focus:ring-primary size-4"
                />
                <span className="text-xs font-semibold text-foreground">{lang === "ar" ? "إخفاء من الموقع" : "Hide on Website"}</span>
              </label>
            </div>

            {/* Descriptions AR & EN (Rich Text Editor preserving bold, bullets, spaces & line breaks) */}
            <div className="grid gap-4">
              <RichDescriptionEditor
                label={lang === "ar" ? "الوصف بالعربية" : "Description (Arabic)"}
                value={smartProductForm.description_ar}
                onChange={(val) => setSmartProductForm((p) => ({ ...p, description_ar: val }))}
                dir="rtl"
                placeholder="وصف مميزات ومواصفات الجهاز (يدعم التنسيق واللصق المباشر)..."
              />

              <RichDescriptionEditor
                label={lang === "ar" ? "الوصف بالإنجليزية" : "Description (English)"}
                value={smartProductForm.description_en}
                onChange={(val) => setSmartProductForm((p) => ({ ...p, description_en: val }))}
                dir="ltr"
                placeholder="Hardware features and technical highlights (supports rich paste)..."
              />
            </div>
          </div>

          <DialogFooter className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border/40">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCreatingSmartProduct(false)}
              className="rounded-xl text-xs"
            >
              {t("close")}
            </Button>

            <Button
              variant="hero"
              size="sm"
              onClick={handleSaveSmartProduct}
              className="rounded-xl text-xs shadow-glow flex items-center gap-1.5"
            >
              <Check className="size-4" />
              <span>{lang === "ar" ? "حفظ الجهاز والأسعار" : "Save Product"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ═══════════════════════════════════════════════════════════════════
          MODAL: INQUIRY FULL DETAILS MODAL
      ═══════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={!!selectedInquiry}
        onOpenChange={(open) => !open && setSelectedInquiry(null)}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto glass glow-border rounded-3xl border-border/80 p-6">
          {selectedInquiry && (
            <div className="space-y-5">
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span
                    className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                      selectedInquiry.kind === "request"
                        ? "bg-primary/20 text-primary border border-primary/30"
                        : "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                    }`}
                  >
                    {selectedInquiry.kind === "request" ? t("request") : t("contact")}
                  </span>

                  {selectedInquiry.sector && (
                    <span className="rounded-full bg-gold/15 px-3 py-0.5 text-xs text-gold font-medium border border-gold/30">
                      {sectorName(selectedInquiry.sector)}
                    </span>
                  )}
                </div>
                <DialogTitle className="text-xl font-bold text-foreground">
                  {selectedInquiry.name}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  {t("submissionDate")}: {formatDate(selectedInquiry.created_at)} (
                  {timeAgo(selectedInquiry.created_at)})
                </DialogDescription>
              </DialogHeader>

              <div className="flex items-center justify-between rounded-2xl bg-surface/60 p-4 border border-border/40">
                <span className="text-xs font-semibold text-foreground">{t("status")}:</span>
                <select
                  value={selectedInquiry.status}
                  onChange={(e) => setStatus(selectedInquiry.id, e.target.value)}
                  className="rounded-xl border border-input bg-surface px-3 py-1.5 text-xs font-bold outline-none cursor-pointer"
                >
                  {statuses.map((s) => (
                    <option key={s} value={s}>
                      {t(`st_${s}` as "st_new")}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 rounded-2xl bg-surface/40 p-4 border border-border/40 text-xs">
                <div>
                  <span className="text-muted-foreground block">{t("name")}</span>
                  <span className="font-semibold text-foreground text-sm">
                    {selectedInquiry.name}
                  </span>
                </div>

                <div>
                  <span className="text-muted-foreground block">{t("company")}</span>
                  <span className="font-semibold text-foreground text-sm">
                    {selectedInquiry.company || "—"}
                  </span>
                </div>

                <div>
                  <span className="text-muted-foreground block">{t("email")}</span>
                  <a
                    href={`mailto:${selectedInquiry.email}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {selectedInquiry.email}
                  </a>
                </div>

                <div>
                  <span className="text-muted-foreground block">{t("phone")}</span>
                  {selectedInquiry.phone ? (
                    <a
                      href={`tel:${selectedInquiry.phone}`}
                      className="font-semibold text-foreground hover:underline font-mono"
                    >
                      {selectedInquiry.phone}
                    </a>
                  ) : (
                    "—"
                  )}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1 block">
                  {t("message")}
                </label>
                <div className="rounded-2xl bg-surface/80 p-4 border border-border/60 text-sm text-foreground/95 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
                  {selectedInquiry.message}
                </div>
              </div>

              {(selectedInquiry.photo_url || selectedInquiry.file_url) && (
                <div className="space-y-2 pt-2 border-t border-border/40">
                  <label className="text-xs font-semibold text-muted-foreground block">
                    {lang === "ar" ? "المرفقات" : "Attachments"}
                  </label>

                  {selectedInquiry.photo_url && (
                    <div className="rounded-2xl border border-border bg-surface/60 p-3">
                      <p className="text-xs font-semibold text-foreground mb-2">{t("viewPhoto")}</p>
                      <img
                        src={selectedInquiry.photo_url}
                        alt="Attached document"
                        onClick={() => setPreviewPhoto(selectedInquiry.photo_url || null)}
                        className="max-h-48 w-auto rounded-xl object-contain border border-border cursor-pointer hover:opacity-90"
                      />
                    </div>
                  )}

                  {selectedInquiry.file_url && (
                    <a
                      href={selectedInquiry.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="flex items-center gap-3 rounded-2xl border border-border bg-surface/60 p-3 hover:border-primary transition-colors text-xs"
                    >
                      <FileText className="size-6 text-gold" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-foreground truncate">
                          {selectedInquiry.file_name || t("viewFile")}
                        </p>
                        <p className="text-[11px] text-muted-foreground">{t("viewFile")}</p>
                      </div>
                      <Download className="size-4 text-muted-foreground" />
                    </a>
                  )}
                </div>
              )}

              <DialogFooter className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border/40">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={getMailtoUrl(selectedInquiry)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground hover:border-primary hover:text-primary transition-colors"
                  >
                    <Mail className="size-3.5 text-primary" />
                    {t("emailClient")}
                  </a>

                  {getWhatsAppUrl(selectedInquiry.phone, selectedInquiry.name) && (
                    <a
                      href={getWhatsAppUrl(selectedInquiry.phone, selectedInquiry.name) || "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                    >
                      <Phone className="size-3.5" />
                      {t("whatsapp")}
                    </a>
                  )}

                  <button
                    onClick={() => copyContactInfo(selectedInquiry)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Copy className="size-3.5" />
                    {t("copyInfo")}
                  </button>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedInquiry(null)}
                  className="rounded-xl text-xs"
                >
                  {t("close")}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ═══════════════════════════════════════════════════════════════════
          MODAL: GRADUATION PROJECT REQUEST FULL DETAILS MODAL
      ═══════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={!!selectedProjectRequest}
        onOpenChange={(open) => !open && setSelectedProjectRequest(null)}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto glass glow-border rounded-3xl border-border/80 p-6">
          {selectedProjectRequest && (
            <div className="space-y-5">
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-bold text-primary rounded-lg bg-primary/10 px-2.5 py-1 border border-primary/25">
                    {selectedProjectRequest.reference_number}
                  </span>
                  <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold bg-primary/15 text-primary border border-primary/25">
                    {selectedProjectRequest.project_category}
                  </span>
                  <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs text-muted-foreground border border-border/50">
                    {selectedProjectRequest.urgency}
                  </span>
                </div>
                <DialogTitle className="text-xl font-bold text-foreground">
                  {selectedProjectRequest.project_title}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  {t("submissionDate")}: {formatDate(selectedProjectRequest.created_at)} ({timeAgo(selectedProjectRequest.created_at)})
                </DialogDescription>
              </DialogHeader>

              {/* Status Update Banner */}
              <div className="flex items-center justify-between rounded-2xl bg-surface/60 p-4 border border-border/40">
                <span className="text-xs font-semibold text-foreground">
                  {lang === "ar" ? "حالة طلب المشروع في Supabase:" : "Supabase Project Status:"}
                </span>
                <select
                  value={selectedProjectRequest.status}
                  onChange={(e) => setEngineeringStatus(selectedProjectRequest.id, e.target.value)}
                  className="rounded-xl border border-primary/40 bg-surface px-3 py-1.5 text-xs font-bold text-primary outline-none cursor-pointer"
                >
                  {requestStatuses.map((st) => (
                    <option key={st.value} value={st.value} className="bg-surface text-foreground font-medium">
                      {isAr ? st.labelAr : st.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              {/* Student & Academic Info */}
              <div className="grid gap-3 sm:grid-cols-2 rounded-2xl bg-surface/40 p-4 border border-border/40 text-xs">
                <div>
                  <span className="text-muted-foreground block">{lang === "ar" ? "اسم الطالب / العميل" : "Student / Client Name"}</span>
                  <span className="font-semibold text-foreground text-sm flex items-center gap-1.5 mt-0.5">
                    <User className="size-3.5 text-primary" />
                    {selectedProjectRequest.full_name} ({selectedProjectRequest.user_type})
                  </span>
                </div>

                <div>
                  <span className="text-muted-foreground block">{lang === "ar" ? "الجامعة والكلية / القسم" : "University & Department"}</span>
                  <span className="font-semibold text-foreground text-sm flex items-center gap-1.5 mt-0.5">
                    <Building className="size-3.5 text-primary" />
                    {[selectedProjectRequest.university, selectedProjectRequest.department].filter(Boolean).join(" — ") || "—"}
                  </span>
                </div>

                <div>
                  <span className="text-muted-foreground block">{t("email")}</span>
                  <a href={`mailto:${selectedProjectRequest.email}`} className="text-primary hover:underline font-mono">
                    {selectedProjectRequest.email}
                  </a>
                </div>

                <div>
                  <span className="text-muted-foreground block">{t("phone")} / واتساب</span>
                  <span className="font-mono text-foreground font-medium">
                    {selectedProjectRequest.phone} {selectedProjectRequest.whatsapp && `(WA: ${selectedProjectRequest.whatsapp})`}
                  </span>
                </div>
              </div>

              {/* Technical Specifications */}
              <div className="rounded-2xl bg-surface/40 p-4 border border-border/40 space-y-2 text-xs">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-muted-foreground">
                  <span><strong>{isAr ? "المرحلة الحالية:" : "Stage:"}</strong> {selectedProjectRequest.current_stage}</span>
                  {(selectedProjectRequest.budget_min || selectedProjectRequest.budget_max) && (
                    <span className="text-gold font-mono font-semibold">
                      <strong>{isAr ? "الميزانية:" : "Budget:"}</strong> {selectedProjectRequest.budget_min?.toLocaleString()} – {selectedProjectRequest.budget_max?.toLocaleString()} {selectedProjectRequest.budget_currency || "EGP"}
                    </span>
                  )}
                  {selectedProjectRequest.deadline && (
                    <span className="text-primary font-semibold">
                      <strong>{isAr ? "الموعد النهائي:" : "Deadline:"}</strong> {selectedProjectRequest.deadline}
                    </span>
                  )}
                </div>

                <div className="pt-2 border-t border-border/30">
                  <span className="text-muted-foreground block mb-1 font-semibold">{lang === "ar" ? "وصف المشروع والمواصفات الفنية:" : "Project Description:"}</span>
                  <div className="rounded-xl bg-surface/70 p-3.5 text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed">
                    {selectedProjectRequest.project_description}
                  </div>
                </div>

                {selectedProjectRequest.technical_challenges && (
                  <div className="pt-1">
                    <span className="text-muted-foreground block mb-1 font-semibold">{lang === "ar" ? "التحديات الهندسية المطلوبة:" : "Technical Challenges:"}</span>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {selectedProjectRequest.technical_challenges}
                    </p>
                  </div>
                )}
              </div>

              {/* Attachments if any */}
              {selectedProjectRequest.files && selectedProjectRequest.files.length > 0 && (
                <div className="rounded-2xl bg-surface/40 p-4 border border-border/40 space-y-2 text-xs">
                  <span className="font-semibold text-foreground flex items-center gap-1.5">
                    <FileCheck className="size-4 text-primary" />
                    {lang === "ar" ? "المستندات والمخططات المرفقة:" : "Attached Project Files:"}
                  </span>
                  <div className="grid gap-2 sm:grid-cols-2 pt-1">
                    {selectedProjectRequest.files.map((file) => (
                      <a
                        key={file.id}
                        href={file.file_path}
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-surface/70 p-2.5 hover:border-primary transition-colors"
                      >
                        <FileText className="size-5 text-primary shrink-0" />
                        <span className="truncate font-medium text-foreground">{file.file_name}</span>
                        <Download className="size-3.5 text-muted-foreground ms-auto shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <DialogFooter className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border/40">
                <div className="flex flex-wrap items-center gap-2">
                  <Button asChild variant="hero" size="sm" className="rounded-xl shadow-glow gap-1.5 font-bold text-xs">
                    <Link to="/admin/engineering-requests">
                      <Sparkles className="size-3.5" />
                      <span>{lang === "ar" ? "فتح غرفة العمليات والمقايسة" : "Open Engineering Suite"}</span>
                      <ExternalLink className="size-3" />
                    </Link>
                  </Button>

                  <a
                    href={`mailto:${selectedProjectRequest.email}?subject=${encodeURIComponent(`YSMED — Project ${selectedProjectRequest.reference_number}`)}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary hover:text-primary transition-colors"
                  >
                    <Mail className="size-3.5 text-primary" />
                    {t("emailClient")}
                  </a>

                  {(selectedProjectRequest.whatsapp || selectedProjectRequest.phone) && (
                    <a
                      href={`https://wa.me/${(selectedProjectRequest.whatsapp || selectedProjectRequest.phone).replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                    >
                      <Phone className="size-3.5" />
                      {t("whatsapp")}
                    </a>
                  )}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedProjectRequest(null)}
                  className="rounded-xl text-xs"
                >
                  {t("close")}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ═══════════════════════════════════════════════════════════════════
          MODAL: CUSTOMER PROFILE & INQUIRIES HISTORY MODAL
      ═══════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={!!selectedCustomer}
        onOpenChange={(open) => !open && setSelectedCustomer(null)}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto glass glow-border rounded-3xl border-border/80 p-6">
          {selectedCustomer && (
            <div className="space-y-5">
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/20 text-primary font-bold text-lg">
                    {(selectedCustomer.full_name?.charAt(0) || selectedCustomer.email?.charAt(0) || "U").toUpperCase()}
                  </div>
                  <div>
                    <DialogTitle className="text-xl font-bold text-foreground">
                      {selectedCustomer.full_name || t("userProfile")}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground">
                      {t("registered")}: {formatDate(selectedCustomer.created_at)}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="grid gap-3 sm:grid-cols-2 rounded-2xl bg-surface/50 p-4 border border-border/50 text-xs">
                <div>
                  <span className="text-muted-foreground block">{t("email")}</span>
                  {selectedCustomer.email ? (
                    <a
                      href={`mailto:${selectedCustomer.email}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      {selectedCustomer.email}
                    </a>
                  ) : (
                    "—"
                  )}
                </div>

                <div>
                  <span className="text-muted-foreground block">{t("phone")}</span>
                  {selectedCustomer.phone ? (
                    <a
                      href={`tel:${selectedCustomer.phone}`}
                      className="font-semibold text-foreground hover:underline font-mono"
                    >
                      {selectedCustomer.phone}
                    </a>
                  ) : (
                    "—"
                  )}
                </div>

                <div>
                  <span className="text-muted-foreground block">{t("company")}</span>
                  <span className="font-semibold text-foreground">
                    {selectedCustomer.company || "—"}
                  </span>
                </div>

                <div>
                  <span className="text-muted-foreground block">{t("role")}</span>
                  <span className="font-semibold text-gold">
                    {rolesMap[selectedCustomer.id] === "admin"
                      ? t("administrator")
                      : t("client")}
                  </span>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                  <MessageSquare className="size-4 text-primary" />
                  {t("customerHistory")}
                </h4>

                {(() => {
                  const custInquiries = rows.filter(
                    (r) =>
                      r.user_id === selectedCustomer.id ||
                      (selectedCustomer.email &&
                        r.email.toLowerCase() === selectedCustomer.email.toLowerCase())
                  );

                  if (custInquiries.length === 0) {
                    return (
                      <p className="text-xs text-muted-foreground py-4 text-center rounded-2xl bg-surface/30">
                        {t("noInquiriesCustomer")}
                      </p>
                    );
                  }

                  return (
                    <div className="space-y-3 max-h-72 overflow-y-auto pe-1">
                      {custInquiries.map((inq) => (
                        <div
                          key={inq.id}
                          className="rounded-2xl border border-border/50 bg-surface/60 p-3.5 space-y-2"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span
                              className={`rounded-full px-2 py-0.5 font-semibold text-[11px] ${
                                inq.kind === "request"
                                  ? "bg-primary/20 text-primary"
                                  : "bg-blue-500/20 text-blue-400"
                              }`}
                            >
                              {inq.kind === "request" ? t("request") : t("contact")}
                            </span>

                            <span className="text-muted-foreground text-[11px]">
                              {formatDate(inq.created_at)}
                            </span>
                          </div>

                          <p className="text-xs text-foreground/90 whitespace-pre-wrap line-clamp-3">
                            {inq.message}
                          </p>

                          <div className="flex items-center justify-between pt-1 border-t border-border/30 text-[11px]">
                            <span className="text-muted-foreground">
                              {t("status")}:{" "}
                              <strong className="text-primary">
                                {t(`st_${inq.status}` as "st_new")}
                              </strong>
                            </span>

                            <button
                              onClick={() => {
                                setSelectedCustomer(null);
                                setSelectedInquiry(inq);
                              }}
                              className="text-primary hover:underline font-semibold"
                            >
                              {t("viewDetails")} →
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              <DialogFooter className="pt-3 border-t border-border/40">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedCustomer(null)}
                  className="rounded-xl text-xs"
                >
                  {t("close")}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ═══════════════════════════════════════════════════════════════════
          MODAL: PHOTO LIGHTBOX PREVIEW MODAL
      ═══════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={!!previewPhoto}
        onOpenChange={(open) => !open && setPreviewPhoto(null)}
      >
        <DialogContent className="max-w-3xl glass glow-border rounded-3xl border-border/80 p-4">
          {previewPhoto && (
            <div className="flex flex-col items-center gap-4">
              <img
                src={previewPhoto}
                alt="Attachment full preview"
                className="max-h-[75vh] w-auto rounded-2xl object-contain border border-border"
              />
              <div className="flex items-center gap-2">
                <a
                  href={previewPhoto}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-glow"
                >
                  <Download className="size-4" />
                  {lang === "ar" ? "تحميل الصورة الأصلية" : "Download Original Image"}
                </a>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewPhoto(null)}
                  className="rounded-xl text-xs"
                >
                  {t("close")}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
