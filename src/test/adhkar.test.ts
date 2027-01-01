import { describe, it, expect } from "vitest";
import { FALLBACK_ADHKAR, DEFAULT_ADHKAR_SETTINGS } from "@/data/adhkar";
import { normalizeAdhkarSettings } from "@/services/adhkarSettingsService";

describe("Islamic Adhkar system", () => {
  it("contains exactly 40 unique authentic adhkar with sources", () => {
    expect(FALLBACK_ADHKAR).toHaveLength(40);
    const uniqueTexts = new Set(FALLBACK_ADHKAR.map((d) => d.text.trim()));
    expect(uniqueTexts.size).toBe(40);
    for (const d of FALLBACK_ADHKAR) {
      expect(d.text.trim().length).toBeGreaterThan(5);
      expect(d.source.trim().length).toBeGreaterThan(3);
      expect(d.isActive).toBe(true);
    }
  });

  it("uses exact specification defaults and clamps out-of-range settings", () => {
    expect(DEFAULT_ADHKAR_SETTINGS).toEqual({
      enabled: true,
      intervalSeconds: 30,
      displaySeconds: 20,
    });
    expect(normalizeAdhkarSettings({ enabled: false, intervalSeconds: 1, displaySeconds: 999 })).toEqual({
      enabled: false,
      intervalSeconds: 5,
      displaySeconds: 300,
    });
    expect(normalizeAdhkarSettings({ intervalSeconds: 99999, displaySeconds: 1 })).toEqual({
      enabled: true,
      intervalSeconds: 3600,
      displaySeconds: 3,
    });
  });
});
