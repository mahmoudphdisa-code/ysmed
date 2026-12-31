import { useEffect, useRef, useState } from "react";
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  RemoveFormatting,
  Eye,
  Pencil,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import {
  FormattedDescription,
  normalizeDescriptionToHtml,
  plainTextToRichHtml,
  sanitizeRichHtml,
} from "@/components/ui/FormattedDescription";

interface RichDescriptionEditorProps {
  value: string;
  onChange: (htmlValue: string) => void;
  dir: "rtl" | "ltr";
  placeholder?: string;
  label?: string;
}

export function RichDescriptionEditor({
  value,
  onChange,
  dir,
  placeholder,
  label,
}: RichDescriptionEditorProps) {
  const { lang } = useI18n();
  const editorRef = useRef<HTMLDivElement>(null);
  const lastEmittedRef = useRef<string>("");
  const debounceTimerRef = useRef<number | null>(null);
  const [previewMode, setPreviewMode] = useState(false);

  // Sync external value changes (switching products, resetting form, or returning from Preview)
  // without jumping caret during active typing
  useEffect(() => {
    if (previewMode) return;
    const el = editorRef.current;
    if (!el) return;

    const needsHydrate =
      value !== lastEmittedRef.current ||
      (el.innerHTML === "" && value.trim() !== "");

    if (needsHydrate) {
      el.innerHTML = normalizeDescriptionToHtml(value);
      lastEmittedRef.current = value;
    }
  }, [value, previewMode]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const flushChange = (sanitize = true) => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const el = editorRef.current;
    if (!el) return;
    const raw = el.innerHTML;
    const textOnly = (el.textContent || "").replace(/\u200B/g, "").trim();
    const next = textOnly === "" ? "" : sanitize ? sanitizeRichHtml(raw) : raw;
    lastEmittedRef.current = next;
    onChange(next);
  };

  // Debounce typing/deleting so Android keyboards and fast backspace stay lag-free
  const emitChangeDebounced = () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      flushChange(true);
    }, 150);
  };

  const emitChange = () => {
    flushChange(true);
  };

  const execCommand = (cmd: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(cmd, false);
    emitChange();
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const htmlData = e.clipboardData.getData("text/html");
    const plainData = e.clipboardData.getData("text/plain");

    // Preserve Word / Google Docs / ChatGPT / web rich formatting safely
    let toInsert = "";
    if (htmlData && /<(?:b|strong|i|em|u|ul|ol|li|p|div|h[1-4]|br)\b/i.test(htmlData)) {
      toInsert = sanitizeRichHtml(htmlData);
    } else if (plainData) {
      toInsert = plainTextToRichHtml(plainData);
    }

    if (!toInsert) return;

    const inserted = document.execCommand("insertHTML", false, toInsert);
    if (!inserted && editorRef.current) {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        range.deleteContents();
        const frag = range.createContextualFragment(toInsert);
        range.insertNode(frag);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      } else {
        editorRef.current.innerHTML += toInsert;
      }
    }

    emitChange();
  };

  const handleClearFormatting = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed) {
      document.execCommand("removeFormat", false);
    } else {
      const plain = el.innerText || "";
      el.innerHTML = plainTextToRichHtml(plain);
    }
    emitChange();
  };

  const isEmpty =
    !value ||
    value
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim() === "";

  const toolbarBtn =
    "inline-flex size-7 items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-surface hover:text-foreground cursor-pointer";

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="text-xs font-semibold text-foreground block">{label}</label>
      )}

      <div className="overflow-hidden rounded-xl border border-input bg-surface/80 focus-within:border-primary transition-colors">
        {/* Formatting Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-1 border-b border-border/60 bg-background/60 px-2 py-1.5">
          <div className="flex flex-wrap items-center gap-0.5">
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                execCommand("bold");
              }}
              disabled={previewMode}
              title={lang === "ar" ? "خط عريض (Ctrl+B)" : "Bold (Ctrl+B)"}
              className={`${toolbarBtn} disabled:opacity-40`}
            >
              <Bold className="size-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                execCommand("italic");
              }}
              disabled={previewMode}
              title={lang === "ar" ? "خط مائل (Ctrl+I)" : "Italic (Ctrl+I)"}
              className={`${toolbarBtn} disabled:opacity-40`}
            >
              <Italic className="size-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                execCommand("underline");
              }}
              disabled={previewMode}
              title={lang === "ar" ? "تسطير (Ctrl+U)" : "Underline (Ctrl+U)"}
              className={`${toolbarBtn} disabled:opacity-40`}
            >
              <Underline className="size-3.5" />
            </button>

            <span className="mx-1 h-4 w-px bg-border/80" />

            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                execCommand("insertUnorderedList");
              }}
              disabled={previewMode}
              title={lang === "ar" ? "قائمة نقطية" : "Bullet List"}
              className={`${toolbarBtn} disabled:opacity-40`}
            >
              <List className="size-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                execCommand("insertOrderedList");
              }}
              disabled={previewMode}
              title={lang === "ar" ? "قائمة مرقمة" : "Numbered List"}
              className={`${toolbarBtn} disabled:opacity-40`}
            >
              <ListOrdered className="size-3.5" />
            </button>

            <span className="mx-1 h-4 w-px bg-border/80" />

            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleClearFormatting();
              }}
              disabled={previewMode}
              title={lang === "ar" ? "مسح التنسيق" : "Clear Formatting"}
              className={`${toolbarBtn} disabled:opacity-40`}
            >
              <RemoveFormatting className="size-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!previewMode) flushChange(true);
              setPreviewMode((p) => !p);
            }}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition-all cursor-pointer ${
              previewMode
                ? "border-primary/50 bg-primary/15 text-primary"
                : "border-border/70 bg-surface text-muted-foreground hover:text-foreground"
            }`}
          >
            {previewMode ? (
              <>
                <Pencil className="size-3" />
                <span>{lang === "ar" ? "تعديل" : "Edit"}</span>
              </>
            ) : (
              <>
                <Eye className="size-3" />
                <span>{lang === "ar" ? "معاينة" : "Preview"}</span>
              </>
            )}
          </button>
        </div>

        {/* Editor / Live Preview Body */}
        {previewMode ? (
          <div
            dir={dir}
            className="min-h-[140px] max-h-[300px] overflow-y-auto p-3 text-xs text-muted-foreground"
          >
            {isEmpty ? (
              <span className="italic opacity-60">
                {lang === "ar" ? "لا يوجد وصف بعد..." : "No description yet..."}
              </span>
            ) : (
              <FormattedDescription content={value} />
            )}
          </div>
        ) : (
          <div className="relative">
            {isEmpty && placeholder && (
              <div
                dir={dir}
                className="pointer-events-none absolute inset-x-3 top-3 text-xs text-muted-foreground/60 select-none"
              >
                {placeholder}
              </div>
            )}
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              dir={dir}
              onInput={emitChangeDebounced}
              onPaste={handlePaste}
              onBlur={emitChange}
              className="rich-description min-h-[140px] max-h-[300px] overflow-y-auto p-3 text-xs text-foreground outline-none"
            />
          </div>
        )}
      </div>

      <p className="text-[10px] text-muted-foreground">
        {lang === "ar"
          ? "يدعم اللصق المباشر مع الحفاظ على الخط العريض، القوائم النقطية، المسافات، والأسطر الجديدة."
          : "Paste directly from Word, ChatGPT, or web — keeps bold, bullets, spaces & line breaks."}
      </p>
    </div>
  );
}
