import type { L } from "@/lib/i18n";
import industryImg from "@/assets/industry.jpg";
import stabilizersImg from "@/assets/stabilizers.jpg";
import upsImg from "@/assets/ups.jpg";
import energyImg from "@/assets/energy.jpg";
import windImg from "@/assets/wind.jpg";
import agriImg from "@/assets/agri.jpg";
import aquacultureImg from "@/assets/aquaculture.jpg";
import poultryImg from "@/assets/poultry.jpg";
import healthcareImg from "@/assets/healthcare.jpg";
import heroImg from "@/assets/hero.jpg";
import buildingsImg from "@/assets/buildings.jpg";
import prodAirCompressorImg from "@/assets/prod-air-compressor.jpg";
import prodMotorPumpImg from "@/assets/prod-motor-pump.jpg";
import prodPowerInverterImg from "@/assets/prod-power-inverter.jpg";

export type VoltagePhase = "220V 1-Phase" | "380V 3-Phase" | "24V DC" | "Hybrid";
export type IndustrialGrade = "Standard" | "Heavy Duty" | "Industrial Pro";

export interface IndustrialVariant {
  id: string;
  sku: string;
  capacity: string;
  voltage: VoltagePhase;
  grade: IndustrialGrade;
  priceEGP: number;
  originalPriceEGP?: number | undefined;
  inStock: boolean;
}

export interface IndustrialProduct {
  id: string;
  slug: string;
  sku: string;
  title: L;
  category: string;
  categoryName: L;
  description: L;
  features: L[];
  specs: {
    powerRating: string;
    voltage: VoltagePhase;
    protectionRating: string;
    certification: string;
    warranty: L;
    origin: L;
    dimensions?: string | undefined;
    weight?: string | undefined;
  };
  basePriceEGP: number;
  originalPriceEGP?: number | undefined;
  images: string[];
  voltage: VoltagePhase;
  grade: IndustrialGrade;
  inStock: boolean;
  stockQuantity?: number | undefined;
  isPopular?: boolean | undefined;
  isDeal?: boolean | undefined;
  orderIndex?: number | undefined;
  rating: number;
  reviewsCount: number;
  availableCapacities?: string[] | undefined;
  availableGrades?: IndustrialGrade[] | undefined;
  variants?: IndustrialVariant[] | undefined;
}

export interface IndustrialBundle {
  id: string;
  slug: string;
  name: L;
  facilityType: L;
  segment: "workshop" | "factory" | "energy";
  zonesCount: number;
  tagline: L;
  description: L;
  includedItems: {
    name: L;
    quantity: number;
  }[];
  voltageStandard: VoltagePhase;
  mainFeatures: L[];
  equipmentPriceEGP: number;
  commissioningPriceEGP: number;
  discountPercentage?: number | undefined;
  isRecommended?: boolean | undefined;
  isHidden?: boolean | undefined;
  orderIndex?: number | undefined;
  idealFor: L;
  image: string;
}

export interface IndustrialTierItem {
  id: "standard" | "heavy" | "turnkey";
  name: L;
  badge: L;
  tagline: L;
  dutyCycle: L;
  leadTime: L;
  warranty: L;
  supportLevel: L;
  pros: L[];
  cons: L[];
  idealFor: L;
}

export interface IndustrialServiceSector {
  id: string;
  icon: string;
  title: L;
  description: L;
  highlights: L[];
}

export interface IndustrialFaq {
  q: L;
  a: L;
}

const i18 = (en: string, ar: string): L => ({ en, ar });

// ═════════════════════════════════════════════════════════════════════════════
// 1. INDUSTRIAL PRODUCT CATEGORIES
// ═════════════════════════════════════════════════════════════════════════════
export const industrialCategories = [
  { id: "all", name: i18("All Products", "جميع المنتجات"), icon: "Boxes", count: 12 },
  { id: "power", name: i18("UPS & Backup Power", "أنظمة UPS والطاقة"), icon: "BatteryCharging", count: 2 },
  { id: "stabilizers", name: i18("Voltage Stabilizers", "منظمات الجهد"), icon: "Gauge", count: 2 },
  { id: "automation", name: i18("PLC & Control Panels", "لوحات التحكم والأتمتة"), icon: "Cpu", count: 2 },
  { id: "cnc", name: i18("CNC & Automation", "ماكينات CNC والأتمتة"), icon: "Crosshair", count: 0 },
  { id: "motors", name: i18("Motors & Industrial Pumps", "المحركات والمضخات"), icon: "Cog", count: 2 },
  { id: "compressors", name: i18("Air Compressors", "ضواغط الهواء"), icon: "Wind", count: 1 },
  { id: "welding", name: i18("Welding & Fabrication", "ماكينات اللحام والتشكيل"), icon: "Flame", count: 1 },
  { id: "solar", name: i18("Solar & Hybrid Systems", "الطاقة الشمسية الصناعية"), icon: "Sun", count: 1 },
  { id: "packaging", name: i18("Packaging & Conveyors", "التعبئة وخطوط المناولة"), icon: "PackageCheck", count: 1 },
];

