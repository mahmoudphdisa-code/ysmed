import { supabase } from "@/integrations/supabase/client";
import {
  DEFAULT_ADHKAR_SETTINGS,
  FALLBACK_ADHKAR,
  type AdhkarSettings,
  type DhikrRecord,
} from "@/data/adhkar";

export type { AdhkarSettings, DhikrRecord };

export const ADHKAR_SETTINGS_EVENT = "ysmed:adhkar_settings_updated";
export const ADHKAR_LIST_EVENT = "ysmed:adhkar_list_updated";
export const ADHKAR_PREVIEW_EVENT = "ysmed:adhkar_preview";

const SETTINGS_STORAGE_KEY = "ysmed_adhkar_settings_v1";
const LIST_STORAGE_KEY = "ysmed_adhkar_list_v1";
const CACHE_TTL_MS = 60_000;

let cachedSettings: AdhkarSettings | null = null;
let cachedAt = 0;

export function normalizeAdhkarSettings(raw: unknown): AdhkarSettings {
  const obj = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const enabled = typeof obj["enabled"] === "boolean" ? obj["enabled"] : DEFAULT_ADHKAR_SETTINGS.enabled;

  const rawInterval = Number(obj["intervalSeconds"]);
  const intervalSeconds = Number.isFinite(rawInterval)
    ? Math.max(5, Math.min(3600, Math.round(rawInterval)))
    : DEFAULT_ADHKAR_SETTINGS.intervalSeconds;

  const rawDisplay = Number(obj["displaySeconds"]);
  const displaySeconds = Number.isFinite(rawDisplay)
    ? Math.max(3, Math.min(300, Math.round(rawDisplay)))
    : DEFAULT_ADHKAR_SETTINGS.displaySeconds;

  return { enabled, intervalSeconds, displaySeconds };
}

function readLocalSettings(): AdhkarSettings | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return null;
    return normalizeAdhkarSettings(JSON.parse(raw));
  } catch {
    return null;
  }
}

function writeLocalSettings(settings: AdhkarSettings) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

function readLocalList(): DhikrRecord[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LIST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const valid = parsed.filter(
      (r): r is DhikrRecord =>
        !!r &&
        typeof r === "object" &&
        typeof r.id === "string" &&
        typeof r.text === "string" &&
        r.text.trim().length > 0
    );
    return valid.length > 0 ? valid : null;
  } catch {
    return null;
  }
}

function writeLocalList(list: DhikrRecord[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LIST_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

function mapRowToDhikr(row: Record<string, unknown>, idx = 0): DhikrRecord {
  return {
    id: String(row["id"] ?? `dhikr-${idx}`),
    text: String(row["text"] ?? "").trim(),
    source: String(row["source"] ?? "").trim(),
    isActive: row["is_active"] !== false,
    sortOrder: typeof row["sort_order"] === "number" ? row["sort_order"] : idx + 1,
    createdAt: typeof row["created_at"] === "string" ? row["created_at"] : undefined,
  };
}

function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

export async function getAdhkarSettings(forceRefresh = false): Promise<{
  settings: AdhkarSettings;
  dbConnected: boolean;
}> {
  if (!forceRefresh && cachedSettings && Date.now() - cachedAt < CACHE_TTL_MS) {
    return { settings: cachedSettings, dbConnected: true };
  }

  try {
    const { data, error } = await supabase
      .from("platform_settings" as any)
      .select("value")
      .eq("key", "adhkar_settings")
      .maybeSingle();

    if (error) {
      const local = readLocalSettings() ?? DEFAULT_ADHKAR_SETTINGS;
      cachedSettings = local;
      cachedAt = Date.now();
      return { settings: local, dbConnected: false };
    }

    const row = data as unknown as { value?: unknown } | null;
    const normalized = row?.value
      ? normalizeAdhkarSettings(row.value)
      : readLocalSettings() ?? DEFAULT_ADHKAR_SETTINGS;

    cachedSettings = normalized;
    cachedAt = Date.now();
    writeLocalSettings(normalized);
    return { settings: normalized, dbConnected: true };
  } catch {
    const local = readLocalSettings() ?? DEFAULT_ADHKAR_SETTINGS;
    return { settings: local, dbConnected: false };
  }
}

export async function updateAdhkarSettings(
  settings: AdhkarSettings,
  actorUid?: string | null
): Promise<{ settings: AdhkarSettings; synced: boolean; error?: string }> {
  const normalized = normalizeAdhkarSettings(settings);
  cachedSettings = normalized;
  cachedAt = Date.now();
  writeLocalSettings(normalized);

  let synced = false;
  let errorMsg: string | undefined;

  try {
    const { error } = await supabase.from("platform_settings" as any).upsert(
      {
        key: "adhkar_settings",
        value: normalized,
        description:
          "Controls Islamic Adhkar popup visibility, repeat interval (seconds), and display duration (seconds).",
        updated_by: actorUid ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );

    if (error) {
      errorMsg = error.message;
    } else {
      synced = true;
    }
  } catch (err) {
    errorMsg = err instanceof Error ? err.message : "Failed to save settings";
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(ADHKAR_SETTINGS_EVENT, { detail: normalized }));
  }

  return { settings: normalized, synced, ...(errorMsg ? { error: errorMsg } : {}) };
}

export async function listActiveAdhkar(): Promise<{
  items: DhikrRecord[];
  dbConnected: boolean;
}> {
  try {
    const { data, error } = await supabase
      .from("adhkar" as any)
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) {
      const local = (readLocalList() ?? FALLBACK_ADHKAR).filter((d) => d.isActive);
      return { items: local, dbConnected: false };
    }

    if (Array.isArray(data) && data.length > 0) {
      const mapped = (data as unknown as Record<string, unknown>[]).map(mapRowToDhikr);
      return { items: mapped, dbConnected: true };
    }

    return { items: [], dbConnected: true };
  } catch {
    const local = (readLocalList() ?? FALLBACK_ADHKAR).filter((d) => d.isActive);
    return { items: local, dbConnected: false };
  }
}

export async function listAllAdhkar(): Promise<{
  items: DhikrRecord[];
  dbConnected: boolean;
}> {
  try {
    const { data, error } = await supabase
      .from("adhkar" as any)
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) {
      const local = readLocalList() ?? FALLBACK_ADHKAR;
      return { items: local, dbConnected: false };
    }

    if (Array.isArray(data) && data.length > 0) {
      const mapped = (data as unknown as Record<string, unknown>[]).map(mapRowToDhikr);
      writeLocalList(mapped);
      return { items: mapped, dbConnected: true };
    }

    // Table exists but empty — return empty array (don't hide admin deletions)
    return { items: [], dbConnected: true };
  } catch {
    const local = readLocalList() ?? FALLBACK_ADHKAR;
    return { items: local, dbConnected: false };
  }
}

