import type { L } from "@/lib/i18n";
import prodAirCompressor from "@/assets/prod-air-compressor.jpg";
import prodPowerInverter from "@/assets/prod-power-inverter.jpg";
import prodMotorPump from "@/assets/prod-motor-pump.jpg";
import industryImg from "@/assets/industry.jpg";
import buildingsImg from "@/assets/buildings.jpg";
import stabilizersImg from "@/assets/stabilizers.jpg";
import energyImg from "@/assets/energy.jpg";
import windImg from "@/assets/wind.jpg";
import upsImg from "@/assets/ups.jpg";

export type HeroAdAnimationStyle =
  | "ken-burns"
  | "zoom-pan"
  | "crossfade"
  | "slide-left"
  | "blur-reveal";

export type HeroAdAccent = "cyan" | "gold" | "emerald";

export interface HeroAdSlide {
  id: string;
  badge: L;
  title: L;
  subtitle: L;
  highlight: L;
  ctaLabel: L;
  ctaUrl: string;
  images: string[];
  animationStyle: HeroAdAnimationStyle;
  durationSeconds: number;
  accentColor: HeroAdAccent;
  isHidden?: boolean | undefined;
  orderIndex?: number | undefined;
}

export const HERO_AD_ANIMATION_OPTIONS: {
  id: HeroAdAnimationStyle;
  label: L;
  desc: L;
}[] = [
  {
    id: "ken-burns",
    label: { en: "Ken Burns", ar: "كين بيرنز سينمائي" },
    desc: { en: "Smooth zoom & drift", ar: "تقريب وحركة ناعمة" },
  },
  {
    id: "zoom-pan",
    label: { en: "Zoom Pan", ar: "زوم مع انزلاق" },
    desc: { en: "Cinematic pull-back", ar: "تراجع سينمائي مع بان" },
  },
  {
    id: "crossfade",
    label: { en: "Crossfade", ar: "تلاشي متدرج" },
    desc: { en: "Soft studio dissolve", ar: "انتقال ناعم بين الصور" },
  },
  {
    id: "slide-left",
    label: { en: "Slide Flow", ar: "انزلاق جانبي" },
    desc: { en: "Dynamic horizontal glide", ar: "حركة أفقية ديناميكية" },
  },
  {
    id: "blur-reveal",
    label: { en: "Blur Reveal", ar: "ظهور بتركيز" },
    desc: { en: "Lens focus-in effect", ar: "تأثير تركيز العدسة" },
  },
];

export const HERO_AD_ACCENT_OPTIONS: {
  id: HeroAdAccent;
  label: L;
}[] = [
  { id: "cyan", label: { en: "Cyan Tech", ar: "سماوي تقني" } },
  { id: "gold", label: { en: "Magdy Gold", ar: "ذهبي مميز" } },
  { id: "emerald", label: { en: "Energy Green", ar: "أخضر طاقة" } },
];

export const HERO_AD_CTA_PRESETS: { label: L; url: string }[] = [
  { label: { en: "Industrial Products", ar: "المنتجات الصناعية" }, url: "/products" },
  { label: { en: "Smart Homes", ar: "المنازل الذكية" }, url: "/smart-homes" },
  { label: { en: "Innovative Solutions", ar: "الحلول المبتكرة" }, url: "/solutions" },
  { label: { en: "Graduation Projects", ar: "مشاريع التخرج" }, url: "/engineering-services" },
  { label: { en: "Request a Project", ar: "اطلب مشروعاً" }, url: "/request" },
  { label: { en: "Contact Us", ar: "تواصل معنا" }, url: "/contact" },
];

export const HERO_AD_FALLBACK_IMAGES = [
  prodAirCompressor,
  buildingsImg,
  energyImg,
  prodMotorPump,
];

export const initialHeroAds: HeroAdSlide[] = [
  {
    id: "hero-ad-industrial",
    badge: { en: "Industrial Offers", ar: "عروض صناعية" },
    title: {
      en: "Heavy-Duty Machines, CNC & Automation",
      ar: "ماكينات صناعية وأنظمة CNC والأتمتة",
    },
    subtitle: {
      en: "Air compressors, power inverters, stabilizers, and factory-grade machinery ready to ship.",
      ar: "ضواغط هواء، إنفرترات قدرة، منظمات جهد، ومعدات مصانع جاهزة للتوريد والتركيب.",
    },
    highlight: { en: "Up to -20%", ar: "خصم حتى 20%" },
    ctaLabel: { en: "Explore Products", ar: "تصفح المنتجات" },
    ctaUrl: "/products",
    images: [prodAirCompressor, prodPowerInverter, industryImg],
    animationStyle: "ken-burns",
    durationSeconds: 5,
    accentColor: "gold",
    isHidden: false,
    orderIndex: 0,
  },
  {
    id: "hero-ad-smart-homes",
    badge: { en: "Smart Homes", ar: "المنازل الذكية" },
    title: {
      en: "Transform Your Home Into Smart Living",
      ar: "حوّل منزلك أو شركتك إلى مساحة ذكية",
    },
    subtitle: {
      en: "Wi-Fi & Zigbee touch switches, smart security, climate control, and voice scenes.",
      ar: "مفاتيح لمس ذكية، أنظمة أمان، تحكم ذكي بالتكييف، ومشاهد أتمتة صوتية متكاملة.",
    },
    highlight: { en: "Turnkey Setup", ar: "توريد وتركيب" },
    ctaLabel: { en: "View Smart Store", ar: "متجر المنازل الذكية" },
    ctaUrl: "/smart-homes",
    images: [buildingsImg, stabilizersImg],
    animationStyle: "zoom-pan",
    durationSeconds: 5,
    accentColor: "cyan",
    isHidden: false,
    orderIndex: 1,
  },
  {
    id: "hero-ad-clean-energy",
    badge: { en: "Clean Energy", ar: "الطاقة النظيفة" },
    title: {
      en: "Solar, Wind & Backup Power Systems",
      ar: "أنظمة الطاقة الشمسية والرياح والطوارئ",
    },
    subtitle: {
      en: "High-efficiency hybrid inverters, industrial UPS banks, and off-grid energy stations.",
      ar: "إنفرترات هجينة عالية الكفاءة، أنظمة UPS صناعية، ومحطات طاقة مستقلة.",
    },
    highlight: { en: "ISO Certified", ar: "معتمد ISO" },
    ctaLabel: { en: "Request a Quote", ar: "اطلب مقايسة" },
    ctaUrl: "/request",
    images: [energyImg, windImg, upsImg],
    animationStyle: "crossfade",
    durationSeconds: 6,
    accentColor: "emerald",
    isHidden: false,
    orderIndex: 2,
  },
  {
    id: "hero-ad-pumps-power",
    badge: { en: "Engineering Studio", ar: "الاستوديو الهندسي" },
    title: {
      en: "Motors, Pumps & Graduation Prototypes",
      ar: "مواتير ومضخات وتنفيذ مشاريع التخرج",
    },
    subtitle: {
      en: "Industrial drive solutions alongside custom PCB design and academic project mentoring.",
      ar: "حلول تشغيل ومضخات صناعية بجانب تصميم PCB وتنفيذ نماذج مشاريع التخرج.",
    },
    highlight: { en: "Live Support", ar: "دعم هندسي" },
    ctaLabel: { en: "Discover More", ar: "اكتشف المزيد" },
    ctaUrl: "/engineering-services",
    images: [prodMotorPump, prodPowerInverter],
    animationStyle: "blur-reveal",
    durationSeconds: 5,
    accentColor: "cyan",
    isHidden: false,
    orderIndex: 3,
  },
];