// ═════════════════════════════════════════════════════════════════════════════
// 2. INDUSTRIAL PRODUCTS & MACHINERY CATALOG
// ═════════════════════════════════════════════════════════════════════════════
export const industrialProducts: IndustrialProduct[] = [
  {
    id: "ind-servo-stabilizer-3ph",
    slug: "servo-voltage-stabilizer-3ph",
    sku: "YSM-STAB-3P-30",
    title: i18("3-Phase Industrial Servo Voltage Stabilizer", "منظم جهد صناعي ثلاثي الطور (سيرفو)"),
    category: "stabilizers",
    categoryName: i18("Voltage Stabilizers", "منظمات الجهد"),
    description: i18(
      "Heavy-duty oil- or air-cooled automatic servo voltage regulator protecting CNC machines, production lines, chillers, and medical equipment from grid fluctuations, sags, and spikes.",
      "منظم جهد أوتوماتيكي عالي التحمل لحماية ماكينات CNC وخطوط الإنتاج والمبردات والأجهزة الطبية من تذبذب وانخفاض وارتفاع الجهد الكهربائي المفاجئ."
    ),
    features: [
      i18("Fast servo-motor regulation with ±1% output accuracy", "استجابة سريعة بدقة خرج تصل إلى ±1%"),
      i18("Wide input window: 280V–450V AC (3-Phase)", "نطاق جهد دخل واسع: 280 إلى 450 فولت ثلاثي الطور"),
      i18("Over/under-voltage, phase failure & overload cutoff", "حماية متكاملة ضد زيادة الحمل وانعكاس أو سقوط الفاز"),
      i18("Pure copper winding transformer with digital LCD readout", "ملفات نحاس نقي مع شاشة رقمية لمراقبة الفولت والأمبير"),
      i18("Integrated manual bypass switch for uninterrupted maintenance", "مفتاح بايباس مدمج للصيانة دون إيقاف المصنع"),
    ],
    specs: {
      powerRating: "15 – 100 kVA",
      voltage: "380V 3-Phase",
      protectionRating: "IP31 / IP54 Optional",
      certification: "CE • ISO 9001",
      warranty: i18("2 Years Comprehensive Warranty", "ضمان شامل لمدة عامين"),
      origin: i18("YSMED Engineered Assembly", "تجميع وهندسة YSMED المعتمدة"),
      dimensions: "680 × 520 × 1250 mm",
      weight: "145 – 420 kg",
    },
    basePriceEGP: 28500,
    originalPriceEGP: 33500,
    images: [stabilizersImg, industryImg],
    voltage: "380V 3-Phase",
    grade: "Heavy Duty",
    inStock: true,
    stockQuantity: 14,
    isPopular: true,
    isDeal: true,
    rating: 4.95,
    reviewsCount: 41,
    availableCapacities: ["15 kVA", "30 kVA", "50 kVA", "100 kVA"],
    availableGrades: ["Standard", "Heavy Duty", "Industrial Pro"],
    variants: [
      { id: "st-15", sku: "YSM-STAB-3P-15", capacity: "15 kVA", voltage: "380V 3-Phase", grade: "Standard", priceEGP: 28500, originalPriceEGP: 33500, inStock: true },
      { id: "st-30", sku: "YSM-STAB-3P-30", capacity: "30 kVA", voltage: "380V 3-Phase", grade: "Heavy Duty", priceEGP: 46500, originalPriceEGP: 53000, inStock: true },
      { id: "st-50", sku: "YSM-STAB-3P-50", capacity: "50 kVA", voltage: "380V 3-Phase", grade: "Heavy Duty", priceEGP: 74000, originalPriceEGP: 84000, inStock: true },
      { id: "st-100", sku: "YSM-STAB-3P-100", capacity: "100 kVA", voltage: "380V 3-Phase", grade: "Industrial Pro", priceEGP: 138000, originalPriceEGP: 155000, inStock: true },
    ],
  },
  {
    id: "ind-online-ups-tower",
    slug: "industrial-online-ups-3ph",
    sku: "YSM-UPS-ONL-10",
    title: i18("Industrial Double-Conversion Online UPS", "نظام UPS صناعي أونلاين مزدوج التحويل"),
    category: "power",
    categoryName: i18("UPS & Backup Power", "أنظمة UPS والطاقة"),
    description: i18(
      "Zero-transfer-time true online UPS built for factories, hospital labs, server rooms, and continuous control panels. Delivers pure sine wave power with scalable external battery banks.",
      "وحدة طاقة غير منقطعة أونلاين بزمن تحويل صفر لحماية غرف السيرفرات والمعامل الطبية ولوحات التحكم الصناعية، مع خرج موجة جيبية نقية وإمكانية توسعة البطاريات."
    ),
    features: [
      i18("0 ms transfer time with pure sine wave output (THD < 2%)", "زمن تحويل صفر مللي ثانية وموجة جيبية نقية تماماً"),
      i18("Unity power factor (1.0 PF) for maximum usable wattage", "معامل قدرة 1.0 لاستفادة كاملة من القدرة الفعلية"),
      i18("Smart SNMP / Modbus monitoring & SMS fault alerts", "مراقبة ذكية عبر الشبكة و Modbus مع تنبيهات الأعطال"),
      i18("Parallel redundant operation up to 4 units", "قابل للربط على التوازي حتى 4 وحدات لزيادة الاعتمادية"),
    ],
    specs: {
      powerRating: "6 – 40 kVA",
      voltage: "380V 3-Phase",
      protectionRating: "IP20 / Filtered Intake",
      certification: "IEC 62040 • CE",
      warranty: i18("2 Years Hardware / 1 Year Battery", "ضمان سنتان للجهاز وسنة للبطاريات"),
      origin: i18("EU-Certified Core Modules", "مكونات معتمدة أوروبياً"),
      dimensions: "450 × 720 × 1100 mm",
      weight: "68 – 160 kg",
    },
    basePriceEGP: 36900,
    originalPriceEGP: 42500,
    images: [upsImg, healthcareImg],
    voltage: "380V 3-Phase",
    grade: "Industrial Pro",
    inStock: true,
    stockQuantity: 9,
    isPopular: true,
    isDeal: true,
    rating: 4.9,
    reviewsCount: 33,
    availableCapacities: ["6 kVA", "10 kVA", "20 kVA", "40 kVA"],
    availableGrades: ["Heavy Duty", "Industrial Pro"],
    variants: [
      { id: "ups-6", sku: "YSM-UPS-ONL-6", capacity: "6 kVA", voltage: "220V 1-Phase", grade: "Heavy Duty", priceEGP: 36900, originalPriceEGP: 42500, inStock: true },
      { id: "ups-10", sku: "YSM-UPS-ONL-10", capacity: "10 kVA", voltage: "380V 3-Phase", grade: "Heavy Duty", priceEGP: 59000, originalPriceEGP: 67000, inStock: true },
      { id: "ups-20", sku: "YSM-UPS-ONL-20", capacity: "20 kVA", voltage: "380V 3-Phase", grade: "Industrial Pro", priceEGP: 108000, originalPriceEGP: 122000, inStock: true },
      { id: "ups-40", sku: "YSM-UPS-ONL-40", capacity: "40 kVA", voltage: "380V 3-Phase", grade: "Industrial Pro", priceEGP: 194000, originalPriceEGP: 218000, inStock: true },
    ],
  },
  {
    id: "ind-plc-control-panel",
    slug: "custom-plc-scada-control-panel",
    sku: "YSM-PLC-PNL-V2",
    title: i18("Custom Industrial PLC & HMI Automation Panel", "لوحة تحكم وأتمتة صناعية مبرمجة (PLC + HMI)"),
    category: "automation",
    categoryName: i18("PLC & Control Panels", "لوحات التحكم والأتمتة"),
    description: i18(
      "Turnkey IP65 stainless/powder-coated control cabinet featuring Siemens/Delta PLC, 7\"–10\" color HMI touchscreen, VFD speed drives, safety relays, and remote SCADA telemetry.",
      "لوحة تحكم صناعية متكاملة بدرجة حماية IP65 تضم وحدة PLC وشاشة لمس HMI ومغيرات سرعة VFD ومرحلات حماية مع جاهزية الربط بأنظمة SCADA والمراقبة عن بُعد."
    ),
    features: [
      i18("Pre-wired DIN-rail assembly with laser-labeled ferrules", "تجميع احترافي مع ترقيم كامل للأسلاك ومخططات EPLAN"),
      i18("Supports Modbus RTU/TCP, Profinet, and Industrial IoT cloud", "تدعم بروتوكولات Modbus و Profinet والربط السحابي"),
      i18("Integrated emergency stop & lockable isolator switch", "مفتاح طوارئ وفصل أمان رئيسي قابل للقفل"),
      i18("FAT tested by YSMED automation engineers prior to shipping", "مختبرة بالكامل قبل التسليم مع برنامج التشغيل"),
    ],
    specs: {
      powerRating: "5.5 – 75 kW",
      voltage: "380V 3-Phase",
      protectionRating: "IP65 Dust/Water Tight",
      certification: "IEC 61439 • CE",
      warranty: i18("2 Years Panel & Firmware", "ضمان سنتان للوحة والبرمجة"),
      origin: i18("Custom Built by YSMED", "تصميم وتجميع YSMED"),
      dimensions: "800 × 1200 × 300 mm",
      weight: "55 kg",
    },
    basePriceEGP: 42000,
    originalPriceEGP: 49500,
    images: [industryImg, heroImg],
    voltage: "380V 3-Phase",
    grade: "Industrial Pro",
    inStock: true,
    stockQuantity: 6,
    isPopular: true,
    rating: 5.0,
    reviewsCount: 27,
    availableCapacities: ["7.5 kW", "15 kW", "30 kW", "55 kW"],
    availableGrades: ["Heavy Duty", "Industrial Pro"],
    variants: [
      { id: "plc-7", sku: "YSM-PLC-7K", capacity: "7.5 kW", voltage: "380V 3-Phase", grade: "Heavy Duty", priceEGP: 42000, originalPriceEGP: 49500, inStock: true },
      { id: "plc-15", sku: "YSM-PLC-15K", capacity: "15 kW", voltage: "380V 3-Phase", grade: "Heavy Duty", priceEGP: 64500, originalPriceEGP: 74000, inStock: true },
      { id: "plc-30", sku: "YSM-PLC-30K", capacity: "30 kW", voltage: "380V 3-Phase", grade: "Industrial Pro", priceEGP: 96000, originalPriceEGP: 112000, inStock: true },
      { id: "plc-55", sku: "YSM-PLC-55K", capacity: "55 kW", voltage: "380V 3-Phase", grade: "Industrial Pro", priceEGP: 149000, originalPriceEGP: 170000, inStock: true },
    ],
  },
  {
    id: "ind-vfd-drive",
    slug: "variable-frequency-drive-vfd",
    sku: "YSM-VFD-3P-11",
    title: i18("Heavy-Duty Variable Frequency Drive (VFD Inverter)", "مغير سرعة صناعي (إنفرتر VFD) للمحركات"),
    category: "automation",
    categoryName: i18("PLC & Control Panels", "لوحات التحكم والأتمتة"),
    description: i18(
      "Vector-control AC motor inverter delivering soft start/stop, precise torque regulation, and up to 35% energy savings on pumps, fans, mixers, and conveyor belts.",
      "إنفرتر تحكم متجهي في سرعة المحركات يوفر بدء وتشغيل ناعم وحماية للمحركات مع توفير يصل إلى 35% من استهلاك الكهرباء في المضخات والمراوح والسيور."
    ),
    features: [
      i18("Built-in PID controller for constant pressure/flow systems", "متحكم PID مدمج لأنظمة الضغط والتدفق الثابت"),
      i18("150% starting torque for 60 seconds (heavy-duty rating)", "عزم بدء 150% لمدة 60 ثانية للأحمال الثقيلة"),
      i18("Detachable keypad with RS-485 Modbus communication", "لوحة تحكم قابلة للفك ومنفذ اتصال RS-485"),
      i18("Conformal coated PCB resists dust, humidity & oil mist", "بوردة مطلية بطبقة عازلة ضد الرطوبة والغبار"),
    ],
    specs: {
      powerRating: "2.2 – 37 kW",
      voltage: "380V 3-Phase",
      protectionRating: "IP20 (Cabinet Mount)",
      certification: "CE • RoHS",
      warranty: i18("18 Months Replacement", "ضمان 18 شهراً"),
      origin: i18("Imported Industrial OEM", "تصنيع صناعي مستورد معتمد"),
      dimensions: "210 × 320 × 185 mm",
    },
    basePriceEGP: 9800,
    originalPriceEGP: 11800,
    images: [prodPowerInverterImg, stabilizersImg],
    voltage: "380V 3-Phase",
    grade: "Heavy Duty",
    inStock: true,
    stockQuantity: 22,
    isDeal: true,
    rating: 4.85,
    reviewsCount: 54,
    availableCapacities: ["2.2 kW", "5.5 kW", "11 kW", "22 kW"],
    availableGrades: ["Standard", "Heavy Duty"],
    variants: [
      { id: "vfd-2", sku: "YSM-VFD-2K", capacity: "2.2 kW", voltage: "220V 1-Phase", grade: "Standard", priceEGP: 9800, originalPriceEGP: 11800, inStock: true },
      { id: "vfd-5", sku: "YSM-VFD-5K", capacity: "5.5 kW", voltage: "380V 3-Phase", grade: "Heavy Duty", priceEGP: 14900, originalPriceEGP: 17500, inStock: true },
      { id: "vfd-11", sku: "YSM-VFD-11K", capacity: "11 kW", voltage: "380V 3-Phase", grade: "Heavy Duty", priceEGP: 23500, originalPriceEGP: 27500, inStock: true },
      { id: "vfd-22", sku: "YSM-VFD-22K", capacity: "22 kW", voltage: "380V 3-Phase", grade: "Heavy Duty", priceEGP: 38900, originalPriceEGP: 44500, inStock: true },
    ],
  },
  {
    id: "ind-screw-compressor",
    slug: "rotary-screw-air-compressor",
    sku: "YSM-CMP-SCR-15",
    title: i18("Rotary Screw Air Compressor (Integrated Tank & Dryer)", "ضاغط هواء حلزوني صناعي (خزان ومجفف مدمج)"),
    category: "compressors",
    categoryName: i18("Air Compressors", "ضواغط الهواء"),
    description: i18(
      "Continuous 24/7 duty rotary screw compressor engineered for silent, energy-efficient compressed air supply across workshops, packaging plants, laser cutters, and CNC stations.",
      "ضاغط هواء حلزوني للعمل المتواصل 24/7 بتشغيل هادئ وكفاءة عالية في استهلاك الطاقة للورش ومصانع التعبئة وماكينات الليزر وخطوط الإنتاج."
    ),
    features: [
      i18("Ultra-low noise acoustic cabinet (62–66 dB)", "كابينة عازلة للصوت بمستوى ضوضاء منخفض (62–66 ديسيبل)"),
      i18("Direct-drive air end with automatic load/unload control", "نظام تشغيل مباشر مع تحكم آلي في التحميل والتفريغ"),
      i18("Optional refrigerated air dryer & 500L receiver tank", "خيار مجفف هواء مبرّد وخزان 500 لتر مدمج"),
      i18("Microprocessor display tracks pressure, oil temp & service hrs", "شاشة ذكية لمراقبة الضغط وحرارة الزيت ومواعيد الصيانة"),
    ],
    specs: {
      powerRating: "7.5 – 22 kW (10–30 HP)",
      voltage: "380V 3-Phase",
      protectionRating: "IP54 Enclosed Motor",
      certification: "CE • ISO 1217",
      warranty: i18("2 Years Air-End Warranty", "ضمان سنتان لوحدة الضغط"),
      origin: i18("European Air-End Assembly", "تجميع صناعي بوحدة ضغط أوروبية"),
      dimensions: "1150 × 780 × 1480 mm",
      weight: "390 kg",
    },
    basePriceEGP: 118000,
    originalPriceEGP: 135000,
    images: [prodAirCompressorImg, industryImg],
    voltage: "380V 3-Phase",
    grade: "Industrial Pro",
    inStock: true,
    stockQuantity: 4,
    isPopular: true,
    isDeal: true,
    rating: 4.92,
    reviewsCount: 19,
    availableCapacities: ["10 HP (8 Bar)", "15 HP (8 Bar)", "20 HP (10 Bar)", "30 HP (10 Bar)"],
    availableGrades: ["Heavy Duty", "Industrial Pro"],
    variants: [
      { id: "cmp-10", sku: "YSM-CMP-10HP", capacity: "10 HP (8 Bar)", voltage: "380V 3-Phase", grade: "Heavy Duty", priceEGP: 118000, originalPriceEGP: 135000, inStock: true },
      { id: "cmp-15", sku: "YSM-CMP-15HP", capacity: "15 HP (8 Bar)", voltage: "380V 3-Phase", grade: "Heavy Duty", priceEGP: 149000, originalPriceEGP: 168000, inStock: true },
      { id: "cmp-20", sku: "YSM-CMP-20HP", capacity: "20 HP (10 Bar)", voltage: "380V 3-Phase", grade: "Industrial Pro", priceEGP: 189000, originalPriceEGP: 215000, inStock: true },
      { id: "cmp-30", sku: "YSM-CMP-30HP", capacity: "30 HP (10 Bar)", voltage: "380V 3-Phase", grade: "Industrial Pro", priceEGP: 248000, originalPriceEGP: 279000, inStock: true },
    ],
  },
  {
    id: "ind-centrifugal-pump",
    slug: "industrial-centrifugal-pump-3ph",
    sku: "YSM-PMP-CF-75",
    title: i18("Cast-Iron Industrial Centrifugal Water Pump", "مضخة طرد مركزي صناعية من الزهر المقوى"),
    category: "motors",
    categoryName: i18("Motors & Industrial Pumps", "المحركات والمضخات"),
    description: i18(
      "High-flow stainless-impeller centrifugal pump engineered for factory cooling loops, farm irrigation networks, aquaculture circulation, and commercial booster stations.",
      "مضخة طرد مركزي عالية التدفق بمروحة ستانلس ستيل مثالية لدوائر التبريد الصناعية وشبكات الري الزراعي والاستزراع السمكي ومحطات رفع المياه."
    ),
    features: [
      i18("Bronze or AISI 304 stainless steel impeller options", "مروحة من البرونز أو الستانلس ستيل المقاوم للصدأ"),
      i18("IE3 high-efficiency copper-wound 3-phase motor", "محرك ثلاثي الطور عالي الكفاءة بملفات نحاس نقي"),
      i18("Mechanical silicon-carbide seal for long leak-free life", "حشوة ميكانيكية سيليكون كربيد لعمر تشغيل طويل"),
      i18("Compatible with VFD drives for solar & pressure control", "متوافقة مع الإنفرتر وأنظمة الضخ بالطاقة الشمسية"),
    ],
    specs: {
      powerRating: "3 – 15 kW (4–20 HP)",
      voltage: "380V 3-Phase",
      protectionRating: "IP55 Weatherproof",
      certification: "CE • ISO 9906",
      warranty: i18("18 Months Warranty", "ضمان 18 شهراً"),
      origin: i18("Heavy Industrial Grade", "تصنيع صناعي شاق"),
      weight: "48 – 132 kg",
    },
    basePriceEGP: 18900,
    originalPriceEGP: 22400,
    images: [prodMotorPumpImg, agriImg],
    voltage: "380V 3-Phase",
    grade: "Heavy Duty",
    inStock: true,
    stockQuantity: 11,
    rating: 4.84,
    reviewsCount: 28,
    availableCapacities: ["4 HP", "7.5 HP", "10 HP", "20 HP"],
    availableGrades: ["Standard", "Heavy Duty"],
    variants: [
      { id: "pmp-4", sku: "YSM-PMP-4HP", capacity: "4 HP", voltage: "380V 3-Phase", grade: "Standard", priceEGP: 18900, originalPriceEGP: 22400, inStock: true },
      { id: "pmp-7", sku: "YSM-PMP-75HP", capacity: "7.5 HP", voltage: "380V 3-Phase", grade: "Heavy Duty", priceEGP: 27500, originalPriceEGP: 31800, inStock: true },
      { id: "pmp-10", sku: "YSM-PMP-10HP", capacity: "10 HP", voltage: "380V 3-Phase", grade: "Heavy Duty", priceEGP: 34900, originalPriceEGP: 39900, inStock: true },
      { id: "pmp-20", sku: "YSM-PMP-20HP", capacity: "20 HP", voltage: "380V 3-Phase", grade: "Heavy Duty", priceEGP: 58500, originalPriceEGP: 67000, inStock: true },
    ],
  },
  {
    id: "ind-induction-motor",
    slug: "ie3-three-phase-induction-motor",
    sku: "YSM-MTR-IE3-11",
    title: i18("IE3 Premium Efficiency 3-Phase Electric Motor", "محرك كهربائي صناعي ثلاثي الطور IE3"),
    category: "motors",
    categoryName: i18("Motors & Industrial Pumps", "المحركات والمضخات"),
    description: i18(
      "Totally enclosed fan-cooled (TEFC) cast-iron induction motor designed for continuous S1 industrial duty on conveyors, crushers, mixers, compressors, and exhaust blowers.",
      "محرك حثي صناعي مبرد بالمروحة بهيكل زهر متين للعمل المتواصل S1 على السيور الناقلة والكسارات والخلاطات ومراوح الشفط."
    ),
    features: [
      i18("IE3 premium efficiency class lowers electricity costs", "فئة كفاءة IE3 لتقليل استهلاك الكهرباء في المصانع"),
      i18("Class F insulation with B temperature rise reserve", "عزل حراري الفئة F لتحمل التشغيل الشاق"),
      i18("Heavy-duty SKF/NSK-grade sealed ball bearings", "رولمان بلي صناعي عالي التحمل ومغلق ضد الغبار"),
      i18("B3 foot-mount or B5 flange-mount options", "متوفر بتثبيت قاعدة B3 أو فلانشة B5"),
    ],
    specs: {
      powerRating: "2.2 – 22 kW",
      voltage: "380V 3-Phase",
      protectionRating: "IP55 Dust & Jet Proof",
      certification: "IEC 60034 • CE",
      warranty: i18("2 Years Motor Winding", "ضمان سنتان على الملفات"),
      origin: i18("Certified Industrial OEM", "تصنيع صناعي معتمد"),
    },
    basePriceEGP: 11200,
    originalPriceEGP: 13400,
    images: [poultryImg, industryImg],
    voltage: "380V 3-Phase",
    grade: "Standard",
    inStock: true,
    stockQuantity: 18,
    rating: 4.88,
    reviewsCount: 36,
    availableCapacities: ["3 HP", "5.5 HP", "10 HP", "20 HP"],
    availableGrades: ["Standard", "Heavy Duty"],
  },
  {
    id: "ind-mig-welder",
    slug: "digital-mig-tig-inverter-welder",
    sku: "YSM-WLD-MIG-350",
    title: i18("Digital IGBT MIG/MAG & MMA Inverter Welder", "ماكينة لحام صناعية رقمية IGBT (MIG/MAG/MMA)"),
    category: "welding",
    categoryName: i18("Welding & Fabrication", "ماكينات اللحام والتشكيل"),
    description: i18(
      "Industrial synergic MIG/MAG & stick welding machine with heavy-duty wire feeder, stable arc control, and high duty cycle built for steel fabrication workshops and contracting.",
      "ماكينة لحام صناعية متعددة الأنظمة بتقنية IGBT مع وحدة تغذية سلك قوية وثبات قوس كهربائي ممتاز لورش الحديد والمقاولات والهياكل المعدنية."
    ),
    features: [
      i18("60% duty cycle at 350A for continuous structural welds", "دورة تشغيل 60% عند 350 أمبير لأعمال اللحام الثقيلة"),
      i18("Digital dual-display for voltage & amperage tuning", "شاشة رقمية مزدوجة لضبط الجهد والتيار بدقة"),
      i18("Supports 0.8mm, 1.0mm & 1.2mm solid or flux-cored wire", "تدعم أسلاك لحام بمقاسات 0.8 و 1.0 و 1.2 مم"),
      i18("Thermal overload protection & industrial trolley mount", "حماية حرارية مدمجة مع عربة نقل صناعية"),
    ],
    specs: {
      powerRating: "250 – 500 A Output",
      voltage: "380V 3-Phase",
      protectionRating: "IP23S Workshop Grade",
      certification: "CE • EN 60974-1",
      warranty: i18("1 Year Full Service", "ضمان وصيانة لمدة عام"),
      origin: i18("Industrial Fabrication Line", "خط معدات تشكيل المعادن"),
      weight: "34 – 52 kg",
    },
    basePriceEGP: 24900,
    originalPriceEGP: 29500,
    images: [heroImg, industryImg],
    voltage: "380V 3-Phase",
    grade: "Heavy Duty",
    inStock: true,
    stockQuantity: 7,
    isPopular: true,
    rating: 4.91,
    reviewsCount: 24,
    availableCapacities: ["250A", "350A", "500A"],
    availableGrades: ["Heavy Duty", "Industrial Pro"],
    variants: [
      { id: "wld-250", sku: "YSM-WLD-250", capacity: "250A", voltage: "220V 1-Phase", grade: "Heavy Duty", priceEGP: 24900, originalPriceEGP: 29500, inStock: true },
      { id: "wld-350", sku: "YSM-WLD-350", capacity: "350A", voltage: "380V 3-Phase", grade: "Heavy Duty", priceEGP: 36500, originalPriceEGP: 42000, inStock: true },
      { id: "wld-500", sku: "YSM-WLD-500", capacity: "500A", voltage: "380V 3-Phase", grade: "Industrial Pro", priceEGP: 52000, originalPriceEGP: 59500, inStock: true },
    ],
  },
  {
    id: "ind-solar-hybrid-inverter",
    slug: "industrial-hybrid-solar-inverter",
    sku: "YSM-SOL-HYB-15",
    title: i18("3-Phase Industrial Hybrid Solar Inverter & MPPT", "إنفرتر طاقة شمسية هجين ثلاثي الطور صناعي"),
    category: "solar",
    categoryName: i18("Solar & Hybrid Systems", "الطاقة الشمسية الصناعية"),
    description: i18(
      "High-voltage dual-MPPT hybrid inverter combining solar PV, lithium battery storage, grid power, and generator backup for uninterrupted factory, farm, and warehouse energy.",
      "إنفرتر هجين عالي الجهد يجمع بين الألواح الشمسية والبطاريات وشبكة الكهرباء والمولد لتأمين طاقة مستمرة وخفض فاتورة الكهرباء للمصانع والمزارع والمخازن."
    ),
    features: [
      i18("Dual MPPT trackers maximize yield under partial shade", "ملاحقتان MPPT لتعظيم الإنتاج الشمسي طوال اليوم"),
      i18("Seamless generator auto-start & LiFePO4 BMS support", "تشغيل تلقائي للمولد ودعم بطاريات الليثيوم LiFePO4"),
      i18("Zero-export limiter and peak-shaving tariff scheduling", "تحديد تصدير الطاقة وإدارة أوقات الذروة لتقليل الفاتورة"),
      i18("Wi-Fi & RS-485 energy dashboard with mobile alerts", "لوحة مراقبة لحظية للطاقة عبر الموبايل وتنبيهات فورية"),
    ],
    specs: {
      powerRating: "10 – 50 kW",
      voltage: "Hybrid",
      protectionRating: "IP65 Outdoor Ready",
      certification: "CE • IEC 62109",
      warranty: i18("5 Years Standard Warranty", "ضمان قياسي 5 سنوات"),
      origin: i18("Tier-1 Solar Electronics", "إلكترونيات طاقة شمسية فئة أولى"),
    },
    basePriceEGP: 68500,
    originalPriceEGP: 79000,
    images: [prodPowerInverterImg, energyImg],
    voltage: "Hybrid",
    grade: "Industrial Pro",
    inStock: true,
    stockQuantity: 8,
    isPopular: true,
    isDeal: true,
    rating: 4.96,
    reviewsCount: 39,
    availableCapacities: ["10 kW", "15 kW", "30 kW", "50 kW"],
    availableGrades: ["Heavy Duty", "Industrial Pro"],
    variants: [
      { id: "sol-10", sku: "YSM-SOL-10K", capacity: "10 kW", voltage: "Hybrid", grade: "Heavy Duty", priceEGP: 68500, originalPriceEGP: 79000, inStock: true },
      { id: "sol-15", sku: "YSM-SOL-15K", capacity: "15 kW", voltage: "Hybrid", grade: "Heavy Duty", priceEGP: 89000, originalPriceEGP: 102000, inStock: true },
      { id: "sol-30", sku: "YSM-SOL-30K", capacity: "30 kW", voltage: "Hybrid", grade: "Industrial Pro", priceEGP: 159000, originalPriceEGP: 182000, inStock: true },
      { id: "sol-50", sku: "YSM-SOL-50K", capacity: "50 kW", voltage: "Hybrid", grade: "Industrial Pro", priceEGP: 245000, originalPriceEGP: 279000, inStock: true },
    ],
  },
  {
    id: "ind-conveyor-packer",
    slug: "stainless-conveyor-sealing-machine",
    sku: "YSM-PKG-CNV-200",
    title: i18("Stainless Steel Packaging Conveyor & Sealer Line", "سير تعبئة وتغليف ستانلس ستيل مع ماكينة لحام"),
    category: "packaging",
    categoryName: i18("Packaging & Conveyors", "التعبئة وخطوط المناولة"),
    description: i18(
      "Food-grade AISI 304 motorized conveyor belt paired with continuous band sealer, optical product counter, and variable speed controller for FMCG, pharma, and logistics lines.",
      "سير نقل كهربائي من الستانلس ستيل الغذائي مزود بماكينة لحام مستمر للأكياس وحساس عدّ ضوئي ومتحكم سرعة لمصانع الأغذية والأدوية والتعبئة."
    ),
    features: [
      i18("Food-grade stainless frame with easy washdown design", "هيكل ستانلس ستيل غذائي سهل التنظيف ومقاوم للصدأ"),
      i18("Digital PID heat controller for airtight bag sealing", "تحكم رقمي دقيق في حرارة اللحام لإغلاق محكم"),
      i18("Integrated photoelectric sensor & batch counter", "حساس ضوئي مدمج لحساب عدد العبوات تلقائياً"),
      i18("Custom belt lengths available from 1.5m to 6m", "أطوال سير مخصصة حسب الطلب من 1.5 إلى 6 أمتار"),
    ],
    specs: {
      powerRating: "1.5 kW Integrated",
      voltage: "220V 1-Phase",
      protectionRating: "IP54 Washdown Zone",
      certification: "CE • Food-Grade 304",
      warranty: i18("18 Months Mechanical & Electrical", "ضمان 18 شهراً ميكانيكي وكهربائي"),
      origin: i18("YSMED Line Integration", "تصنيع وتكامل YSMED"),
      dimensions: "2500 × 550 × 900 mm",
    },
    basePriceEGP: 39500,
    originalPriceEGP: 46000,
    images: [industryImg, buildingsImg],
    voltage: "220V 1-Phase",
    grade: "Heavy Duty",
    inStock: true,
    stockQuantity: 3,
    rating: 4.89,
    reviewsCount: 15,
    availableCapacities: ["1.5m Belt", "2.5m Belt", "4m Belt"],
    availableGrades: ["Standard", "Heavy Duty"],
  },
  {
    id: "ind-single-stabilizer",
    slug: "compact-digital-voltage-stabilizer",
    sku: "YSM-STAB-1P-10",
    title: i18("Single-Phase Digital Voltage Stabilizer (Clinics & Offices)", "منظم جهد رقمي أحادي الطور للعيادات والمكاتب"),
    category: "stabilizers",
    categoryName: i18("Voltage Stabilizers", "منظمات الجهد"),
    description: i18(
      "Quiet, compact automatic voltage stabilizer protecting dental chairs, diagnostic analyzers, HVAC units, and sensitive workshop electronics from brownouts and surges.",
      "منظم جهد أوتوماتيكي هادئ ومضغوط لحماية كراسي الأسنان وأجهزة التحاليل والتكييفات والإلكترونيات الحساسة من انخفاض وارتفاع الكهرباء."
    ),
    features: [
      i18("Wall- or floor-mount compact powder-coated steel body", "تصميم معدني أنيق قابل للتثبيت الأرضي أو الجداري"),
      i18("Output delay timer protects compressors on grid return", "مؤقت تأخير لحماية كمبروسورات التبريد عند عودة التيار"),
      i18("Clear dual LED voltage display (Input / Output)", "شاشة LED واضحة لعرض جهد الدخل والخرج لحظياً"),
    ],
    specs: {
      powerRating: "5 – 15 kVA",
      voltage: "220V 1-Phase",
      protectionRating: "IP20 Indoor Enclosure",
      certification: "CE • ISO 9001",
      warranty: i18("2 Years Warranty", "ضمان عامان"),
      origin: i18("YSMED Power Protection", "أنظمة حماية الطاقة YSMED"),
    },
    basePriceEGP: 12400,
    originalPriceEGP: 14900,
    images: [stabilizersImg, buildingsImg],
    voltage: "220V 1-Phase",
    grade: "Standard",
    inStock: true,
    stockQuantity: 25,
    isDeal: true,
    rating: 4.86,
    reviewsCount: 47,
    availableCapacities: ["5 kVA", "10 kVA", "15 kVA"],
    availableGrades: ["Standard", "Heavy Duty"],
  },
  {
    id: "ind-ats-power-panel",
    slug: "automatic-transfer-switch-ats-panel",
    sku: "YSM-ATS-100A",
    title: i18("Automatic Transfer Switch (ATS) Generator Panel", "لوحة تحويل تلقائي (ATS) بين الشبكة والمولد"),
    category: "power",
    categoryName: i18("UPS & Backup Power", "أنظمة UPS والطاقة"),
    description: i18(
      "Fully automatic mains-to-generator changeover panel with programmable warm-up timer, battery charger, phase monitoring relay, and mechanical interlock protection.",
      "لوحة تحويل أوتوماتيكية متكاملة بين كهرباء الشبكة والمولد الاحتياطي مزودة بمؤقت تسخين وشاحن بطارية ومراقب فازات وإنترلوك ميكانيكي للأمان."
    ),
    features: [
      i18("Motorized changeover with mechanical & electrical interlock", "مفتاح قلاب بمحرك مع حماية إنترلوك ميكانيكية وكهربائية"),
      i18("Programmable mains return & cooldown delay timers", "مؤقتات زمنية قابلة للبرمجة لبدء وإيقاف المولد"),
      i18("Built-in float charger keeps starter battery topped up", "شاحن بطارية مدمج يضمن جاهزية المولد في أي لحظة"),
      i18("Emergency manual lever for zero-downtime service", "ذراع تحويل يدوي للطوارئ وضمان استمرارية التشغيل"),
    ],
    specs: {
      powerRating: "63A – 400A",
      voltage: "380V 3-Phase",
      protectionRating: "IP54 Steel Cabinet",
      certification: "IEC 60947-6-1",
      warranty: i18("2 Years Panel Warranty", "ضمان سنتان للوحة"),
      origin: i18("YSMED Electrical Engineering", "هندسة كهربائية YSMED"),
    },
    basePriceEGP: 21800,
    originalPriceEGP: 25500,
    images: [upsImg, energyImg],
    voltage: "380V 3-Phase",
    grade: "Heavy Duty",
    inStock: true,
    stockQuantity: 10,
    rating: 4.93,
    reviewsCount: 22,
    availableCapacities: ["63A", "100A", "250A", "400A"],
    availableGrades: ["Heavy Duty", "Industrial Pro"],
  },
];

