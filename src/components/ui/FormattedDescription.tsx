import React, { useMemo } from "react";

const ALLOWED_TAGS = new Set([
  "b",
  "strong",
  "i",
  "em",
  "u",
  "s",
  "br",
  "p",
  "div",
  "ul",
  "ol",
  "li",
  "h1",
  "h2",
  "h3",
  "h4",
  "blockquote",
  "span",
]);

const DROP_WITH_CONTENT_TAGS = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "svg",
  "math",
  "noscript",
  "template",
  "meta",
  "link",
  "head",
  "title",
]);

export function looksLikeHtml(value: string): boolean {
  return /<\/?(?:b|strong|i|em|u|s|br|p|div|ul|ol|li|h[1-4]|blockquote|span)\b[^>]*>/i.test(
    value
  );
}

/**
 * Escapes HTML special characters for safe conversion from plain text.
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Sanitizes rich HTML using a strict tag allowlist and strips ALL attributes
 * (removing scripts, event handlers, and ugly pasted Word/web backgrounds/fonts)
 * while preserving bold, italic, underline, headings, bullets, numbered lists,
 * line breaks, and spacing.
 */
export function sanitizeRichHtml(rawHtml: string): string {
  if (!rawHtml) return "";

  if (typeof window === "undefined" || typeof DOMParser === "undefined") {
    // SSR-safe fallback: strip script/style blocks and disallowed tags + attributes
    let cleaned = rawHtml.replace(
      /<(script|style|iframe|object|embed|svg|math|noscript|template)[^>]*>[\s\S]*?<\/\1>/gi,
      ""
    );
    cleaned = cleaned.replace(/<!--[\s\S]*?-->/g, "");
    cleaned = cleaned.replace(
      /<\/?([a-z][a-z0-9]*)\b[^>]*>/gi,
      (match, tagName: string) => {
        const lower = tagName.toLowerCase();
        if (!ALLOWED_TAGS.has(lower)) return "";
        if (lower === "br") return "<br />";
        return match.startsWith("</") ? `</${lower}>` : `<${lower}>`;
      }
    );
    return cleaned;
  }

  const doc = new DOMParser().parseFromString(rawHtml, "text/html");

  const sanitizeNode = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeHtml(node.textContent ?? "");
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return "";
    }

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (DROP_WITH_CONTENT_TAGS.has(tag)) {
      return "";
    }

    // Preserve bold/italic/underline signaled via inline styles from Word / Google Docs
    let wrapBold = false;
    let wrapItalic = false;
    let wrapUnderline = false;
    if (tag === "span" || tag === "font" || tag === "p" || tag === "div") {
      const style = el.style;
      const fw = style?.fontWeight || "";
      if (fw === "bold" || fw === "bolder" || Number(fw) >= 600) {
        wrapBold = true;
      }
      if (style?.fontStyle === "italic") {
        wrapItalic = true;
      }
      if (style?.textDecoration?.includes("underline") || style?.textDecorationLine?.includes("underline")) {
        wrapUnderline = true;
      }
    }

    let inner = "";
    el.childNodes.forEach((child) => {
      inner += sanitizeNode(child);
    });

    if (wrapUnderline && inner.trim()) inner = `<u>${inner}</u>`;
    if (wrapItalic && inner.trim()) inner = `<em>${inner}</em>`;
    if (wrapBold && inner.trim()) inner = `<strong>${inner}</strong>`;

    if (tag === "br") return "<br />";

    if (ALLOWED_TAGS.has(tag)) {
      // Normalize legacy tags
      const outTag = tag === "b" ? "strong" : tag === "i" ? "em" : tag;
      if (outTag === "span") {
        return inner;
      }
      return `<${outTag}>${inner}</${outTag}>`;
    }

    // Unwrap unknown containers (font, section, article, table cells, etc.)
    if (tag === "tr" || tag === "td" || tag === "th") {
      return inner ? `${inner} ` : "";
    }
    return inner;
  };

  let out = "";
  doc.body.childNodes.forEach((child) => {
    out += sanitizeNode(child);
  });

  // Clean up redundant empty spans or excessive leading/trailing whitespace
  return out.replace(/\u200B/g, "").trim();
}

