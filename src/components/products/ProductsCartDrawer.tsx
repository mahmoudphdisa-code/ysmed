import { useState } from "react";
import {
  Trash2,
  Plus,
  Minus,
  ShoppingCart,
  CheckCircle2,
  ArrowRight,
  Send,
  Phone,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useIndustrialCart } from "@/hooks/useIndustrialCart";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ProductsCartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProductsCartDrawer({ isOpen, onClose }: ProductsCartDrawerProps) {
  const { lang } = useI18n();
  const {
    items,
    totalItems,
    subtotalEGP,
    originalSubtotalEGP,
    totalSavingsEGP,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useIndustrialCart();

  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [includeCommissioning, setIncludeCommissioning] = useState(true);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim()) {
      toast.error(
        lang === "ar"
          ? "يرجى إدخال الاسم ورقم الهاتف لتأكيد الطلب"
          : "Please enter your name and phone number"
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const itemsList = items
        .map(
          (i) =>
            `- ${i.titleEn}${i.sku ? ` [${i.sku}]` : ""} (${i.variantLabelEn || "Standard"}) × ${i.quantity} = ${(i.priceEGP * i.quantity).toLocaleString()} EGP`
        )
        .join("\n");

      const fullMessage = [
        `=== YSMED INDUSTRIAL PRODUCTS ORDER ===`,
        `Contact: ${customerName}`,
        companyName ? `Company / Factory: ${companyName}` : null,
        `Phone: ${customerPhone}`,
        customerAddress ? `Delivery Location: ${customerAddress}` : null,
        `Include Commissioning/Installation: ${includeCommissioning ? "YES" : "NO (Supply Only)"}`,
        notes ? `Notes: ${notes}` : null,
        `\n--- ORDER ITEMS (${totalItems} items) ---`,
        itemsList,
        `\nSubtotal (excl. VAT): ${subtotalEGP.toLocaleString()} EGP`,
        totalSavingsEGP > 0 ? `Bundle Savings: ${totalSavingsEGP.toLocaleString()} EGP` : null,
      ]
        .filter(Boolean)
        .join("\n");

      const { data: userRes } = await supabase.auth.getUser();
      const { error } = await supabase.from("inquiries").insert({
        user_id: userRes?.user?.id || null,
        kind: "industrial_order",
        sector: "smart-industrial",
        name: customerName,
        email: `${customerPhone.replace(/\D/g, "")}@order.ysmed.com`,
        phone: customerPhone,
        company: companyName || customerAddress,
        message: fullMessage,
        status: "new",
      });

      if (error) {
        console.error("Industrial cart order error:", error);
      }

      // Best-effort atomic stock decrement in Supabase
      try {
        const orderItemsPayload = items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
        }));
        const { error: rpcErr } = await supabase.rpc(
          "decrement_industrial_product_stock" as any,
          { order_items: orderItemsPayload }
        );
        if (rpcErr) {
          console.warn("Industrial stock auto-decrement warning:", rpcErr.message);
        }
      } catch (stockErr) {
        console.warn("Could not decrement industrial stock:", stockErr);
      }

      const ref = `YSM-PO-${Date.now().toString().slice(-6)}`;
      setOrderSuccess(ref);
      clearCart();
      toast.success(
        lang === "ar"
          ? `تم تسجيل طلب الشراء بنجاح! كود الطلب: ${ref}`
          : `Order submitted! Reference: ${ref}`
      );
    } catch (err) {
      console.error(err);
      toast.error(
        lang === "ar" ? "تعذر إرسال الطلب، يرجى المحاولة لاحقاً" : "Failed to submit order"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const whatsappUrl = () => {
    const summary = items
      .map((i) => `• ${i.titleEn} (${i.variantLabelEn || ""}) × ${i.quantity}`)
      .join("\n");
    return `https://wa.me/201276477831?text=${encodeURIComponent(
      `Hello YSMED Industrial! I would like to order:\n\n${summary}\n\nEst. Total: ${subtotalEGP.toLocaleString()} EGP\nCompany: ${companyName || "-"}\nName: ${customerName || "Customer"}\nPhone: ${customerPhone || ""}`
    )}`;
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side={lang === "ar" ? "left" : "right"}
        className="w-full sm:max-w-md bg-background/95 backdrop-blur-2xl border-border/80 p-0 flex flex-col justify-between"
      >
        <SheetHeader className="p-6 border-b border-border/40 text-start">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart className="size-5 text-primary" />
              <SheetTitle className="text-lg font-black text-foreground">
                {lang === "ar" ? "سلة الطلبات الصناعية" : "Order & RFQ Cart"}
              </SheetTitle>
              <span className="rounded-full bg-primary/20 px-2 py-0.5 text-xs font-bold text-primary">
                {totalItems}
              </span>
            </div>
            {items.length > 0 && !orderSuccess && (
              <button
                onClick={clearCart}
                className="text-xs text-muted-foreground hover:text-destructive transition-colors"
              >
                {lang === "ar" ? "إفراغ السلة" : "Clear all"}
              </button>
            )}
          </div>
          <SheetDescription className="text-xs text-muted-foreground mt-1">
            {lang === "ar"
              ? "مراجعة المعدات المختارة وتأكيد طلب التوريد أو عرض السعر الرسمي"
              : "Review selected equipment and confirm your purchase order or official RFQ"}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {orderSuccess ? (
            <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center space-y-4 my-8">
              <CheckCircle2 className="size-12 text-emerald-400 mx-auto" />
              <h3 className="text-lg font-bold text-foreground">
                {lang === "ar" ? "تم تسجيل طلبك بنجاح!" : "Order Received Successfully!"}
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {lang === "ar"
                  ? `كود متابعة الطلب: [${orderSuccess}]. سيتواصل معك قسم المبيعات الصناعية لتأكيد التوريد وإصدار الفاتورة أو العرض الرسمي.`
                  : `Your reference is [${orderSuccess}]. Our industrial sales team will contact you to confirm freight and invoicing.`}
              </p>
              <Button
                onClick={() => {
                  setOrderSuccess(null);
                  setIsCheckingOut(false);
                  onClose();
                }}
                variant="hero"
                size="sm"
                className="rounded-xl w-full text-xs font-bold"
              >
                {lang === "ar" ? "متابعة التصفح" : "Continue Browsing"}
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-16 space-y-3">
              <ShoppingCart className="size-12 text-muted-foreground/30 mx-auto" />
              <p className="text-sm font-bold text-foreground">
                {lang === "ar" ? "سلة الطلبات فارغة حالياً" : "Your order cart is empty"}
              </p>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                {lang === "ar"
                  ? "أضف منظمات الجهد أو أنظمة UPS أو الماكينات الصناعية من الكتالوج."
                  : "Browse stabilizers, UPS units, PLC panels, and industrial machinery to add items."}
              </p>
              <Button
                onClick={onClose}
                variant="outline"
                size="sm"
                className="rounded-xl text-xs mt-2"
              >
                {lang === "ar" ? "تصفح المنتجات" : "Browse Catalog"}
              </Button>
            </div>
          ) : isCheckingOut ? (
            <form onSubmit={handleOrderSubmit} className="space-y-4 text-start">
              <div className="flex items-center justify-between pb-2 border-b border-border/40">
                <span className="text-xs font-bold text-primary uppercase tracking-wider">
                  {lang === "ar" ? "بيانات التوريد والشركة" : "Company & Delivery Details"}
                </span>
                <button
                  type="button"
                  onClick={() => setIsCheckingOut(false)}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  {lang === "ar" ? "رجوع للسلة" : "Back to Items"}
                </button>
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  {lang === "ar" ? "الاسم بالكامل *" : "Full Name *"}
                </label>
                <input
                  required
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-input bg-surface/80 p-2.5 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  {lang === "ar" ? "اسم الشركة / المصنع" : "Company / Factory Name"}
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full rounded-xl border border-input bg-surface/80 p-2.5 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  {lang === "ar" ? "رقم الهاتف / واتساب *" : "Phone / WhatsApp *"}
                </label>
                <input
                  required
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="01xxxxxxxxx"
                  className="w-full rounded-xl border border-input bg-surface/80 p-2.5 text-xs text-foreground outline-none focus:border-primary font-mono"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  {lang === "ar" ? "المنطقة الصناعية / العنوان" : "Delivery City / Industrial Zone"}
                </label>
                <input
                  type="text"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder={lang === "ar" ? "العاشر من رمضان، 6 أكتوبر..." : "10th of Ramadan, New Cairo..."}
                  className="w-full rounded-xl border border-input bg-surface/80 p-2.5 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl bg-surface/60 p-3 border border-border/50">
                <div>
                  <p className="text-xs font-bold text-foreground">
                    {lang === "ar" ? "إضافة التركيب والتشغيل الميداني؟" : "Include Installation & Testing?"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {lang === "ar"
                      ? "توصيل وتشغيل بواسطة مهندسي YSMED"
                      : "Commissioned on-site by YSMED engineers"}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={includeCommissioning}
                  onChange={(e) => setIncludeCommissioning(e.target.checked)}
                  className="size-4 accent-primary rounded cursor-pointer"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  {lang === "ar" ? "ملاحظات فنية أو ضريبية" : "Technical / Invoicing Notes"}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-input bg-surface/80 p-2.5 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                variant="hero"
                size="lg"
                className="w-full rounded-xl font-bold shadow-glow text-xs flex items-center justify-center gap-2"
              >
                <Send className="size-4" />
                <span>
                  {isSubmitting
                    ? lang === "ar"
                      ? "جاري التسجيل..."
                      : "Submitting..."
                    : lang === "ar"
                    ? `تأكيد الطلب (${subtotalEGP.toLocaleString()} ج.م)`
                    : `Confirm Order (${subtotalEGP.toLocaleString()} EGP)`}
                </span>
              </Button>

              <a
                href={whatsappUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 p-2.5 text-xs font-bold hover:bg-emerald-500/25 transition-colors"
              >
                <Phone className="size-4" />
                <span>{lang === "ar" ? "تأكيد سريع عبر الواتساب" : "Confirm via WhatsApp"}</span>
              </a>
            </form>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="glass rounded-2xl p-3 border border-border/60 bg-surface/40 flex items-center gap-3"
              >
                <img
                  src={item.image}
                  alt={item.titleEn}
                  className="size-16 rounded-xl object-cover bg-surface border border-border/50 shrink-0"
                />
                <div className="flex-1 min-w-0 text-start">
                  <h4 className="font-bold text-xs text-foreground truncate">
                    {lang === "ar" ? item.titleAr : item.titleEn}
                  </h4>
                  {(item.variantLabelEn || item.variantLabelAr) && (
                    <p className="text-[10px] text-primary truncate mt-0.5">
                      {lang === "ar" ? item.variantLabelAr : item.variantLabelEn}
                    </p>
                  )}
                  <div className="flex items-center justify-between mt-2">
                    <span className="font-black text-xs text-foreground">
                      {(item.priceEGP * item.quantity).toLocaleString()}{" "}
                      {lang === "ar" ? "ج.م" : "EGP"}
                    </span>
                    <div className="flex items-center gap-1 rounded-lg bg-surface border border-border/60 px-1 py-0.5">
                      <button
                        onClick={() => updateQuantity(item.id, -1)}
                        className="p-1 text-muted-foreground hover:text-foreground"
                      >
                        <Minus className="size-3" />
                      </button>
                      <span className="px-1.5 text-xs font-bold text-foreground">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.id, 1)}
                        className="p-1 text-muted-foreground hover:text-foreground"
                      >
                        <Plus className="size-3" />
                      </button>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => removeFromCart(item.id, lang)}
                  className="p-2 text-muted-foreground hover:text-destructive transition-colors shrink-0"
                  aria-label="Remove item"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && !orderSuccess && !isCheckingOut && (
          <SheetFooter className="p-6 border-t border-border/40 bg-surface/50 space-y-3">
            <div className="space-y-1.5 w-full text-xs">
              <div className="flex items-center justify-between text-muted-foreground">
                <span>{lang === "ar" ? "المجموع قبل الخصم:" : "List Subtotal:"}</span>
                <span className="font-semibold text-foreground">
                  {originalSubtotalEGP.toLocaleString()} {lang === "ar" ? "ج.م" : "EGP"}
                </span>
              </div>
              {totalSavingsEGP > 0 && (
                <div className="flex items-center justify-between text-gold font-bold">
                  <span>{lang === "ar" ? "الخصم:" : "Total Savings:"}</span>
                  <span>
                    -{totalSavingsEGP.toLocaleString()} {lang === "ar" ? "ج.م" : "EGP"}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-sm font-black pt-2 border-t border-border/40">
                <span className="text-foreground">
                  {lang === "ar" ? "الإجمالي التقديري:" : "Estimated Total:"}
                </span>
                <span className="text-base text-primary">
                  {subtotalEGP.toLocaleString()} {lang === "ar" ? "ج.م" : "EGP"}
                </span>
              </div>
            </div>

            <Button
              onClick={() => setIsCheckingOut(true)}
              variant="hero"
              size="lg"
              className="w-full rounded-xl font-bold shadow-glow text-xs flex items-center justify-center gap-2"
            >
              <span>
                {lang === "ar"
                  ? "متابعة تأكيد الطلب أو عرض السعر"
                  : "Proceed to Order / RFQ"}
              </span>
              <ArrowRight className="size-4 rtl:rotate-180" />
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
