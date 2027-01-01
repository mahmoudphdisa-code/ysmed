import { describe, it, expect } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nProvider } from "@/lib/i18n";
import { ProductsCategoryNav } from "@/components/products/ProductsCategoryNav";
import { SmartCategoryNav } from "@/components/smart-homes/SmartCategoryNav";
import { sanitizeRichHtml, sanitizeSafeUrl } from "@/components/ui/FormattedDescription";

describe("Category badge counts & XSS security regressions", () => {
  it("ProductsCategoryNav shows 0 instead of stale static count when live category has 0 items", () => {
    const html = renderToStaticMarkup(
      React.createElement(
        I18nProvider,
        null,
        React.createElement(ProductsCategoryNav, {
          selectedCategory: "all",
          onSelectCategory: () => {},
          categoryCounts: { all: 6, stabilizers: 1 },
        })
      )
    );
    // UPS & Backup Power ("power") is missing from categoryCounts -> must show 0, NOT static 2
    const upsSection = html.slice(html.indexOf("UPS &amp; Backup Power"));
    expect(upsSection.slice(0, 260)).toContain(">0<");
    expect(upsSection.slice(0, 260)).not.toContain(">2<");
  });

  it("SmartCategoryNav uses live categoryCounts when supplied", () => {
    const html = renderToStaticMarkup(
      React.createElement(
        I18nProvider,
        null,
        React.createElement(SmartCategoryNav, {
          selectedCategory: "all",
          onSelectCategory: () => {},
          categoryCounts: { all: 2, switches: 2 },
        })
      )
    );
    // Smart Door Locks has 0 in live catalog -> must show 0
    const locksSection = html.slice(html.indexOf("Smart Door Locks"));
    expect(locksSection.slice(0, 260)).toContain(">0<");
  });

  it("sanitizeSafeUrl blocks javascript: and data: URIs while allowing safe links", () => {
    expect(sanitizeSafeUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeSafeUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(sanitizeSafeUrl("//evil.example.com")).toBeNull();
    expect(sanitizeSafeUrl("https://ysmed-company.vercel.app/products")).toBe(
      "https://ysmed-company.vercel.app/products"
    );
    expect(sanitizeSafeUrl("/smart-homes")).toBe("/smart-homes");
    expect(sanitizeSafeUrl("mailto:info@ysmed.com")).toBe("mailto:info@ysmed.com");
  });

  it("sanitizeRichHtml strips scripts, event handlers, and unsafe links while keeping formatting", () => {
    const dirty =
      '<p onclick="evil()"><strong>Bold</strong> <mark data-hl="cyan">Note</mark> <script>alert(1)</script> <a href="javascript:alert(2)">Bad</a> <a href="https://ysmed-company.vercel.app">Good</a></p>';
    const clean = sanitizeRichHtml(dirty);
    expect(clean).toContain("<strong>Bold</strong>");
    expect(clean).toContain('<mark data-hl="cyan">Note</mark>');
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("javascript:");
    expect(clean).toContain('href="https://ysmed-company.vercel.app"');
    expect(clean).toContain('rel="noopener noreferrer"');
  });
});
