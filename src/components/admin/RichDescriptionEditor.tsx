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
  Highlighter,
  Link as LinkIcon,
  Unlink,
  Type,
  Check,
  X,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import {
  FormattedDescription,
  normalizeDescriptionToHtml,
  plainTextToRichHtml,
  sanitizeRichHtml,
  sanitizeSafeUrl,
} from "@/components/ui/FormattedDescription";

interface RichDescriptionEditorProps {
  value: string;
  onChange: (htmlValue: string) => void;
  dir: "rtl" | "ltr";
  placeholder?: string;
  label?: string;
}

type HighlightColor = "yellow" | "cyan" | "green" | "pink";
type TextSize = "sm" | "base" | "lg" | "xl";

const HIGHLIGHT_OPTIONS: { id: HighlightColor; bg: string; labelEn: string; labelAr: string }[] = [
  { id: "yellow", bg: "#fde047", labelEn: "Yellow", labelAr: "أصفر" },
  { id: "cyan", bg: "#67e8f9", labelEn: "Cyan", labelAr: "سماوي" },
  { id: "green", bg: "#86efac", labelEn: "Green", labelAr: "أخضر" },
  { id: "pink", bg: "#f9a8d4", labelEn: "Pink", labelAr: "وردي" },
];

const SIZE_OPTIONS: { id: TextSize; labelEn: string; labelAr: string }[] = [
  { id: "sm", labelEn: "Small", labelAr: "صغير" },
  { id: "base", labelEn: "Normal", labelAr: "عادي" },
  { id: "lg", labelEn: "Large", labelAr: "كبير" },
  { id: "xl", labelEn: "Heading", labelAr: "عنوان" },
];

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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
  const savedRangeRef = useRef<Range | null>(null);

  const [previewMode, setPreviewMode] = useState(false);
  const [showHighlightMenu, setShowHighlightMenu] = useState(false);
  const [showLinkPanel, setShowLinkPanel] = useState(false);
  const [linkUrl, setLinkUrl] = useState("https://");
  const [linkText, setLinkText] = useState("");
  const [linkError, setLinkError] = useState("");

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

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (savedRangeRef.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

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

  const wrapSelectionWithHtml = (openTag: string, closeTag: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    if (!el.contains(range.commonAncestorContainer)) return;

    if (range.collapsed) {
      const sample = lang === "ar" ? "نص" : "text";
      document.execCommand("insertHTML", false, `${openTag}${sample}${closeTag}`);
      emitChange();
      return;
    }

    const fragment = range.cloneContents();
    const temp = document.createElement("div");
    temp.appendChild(fragment);
    const innerHtml = sanitizeRichHtml(temp.innerHTML) || escapeHtmlText(range.toString());
    document.execCommand("insertHTML", false, `${openTag}${innerHtml}${closeTag}`);
    emitChange();
  };

  const handleApplyTextSize = (size: TextSize) => {
    if (size === "base") {
      // Unwrap sizing inside selection by using normal span
      wrapSelectionWithHtml(`<span data-size="base">`, `</span>`);
    } else {
      wrapSelectionWithHtml(`<span data-size="${size}">`, `</span>`);
    }
  };

  const handleApplyHighlight = (color: HighlightColor) => {
    restoreSelection();
    wrapSelectionWithHtml(`<mark data-hl="${color}">`, `</mark>`);
    setShowHighlightMenu(false);
  };

  const handleRemoveHighlight = () => {
    restoreSelection();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      const ancestor =
        range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
          ? (range.commonAncestorContainer as HTMLElement)
          : range.commonAncestorContainer.parentElement;
      const markEl = ancestor?.closest("mark");
      if (markEl && editorRef.current?.contains(markEl)) {
        markEl.replaceWith(...Array.from(markEl.childNodes));
        emitChange();
      } else if (!range.collapsed) {
        const text = escapeHtmlText(range.toString());
        document.execCommand("insertHTML", false, text);
        emitChange();
      }
    }
    setShowHighlightMenu(false);
  };

  const handleOpenLinkPanel = () => {
    saveSelection();
    setLinkError("");
    const sel = window.getSelection();
    const selectedText = sel && !sel.isCollapsed ? sel.toString() : "";
    const anchor =
      sel?.anchorNode?.nodeType === Node.ELEMENT_NODE
        ? (sel.anchorNode as HTMLElement).closest("a")
        : sel?.anchorNode?.parentElement?.closest("a");

    setLinkText(anchor ? anchor.textContent || selectedText : selectedText);
    setLinkUrl(anchor?.getAttribute("href") || "https://");
    setShowHighlightMenu(false);
    setShowLinkPanel((v) => !v);
  };

  const handleInsertLink = () => {
    const trimmed = linkUrl.trim();
    const normalized =
      trimmed && !/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(trimmed)
        ? `https://${trimmed}`
        : trimmed;
    const safeUrl = sanitizeSafeUrl(normalized);
    if (!safeUrl) {
      setLinkError(
        lang === "ar"
          ? "يرجى إدخال رابط صحيح يبدأ بـ https:// أو / أو mailto:"
          : "Enter a valid URL (https://, mailto:, tel:, or /path)"
      );
      return;
    }

    restoreSelection();
    const sel = window.getSelection();
    const displayText =
      linkText.trim() ||
      (sel && !sel.isCollapsed ? sel.toString() : safeUrl);
    const isExt = /^https?:\/\//i.test(safeUrl);
    const html = isExt
      ? `<a href="${escapeHtmlText(safeUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtmlText(displayText)}</a>`
      : `<a href="${escapeHtmlText(safeUrl)}">${escapeHtmlText(displayText)}</a>`;

    document.execCommand("insertHTML", false, html);
    emitChange();
    setShowLinkPanel(false);
    setLinkError("");
  };

  const handleUnlink = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    const anchor =
      sel?.anchorNode?.nodeType === Node.ELEMENT_NODE
        ? (sel.anchorNode as HTMLElement).closest("a")
        : sel?.anchorNode?.parentElement?.closest("a");
    if (anchor && el.contains(anchor)) {
      anchor.replaceWith(...Array.from(anchor.childNodes));
      emitChange();
    } else {
      document.execCommand("unlink", false);
      emitChange();
    }
    setShowLinkPanel(false);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const htmlData = e.clipboardData.getData("text/html");
    const plainData = e.clipboardData.getData("text/plain");

    let toInsert = "";
    if (htmlData && /<(?:b|strong|i|em|u|ul|ol|li|p|div|h[1-4]|br|mark|a)\b/i.test(htmlData)) {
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
      const text = escapeHtmlText(selection.toString());
      document.execCommand("insertHTML", false, text);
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
    "inline-flex size-7 items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-surface hover:text-foreground disabled:opacity-40 cursor-pointer";

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="text-xs font-semibold text-foreground block">{label}</label>
      )}

      <div className="overflow-hidden rounded-xl border border-input bg-surface/80 focus-within:border-primary transition-colors">
        {/* Formatting Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-1 border-b border-border/60 bg-background/60 px-2 py-1.5">
          <div className="flex flex-wrap items-center gap-0.5">
            {/* Bold / Italic / Underline */}
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                execCommand("bold");
              }}
              disabled={previewMode}
              title={lang === "ar" ? "خط عريض (Ctrl+B)" : "Bold (Ctrl+B)"}
              className={toolbarBtn}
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
              className={toolbarBtn}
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
              className={toolbarBtn}
            >
              <Underline className="size-3.5" />
            </button>

            <span className="mx-1 h-4 w-px bg-border/80" />

            {/* Text Size */}
            <div className="inline-flex items-center gap-1 rounded-lg border border-border/60 bg-surface/70 px-1.5 h-7">
              <Type className="size-3 text-muted-foreground shrink-0" />
              <select
                disabled={previewMode}
                defaultValue="base"
                onMouseDown={saveSelection}
                onChange={(e) => {
                  restoreSelection();
                  handleApplyTextSize(e.target.value as TextSize);
                }}
                title={lang === "ar" ? "حجم الخط" : "Text Size"}
                className="bg-transparent text-[11px] font-semibold text-foreground outline-none cursor-pointer disabled:opacity-40"
              >
                {SIZE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {lang === "ar" ? opt.labelAr : opt.labelEn}
                  </option>
                ))}
              </select>
            </div>

            {/* Highlight Color Picker */}
            <div className="relative">
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  saveSelection();
                  setShowLinkPanel(false);
                  setShowHighlightMenu((v) => !v);
                }}
                disabled={previewMode}
                title={lang === "ar" ? "تمييز النص (Highlight)" : "Highlight Text"}
                className={`${toolbarBtn} ${showHighlightMenu ? "border-gold/60 bg-gold/15 text-gold" : ""}`}
              >
                <Highlighter className="size-3.5" />
              </button>

              {showHighlightMenu && !previewMode && (
                <div className="absolute start-0 top-full z-30 mt-1 flex items-center gap-1 rounded-xl border border-border bg-popover p-1.5 shadow-xl">
                  {HIGHLIGHT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleApplyHighlight(opt.id);
                      }}
                      title={lang === "ar" ? opt.labelAr : opt.labelEn}
                      className="size-5 rounded-md border border-black/20 transition-transform hover:scale-110 cursor-pointer"
                      style={{ backgroundColor: opt.bg }}
                    />
                  ))}
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleRemoveHighlight();
                    }}
                    title={lang === "ar" ? "إزالة التمييز" : "Remove highlight"}
                    className="inline-flex size-5 items-center justify-center rounded-md border border-border text-muted-foreground hover:text-destructive cursor-pointer"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              )}
            </div>

            <span className="mx-1 h-4 w-px bg-border/80" />

            {/* Lists */}
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                execCommand("insertUnorderedList");
              }}
              disabled={previewMode}
              title={lang === "ar" ? "قائمة نقطية" : "Bullet List"}
              className={toolbarBtn}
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
              className={toolbarBtn}
            >
              <ListOrdered className="size-3.5" />
            </button>

            <span className="mx-1 h-4 w-px bg-border/80" />

            {/* Hyperlink */}
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleOpenLinkPanel();
              }}
              disabled={previewMode}
              title={lang === "ar" ? "إضافة رابط تشعبي" : "Insert Hyperlink"}
              className={`${toolbarBtn} ${showLinkPanel ? "border-primary/60 bg-primary/15 text-primary" : ""}`}
            >
              <LinkIcon className="size-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleUnlink();
              }}
              disabled={previewMode}
              title={lang === "ar" ? "إزالة الرابط" : "Remove Link"}
              className={toolbarBtn}
            >
              <Unlink className="size-3.5" />
            </button>

            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleClearFormatting();
              }}
              disabled={previewMode}
              title={lang === "ar" ? "مسح التنسيق" : "Clear Formatting"}
              className={toolbarBtn}
            >
              <RemoveFormatting className="size-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!previewMode) flushChange(true);
              setShowHighlightMenu(false);
              setShowLinkPanel(false);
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

        {/* Inline Hyperlink Inserter Panel */}
        {showLinkPanel && !previewMode && (
          <div className="flex flex-wrap items-center gap-2 border-b border-border/60 bg-primary/5 px-3 py-2 text-xs">
            <input
              type="text"
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
              placeholder={lang === "ar" ? "نص الرابط" : "Link text"}
              className="min-w-[120px] flex-1 rounded-lg border border-input bg-surface px-2.5 py-1 text-xs text-foreground outline-none focus:border-primary"
              dir={dir}
            />
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => {
                setLinkUrl(e.target.value);
                setLinkError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleInsertLink();
                }
              }}
              placeholder="https://ysmed-company.vercel.app/products"
              className="min-w-[180px] flex-[2] rounded-lg border border-input bg-surface px-2.5 py-1 text-xs font-mono text-foreground outline-none focus:border-primary"
              dir="ltr"
            />
            <button
              type="button"
              onClick={handleInsertLink}
              className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground hover:opacity-90 cursor-pointer"
            >
              <Check className="size-3" />
              {lang === "ar" ? "إدراج" : "Apply"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowLinkPanel(false);
                setLinkError("");
              }}
              className="inline-flex size-6 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="size-3" />
            </button>
            {linkError && (
              <p className="w-full text-[10px] font-semibold text-destructive">{linkError}</p>
            )}
          </div>
        )}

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
          ? "يدعم الخط العريض، القوائم، حجم الخط، التمييز بالألوان، التسطير، الروابط التشعبية، واللصق المباشر."
          : "Supports bold, bullets, text size, highlights, underline, hyperlinks & direct rich paste."}
      </p>
    </div>
  );
}