// ═════════════════════════════════════════════════════════════════════════════
// 3. READY-MADE INDUSTRIAL BUNDLES & TURNKEY KITS
// ═════════════════════════════════════════════════════════════════════════════
export const industrialBundles: IndustrialBundle[] = [
  {
    id: "bnd-workshop",
    slug: "workshop-starter-kit",
    name: i18("Workshop Power & Fab Starter", "باقة تجهيز الورش والمصانع الصغيرة"),
    facilityType: i18("Metal / Wood Workshop", "ورشة حدادة أو نجارة أو صيانة"),
    segment: "workshop",
    zonesCount: 3,
    tagline: i18("Essential power stability, welding, and compressed air", "حماية طاقة ولحام وضغط هواء أساسي للورش الإنتاجية"),
    description: i18(
      "Everything a growing fabrication or maintenance workshop needs to run smoothly without voltage drops or costly downtime.",
      "كل ما تحتاجه الورشة الإنتاجية أو مركز الصيانة للعمل بكفاءة عالية دون أعطال تذبذب الكهرباء أو توقف الماكينات."
    ),
    includedItems: [
      { name: i18("15 kVA 3-Phase Servo Stabilizer", "منظم جهد سيرفو ثلاثي الطور 15 ك.ف.أ"), quantity: 1 },
      { name: i18("250A Digital IGBT MIG/MMA Welder", "ماكينة لحام رقمية IGBT بقدرة 250 أمبير"), quantity: 1 },
      { name: i18("5.5 kW Heavy-Duty VFD Inverter", "مغير سرعة إنفرتر VFD بقدرة 5.5 كيلوواط"), quantity: 1 },
      { name: i18("10 kVA Protection & Distribution Box", "لوحة حماية وتوزيع كهربائي صناعية"), quantity: 1 },
    ],
    voltageStandard: "380V 3-Phase",
    mainFeatures: [
      i18("Protects sensitive welding boards & motors from surges", "تحمي ماكينات اللحام والمحركات من تذبذب الشبكة"),
      i18("Soft-start control cuts peak electricity startup demand", "بدء تشغيل ناعم يخفض استهلاك الكهرباء اللحظي"),
      i18("Full commissioning checklist & operator safety briefing", "فحص وتشغيل ميداني وتدريب فني على السلامة"),
    ],
    equipmentPriceEGP: 62900,
    commissioningPriceEGP: 6500,
    discountPercentage: 15,
    idealFor: i18("SME workshops, auto centers & steel fabrication bays", "الورش المتوسطة ومراكز الصيانة وتشكيل المعادن"),
    image: heroImg,
  },
  {
    id: "bnd-power-shield",
    slug: "factory-power-shield",
    name: i18("Factory Power Shield Pro", "باقة حماية الطاقة الكاملة للمصانع"),
    facilityType: i18("Medium Factory / Line", "مصنع متوسط أو خط إنتاج"),
    segment: "factory",
    zonesCount: 5,
    tagline: i18("Zero-downtime voltage stabilization, UPS & ATS changeover", "استقرار جهد وتحويل تلقائي للمولد بدون أي انقطاع"),
    description: i18(
      "Engineered to safeguard CNC lines, control cabinets, and continuous production equipment from blackouts and unstable grid voltage.",
      "مصممة لحماية خطوط CNC ولوحات التحكم والماكينات المستمرة من الانقطاعات المفاجئة وعدم استقرار شبكة الكهرباء."
    ),
    includedItems: [
      { name: i18("50 kVA Industrial Servo Stabilizer", "منظم جهد صناعي سيرفو 50 ك.ف.أ"), quantity: 1 },
      { name: i18("10 kVA Online Double-Conversion UPS", "نظام UPS أونلاين مزدوج التحويل 10 ك.ف.أ"), quantity: 1 },
      { name: i18("100A Automatic Transfer Switch (ATS) Panel", "لوحة تحويل تلقائي ATS سعة 100 أمبير"), quantity: 1 },
      { name: i18("Power Quality Digital Analyzer & Surge Kit", "محلل جودة طاقة رقمي ومنظومة حماية من الصواعق"), quantity: 1 },
    ],
    voltageStandard: "380V 3-Phase",
    mainFeatures: [
      i18("Continuous power from mains outage to generator pickup", "طاقة متواصلة من لحظة الانقطاع حتى تشغيل المولد"),
      i18("Real-time phase balance, THD & load logging", "مراقبة لحظية لتوازن الفازات وجودة الطاقة والأحمال"),
      i18("Priority 24/7 engineering support & annual checkup", "دعم هندسي بأولوية وفحص دوري سنوي"),
    ],
    equipmentPriceEGP: 138500,
    commissioningPriceEGP: 14500,
    discountPercentage: 18,
    isRecommended: true,
    idealFor: i18("CNC shops, medical labs, printing presses & factories", "مصانع CNC والمعامل الطبية والمطابع وخطوط الإنتاج"),
    image: stabilizersImg,
  },
  {
    id: "bnd-automation",
    slug: "smart-packaging-automation-kit",
    name: i18("Packaging & PLC Automation Line", "باقة خط التعبئة والأتمتة الذكية"),
    facilityType: i18("FMCG / Packaging Plant", "مصنع أغذية أو تعبئة وتغليف"),
    segment: "factory",
    zonesCount: 4,
    tagline: i18("Integrated conveyor, PLC control cabinet & compressed air", "سير تعبئة ولوحة PLC ومغير سرعة متكاملة"),
    description: i18(
      "Upgrade manual packing tables into a synchronized, sensor-counted stainless steel production line controlled from a single HMI screen.",
      "حوّل التعبئة اليدوية إلى خط إنتاج ستانلس ستيل متزامن بعداد ضوئي ولوحة تحكم شاشة لمس واحدة."
    ),
    includedItems: [
      { name: i18("Stainless Conveyor & Continuous Sealer (2.5m)", "سير تعبئة ستانلس ستيل مع ماكينة لحام مستمر"), quantity: 1 },
      { name: i18("7.5 kW Custom PLC + HMI Control Panel", "لوحة تحكم PLC مع شاشة لمس 7.5 كيلوواط"), quantity: 1 },
      { name: i18("2.2 kW VFD Speed Controller", "مغير سرعة VFD بقدرة 2.2 كيلوواط"), quantity: 2 },
      { name: i18("Optical Counting & Rejection Sensor Kit", "طقم حساسات ضوئية للعد والفرز الآلي"), quantity: 1 },
    ],
    voltageStandard: "380V 3-Phase",
    mainFeatures: [
      i18("Boosts packaging throughput up to 2.5× with lower labor", "يضاعف سرعة التعبئة والتغليف ويقلل الهدر والأخطاء"),
      i18("Food-grade 304 stainless steel frame ready for washdown", "هيكل ستانلس غذائي 304 سهل التنظيف والتعقيم"),
      i18("Full operator training & wiring documentation included", "تدريب كامل للمشغلين مع مخططات التشغيل والصيانة"),
    ],
    equipmentPriceEGP: 91500,
    commissioningPriceEGP: 12000,
    discountPercentage: 16,
    idealFor: i18("Food, pharma, cosmetics & e-commerce fulfillment lines", "مصانع الأغذية والأدوية ومستحضرات التجميل والتغليف"),
    image: industryImg,
  },
  {
    id: "bnd-solar-pump",
    slug: "solar-pumping-farm-pack",
    name: i18("Solar Energy & Pumping Kit", "باقة الطاقة الشمسية والضخ الصناعي"),
    facilityType: i18("Farm / Remote Site", "مزرعة أو منشأة بعيدة عن الشبكة"),
    segment: "energy",
    zonesCount: 3,
    tagline: i18("Slash diesel costs with hybrid solar power & heavy pumping", "خفّض تكلفة الديزل عبر الطاقة الشمسية الهجينة والمضخات"),
    description: i18(
      "Rugged hybrid inverter, industrial centrifugal pump, and VFD protection engineered for agricultural irrigation, aquaculture aeration, and remote facilities.",
      "إنفرتر هجين صناعي ومضخة طرد مركزي ولوحة حماية للري الزراعي والاستزراع السمكي والمواقع البعيدة عن شبكة الكهرباء."
    ),
    includedItems: [
      { name: i18("15 kW 3-Phase Hybrid Solar Inverter", "إنفرتر طاقة شمسية هجين ثلاثي الطور 15 كيلوواط"), quantity: 1 },
      { name: i18("7.5 HP Centrifugal Cast-Iron Pump", "مضخة طرد مركزي صناعية 7.5 حصان"), quantity: 1 },
      { name: i18("11 kW MPPT/VFD Solar Pump Controller", "وحدة تحكم ومغير سرعة للمضخة الشمسية 11 كيلوواط"), quantity: 1 },
      { name: i18("IP65 Outdoor Surge & Combiner Panel", "لوحة تجميع وحماية خارجية IP65"), quantity: 1 },
    ],
    voltageStandard: "Hybrid",
    mainFeatures: [
      i18("Seamless solar, battery, grid & diesel generator blending", "دمج ذكي بين الطاقة الشمسية والبطاريات والشبكة والمولد"),
      i18("Remote telemetry monitoring for pump pressure & yield", "مراقبة عن بُعد لضغط المياه والإنتاج اليومي"),
      i18("Weather-sealed enclosures built for harsh Egyptian climate", "لوحات محكمة الغلق مصممة لتحمل الحرارة والغبار"),
    ],
    equipmentPriceEGP: 129000,
    commissioningPriceEGP: 13500,
    discountPercentage: 20,
    idealFor: i18("Large farms, poultry houses, fish farms & desert plants", "المزارع الكبرى ومزارع الدواجن والأسماك والمصانع النائية"),
    image: energyImg,
  },
  {
    id: "bnd-clinic-backup",
    slug: "healthcare-power-continuity",
    name: i18("Medical & Lab Continuity Pack", "باقة استمرارية الطاقة للمعامل والعيادات"),
    facilityType: i18("Clinic / Diagnostic Lab", "عيادة طبية أو معمل تحاليل"),
    segment: "workshop",
    zonesCount: 2,
    tagline: i18("Clean, regulated, uninterrupted power for sensitive devices", "كهرباء نقية ومنظمة وغير منقطعة للأجهزة الطبية الحساسة"),
    description: i18(
      "Zero-switchover online UPS paired with digital voltage regulation to protect analyzers, cold-chain vaccine fridges, imaging monitors, and dental equipment.",
      "نظام UPS أونلاين ومنظم جهد رقمي لحماية أجهزة التحاليل وثلاجات التبريد الطبي وشاشات الفحص ومعدات الأسنان."
    ),
    includedItems: [
      { name: i18("6 kVA Online Double-Conversion UPS", "نظام UPS أونلاين 6 ك.ف.أ"), quantity: 1 },
      { name: i18("10 kVA Digital Voltage Stabilizer", "منظم جهد رقمي 10 ك.ف.أ"), quantity: 1 },
      { name: i18("Cold-Chain Temperature Alert Sensor", "حساس مراقبة حرارة الثلاجات الطبية"), quantity: 2 },
    ],
    voltageStandard: "220V 1-Phase",
    mainFeatures: [
      i18("Silent operation safe for exam rooms & reception areas", "تشغيل هادئ تماماً مناسب للعيادات وغرف الكشف"),
      i18("Instant zero-millisecond cutover preserves test cycles", "تحويل لحظي يحمي العينات وأجهزة التحليل من التلف"),
      i18("Certified medical-facility wiring & grounding inspection", "فحص وتوصيل معتمد للجهد والتأريض الطبي"),
    ],
    equipmentPriceEGP: 46500,
    commissioningPriceEGP: 4500,
    discountPercentage: 14,
    idealFor: i18("Dental clinics, diagnostic labs, pharmacies & server closets", "عيادات الأسنان ومعامل التحاليل والصيدليات وغرف السيرفرات"),
    image: healthcareImg,
  },
  {
    id: "bnd-pneumatic-plant",
    slug: "compressed-air-turnkey-station",
    name: i18("Compressed Air Turnkey Station", "محطة الهواء المضغوط الصناعية المتكاملة"),
    facilityType: i18("Factory Utility Room", "غرفة مرافق ومصنع متوسط أو كبير"),
    segment: "factory",
    zonesCount: 4,
    tagline: i18("Continuous dry air supply with voltage & overload safety", "إمداد هواء مضغوط جاف ومتواصل مع حماية كهربائية كاملة"),
    description: i18(
      "Complete rotary screw compressor station paired with dedicated voltage stabilization and automated control protection for 24/7 production uptime.",
      "محطة ضاغط هواء حلزوني متكاملة مع منظم جهد صناعي ولوحة حماية لتشغيل متواصل 24/7 دون توقف أو رطوبة في الخطوط."
    ),
    includedItems: [
      { name: i18("15 HP Rotary Screw Air Compressor", "ضاغط هواء حلزوني صناعي 15 حصان"), quantity: 1 },
      { name: i18("30 kVA 3-Phase Servo Stabilizer", "منظم جهد صناعي ثلاثي الطور 30 ك.ف.أ"), quantity: 1 },
      { name: i18("Inline Filter & Moisture Separator Kit", "طقم فلاتر وفاصل رطوبة هواء صناعي"), quantity: 1 },
    ],
    voltageStandard: "380V 3-Phase",
    mainFeatures: [
      i18("Dry, oil-free compressed air protects pneumatic valves", "هواء جاف ونقي يحمي محابس وبساتم النيوماتيك"),
      i18("Low noise acoustic enclosure installs close to lines", "كابينة هادئة تسمح بالتركيب بالقرب من خط الإنتاج"),
      i18("Scheduled filter & oil maintenance plan available", "باقة صيانة دورية وفلاتر أصلية متوفرة"),
    ],
    equipmentPriceEGP: 184000,
    commissioningPriceEGP: 16000,
    discountPercentage: 15,
    idealFor: i18("Laser cutting, bottling, auto-body & CNC workshops", "ورش الليزر وتعبئة الزجاجات والدهانات وماكينات CNC"),
    image: prodAirCompressorImg,
  },
];