/**
 * Formats inline markdown (**bold**, __bold__, *italic*, `code`) into HTML.
 */
function formatInlineMarkdownToHtml(escapedText: string): string {
  return escapedText
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
    .replace(/__([^_\n]+)__/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
}

const BULLET_LINE_RE = /^\s*(?:[•·▪▸‣◦●○■□✦◆◇➤➣✓✔★-]|–|—|\*)\s+(.*)$/;
const NUMBERED_LINE_RE = /^\s*(?:\d+|[٠-٩]+)[.)]\s+(.*)$/;
const HEADING_LINE_RE = /^\s*(#{1,4})\s+(.*)$/;

/**
 * Converts plain text (including pasted bullets, numbered lists, Markdown bold/italic,
 * blank lines, and preserved spaces) into clean, safe HTML.
 */
export function plainTextToRichHtml(text: string): string {
  if (!text) return "";

  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n");
  const out: string[] = [];

  let listType: "ul" | "ol" | null = null;
  const closeList = () => {
    if (listType) {
      out.push(`</${listType}>`);
      listType = null;
    }
  };

  for (const rawLine of lines) {
    // Blank line: close any active list and keep visual vertical spacing
    if (rawLine.trim() === "") {
      closeList();
      out.push("<p><br /></p>");
      continue;
    }

    const headingMatch = rawLine.match(HEADING_LINE_RE);
    if (headingMatch) {
      closeList();
      const level = Math.min(4, Math.max(1, headingMatch[1]?.length || 3));
      const content = formatInlineMarkdownToHtml(escapeHtml(headingMatch[2] ?? ""));
      out.push(`<h${level}>${content}</h${level}>`);
      continue;
    }

    const bulletMatch = rawLine.match(BULLET_LINE_RE);
    if (bulletMatch) {
      if (listType !== "ul") {
        closeList();
        listType = "ul";
        out.push("<ul>");
      }
      const content = formatInlineMarkdownToHtml(escapeHtml(bulletMatch[1] ?? ""));
      out.push(`<li>${content}</li>`);
      continue;
    }

    const numMatch = rawLine.match(NUMBERED_LINE_RE);
    if (numMatch) {
      if (listType !== "ol") {
        closeList();
        listType = "ol";
        out.push("<ol>");
      }
      const content = formatInlineMarkdownToHtml(escapeHtml(numMatch[1] ?? ""));
      out.push(`<li>${content}</li>`);
      continue;
    }

    closeList();
    // Preserve leading/repeated spaces faithfully using escaped text + CSS pre-wrap
    const content = formatInlineMarkdownToHtml(escapeHtml(rawLine));
    out.push(`<p>${content}</p>`);
  }

  closeList();
  return out.join("");
}

/**
 * Produces sanitized HTML suitable for both the WYSIWYG editor and storefront display.
 */
export function normalizeDescriptionToHtml(value: string): string {
  if (!value) return "";
  return looksLikeHtml(value) ? sanitizeRichHtml(value) : plainTextToRichHtml(value);
}

/**
 * Strips HTML tags down to readable plain text (useful for titles, meta, exports).
 */
export function stripDescriptionToPlainText(value: string): string {
  if (!value) return "";
  if (!looksLikeHtml(value)) return value.trim();
  return value
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(p|div|li|h[1-4]|blockquote)>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

interface FormattedDescriptionProps {
  content: string;
  compact?: boolean;
  className?: string;
}

export function FormattedDescription({
  content,
  compact = false,
  className = "",
}: FormattedDescriptionProps) {
  const safeHtml = useMemo(() => {
    if (!content) return "";
    return normalizeDescriptionToHtml(content);
  }, [content]);

  if (!safeHtml) return null;

  if (compact) {
    // Flatten block breaks cleanly so product cards keep consistent height while preserving bold/italic/bullets
    const compactHtml = safeHtml
      .replace(/<\/p>\s*<p>/gi, " ")
      .replace(/<p>\s*<br\s*\/?>\s*<\/p>/gi, " ")
      .replace(/<br\s*\/?>/gi, " ");

    return (
      <div
        className={`rich-description-compact ${className}`}
        dangerouslySetInnerHTML={{ __html: compactHtml }}
      />
    );
  }

  return (
    <div
      className={`rich-description ${className}`}
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}
