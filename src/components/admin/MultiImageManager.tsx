import { useState, useRef } from "react";
import { toast } from "sonner";
import {
  Plus,
  Upload,
  Link as LinkIcon,
  X,
  Star,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  Loader2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

interface MultiImageManagerProps {
  images: string[];
  onChange: (images: string[]) => void;
  storageFolder: string; // e.g. "products" or "industrial-products"
  label?: string;
}

export function MultiImageManager({
  images,
  onChange,
  storageFolder,
  label,
}: MultiImageManagerProps) {
  const { lang } = useI18n();
  const [addMode, setAddMode] = useState<"upload" | "url">("upload");
  const [urlDraft, setUrlDraft] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) {
      toast.error(
        lang === "ar"
          ? "يرجى اختيار ملفات صور صالحة (PNG, JPG, WEBP)"
          : "Please select valid image files (PNG, JPG, WEBP)"
      );
      return;
    }

    const oversized = files.find((f) => f.size > 5 * 1024 * 1024);
    if (oversized) {
      toast.error(
        lang === "ar"
          ? `الصورة "${oversized.name}" أكبر من الحد الأقصى (5 ميجابايت)`
          : `"${oversized.name}" exceeds the 5MB limit`
      );
      return;
    }

    setUploading(true);
    const uploadedUrls: string[] = [];

    try {
      for (const file of files) {
        const ext = file.name.split(".").pop() || "jpg";
        const cleanName = `img_${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
        const filePath = `${storageFolder}/${cleanName}`;

        const { error: uploadError } = await supabase.storage
          .from("inquiry-attachments")
          .upload(filePath, file, { cacheControl: "3600", upsert: true });

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from("inquiry-attachments")
          .getPublicUrl(filePath);

        if (urlData?.publicUrl) {
          uploadedUrls.push(urlData.publicUrl);
        }
      }

      if (uploadedUrls.length > 0) {
        onChange([...images, ...uploadedUrls]);
        toast.success(
          lang === "ar"
            ? uploadedUrls.length === 1
              ? "تم رفع الصورة وإضافتها بنجاح!"
              : `تم رفع ${uploadedUrls.length} صور بنجاح!`
            : uploadedUrls.length === 1
            ? "Image uploaded and added!"
            : `${uploadedUrls.length} images uploaded and added!`
        );
      }
    } catch (err) {
      console.error("Multi-image upload error:", err);
      toast.error(
        err instanceof Error
          ? err.message
          : lang === "ar"
          ? "حدث خطأ أثناء رفع الصور"
          : "Error uploading images"
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) return;
    if (!/^https?:\/\/.+|^data:image\/.+|^\/.+/.test(trimmed)) {
      toast.error(
        lang === "ar"
          ? "يرجى إدخال رابط صورة صحيح يبدأ بـ https://"
          : "Please enter a valid image URL starting with https://"
      );
      return;
    }
    if (images.includes(trimmed)) {
      toast.info(lang === "ar" ? "هذه الصورة مضافة بالفعل" : "This image is already added");
      return;
    }
    onChange([...images, trimmed]);
    setUrlDraft("");
    toast.success(lang === "ar" ? "تمت إضافة الصورة بنجاح" : "Image URL added");
  };

  const removeAt = (idx: number) => {
    onChange(images.filter((_, i) => i !== idx));
  };

  const moveImage = (from: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    const [moved] = next.splice(from, 1);
    if (moved !== undefined) {
      next.splice(to, 0, moved);
      onChange(next);
    }
  };

  const setAsMain = (idx: number) => {
    if (idx === 0) return;
    moveImage(idx, 0);
  };

  return (
    <div className="space-y-3">
      {/* Header Label */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <ImageIcon className="size-3.5 text-primary" />
          <span>
            {label ??
              (lang === "ar"
                ? "صور المنتج (اختياري — يمكنك إضافة أكثر من صورة)"
                : "Product Images (Optional — multiple supported)")}
          </span>
          <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-bold text-muted-foreground border border-border">
            {images.length}
          </span>
        </label>

        {images.length > 0 && (
          <span className="text-[10px] text-muted-foreground">
            {lang === "ar"
              ? "الصورة الأولى تظهر كصورة رئيسية"
              : "First image is used as the main thumbnail"}
          </span>
        )}
      </div>

      {/* Add Image Tab Box */}
      <div className="rounded-2xl border border-border/70 bg-surface/50 p-3 space-y-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAddMode("upload")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold transition-all border ${
              addMode === "upload"
                ? "bg-primary text-background border-primary shadow-glow"
                : "bg-surface border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            <Upload className="size-3" />
            <span>{lang === "ar" ? "إضافة صورة (رفع)" : "Add Image (Upload)"}</span>
          </button>

          <button
            type="button"
            onClick={() => setAddMode("url")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold transition-all border ${
              addMode === "url"
                ? "bg-primary text-background border-primary shadow-glow"
                : "bg-surface border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            <LinkIcon className="size-3" />
            <span>{lang === "ar" ? "إضافة رابط" : "Add by URL"}</span>
          </button>
        </div>

        {addMode === "upload" ? (
          <div className="flex items-center gap-2">
            <label className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-dashed border-primary/50 bg-primary/5 hover:bg-primary/10 px-4 py-3 text-xs font-semibold text-primary cursor-pointer transition-colors">
              {uploading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>{lang === "ar" ? "جاري رفع الصور..." : "Uploading images..."}</span>
                </>
              ) : (
                <>
                  <Plus className="size-4" />
                  <span>
                    {lang === "ar"
                      ? "اضغط لاختيار صورة أو عدة صور (اختياري • حتى 5MB للصورة)"
                      : "Click to select one or multiple images (Optional • max 5MB each)"}
                  </span>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                disabled={uploading}
                onChange={(e) => handleUploadFiles(e.target.files)}
                className="hidden"
              />
            </label>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <input
              type="url"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddUrl();
                }
              }}
              placeholder="https://example.com/product-photo.jpg"
              className="flex-1 rounded-xl border border-input bg-surface px-3 py-2 text-xs text-foreground outline-none focus:border-primary font-mono"
              dir="ltr"
            />
            <Button
              type="button"
              size="sm"
              variant="hero"
              onClick={handleAddUrl}
              className="rounded-xl text-xs px-3.5 shrink-0"
            >
              <Plus className="size-3.5 me-1" />
              <span>{lang === "ar" ? "إضافة" : "Add"}</span>
            </Button>
          </div>
        )}
      </div>

      {/* Images Gallery Grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {images.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className={`group relative overflow-hidden rounded-xl border bg-surface aspect-square ${
                idx === 0 ? "border-primary ring-1 ring-primary/40" : "border-border/80"
              }`}
            >
              <img
                src={url}
                alt={`Product ${idx + 1}`}
                className="h-full w-full object-cover"
              />

              {/* Main Badge */}
              {idx === 0 && (
                <span className="absolute top-1.5 start-1.5 rounded-md bg-primary px-1.5 py-0.5 text-[9px] font-black text-background shadow">
                  {lang === "ar" ? "الرئيسية" : "MAIN"}
                </span>
              )}

              {/* Remove Button */}
              <button
                type="button"
                onClick={() => removeAt(idx)}
                title={lang === "ar" ? "حذف الصورة" : "Remove image"}
                className="absolute top-1.5 end-1.5 flex size-6 items-center justify-center rounded-full bg-black/75 text-white hover:bg-destructive transition-colors"
              >
                <X className="size-3.5" />
              </button>

              {/* Bottom Reorder & Set Main Bar */}
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-black/75 px-1.5 py-1 backdrop-blur-sm">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveImage(idx, idx - 1)}
                  title={lang === "ar" ? "تحريك للأمام" : "Move left"}
                  className="p-0.5 text-white/80 hover:text-white disabled:opacity-30"
                >
                  <ChevronLeft className="size-3.5 rtl:rotate-180" />
                </button>

                {idx !== 0 ? (
                  <button
                    type="button"
                    onClick={() => setAsMain(idx)}
                    title={lang === "ar" ? "تعيين كصورة رئيسية" : "Set as main image"}
                    className="flex items-center gap-0.5 text-[9px] font-bold text-gold hover:underline"
                  >
                    <Star className="size-2.5" />
                    <span>{lang === "ar" ? "رئيسية" : "Main"}</span>
                  </button>
                ) : (
                  <span className="text-[9px] font-bold text-primary">#1</span>
                )}

                <button
                  type="button"
                  disabled={idx === images.length - 1}
                  onClick={() => moveImage(idx, idx + 1)}
                  title={lang === "ar" ? "تحريك للخلف" : "Move right"}
                  className="p-0.5 text-white/80 hover:text-white disabled:opacity-30"
                >
                  <ChevronRight className="size-3.5 rtl:rotate-180" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