// ═════════════════════════════════════════════════════════════════════════════
// 4. SUPPLY TIER COMPARISON (STANDARD vs HEAVY DUTY vs TURNKEY)
// ═════════════════════════════════════════════════════════════════════════════
export const industrialTiers: IndustrialTierItem[] = [
  {
    id: "standard",
    name: i18("Standard Grade", "الفئة القياسية"),
    badge: i18("Cost-Effective Supply", "حل اقتصادي ومباشر"),
    tagline: i18("Reliable equipment for light-duty shifts, offices & workshops", "معدات موثوقة للورديات الخفيفة والمكاتب والورش الصغيرة"),
    dutyCycle: i18("8–12 hrs / day", "8–12 ساعة يومياً"),
    leadTime: i18("2–4 business days", "2–4 أيام عمل"),
    warranty: i18("12–18 Months", "12–18 شهراً"),
    supportLevel: i18("Phone & WhatsApp Tech Support", "دعم فني عبر الهاتف والواتساب"),
    pros: [
      i18("Fast stock dispatch across all Egyptian governorates", "شحن سريع من المخزن لكافة محافظات مصر"),
      i18("Compact plug-and-play installation with wiring guides", "تركيب سهل وسريع مع مخططات التوصيل"),
      i18("Best value per kVA / kW for standard loads", "أفضل قيمة سعرية للأحمال القياسية"),
    ],
    cons: [
      i18("Not rated for extreme dust or continuous 24/7 peaks", "غير مخصصة للأجواء شديدة الغبار أو التشغيل المستمر 24/7"),
      i18("Limited custom PLC or SCADA integration options", "خيارات محدودة للربط بأنظمة PLC و SCADA"),
    ],
    idealFor: i18("Offices, clinics, small workshops & retail sites", "المكاتب، العيادات، الورش الصغيرة، والمعارض التجارية"),
  },
  {
    id: "heavy",
    name: i18("Heavy-Duty Industrial", "الفئة الصناعية الشاقة"),
    badge: i18("Most Popular for Factories", "الأكثر طلباً للمصانع"),
    tagline: i18("Reinforced 24/7 machinery built for demanding Egyptian grids", "معدات معززة للعمل المتواصل 24/7 وتناسب ظروف الشبكة المصرية"),
    dutyCycle: i18("Continuous 24/7 (S1)", "تشغيل متواصل 24/7 (S1)"),
    leadTime: i18("3–7 business days", "3–7 أيام عمل"),
    warranty: i18("24 Months Comprehensive", "ضمان شامل 24 شهراً"),
    supportLevel: i18("On-Site Commissioning + Priority SLA", "تشغيل ميداني ودعم فني بأولوية"),
    pros: [
      i18("Pure copper windings, IP54/IP65 enclosures & Class F insulation", "ملفات نحاس نقي وحماية IP54/IP65 وعزل حراري F"),
      i18("High overload tolerance for motor & compressor startups", "تحمل عالٍ لتيارات البدء في المحركات والضواغط"),
      i18("Official spare parts inventory & fast swap support", "توافر قطع الغيار الأصلية وصيانة سريعة"),
    ],
    cons: [
      i18("Requires 3-phase supply check prior to delivery", "تتطلب فحص التغذية ثلاثية الطور قبل التسليم"),
    ],
    idealFor: i18("Factories, cold stores, farms, hospitals & CNC lines", "المصانع، الثلاجات، المزارع، المستشفيات، وخطوط CNC"),
  },
  {
    id: "turnkey",
    name: i18("Custom Turnkey Line", "خط متكامل تسليم مفتاح"),
    badge: i18("Full Engineering EPC", "هندسة وتنفيذ متكامل"),
    tagline: i18("Bespoke machine sizing, panel fabrication, PLC programming & commissioning", "تصميم مخصص ولوحات كهربائية وبرمجة PLC وتسليم مفتاح"),
    dutyCycle: i18("Custom Rated (Up to 100%)", "مصمم خصيصاً وفق جدول التشغيل"),
    leadTime: i18("2–6 weeks (per BOM)", "2–6 أسابيع حسب نطاق المشروع"),
    warranty: i18("2–5 Years + Maintenance SLA", "2–5 سنوات مع عقد صيانة اختياري"),
    supportLevel: i18("Dedicated Engineer & FAT/SAT Sign-off", "مهندس مخصص واختبارات FAT/SAT رسمية"),
    pros: [
      i18("Tailored CAD/EPLAN electrical schematics & load study", "مخططات كهربائية ودراسة أحمال مخصصة لمصنعك"),
      i18("Integrated SCADA, IoT telemetry & energy analytics", "دمج أنظمة SCADA والمراقبة الذكية وتحليل الطاقة"),
      i18("On-site staff training & spare-parts handover kit", "تدريب فريق التشغيل وتسليم طقم قطع غيار أساسية"),
    ],
    cons: [
      i18("Requires site survey & formal technical quotation", "يتطلب معاينة هندسية وعرض سعر فني رسمي"),
    ],
    idealFor: i18("Industrial zones, production expansions & mega projects", "المناطق الصناعية وتوسعات خطوط الإنتاج والمشاريع الكبرى"),
  },
];

