import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_ADHKAR_SETTINGS, type AdhkarSettings, type DhikrRecord } from "@/data/adhkar";
import {
  ADHKAR_LIST_EVENT,
  ADHKAR_PREVIEW_EVENT,
  ADHKAR_SETTINGS_EVENT,
  getAdhkarSettings,
  listActiveAdhkar,
  normalizeAdhkarSettings,
} from "@/services/adhkarSettingsService";

let realtimeSeq = 0;

function shuffleIndices(length: number, avoidFirst?: number): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  // Prevent repeating the exact same dhikr back-to-back across deck reshuffles
  if (length > 1 && avoidFirst !== undefined && arr[0] === avoidFirst) {
    const swapIdx = 1 + Math.floor(Math.random() * (length - 1));
    [arr[0], arr[swapIdx]] = [arr[swapIdx]!, arr[0]!];
  }
  return arr;
}

export function IslamicAdhkarPopup() {
  const [settings, setSettings] = useState<AdhkarSettings>(DEFAULT_ADHKAR_SETTINGS);
  const [items, setItems] = useState<DhikrRecord[]>([]);
  const [activeDhikr, setActiveDhikr] = useState<DhikrRecord | null>(null);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(100);
  const [isLoaded, setIsLoaded] = useState(false);

  const deckRef = useRef<number[]>([]);
  const lastIndexRef = useRef<number | undefined>(undefined);
  const itemsRef = useRef<DhikrRecord[]>([]);
  const settingsRef = useRef<AdhkarSettings>(DEFAULT_ADHKAR_SETTINGS);
  const intervalTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const displayStartRef = useRef<number>(0);

  itemsRef.current = items;
  settingsRef.current = settings;

  const clearTimers = useCallback(() => {
    if (intervalTimerRef.current !== null) {
      window.clearTimeout(intervalTimerRef.current);
      intervalTimerRef.current = null;
    }
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const pickNextDhikr = useCallback((): DhikrRecord | null => {
    const pool = itemsRef.current;
    if (pool.length === 0) return null;

    if (deckRef.current.length === 0) {
      deckRef.current = shuffleIndices(pool.length, lastIndexRef.current);
    }

    const nextIdx = deckRef.current.shift()!;
    if (nextIdx >= pool.length) {
      deckRef.current = shuffleIndices(pool.length, lastIndexRef.current);
      const safeIdx = deckRef.current.shift() ?? 0;
      lastIndexRef.current = safeIdx;
      return pool[safeIdx] ?? null;
    }

    lastIndexRef.current = nextIdx;
    return pool[nextIdx] ?? null;
  }, []);

  const scheduleNextRef = useRef<() => void>(() => {});

  const hidePopup = useCallback(
    (scheduleAgain: boolean) => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setVisible(false);
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
      hideTimerRef.current = window.setTimeout(() => {
        setMounted(false);
        setActiveDhikr(null);
        setProgress(100);
        if (scheduleAgain && settingsRef.current.enabled && itemsRef.current.length > 0) {
          scheduleNextRef.current();
        }
      }, 550);
    },
    []
  );

  const showDhikr = useCallback(
    (dhikr: DhikrRecord, isManualPreview = false) => {
      clearTimers();
      setActiveDhikr(dhikr);
      setProgress(100);
      setMounted(true);

      // Trigger smooth CSS entrance on next animation frame
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setVisible(true);
        });
      });

      const durationMs = Math.max(3, settingsRef.current.displaySeconds) * 1000;
      displayStartRef.current = performance.now();

      const tick = (now: number) => {
        const elapsed = now - displayStartRef.current;
        const pct = Math.max(0, 100 - (elapsed / durationMs) * 100);
        setProgress(pct);

        if (elapsed < durationMs) {
          rafRef.current = window.requestAnimationFrame(tick);
        } else {
          hidePopup(settingsRef.current.enabled || !isManualPreview);
        }
      };

      rafRef.current = window.requestAnimationFrame(tick);
    },
    [clearTimers, hidePopup]
  );

  const scheduleNext = useCallback(() => {
    if (intervalTimerRef.current !== null) {
      window.clearTimeout(intervalTimerRef.current);
      intervalTimerRef.current = null;
    }
    if (!settingsRef.current.enabled || itemsRef.current.length === 0) return;

    const delayMs = Math.max(5, settingsRef.current.intervalSeconds) * 1000;
    intervalTimerRef.current = window.setTimeout(() => {
      if (!settingsRef.current.enabled || itemsRef.current.length === 0) return;
      const next = pickNextDhikr();
      if (next) showDhikr(next);
    }, delayMs);
  }, [pickNextDhikr, showDhikr]);

  scheduleNextRef.current = scheduleNext;

  const loadData = useCallback(async (forceSettings = false) => {
    const [settingsRes, listRes] = await Promise.all([
      getAdhkarSettings(forceSettings),
      listActiveAdhkar(),
    ]);
    setSettings(settingsRes.settings);
    setItems(listRes.items);
    deckRef.current = [];
    lastIndexRef.current = undefined;
    setIsLoaded(true);
  }, []);

  // Initial load + live event listeners + Supabase Realtime
  useEffect(() => {
    void loadData(false);

    const onSettingsUpdated = (e: Event) => {
      const custom = e as CustomEvent<AdhkarSettings>;
      if (custom.detail) {
        setSettings(normalizeAdhkarSettings(custom.detail));
      } else {
        void getAdhkarSettings(true).then((r) => setSettings(r.settings));
      }
    };

    const onListUpdated = () => {
      void listActiveAdhkar().then((res) => {
        setItems(res.items);
        deckRef.current = [];
        lastIndexRef.current = undefined;
      });
    };

    const onPreview = (e: Event) => {
      const custom = e as CustomEvent<DhikrRecord | null>;
      const target = custom.detail ?? pickNextDhikr() ?? itemsRef.current[0];
      if (target) {
        showDhikr(target, true);
      }
    };

    window.addEventListener(ADHKAR_SETTINGS_EVENT, onSettingsUpdated);
    window.addEventListener(ADHKAR_LIST_EVENT, onListUpdated);
    window.addEventListener(ADHKAR_PREVIEW_EVENT, onPreview);

    realtimeSeq += 1;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      channel = supabase
        .channel(`adhkar-live-${realtimeSeq}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "platform_settings" },
          () => {
            void getAdhkarSettings(true).then((r) => setSettings(r.settings));
          }
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "adhkar" },
          () => {
            void listActiveAdhkar().then((res) => {
              setItems(res.items);
              deckRef.current = [];
            });
          }
        )
        .subscribe();
    } catch {
      // Ignore realtime errors if tables aren't migrated yet
    }

    return () => {
      clearTimers();
      window.removeEventListener(ADHKAR_SETTINGS_EVENT, onSettingsUpdated);
      window.removeEventListener(ADHKAR_LIST_EVENT, onListUpdated);
      window.removeEventListener(ADHKAR_PREVIEW_EVENT, onPreview);
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch {
          // ignore
        }
      }
    };
  }, [clearTimers, loadData, pickNextDhikr, showDhikr]);

  // Start or stop automatic timer when settings or list change
  useEffect(() => {
    if (!isLoaded) return;
    if (!settings.enabled || items.length === 0) {
      clearTimers();
      setVisible(false);
      setMounted(false);
      setActiveDhikr(null);
      return;
    }

    if (!mounted) {
      scheduleNext();
    }
    return () => {
      if (intervalTimerRef.current !== null) {
        window.clearTimeout(intervalTimerRef.current);
        intervalTimerRef.current = null;
      }
    };
  }, [isLoaded, settings.enabled, settings.intervalSeconds, items.length, mounted, scheduleNext, clearTimers]);

  if (!mounted || !activeDhikr || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="pointer-events-none fixed left-3 right-3 z-[90] mx-auto max-w-[360px] sm:mx-0 sm:max-w-none sm:left-auto sm:right-6 sm:w-[390px]"
      style={{ top: "calc(3.9rem + env(safe-area-inset-top, 0px))" }}
      aria-live="polite"
      role="status"
    >
      <div
        dir="rtl"
        className={`pointer-events-auto relative max-h-[42vh] sm:max-h-[60vh] overflow-y-auto overflow-x-hidden rounded-2xl border border-amber-300/75 bg-gradient-to-br from-[#fdfbf4] via-white to-emerald-50/95 p-3.5 sm:p-5 text-emerald-950 shadow-[0_18px_45px_-12px_rgba(6,78,59,0.34)] backdrop-blur-xl transition-all duration-500 ease-out dark:border-amber-400/40 dark:from-[#0d221c] dark:via-[#102620] dark:to-[#0f172a] dark:text-amber-50 dark:shadow-[0_22px_55px_-12px_rgba(0,0,0,0.72)] ${
          visible ? "translate-y-0 scale-100 opacity-100" : "-translate-y-6 scale-95 opacity-0"
        }`}
      >
        {/* Subtle Islamic geometric corner ornaments */}
        <svg
          aria-hidden="true"
          viewBox="0 0 80 80"
          className="pointer-events-none absolute -top-4 -start-4 size-24 text-amber-500/15 dark:text-amber-300/12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        >
          <path d="M40 4 L49 23 L70 20 L56 36 L68 54 L47 52 L40 72 L33 52 L12 54 L24 36 L10 20 L31 23 Z" />
          <circle cx="40" cy="40" r="14" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 80 80"
          className="pointer-events-none absolute -bottom-5 -end-5 size-24 text-emerald-600/12 dark:text-emerald-300/10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        >
          <rect x="18" y="18" width="44" height="44" rx="4" />
          <rect
            x="18"
            y="18"
            width="44"
            height="44"
            rx="4"
            transform="rotate(45 40 40)"
          />
        </svg>

        {/* Header: Crescent + Title + Close Button */}
        <div className="relative flex items-center justify-between gap-2 pb-2 sm:pb-2.5 border-b border-amber-400/25 dark:border-amber-300/20">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex size-6 sm:size-7 items-center justify-center rounded-full bg-amber-400/20 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300 text-xs sm:text-sm leading-none"
            >
              ☪
            </span>
            <span
              className="text-xs sm:text-sm font-bold tracking-wide text-emerald-800 dark:text-amber-200"
              style={{ fontFamily: "'Amiri', 'Cairo', serif" }}
            >
              ذِكْرٌ وَدُعَاءٌ
            </span>
          </div>

          <button
            type="button"
            onClick={() => hidePopup(true)}
            aria-label="إغلاق الذكر"
            title="إغلاق"
            className="flex size-8 sm:size-7 items-center justify-center rounded-full border border-amber-400/30 bg-white/75 text-emerald-900/75 transition-colors hover:bg-amber-100 hover:text-emerald-950 active:scale-95 dark:border-amber-300/25 dark:bg-white/10 dark:text-amber-100/80 dark:hover:bg-amber-400/20 dark:hover:text-amber-50 cursor-pointer"
          >
            <X className="size-4 sm:size-3.5" />
          </button>
        </div>

        {/* Dhikr Text (Amiri Font + Full Tashkeel) */}
        <div className="relative pt-2.5 sm:pt-3.5 pb-1.5 sm:pb-2 text-center">
          <p
            className="text-[17px] sm:text-[21px] font-bold text-emerald-950 dark:text-amber-50 leading-[1.9] sm:leading-[2.05]"
            style={{
              fontFamily: "'Amiri', 'Cairo', serif",
            }}
          >
            «{activeDhikr.text}»
          </p>

          {activeDhikr.source && (
            <p className="mt-1.5 sm:mt-2 text-[10px] sm:text-[11px] font-semibold text-amber-700/90 dark:text-amber-300/80">
              {activeDhikr.source}
            </p>
          )}
        </div>

        {/* Progress Bar */}
        <div className="relative mt-2.5 sm:mt-3 h-1 w-full overflow-hidden rounded-full bg-emerald-900/10 dark:bg-white/10">
          <div
            className="h-full origin-right rounded-full bg-gradient-to-l from-amber-400 via-emerald-500 to-teal-500 transition-[width] duration-100 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>,
    document.body
  );
}