export async function addDhikr(input: {
  text: string;
  source?: string;
  sortOrder?: number;
  createdBy?: string | null;
}): Promise<{ item: DhikrRecord; synced: boolean; error?: string }> {
  const cleanText = input.text.trim();
  const cleanSource = (input.source ?? "").trim();
  const sortOrder = typeof input.sortOrder === "number" ? Math.round(input.sortOrder) : 0;

  try {
    const { data, error } = await supabase
      .from("adhkar" as any)
      .insert([
        {
          text: cleanText,
          source: cleanSource,
          is_active: true,
          sort_order: sortOrder,
          created_by: input.createdBy ?? null,
        },
      ])
      .select()
      .single();

    if (!error && data) {
      const created = mapRowToDhikr(data as unknown as Record<string, unknown>);
      const local = readLocalList() ?? [];
      writeLocalList([...local.filter((d) => d.id !== created.id), created]);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent(ADHKAR_LIST_EVENT));
      }
      return { item: created, synced: true };
    }

    // Local fallback when table isn't migrated yet
    const localItem: DhikrRecord = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: cleanText,
      source: cleanSource,
      isActive: true,
      sortOrder,
      createdAt: new Date().toISOString(),
    };
    const local = readLocalList() ?? FALLBACK_ADHKAR;
    writeLocalList([...local, localItem]);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(ADHKAR_LIST_EVENT));
    }
    return { item: localItem, synced: false, ...(error ? { error: error.message } : {}) };
  } catch (err) {
    const localItem: DhikrRecord = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: cleanText,
      source: cleanSource,
      isActive: true,
      sortOrder,
      createdAt: new Date().toISOString(),
    };
    const local = readLocalList() ?? FALLBACK_ADHKAR;
    writeLocalList([...local, localItem]);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(ADHKAR_LIST_EVENT));
    }
    return {
      item: localItem,
      synced: false,
      error: err instanceof Error ? err.message : "Saved locally",
    };
  }
}

export async function updateDhikr(
  id: string,
  patch: { text?: string; source?: string; isActive?: boolean; sortOrder?: number }
): Promise<{ synced: boolean; error?: string }> {
  const dbPatch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (patch.text !== undefined) dbPatch["text"] = patch.text.trim();
  if (patch.source !== undefined) dbPatch["source"] = patch.source.trim();
  if (patch.isActive !== undefined) dbPatch["is_active"] = patch.isActive;
  if (patch.sortOrder !== undefined) dbPatch["sort_order"] = Math.round(patch.sortOrder);

  // Update local cache optimistically
  const local = readLocalList() ?? FALLBACK_ADHKAR;
  writeLocalList(
    local.map((d) =>
      d.id === id
        ? {
            ...d,
            ...(patch.text !== undefined ? { text: patch.text.trim() } : {}),
            ...(patch.source !== undefined ? { source: patch.source.trim() } : {}),
            ...(patch.isActive !== undefined ? { isActive: patch.isActive } : {}),
            ...(patch.sortOrder !== undefined ? { sortOrder: Math.round(patch.sortOrder) } : {}),
          }
        : d
    )
  );

  let synced = false;
  let errorMsg: string | undefined;

  if (isUuid(id)) {
    try {
      const { error } = await supabase
        .from("adhkar" as any)
        .update(dbPatch)
        .eq("id", id);
      if (error) {
        errorMsg = error.message;
      } else {
        synced = true;
      }
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : "Failed to update dhikr";
    }
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(ADHKAR_LIST_EVENT));
  }

  return { synced, ...(errorMsg ? { error: errorMsg } : {}) };
}

export async function deleteDhikr(id: string): Promise<{ synced: boolean; error?: string }> {
  const local = readLocalList() ?? FALLBACK_ADHKAR;
  writeLocalList(local.filter((d) => d.id !== id));

  let synced = false;
  let errorMsg: string | undefined;

  if (isUuid(id)) {
    try {
      const { error } = await supabase.from("adhkar" as any).delete().eq("id", id);
      if (error) {
        errorMsg = error.message;
      } else {
        synced = true;
      }
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : "Failed to delete dhikr";
    }
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(ADHKAR_LIST_EVENT));
  }

  return { synced, ...(errorMsg ? { error: errorMsg } : {}) };
}

export function triggerAdhkarPreview(customDhikr?: DhikrRecord) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(ADHKAR_PREVIEW_EVENT, { detail: customDhikr ?? null }));
}

export function resetLocalAdhkarDefaults() {
  writeLocalList(FALLBACK_ADHKAR);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(ADHKAR_LIST_EVENT));
  }
}