// ═════════════════════════════════════════════════════════════════════════════
// 5. INDUSTRIAL SECTORS & ENGINEERING SERVICES
// ═════════════════════════════════════════════════════════════════════════════
export const industrialServices: IndustrialServiceSector[] = [
  {
    id: "srv-factories",
    icon: "Factory",
    title: i18("Manufacturing & Production Lines", "المصانع وخطوط الإنتاج"),
    description: i18(
      "End-to-end power protection, VFD drives, PLC control cabinets, and compressed air utilities for continuous manufacturing.",
      "حماية الطاقة، مغيرات السرعة، لوحات PLC، ومحطات الهواء المضغوط لضمان استمرارية الإنتاج."
    ),
    highlights: [
      i18("Load studies & harmonic mitigation", "دراسات الأحمال وتقليل التوافقيات"),
      i18("Custom EPLAN control cabinets", "تصنيع لوحات تحكم وفق مخططات قياسية"),
      i18("Preventive maintenance contracts", "عقود صيانة وقائية دورية"),
    ],
  },
  {
    id: "srv-energy",
    icon: "Sun",
    title: i18("Solar, Hybrid & Energy Stations", "الطاقة الشمسية والأنظمة الهجينة"),
    description: i18(
      "High-voltage hybrid inverters, battery banks, ATS panels, and smart metering that slash utility bills.",
      "إنفرترات هجينة وبطاريات ولوحات تحويل تلقائي وعدادات طاقة لخفض فواتير الكهرباء."
    ),
    highlights: [
      i18("Solar + Diesel generator blending", "دمج الطاقة الشمسية مع المولدات"),
      i18("Peak-shaving energy analytics", "تحليلات لتقليل ذروة الاستهلاك"),
      i18("IP65 outdoor-rated hardware", "معدات خارجية بدرجة حماية IP65"),
    ],
  },
  {
    id: "srv-agri",
    icon: "Sprout",
    title: i18("Agriculture, Poultry & Aquaculture", "الزراعة والدواجن والاستزراع السمكي"),
    description: i18(
      "Durable pumps, VFD controllers, climate exhaust motors, and automated control boards engineered for harsh field environments.",
      "مضخات ومحركات تهوية ولوحات تحكم أوتوماتيكية متينة مصممة لتحمل ظروف المزارع الشاقة."
    ),
    highlights: [
      i18("Solar-ready irrigation pumping", "ضخ ري جاهز للطاقة الشمسية"),
      i18("Automated aeration & feeding panels", "لوحات تحكم للتهوية والتغذية الآلية"),
      i18("Remote fault SMS/app alerts", "تنبيهات فورية للأعطال عبر الهاتف"),
    ],
  },
  {
    id: "srv-medical",
    icon: "HeartPulse",
    title: i18("Healthcare & Diagnostic Labs", "المنشآت الطبية والمعامل"),
    description: i18(
      "Clean online UPS power, medical-grade voltage stabilizers, and cold-chain temperature monitoring for zero-error diagnostics.",
      "أنظمة UPS نقية ومنظمات جهد طبية ومراقبة حرارة سلسلة التبريد لضمان دقة التشغيل."
    ),
    highlights: [
      i18("Zero-ms transfer online UPS", "تحويل صفر مللي ثانية لحماية الأجهزة"),
      i18("Pure sine wave THD < 2%", "موجة جيبية نقية تماماً"),
      i18("Emergency bypass protection", "مسار طوارئ بايباس للصيانة الآمنة"),
    ],
  },
  {
    id: "srv-workshops",
    icon: "Wrench",
    title: i18("Workshops & Steel Fabrication", "الورش ومراكز تشكيل المعادن"),
    description: i18(
      "Industrial MIG/MMA welders, screw compressors, induction motors, and surge-protected distribution boards.",
      "ماكينات لحام صناعية وضواغط هواء حلزونية ومحركات ولوحات توزيع محمية."
    ),
    highlights: [
      i18("High duty-cycle welding rigs", "ماكينات لحام بدورة تشغيل مرتفعة"),
      i18("Quiet cabinet air compressors", "ضواغط هواء هادئة بكابينة عازلة"),
      i18("Ready stock in Egypt", "توافر فوري بالمخزن وقطع غيار أصلية"),
    ],
  },
  {
    id: "srv-logistics",
    icon: "PackageCheck",
    title: i18("Packaging & Cold Logistics", "التعبئة وسلاسل الإمداد والتبريد"),
    description: i18(
      "Stainless steel packaging conveyors, continuous sealers, backup power panels, and energy monitoring systems.",
      "سيور تعبئة ستانلس ستيل وماكينات لحام أكياس وطاقة احتياطية ومراقبة استهلاك."
    ),
    highlights: [
      i18("Food-grade 304 steel conveyors", "سيور ستانلس ستيل غذائي 304"),
      i18("Batch counting & sensor automation", "عدّ وفرز آلي بالحساسات الضوئية"),
      i18("Cold-storage stabilizer backup", "حماية واستمرارية كهرباء الثلاجات"),
    ],
  },
];

