import { useState, useRef, useEffect, type FormEvent, type ChangeEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import {
  FileText,
  Send,
  Upload,
  X,
  Phone,
  CheckCircle2,
  Factory,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";

const rfqSchema = z.object({
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(5).max(30),
  email: z.string().trim().email().max(255).optional().or(z.literal("")),
  company: z.string().trim().min(1).max(120),
  city: z.string().trim().min(1).max(120),
});

interface IndustrialRFQFormProps {
  prefilledNote?: string;
}

export function IndustrialRFQForm({ prefilledNote }: IndustrialRFQFormProps) {
  const { lang } = useI18n();
  const [busy, setBusy] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [facilityType, setFacilityType] = useState("Factory / Production Line");
  const [city, setCity] = useState("10th of Ramadan / 6th of October");
  const [voltage, setVoltage] = useState("380V 3-Phase");
  const [scope, setScope] = useState<"supply_install" | "supply_only">("supply_install");
  const [budget, setBudget] = useState("");
  const [notes, setNotes] = useState("");
  const [categories, setCategories] = useState<string[]>([
    "Voltage Stabilizer",
    "UPS System",
    "PLC Control Panel",
  ]);

  const [boqFile, setBoqFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (prefilledNote) {
      setNotes(prefilledNote);
    }
  }, [prefilledNote]);

  const toggleCategory = (c: string) => {
    setCategories((prev) =>
      prev.includes(c) ? prev.filter((item) => item !== c) : [...prev, c]
    );
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error(
        lang === "ar"
          ? "حجم الملف يتجاوز 10 ميجابايت"
          : "File exceeds 10MB limit"
      );
      return;
    }
    setBoqFile(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = rfqSchema.safeParse({
      name,
      phone,
      email: email || undefined,
      company: company || city,
      city,
    });

    if (!parsed.success) {
      toast.error(
        lang === "ar"
          ? "يرجى التأكد من كتابة الاسم ورقم الهاتف واسم الشركة والمدينة"
          : "Please complete all required fields"
      );
      return;
    }

    setBusy(true);
    let fileUrl: string | null = null;
    let fileName: string | null = null;

    if (boqFile) {
      try {
        const ext = boqFile.name.split(".").pop() || "pdf";
        const cleanName = `rfq_${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
        const filePath = `inquiries/rfq/${cleanName}`;
        const { error: uploadError } = await supabase.storage
          .from("inquiry-attachments")
          .upload(filePath, boqFile, { cacheControl: "3600", upsert: false });

        if (!uploadError) {
          const { data: urlData } = supabase.storage
            .from("inquiry-attachments")
            .getPublicUrl(filePath);
          fileUrl = urlData.publicUrl;
          fileName = boqFile.name;
        }
      } catch (err) {
        console.warn("RFQ file upload error:", err);
      }
    }

    const formattedMessage = [
      `=== INDUSTRIAL PRODUCTS & MACHINERY RFQ ===`,
      `Contact Name: ${name}`,
      `Company / Factory: ${company || "N/A"}`,
      `Phone: ${phone}`,
      email ? `Email: ${email}` : null,
      `Facility Type: ${facilityType}`,
      `Industrial Zone / City: ${city}`,
      `Voltage Standard: ${voltage}`,
      `Scope: ${scope === "supply_install" ? "Supply + Commissioning / Installation" : "Equipment Supply Only"}`,
      categories.length > 0 ? `Interested Categories: ${categories.join(", ")}` : null,
      budget ? `Approx. Budget: ${budget}` : null,
      notes ? `Specifications / Notes: ${notes}` : null,
      fileUrl ? `BOQ / Spec Sheet: ${fileUrl} (${fileName})` : null,
    ]
      .filter(Boolean)
      .join("\n");

    try {
      const { data: userRes } = await supabase.auth.getUser();
      const { error } = await supabase.from("inquiries").insert({
        user_id: userRes?.user?.id || null,
        kind: "industrial_quote",
        sector: "smart-industrial",
        name,
        email: email || `${phone.replace(/\D/g, "")}@rfq.ysmed.com`,
        phone,
        company: `${company || facilityType} - ${city}`,
        message: formattedMessage,
        status: "new",
        file_url: fileUrl,
        file_name: fileName,
      });

      if (error) throw error;

      const ref = `YSM-IND-${Date.now().toString().slice(-6)}`;
      setSubmittedRef(ref);
      toast.success(
        lang === "ar"
          ? `تم إرسال طلب عرض السعر بنجاح! كود الطلب: ${ref}`
          : `RFQ submitted! Reference: ${ref}`
      );
    } catch (err) {
      console.error(err);
      toast.error(
        lang === "ar"
          ? "تعذر إرسال الطلب، يرجى التواصل عبر الواتساب"
          : "Failed to submit RFQ. Please contact us on WhatsApp."
      );
    } finally {
      setBusy(false);
    }
  };

  const whatsappLink = `https://wa.me/201276477831?text=${encodeURIComponent(
    `Hello YSMED Industrial! I would like an official RFQ for ${categories.join(", ")} (${voltage}) for ${company || facilityType} in ${city}. Name: ${name || "Client"}, Phone: ${phone || ""}.`
  )}`;

  return (
    <section id="rfq" className="py-16 scroll-mt-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="glass rounded-3xl p-6 sm:p-10 border border-border/80 shadow-2xl backdrop-blur-2xl text-start">
          <div className="text-center max-w-2xl mx-auto space-y-2 mb-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1 text-xs font-bold text-primary shadow-glow">
              <FileText className="size-3.5" />
              <span>
                {lang === "ar"
                  ? "طلب عرض سعر رسمي (B2B RFQ)"
                  : "Official Request for Quotation (RFQ)"}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
              {lang === "ar"
                ? "اطلب عرض سعر فني ومالي معتمد لمنشأتك"
                : "Request an Official Technical & Financial Quotation"}
            </h2>

            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {lang === "ar"
                ? "شارك تفاصيل المعدات أو جدول الكميات (BOQ) وسيقوم مهندسو المبيعات الصناعية بإعداد عرض سعر مختوم خلال 24 ساعة عمل."
                : "Share your equipment requirements or BOQ and our industrial sales engineers will issue a stamped quotation within 24 business hours."}
            </p>
          </div>

          {submittedRef ? (
            <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/10 p-8 text-center space-y-4 max-w-lg mx-auto my-6">
              <CheckCircle2 className="size-14 text-emerald-400 mx-auto" />
              <h3 className="text-xl font-bold text-foreground">
                {lang === "ar" ? "تم استلام طلب عرض السعر بنجاح!" : "RFQ Received Successfully!"}
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {lang === "ar"
                  ? `كود المتابعة الخاص بطلبك هو [${submittedRef}]. سيتواصل معك مهندس المبيعات الصناعية لتأكيد المواصفات وإرسال العرض الرسمي.`
                  : `Your reference code is [${submittedRef}]. Our industrial engineering team will reach out shortly with your formal proposal.`}
              </p>
              <Button
                onClick={() => setSubmittedRef(null)}
                variant="outline"
                size="sm"
                className="rounded-xl text-xs font-bold"
              >
                {lang === "ar" ? "إرسال طلب آخر" : "Submit Another RFQ"}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1.5">
                    {lang === "ar" ? "الاسم الكامل *" : "Full Name *"}
                  </label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={lang === "ar" ? "م. محمد علي" : "e.g. Eng. Ahmed Ali"}
                    className="w-full rounded-xl border border-input bg-surface/80 p-3 text-xs text-foreground outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1.5">
                    {lang === "ar" ? "الشركة / المصنع *" : "Company / Factory *"}
                  </label>
                  <input
                    required
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder={lang === "ar" ? "اسم المنشأة" : "Company name"}
                    className="w-full rounded-xl border border-input bg-surface/80 p-3 text-xs text-foreground outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1.5">
                    {lang === "ar" ? "الهاتف / واتساب *" : "Phone / WhatsApp *"}
                  </label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01xxxxxxxxx"
                    className="w-full rounded-xl border border-input bg-surface/80 p-3 text-xs text-foreground outline-none focus:border-primary font-mono"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1.5">
                    {lang === "ar" ? "البريد الإلكتروني" : "Work Email"}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="procurement@company.com"
                    className="w-full rounded-xl border border-input bg-surface/80 p-3 text-xs text-foreground outline-none focus:border-primary"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1.5">
                    {lang === "ar" ? "نوع المنشأة" : "Facility Type"}
                  </label>
                  <select
                    value={facilityType}
                    onChange={(e) => setFacilityType(e.target.value)}
                    className="w-full rounded-xl border border-input bg-surface/80 p-3 text-xs font-medium text-foreground outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="Factory / Production Line">{lang === "ar" ? "مصنع / خط إنتاج" : "Factory / Production Line"}</option>
                    <option value="Workshop / Fabrication">{lang === "ar" ? "ورشة / تشكيل معادن" : "Workshop / Fabrication"}</option>
                    <option value="Warehouse / Packaging">{lang === "ar" ? "مخزن / تعبئة وتغليف" : "Warehouse / Packaging"}</option>
                    <option value="Hospital / Lab">{lang === "ar" ? "مستشفى / معمل طبي" : "Hospital / Lab"}</option>
                    <option value="Farm / Aquaculture">{lang === "ar" ? "مزرعة / استزراع" : "Farm / Aquaculture"}</option>
                    <option value="Contractor / Tender">{lang === "ar" ? "مقاول / مناقصة" : "Contractor / Tender"}</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-foreground block mb-1.5">
                    {lang === "ar" ? "المنطقة الصناعية / المدينة *" : "Industrial Zone / City *"}
                  </label>
                  <input
                    required
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={lang === "ar" ? "العاشر، أكتوبر، السادات..." : "10th of Ramadan, October..."}
                    className="w-full rounded-xl border border-input bg-surface/80 p-3 text-xs text-foreground outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-foreground block mb-1.5">
                    {lang === "ar" ? "معيار الجهد الكهربائي" : "Voltage Standard"}
                  </label>
                  <select
                    value={voltage}
                    onChange={(e) => setVoltage(e.target.value)}
                    className="w-full rounded-xl border border-input bg-surface/80 p-3 text-xs font-medium text-foreground outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="380V 3-Phase">380V 3-Phase</option>
                    <option value="220V 1-Phase">220V 1-Phase</option>
                    <option value="Hybrid (Solar + Grid + Gen)">Hybrid (Solar + Grid + Gen)</option>
                  </select>
                </div>
              </div>

              {/* Scope */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  onClick={() => setScope("supply_install")}
                  className={`flex items-center gap-3 rounded-2xl p-3.5 border cursor-pointer transition-all ${
                    scope === "supply_install"
                      ? "bg-primary/20 border-primary ring-1 ring-primary shadow-glow"
                      : "bg-surface/60 border-border hover:border-primary/50"
                  }`}
                >
                  <Wrench className="size-5 text-primary shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-foreground">
                      {lang === "ar"
                        ? "توريد + تركيب وتشغيل ميداني (موصى به)"
                        : "Supply + On-Site Commissioning"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {lang === "ar"
                        ? "شامل الفحص والتوصيل والاختبار وتدريب الفريق"
                        : "Includes hookup, load testing & operator training"}
                    </p>
                  </div>
                </div>

                <div
                  onClick={() => setScope("supply_only")}
                  className={`flex items-center gap-3 rounded-2xl p-3.5 border cursor-pointer transition-all ${
                    scope === "supply_only"
                      ? "bg-primary/20 border-primary ring-1 ring-primary shadow-glow"
                      : "bg-surface/60 border-border hover:border-primary/50"
                  }`}
                >
                  <Factory className="size-5 text-gold shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-foreground">
                      {lang === "ar" ? "توريد المعدات فقط" : "Equipment Supply Only"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {lang === "ar"
                        ? "شحن مباشر مع الكتالوج ومخططات التوصيل"
                        : "Direct delivery with datasheets & wiring schematics"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Equipment Checkboxes */}
              <div>
                <label className="text-xs font-bold text-foreground block mb-2">
                  {lang === "ar" ? "فئات المنتجات المطلوبة:" : "Equipment Categories Needed:"}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    "Voltage Stabilizer",
                    "UPS System",
                    "PLC Control Panel",
                    "VFD Inverter",
                    "Air Compressor",
                    "Welding Machine",
                    "Pump / Motor",
                    "Conveyor / Solar",
                  ].map((item) => {
                    const checked = categories.includes(item);
                    return (
                      <div
                        key={item}
                        onClick={() => toggleCategory(item)}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer text-xs transition-all ${
                          checked
                            ? "bg-primary/15 border-primary text-foreground font-bold"
                            : "bg-surface/50 border-border text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <div
                          className={`size-4 rounded flex items-center justify-center shrink-0 border ${
                            checked
                              ? "bg-primary border-primary text-background"
                              : "border-border"
                          }`}
                        >
                          {checked && <CheckCircle2 className="size-3.5 stroke-[3]" />}
                        </div>
                        <span className="truncate">{item}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Upload BOQ + Budget */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1.5">
                    {lang === "ar"
                      ? "إرفاق جدول الكميات / المواصفات (اختياري)"
                      : "Attach BOQ / Datasheet / Drawing (Optional)"}
                  </label>
                  {boqFile ? (
                    <div className="flex items-center justify-between rounded-xl bg-surface p-3 border border-primary/50 text-xs">
                      <div className="flex items-center gap-2 truncate">
                        <FileText className="size-4 text-primary shrink-0" />
                        <span className="truncate font-semibold text-foreground">
                          {boqFile.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setBoqFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = "";
                        }}
                        className="text-muted-foreground hover:text-destructive p-1"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border hover:border-primary bg-surface/40 p-3 text-xs text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                    >
                      <Upload className="size-4 text-primary" />
                      <span>
                        {lang === "ar"
                          ? "رفع PDF, XLSX, أو صورة (حتى 10MB)"
                          : "Upload PDF, XLSX, PNG, JPG (Max 10MB)"}
                      </span>
                    </div>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.xlsx,.xls,.docx,.png,.jpg,.jpeg,.webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-foreground block mb-1.5">
                    {lang === "ar" ? "الميزانية التقديرية (اختياري)" : "Estimated Budget (Optional)"}
                  </label>
                  <select
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full rounded-xl border border-input bg-surface/80 p-3 text-xs font-medium text-foreground outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="">
                      {lang === "ar"
                        ? "دع YSMED تقدم أفضل عرض سعر"
                        : "Request competitive YSMED proposal"}
                    </option>
                    <option value="25k - 75k EGP">25,000 – 75,000 EGP</option>
                    <option value="75k - 200k EGP">75,000 – 200,000 EGP</option>
                    <option value="200k - 500k EGP">200,000 – 500,000 EGP</option>
                    <option value="500k+ EGP">500,000+ EGP (Plant / Tender)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1.5">
                  {lang === "ar"
                    ? "تفاصيل الأحمال أو الماكينات المطلوبة"
                    : "Technical Specs, Quantities, or Notes"}
                  </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    lang === "ar"
                      ? "اذكر القدرات المطلوبة (kVA / kW / HP)، الكميات، أو موعد التسليم المطلوب..."
                      : "Include target capacities (kVA / kW / HP), quantities, or desired delivery timeline..."
                  }
                  className="w-full rounded-xl border border-input bg-surface/80 p-3 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                <Button
                  type="submit"
                  disabled={busy}
                  variant="hero"
                  size="lg"
                  className="w-full sm:flex-1 rounded-full font-bold shadow-glow text-sm flex items-center justify-center gap-2"
                >
                  <Send className="size-4" />
                  <span>
                    {busy
                      ? lang === "ar"
                        ? "جاري الإرسال..."
                        : "Submitting..."
                      : lang === "ar"
                      ? "إرسال طلب عرض السعر الرسمي"
                      : "Submit Official RFQ"}
                  </span>
                </Button>

                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 px-6 py-3 text-xs font-bold flex items-center justify-center gap-2 hover:bg-emerald-500/25 transition-colors shrink-0"
                >
                  <Phone className="size-4" />
                  <span>
                    {lang === "ar" ? "تواصل مباشر عبر الواتساب" : "WhatsApp Sales Desk"}
                  </span>
                </a>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
