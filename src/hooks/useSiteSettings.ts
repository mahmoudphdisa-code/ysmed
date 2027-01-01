import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface SiteSettings {
  showInteractiveRoomPreview: boolean;
  showInteractiveLoadSizer: boolean;
}

export type SiteSettingKey = keyof SiteSettings;

const DB_KEY_MAP: Record<SiteSettingKey, string> = {
  showInteractiveRoomPreview: "show_interactive_room_preview",
  showInteractiveLoadSizer: "show_interactive_load_sizer",
};

export const SITE_SETTINGS_STORAGE_KEY = "ysmed_site_settings_v1";
export const SITE_SETTINGS_EVENT = "ysmed_site_settings_updated";

const DEFAULT_SETTINGS: SiteSettings = {
  showInteractiveRoomPreview: true,
  showInteractiveLoadSizer: true,
};

let realtimeChannelSeq = 0;

function loadLocalSiteSettings(): SiteSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SITE_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SiteSettings>;
    return {
      showInteractiveRoomPreview:
        typeof parsed.showInteractiveRoomPreview === "boolean"
          ? parsed.showInteractiveRoomPreview
          : true,
      showInteractiveLoadSizer:
        typeof parsed.showInteractiveLoadSizer === "boolean"
          ? parsed.showInteractiveLoadSizer
          : true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveLocalSiteSettings(next: SiteSettings) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SITE_SETTINGS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(SITE_SETTINGS_EVENT));
  } catch (e) {
    console.warn("Could not persist site settings locally:", e);
  }
}

export function useSiteSettings() {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);
  const mountedRef = useRef(true);

  const fetchSettings = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("site_settings" as any)
        .select("key, value");

      if (!mountedRef.current) return;

      if (error) {
        setDbConnected(false);
        setSettings(loadLocalSiteSettings());
        setLoaded(true);
        return;
      }

      setDbConnected(true);
      const next: SiteSettings = { ...loadLocalSiteSettings() };
      if (Array.isArray(data)) {
        for (const row of data as unknown as { key: string; value: unknown }[]) {
          if (row.key === "show_interactive_room_preview" && typeof row.value === "boolean") {
            next.showInteractiveRoomPreview = row.value;
          }
          if (row.key === "show_interactive_load_sizer" && typeof row.value === "boolean") {
            next.showInteractiveLoadSizer = row.value;
          }
        }
      }
      setSettings(next);
      saveLocalSiteSettings(next);
      setLoaded(true);
    } catch {
      if (!mountedRef.current) return;
      setDbConnected(false);
      setSettings(loadLocalSiteSettings());
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const cached = typeof window !== "undefined" ? localStorage.getItem(SITE_SETTINGS_STORAGE_KEY) : null;
    if (cached) {
      setSettings(loadLocalSiteSettings());
      setLoaded(true);
    }
    fetchSettings();

    const onLocalUpdate = () => {
      setSettings(loadLocalSiteSettings());
    };
    window.addEventListener(SITE_SETTINGS_EVENT, onLocalUpdate);

    realtimeChannelSeq += 1;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      channel = supabase
        .channel(`site-settings-live-${realtimeChannelSeq}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "site_settings" },
          () => {
            fetchSettings();
          }
        )
        .subscribe();
    } catch (e) {
      console.warn("Site settings realtime subscribe warning:", e);
    }

    return () => {
      mountedRef.current = false;
      window.removeEventListener(SITE_SETTINGS_EVENT, onLocalUpdate);
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          // ignore
        }
      }
    };
  }, [fetchSettings]);

  const updateSetting = useCallback(
    async (key: SiteSettingKey, value: boolean): Promise<{ ok: boolean; synced: boolean; error?: string }> => {
      const prev = settings;
      const next: SiteSettings = { ...settings, [key]: value };
      setSettings(next);
      saveLocalSiteSettings(next);

      if (!dbConnected) {
        return { ok: true, synced: false };
      }

      const dbKey = DB_KEY_MAP[key];
      const { error } = await supabase
        .from("site_settings" as any)
        .upsert(
          { key: dbKey, value, updated_at: new Date().toISOString() },
          { onConflict: "key" }
        );

      if (error) {
        setSettings(prev);
        saveLocalSiteSettings(prev);
        return { ok: false, synced: false, error: error.message };
      }
      return { ok: true, synced: true };
    },
    [settings, dbConnected]
  );

  return {
    settings,
    loaded,
    dbConnected,
    updateSetting,
    refresh: fetchSettings,
  };
}