// ═════════════════════════════════════════════════════════════════════════════
// 6. INDUSTRIAL PROCUREMENT & TECHNICAL FAQ
// ═════════════════════════════════════════════════════════════════════════════
export const industrialFaqs: IndustrialFaq[] = [
  {
    q: i18(
      "Do you issue official tax invoices (B2B) and formal technical quotations?",
      "هل تصدرون فواتير ضريبية رسمية وعروض أسعار فنية معتمدة للشركات والمصانع؟"
    ),
    a: i18(
      "Yes. YSMED (a Magdy Group company) supplies factories, contractors, and government/corporate entities with stamped technical/financial quotations, official tax invoices, and compliance datasheets upon request.",
      "نعم بكل تأكيد. توفر شركة YSMED (إحدى شركات مجدي جروب) عروض أسعار فنية ومالية مختومة، وفواتير ضريبية رسمية، وكتالوجات ومواصفات فنية معتمدة للشركات والمصانع والمقاولين."
    ),
  },
  {
    q: i18(
      "How do I select the right capacity for a stabilizer, UPS, or VFD drive?",
      "كيف أختار السعة المناسبة لمنظم الجهد أو نظام UPS أو الإنفرتر VFD؟"
    ),
    a: i18(
      "As a quick rule, add a 25–30% safety headroom above your total running load (kW/kVA), especially for inductive loads like motors, compressors, and CNC spindles. Use our interactive Load Sizing Calculator in the hero section or request a free engineering assessment.",
      "كقاعدة عملية، يُنصح بإضافة هامش أمان 25–30% فوق الحمل التشغيلي الفعلي، خصوصاً للأحمال الحثية مثل المحركات والضواغط. يمكنك استخدام حاسبة الأحمال التفاعلية أعلى الصفحة أو طلب دراسة فنية مجانية من مهندسينا."
    ),
  },
  {
    q: i18(
      "Can YSMED handle shipping, unloading, installation, and commissioning?",
      "هل توفر YSMED خدمات الشحن والتركيب والتشغيل الميداني؟"
    ),
    a: i18(
      "Yes. We ship across Greater Cairo, 10th of Ramadan, 6th of October, Sadat City, Borg El Arab, Alexandria, and Upper Egypt. Our engineers can handle electrical hookup, panel commissioning, load testing, and operator training on-site.",
      "نعم، نغطي الشحن والتوريد لكافة المناطق الصناعية في مصر (العاشر من رمضان، 6 أكتوبر، السادات، برج العرب، الإسكندرية، القاهرة الكبرى والصعيد)، مع فريق هندسي متخصص للتركيب والتشغيل والاختبار وتدريب الفنيين."
    ),
  },
  {
    q: i18(
      "Are spare parts and after-sales maintenance guaranteed?",
      "هل قطع الغيار الأصلية وخدمات الصيانة بعد البيع متوفرة؟"
    ),
    a: i18(
      "Absolutely. Every machine and panel sold through YSMED carries an official warranty (12 months to 5 years depending on category) backed by local spare parts inventory and scheduled preventive maintenance contracts.",
      "بالتأكيد. جميع المعدات واللوحات تشمل ضماناً رسمياً (من سنة إلى 5 سنوات حسب الفئة) مدعوماً بمخزون محلي من قطع الغيار الأصلية وعقود صيانة وقائية ودعم فني سريع."
    ),
  },
  {
    q: i18(
      "Can I order custom-built PLC panels or non-standard conveyor lengths?",
      "هل يمكن طلب لوحات PLC بمواصفات خاصة أو سيور تعبئة بأطوال مخصصة؟"
    ),
    a: i18(
      "Yes! Our automation and fabrication division builds custom IP65 control cabinets, ATS switchgear, and stainless conveyor lines tailored to your exact drawing, voltage, and production speed. Attach your BOQ or floor plan in the RFQ form below.",
      "نعم! يقوم قسم الأتمتة والتصنيع بتصميم وتجميع لوحات IP65 ولوحات ATS وسيور التعبئة حسب مقاسات وسرعات خطك الإنتاجي. يمكنك إرفاق جدول الكميات أو الرسم الهندسي مباشرة في نموذج طلب عرض السعر بالأسفل."
    ),
  },
  {
    q: i18(
      "Do you offer discounts for bulk orders or complete factory bundles?",
      "هل توجد خصومات للكميات الكبيرة أو باقات التجهيز المتكاملة؟"
    ),
    a: i18(
      "Yes. Ready-made industrial bundles save 14%–20% versus individual items, and bulk procurement orders receive tiered corporate pricing plus priority engineering commissioning.",
      "نعم. توفر باقات التجهيز الصناعية خصومات فورية تتراوح بين 14% و20% مقارنة بشراء القطع منفردة، كما تحصل طلبات الجملة والكميات على تسعير خاص للشركات."
    ),
  },
];
